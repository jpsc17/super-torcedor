"""Matchmaking em memória (fila 1v1 de 3 min, Saguão de Desafios Abertos, salas privadas 20 min sem Bot)."""

from __future__ import annotations

import asyncio
import logging
import os
import random
import string
import time
from dataclasses import dataclass, field
from typing import Any, Callable, Optional
from uuid import uuid4

from fastapi import WebSocket, WebSocketDisconnect

from app import database
from app.game_engine import BOT_NAMES, GameSession, PlayerSlot
from app.models import ClubOut, OpenChallengeOut

logger = logging.getLogger(__name__)

BOT_TIMEOUT_SECONDS = float(os.getenv("MATCHMAKING_BOT_TIMEOUT_SECONDS", "180"))
ROOM_TTL_SECONDS = 1200  # 20 minutos para salas privadas 1x1
ROOM_CODE_LENGTH = 4
QUEUE_STATUS_INTERVAL_SECONDS = 3.0

RIVAL_SLUGS = {
    "paysandu": "remo",
    "remo": "paysandu",
    "flamengo": "botafogo",
    "botafogo": "flamengo",
    "palmeiras": "corinthians",
    "corinthians": "palmeiras",
    "atletico-mineiro": "cruzeiro",
    "cruzeiro": "atletico-mineiro",
    "boca-juniors": "river-plate",
    "river-plate": "boca-juniors",
    "real-madrid": "barcelona",
    "barcelona": "real-madrid",
    "manchester-city": "liverpool",
    "liverpool": "manchester-city",
}


@dataclass
class WaitingPlayer:
    slot: PlayerSlot
    challenge_id: str = field(default_factory=lambda: uuid4().hex[:8])
    joined_at: float = field(default_factory=time.monotonic)
    matched: asyncio.Event = field(default_factory=asyncio.Event)
    play_bot_event: asyncio.Event = field(default_factory=asyncio.Event)
    disconnected: asyncio.Event = field(default_factory=asyncio.Event)
    ready_for_session: asyncio.Event = field(default_factory=asyncio.Event)
    session_task: Optional[asyncio.Task[None]] = None


@dataclass
class PrivateRoom:
    code: str
    created_at: float = field(default_factory=time.monotonic)
    host: Optional[WaitingPlayer] = None
    in_match: bool = False


class MatchmakingManager:
    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self._queue: list[WaitingPlayer] = []
        self._rooms: dict[str, PrivateRoom] = {}
        self._active_match_humans: dict[str, int] = {}
        self._external_online_provider: Optional[Callable[[], int]] = None

    def set_external_online_provider(self, provider: Callable[[], int]) -> None:
        """Permite somar jogadores online nas Salas da Galera ao total de online_count."""
        self._external_online_provider = provider

    def _cleanup_expired_rooms(self) -> None:
        now = time.monotonic()
        expired = [
            code
            for code, room in self._rooms.items()
            if (not room.in_match and room.host is None and now - room.created_at > ROOM_TTL_SECONDS)
            or (not room.in_match and now - room.created_at > ROOM_TTL_SECONDS)
        ]
        for code in expired:
            self._rooms.pop(code, None)

    def _prune_disconnected_queue(self) -> None:
        self._queue = [
            item
            for item in self._queue
            if item.slot.websocket is not None
            and self._is_ws_open(item.slot.websocket)
            and not item.disconnected.is_set()
        ]

    def _generate_code(self) -> str:
        alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ"
        for _ in range(100):
            code = "".join(random.choices(alphabet, k=ROOM_CODE_LENGTH))
            if code not in self._rooms:
                return code
        return "".join(random.choices(string.ascii_uppercase, k=ROOM_CODE_LENGTH))

    def live_stats(self) -> dict[str, int]:
        """Retorna métricas ao vivo em memória da fila, salas privadas e partidas 1x1."""
        self._prune_disconnected_queue()
        self._cleanup_expired_rooms()
        in_queue = len(self._queue)
        private_waiting = sum(
            1
            for r in self._rooms.values()
            if r.host is not None
            and not r.in_match
            and r.host.slot.websocket is not None
            and self._is_ws_open(r.host.slot.websocket)
        )
        active_matches = len(self._active_match_humans)
        active_match_humans = sum(self._active_match_humans.values())
        external_online = self._external_online_provider() if self._external_online_provider else 0
        online_now = in_queue + private_waiting + active_match_humans + external_online
        return {
            "online_now": online_now,
            "in_queue": in_queue,
            "active_matches": active_matches,
        }

    async def list_open_challenges(self) -> list[OpenChallengeOut]:
        now = time.monotonic()
        async with self._lock:
            self._prune_disconnected_queue()
            return [
                OpenChallengeOut(
                    challenge_id=item.challenge_id,
                    club=item.slot.club,
                    player_name=item.slot.name,
                    waiting_seconds=max(0, int(now - item.joined_at)),
                )
                for item in self._queue
            ]

    async def create_room(self) -> str:
        async with self._lock:
            self._cleanup_expired_rooms()
            code = self._generate_code()
            self._rooms[code] = PrivateRoom(code=code)
            return code

    async def room_exists(self, code: str) -> bool:
        normalized = code.upper().strip()
        async with self._lock:
            self._cleanup_expired_rooms()
            room = self._rooms.get(normalized)
            return room is not None and not room.in_match

    async def _build_bot_slot(self, human_club: ClubOut) -> PlayerSlot:
        clubs = await database.fetch_clubs()
        rival_slug = RIVAL_SLUGS.get(human_club.slug)
        bot_club: Optional[ClubOut] = None

        if rival_slug:
            bot_club = next((c for c in clubs if c.slug == rival_slug), None)

        if bot_club is None:
            others = [c for c in clubs if c.id != human_club.id]
            bot_club = random.choice(others) if others else human_club

        return PlayerSlot(
            slot_id=f"bot-{uuid4().hex[:8]}",
            name=random.choice(BOT_NAMES),
            club=bot_club,
            websocket=None,
            is_bot=True,
            connected=True,
        )

    @staticmethod
    def _is_ws_open(websocket: WebSocket) -> bool:
        return websocket.client_state.name == "CONNECTED"

    async def _run_tracked_session(
        self,
        session: GameSession,
        wait_for_partner: Optional[asyncio.Event] = None,
    ) -> None:
        if wait_for_partner is not None:
            try:
                await asyncio.wait_for(wait_for_partner.wait(), timeout=1.0)
            except asyncio.TimeoutError:
                pass
        human_count = int(not session.player1.is_bot) + int(not session.player2.is_bot)
        self._active_match_humans[session.session_id] = human_count
        try:
            await session.run()
        finally:
            self._active_match_humans.pop(session.session_id, None)

    async def _start_session(
        self,
        player1: PlayerSlot,
        player2: PlayerSlot,
        *,
        mode: str,
        room_code: Optional[str] = None,
        wait_for_partner: Optional[asyncio.Event] = None,
    ) -> asyncio.Task[None]:
        if mode == "bot_fallback":
            resolved_mode = "bot_fallback"
        elif mode == "private":
            resolved_mode = "private"
        else:
            resolved_mode = "random"
        session = GameSession(
            player1=player1,
            player2=player2,
            mode=resolved_mode,
            room_code=room_code,
        )
        return asyncio.create_task(self._run_tracked_session(session, wait_for_partner=wait_for_partner))

    async def _send_queue_status(self, websocket: WebSocket, challenge_id: str) -> None:
        if not self._is_ws_open(websocket):
            return
        stats = self.live_stats()
        try:
            await websocket.send_json(
                {
                    "type": "queue_status",
                    "challenge_id": challenge_id,
                    "online_count": stats["online_now"],
                    "waiting_count": stats["in_queue"],
                    "bot_fallback_seconds": int(BOT_TIMEOUT_SECONDS),
                }
            )
        except Exception:
            pass

    async def _listen_while_waiting(self, websocket: WebSocket, entry: WaitingPlayer) -> None:
        """Escuta play_bot_now e desconexão enquanto o jogador aguarda na fila."""
        try:
            while not entry.matched.is_set() and not entry.play_bot_event.is_set():
                data = await websocket.receive_json()
                if isinstance(data, dict) and data.get("type") == "play_bot_now":
                    entry.play_bot_event.set()
                    return
        except (WebSocketDisconnect, Exception):
            entry.disconnected.set()

    async def _periodic_queue_status(self, websocket: WebSocket, entry: WaitingPlayer) -> None:
        try:
            await self._send_queue_status(websocket, entry.challenge_id)
            while not entry.matched.is_set() and not entry.play_bot_event.is_set() and not entry.disconnected.is_set():
                await asyncio.sleep(QUEUE_STATUS_INTERVAL_SECONDS)
                if entry.matched.is_set() or entry.play_bot_event.is_set() or entry.disconnected.is_set():
                    break
                await self._send_queue_status(websocket, entry.challenge_id)
        except asyncio.CancelledError:
            return

    async def accept_open_challenge(
        self,
        websocket: WebSocket,
        player_slot: PlayerSlot,
        challenge_id: str,
    ) -> None:
        """Aceita um desafio aberto específico do saguão; se já foi pego, entra na fila normal."""
        partner: Optional[WaitingPlayer] = None
        session_task: Optional[asyncio.Task[None]] = None

        async with self._lock:
            self._prune_disconnected_queue()
            target_idx = next(
                (i for i, item in enumerate(self._queue) if item.challenge_id == challenge_id),
                None,
            )
            if target_idx is not None:
                partner = self._queue.pop(target_idx)
                session_task = await self._start_session(
                    partner.slot,
                    player_slot,
                    mode="random",
                    wait_for_partner=partner.ready_for_session,
                )
                partner.session_task = session_task
                partner.matched.set()

        if partner is not None and session_task is not None:
            logger.info(
                "Desafio aberto %s aceito: %s vs %s",
                challenge_id,
                partner.slot.name,
                player_slot.name,
            )
            await session_task
            return

        # Desafio já foi pego por outro jogador — informa e coloca na fila normal
        if self._is_ws_open(websocket):
            try:
                await websocket.send_json(
                    {
                        "type": "challenge_unavailable",
                        "message": "Esse desafio já foi aceito! Colocamos você na fila 1x1.",
                    }
                )
            except Exception:
                return
        await self.enqueue_random(websocket, player_slot)

    async def enqueue_random(self, websocket: WebSocket, player_slot: PlayerSlot) -> None:
        """Insere um jogador na fila aleatória (3 min de espera, ou play_bot_now)."""
        entry = WaitingPlayer(slot=player_slot)
        partner: Optional[WaitingPlayer] = None
        session_task: Optional[asyncio.Task[None]] = None

        async with self._lock:
            self._prune_disconnected_queue()
            if self._queue:
                partner = self._queue.pop(0)
                session_task = await self._start_session(
                    partner.slot,
                    entry.slot,
                    mode="random",
                    wait_for_partner=partner.ready_for_session,
                )
                partner.session_task = session_task
                entry.session_task = session_task
                partner.matched.set()
                entry.matched.set()
            else:
                self._queue.append(entry)

        if partner is not None and session_task is not None:
            logger.info("Partida 1v1 aleatória iniciada: %s vs %s", partner.slot.name, entry.slot.name)
            await session_task
            return

        # Aguarda outro humano por até 180s (3 min), ou comando play_bot_now
        listener_task = asyncio.create_task(self._listen_while_waiting(websocket, entry))
        status_task = asyncio.create_task(self._periodic_queue_status(websocket, entry))

        wait_tasks = [
            asyncio.create_task(entry.matched.wait()),
            asyncio.create_task(entry.play_bot_event.wait()),
            asyncio.create_task(entry.disconnected.wait()),
        ]
        try:
            await asyncio.wait(
                wait_tasks,
                timeout=BOT_TIMEOUT_SECONDS,
                return_when=asyncio.FIRST_COMPLETED,
            )
        finally:
            for t in wait_tasks:
                t.cancel()
            listener_task.cancel()
            status_task.cancel()
            await asyncio.gather(*wait_tasks, listener_task, status_task, return_exceptions=True)

        # Libera a sessão parceira caso tenha sido pareado
        entry.ready_for_session.set()

        if entry.matched.is_set() and entry.session_task is not None:
            await entry.session_task
            return

        async with self._lock:
            if entry in self._queue:
                self._queue.remove(entry)
            if entry.matched.is_set() and entry.session_task is not None:
                task_to_wait: Optional[asyncio.Task[None]] = entry.session_task
                should_spawn_bot = False
            else:
                task_to_wait = None
                should_spawn_bot = not entry.disconnected.is_set()

        if not should_spawn_bot:
            if task_to_wait is not None:
                await task_to_wait
            return

        if not self._is_ws_open(websocket):
            return

        bot_slot = await self._build_bot_slot(entry.slot.club)
        reason = "play_bot_now" if entry.play_bot_event.is_set() else f"timeout {BOT_TIMEOUT_SECONDS:.0f}s"
        logger.info("Partida contra Bot (%s): %s vs %s", reason, entry.slot.name, bot_slot.name)
        session_task = await self._start_session(entry.slot, bot_slot, mode="bot_fallback")
        await session_task

    async def remove_from_queue(self, slot_id: str) -> None:
        async with self._lock:
            self._queue = [item for item in self._queue if item.slot.slot_id != slot_id]

    async def join_private_room(self, code: str, websocket: WebSocket, player_slot: PlayerSlot) -> None:
        """Entra em sala privada 1x1 (TTL 20 min, SEM fallback automático para Bot)."""
        normalized = code.upper().strip()
        entry = WaitingPlayer(slot=player_slot)
        partner: Optional[WaitingPlayer] = None
        session_task: Optional[asyncio.Task[None]] = None

        async with self._lock:
            self._cleanup_expired_rooms()
            room = self._rooms.get(normalized)
            if room is None:
                await websocket.send_json({"type": "error", "message": "Sala não encontrada ou expirada."})
                await websocket.close(code=4004)
                return
            if room.in_match:
                await websocket.send_json({"type": "error", "message": "Esta sala já está em partida."})
                await websocket.close(code=4009)
                return

            if (
                room.host is not None
                and room.host.slot.websocket is not None
                and self._is_ws_open(room.host.slot.websocket)
                and not room.host.disconnected.is_set()
            ):
                partner = room.host
                room.host = None
                room.in_match = True
                session_task = await self._start_session(
                    partner.slot,
                    entry.slot,
                    mode="private",
                    room_code=normalized,
                    wait_for_partner=partner.ready_for_session,
                )
                partner.session_task = session_task
                entry.session_task = session_task
                partner.matched.set()
                entry.matched.set()
            else:
                room.host = entry

        if partner is not None and session_task is not None:
            logger.info("Sala privada %s iniciada: %s vs %s", normalized, partner.slot.name, entry.slot.name)
            try:
                await session_task
            finally:
                async with self._lock:
                    self._rooms.pop(normalized, None)
            return

        # Sala privada NUNCA cai para Bot automaticamente; aguarda até 20 minutos
        await websocket.send_json(
            {
                "type": "room_waiting",
                "room_code": normalized,
                "expires_in_seconds": ROOM_TTL_SECONDS,
                "bot_fallback_seconds": None,
            }
        )

        # Escuta apenas desconexão enquanto aguarda o amigo
        listener_task = asyncio.create_task(self._listen_while_waiting(websocket, entry))
        wait_tasks = [
            asyncio.create_task(entry.matched.wait()),
            asyncio.create_task(entry.disconnected.wait()),
        ]
        try:
            await asyncio.wait(
                wait_tasks,
                timeout=ROOM_TTL_SECONDS,
                return_when=asyncio.FIRST_COMPLETED,
            )
        finally:
            for t in wait_tasks:
                t.cancel()
            listener_task.cancel()
            await asyncio.gather(*wait_tasks, listener_task, return_exceptions=True)

        entry.ready_for_session.set()

        if entry.matched.is_set() and entry.session_task is not None:
            await entry.session_task
            return

        async with self._lock:
            room = self._rooms.get(normalized)
            if room is not None and room.host is entry:
                room.host = None
                self._rooms.pop(normalized, None)

        if not entry.disconnected.is_set() and self._is_ws_open(websocket):
            try:
                await websocket.send_json(
                    {
                        "type": "error",
                        "message": "Sala privada expirou após 20 minutos sem o segundo jogador.",
                    }
                )
                await websocket.close(code=4008)
            except Exception:
                pass
