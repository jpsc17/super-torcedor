"""Aplicação FastAPI principal do backend Super Torcedor."""

from __future__ import annotations

import hmac
import logging
import os
from contextlib import asynccontextmanager
from datetime import date
from typing import AsyncIterator, Literal, Optional
from uuid import uuid4

from fastapi import FastAPI, Header, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError

from app import database
from app.game_engine import PlayerSlot
from app.group_rooms import GROUP_ROOM_TTL_SECONDS, GroupRoomManager
from app.matchmaking import MatchmakingManager, ROOM_TTL_SECONDS
from app.models import (
    AdminOverviewOut,
    AdminPeriodMetricsOut,
    ClubOut,
    CreateGroupRoomRequest,
    CreateGroupRoomResponse,
    CreateRoomRequest,
    CreateRoomResponse,
    DailyChallengeResponse,
    DailyQuestionOut,
    DailySubmitRequest,
    DailySubmitResponse,
    JoinQueueMessage,
    LiveStatsOut,
    OpenChallengeOut,
    RankingEntryOut,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)

matchmaking = MatchmakingManager()
group_rooms = GroupRoomManager()
matchmaking.set_external_online_provider(lambda: group_rooms.live_stats()[1])


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    await database.init_pool()
    logger.info("Pool do PostgreSQL inicializado.")
    try:
        yield
    finally:
        await database.close_pool()
        logger.info("Pool do PostgreSQL encerrado.")


app = FastAPI(
    title="Super Torcedor API",
    description="Backend em tempo real do jogo web 1v1 e multiplayer Super Torcedor.",
    version="1.2.0",
    lifespan=lifespan,
)

# CORS configurável via ALLOWED_ORIGINS (fallback para CORS_ORIGINS / dev local)
allowed_origins_env = (
    os.getenv("ALLOWED_ORIGINS")
    or os.getenv("CORS_ORIGINS")
    or "http://localhost:5173,http://127.0.0.1:5173"
)
allow_origins = [origin.strip() for origin in allowed_origins_env.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins if allow_origins else ["*"],
    allow_credentials=allow_origins != ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _compute_live_stats() -> LiveStatsOut:
    mm_stats = matchmaking.live_stats()
    active_group_rooms, _ = group_rooms.live_stats()
    return LiveStatsOut(
        online_now=mm_stats["online_now"],
        in_queue=mm_stats["in_queue"],
        active_matches=mm_stats["active_matches"],
        active_group_rooms=active_group_rooms,
    )


@app.get("/health")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/clubs", response_model=list[ClubOut])
async def list_clubs() -> list[ClubOut]:
    """Lista todos os clubes disponíveis."""
    return await database.fetch_clubs()


@app.get("/api/challenges/open", response_model=list[OpenChallengeOut])
async def list_open_challenges() -> list[OpenChallengeOut]:
    """Retorna os jogadores atualmente aguardando na fila 1x1 (Saguão de Desafios Abertos)."""
    return await matchmaking.list_open_challenges()


@app.get("/api/stats/live", response_model=LiveStatsOut)
async def get_live_stats() -> LiveStatsOut:
    """Retorna telemetria ao vivo a partir das conexões WebSocket ativas em memória."""
    return _compute_live_stats()


@app.get("/api/admin/overview", response_model=AdminOverviewOut)
async def get_admin_overview(
    x_admin_key: Optional[str] = Header(default=None, alias="X-Admin-Key"),
) -> AdminOverviewOut:
    """Painel administrativo protegido por X-Admin-Key (variável de ambiente ADMIN_KEY)."""
    expected_key = (os.getenv("ADMIN_KEY") or "").strip()
    if not expected_key:
        raise HTTPException(
            status_code=503,
            detail="ADMIN_KEY não configurada no servidor.",
        )
    if not x_admin_key or not hmac.compare_digest(x_admin_key.strip(), expected_key):
        raise HTTPException(status_code=401, detail="Chave de acesso inválida.")

    db_metrics = await database.fetch_admin_metrics()
    return AdminOverviewOut(
        live=_compute_live_stats(),
        today=AdminPeriodMetricsOut(**db_metrics["today"]),
        all_time=AdminPeriodMetricsOut(**db_metrics["all_time"]),
        top_clubs_today=db_metrics["top_clubs_today"],
    )


@app.get("/api/ranking/today", response_model=list[RankingEntryOut])
async def get_today_ranking(
    sort_by: Literal["points", "efficiency"] = Query(default="points"),
    min_matches: int = Query(default=0, ge=0),
) -> list[RankingEntryOut]:
    """Retorna o Top 10 do ranking de torcidas do dia (por pontos ou aproveitamento)."""
    return await database.fetch_daily_ranking(
        limit=10,
        sort_by=sort_by,
        min_matches=min_matches,
    )


@app.get("/api/daily", response_model=DailyChallengeResponse)
async def get_daily_challenge(
    client_id: Optional[str] = Query(default=None, max_length=64),
) -> DailyChallengeResponse:
    """Retorna as 5 perguntas fixas do Desafio Diário (sem correct_index)."""
    today = date.today()
    edition = database.get_daily_edition(today)
    prepared = await database.get_daily_prepared_questions(today)

    questions_out = [
        DailyQuestionOut(
            index=int(q["index"]),
            id=int(q["id"]),
            difficulty=q["difficulty"],
            category=q["category"],
            prompt=q["prompt"],
            options=q["options"],
            read_phase_ms=2000,
            answer_phase_ms=8000,
        )
        for q in prepared
    ]

    previous = None
    already_completed = False
    if client_id and client_id.strip():
        previous = await database.fetch_daily_submission(today, client_id.strip())
        already_completed = previous is not None

    return DailyChallengeResponse(
        date=today.isoformat(),
        edition=edition,
        already_completed=already_completed,
        previous_submission=previous,
        questions=questions_out,
    )


@app.post("/api/daily/submit", response_model=DailySubmitResponse)
async def submit_daily_challenge(payload: DailySubmitRequest) -> DailySubmitResponse:
    """Valida respostas do Desafio Diário no servidor e pontua +2 pts ao clube (1x/dia se >= 3 acertos)."""
    club = await database.fetch_club_by_id(payload.club_id)
    if club is None:
        raise HTTPException(status_code=404, detail="Clube não encontrado.")

    today = date.today()
    return await database.submit_daily_challenge(
        target_date=today,
        client_id=payload.client_id.strip(),
        club_id=payload.club_id,
        answers=payload.answers,
    )


@app.post("/api/rooms", response_model=CreateRoomResponse, status_code=201)
async def create_private_room(payload: Optional[CreateRoomRequest] = None) -> CreateRoomResponse:
    """Cria uma sala privada 1x1 (TTL 20 min, sem fallback para Bot) e retorna o código de 4 letras."""
    if payload and payload.club_id is not None:
        club = await database.fetch_club_by_id(payload.club_id)
        if club is None:
            raise HTTPException(status_code=404, detail="Clube não encontrado.")

    code = await matchmaking.create_room()
    return CreateRoomResponse(
        code=code,
        ws_path=f"/ws/room/{code}",
        expires_in_seconds=ROOM_TTL_SECONDS,
    )


@app.post("/api/group-rooms", response_model=CreateGroupRoomResponse, status_code=201)
async def create_group_room(payload: CreateGroupRoomRequest) -> CreateGroupRoomResponse:
    """Cria uma Sala da Galera (2 a 30 jogadores) com código de 4 letras e TTL de 30 min."""
    room = await group_rooms.create_room(
        host_client_id=payload.host_client_id,
        rounds=payload.rounds,
        max_players=payload.max_players,
    )
    return CreateGroupRoomResponse(
        code=room.code,
        ws_path=f"/ws/group/{room.code}",
        rounds=room.rounds,
        max_players=room.max_players,
        expires_in_seconds=GROUP_ROOM_TTL_SECONDS,
    )


@app.get("/api/group-rooms/{code}")
async def get_group_room_info(code: str) -> dict:
    """Retorna metadados básicos de uma Sala da Galera existente."""
    summary = await group_rooms.get_room_summary(code)
    if summary is None:
        raise HTTPException(status_code=404, detail="Sala da Galera não encontrada ou expirada.")
    return summary


async def _handshake_join_queue(websocket: WebSocket) -> Optional[tuple[PlayerSlot, JoinQueueMessage]]:
    """Lê e valida a mensagem inicial join_queue ou accept_challenge enviada pelo cliente."""
    raw = await websocket.receive_json()
    try:
        join_msg = JoinQueueMessage.model_validate(raw)
    except ValidationError as exc:
        await websocket.send_json(
            {
                "type": "error",
                "message": "Mensagem inicial inválida. Envie join_queue ou accept_challenge com club_id.",
                "details": exc.errors(),
            }
        )
        await websocket.close(code=4000)
        return None

    club = await database.fetch_club_by_id(join_msg.club_id)
    if club is None:
        await websocket.send_json({"type": "error", "message": "Clube não encontrado."})
        await websocket.close(code=4004)
        return None

    player_name = (join_msg.player_name or "").strip() or f"Torcedor_{uuid4().hex[:4].upper()}"
    client_id = (join_msg.client_id or "").strip() or None
    slot = PlayerSlot(
        slot_id=f"p-{uuid4().hex[:8]}",
        name=player_name,
        club=club,
        client_id=client_id,
        websocket=websocket,
        is_bot=False,
        connected=True,
    )
    return slot, join_msg


@app.websocket("/ws/matchmaking")
async def websocket_matchmaking(websocket: WebSocket) -> None:
    """Fila 1v1 aleatória (3 min de espera / saguão aberto / play_bot_now / accept_challenge)."""
    await websocket.accept()
    player_slot: Optional[PlayerSlot] = None
    try:
        handshake = await _handshake_join_queue(websocket)
        if handshake is None:
            return
        player_slot, join_msg = handshake
        if join_msg.type == "accept_challenge" and join_msg.challenge_id:
            await matchmaking.accept_open_challenge(
                websocket,
                player_slot,
                join_msg.challenge_id.strip(),
            )
        else:
            await matchmaking.enqueue_random(websocket, player_slot)
    except WebSocketDisconnect:
        if player_slot is not None:
            player_slot.connected = False
            await matchmaking.remove_from_queue(player_slot.slot_id)
        logger.info("Cliente desconectado do /ws/matchmaking.")
    except Exception as exc:
        logger.exception("Erro no WebSocket /ws/matchmaking: %s", exc)
        if player_slot is not None:
            player_slot.connected = False
            await matchmaking.remove_from_queue(player_slot.slot_id)


@app.websocket("/ws/room/{code}")
async def websocket_private_room(websocket: WebSocket, code: str) -> None:
    """Sala privada 1x1 por código de 4 letras (TTL 20 min, sem fallback para Bot)."""
    await websocket.accept()
    normalized = code.upper().strip()

    if len(normalized) != 4 or not await matchmaking.room_exists(normalized):
        await websocket.send_json({"type": "error", "message": "Sala não encontrada ou expirada."})
        await websocket.close(code=4004)
        return

    player_slot: Optional[PlayerSlot] = None
    try:
        handshake = await _handshake_join_queue(websocket)
        if handshake is None:
            return
        player_slot, _ = handshake
        await matchmaking.join_private_room(normalized, websocket, player_slot)
    except WebSocketDisconnect:
        if player_slot is not None:
            player_slot.connected = False
        logger.info("Cliente desconectado da sala %s.", normalized)
    except Exception as exc:
        logger.exception("Erro no WebSocket /ws/room/%s: %s", normalized, exc)
        if player_slot is not None:
            player_slot.connected = False


@app.websocket("/ws/group/{code}")
async def websocket_group_room(websocket: WebSocket, code: str) -> None:
    """Sala da Galera multiplayer (2 a 30 jogadores, sem bot)."""
    await websocket.accept()
    await group_rooms.handle_connection(code, websocket)
