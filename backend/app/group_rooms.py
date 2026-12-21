"""Gerenciador de Salas da Galera (multiplayer 2 a 30 jogadores estilo Kahoot/Gartic)."""

from __future__ import annotations

import asyncio
import logging
import random
import string
import time
from dataclasses import dataclass, field
from typing import Any, Literal, Optional

from fastapi import WebSocket, WebSocketDisconnect
from pydantic import ValidationError

from app import database
from app.game_engine import GameSession, RoundSubmission
from app.models import ClubOut, JoinGroupMessage, QuestionRecord

logger = logging.getLogger(__name__)

GROUP_ROOM_TTL_SECONDS = 1800  # 30 minutos sem atividade
GROUP_CODE_LENGTH = 4
GROUP_READ_PHASE_MS = 2000
GROUP_ANSWER_PHASE_MS = 8000
GROUP_REVEAL_PHASE_MS = 3500
GROUP_MIN_PLAYERS_TO_START = 2
GROUP_MIN_PLAYERS_FOR_RANKING = 4
GROUP_WINNER_RANKING_POINTS = 3


@dataclass
class GroupPlayer:
    client_id: str
    nickname: str
    club: ClubOut
    websocket: WebSocket
    connected: bool = True
    score: int = 0
    correct_count: int = 0
    last_rank: Optional[int] = None
    last_round_points: int = 0
    last_round_correct: bool = False
    joined_at: float = field(default_factory=time.monotonic)

    def lobby_dict(self, is_host: bool) -> dict[str, Any]:
        return {
            "client_id": self.client_id,
            "nickname": self.nickname,
            "club": self.club.model_dump(),
            "is_host": is_host,
            "connected": self.connected,
        }


@dataclass
class GroupRoom:
    code: str
    host_client_id: str
    rounds: int = 7
    max_players: int = 30
    status: Literal["lobby", "playing", "finished"] = "lobby"
    players: dict[str, GroupPlayer] = field(default_factory=dict)
    last_activity: float = field(default_factory=time.monotonic)
    game_task: Optional[asyncio.Task[None]] = None

    # Estado interno da rodada atual
    current_round: int = 0
    accepting_answers: bool = False
    answer_phase_start: float = 0.0
    answer_phase_deadline: float = 0.0
    submissions: dict[str, RoundSubmission] = field(default_factory=dict)
    all_answered_event: Optional[asyncio.Event] = None

    def touch(self) -> None:
        self.last_activity = time.monotonic()

    def connected_players(self) -> list[GroupPlayer]:
        return [p for p in self.players.values() if p.connected]

    def ensure_host(self) -> None:
        """Garante que o host atual está conectado; caso contrário transfere ao próximo jogador."""
        connected = self.connected_players()
        if not connected:
            return
        host = self.players.get(self.host_client_id)
        if host is None or not host.connected:
            self.host_client_id = connected[0].client_id


class GroupRoomManager:
    def __init__(self) -> None:
        self._lock = asyncio.Lock()
        self._rooms: dict[str, GroupRoom] = {}

    def _cleanup_expired_rooms(self) -> None:
        now = time.monotonic()
        expired = [
            code
            for code, room in self._rooms.items()
            if room.status != "playing" and (now - room.last_activity > GROUP_ROOM_TTL_SECONDS)
        ]
        for code in expired:
            self._rooms.pop(code, None)

    def _generate_code(self) -> str:
        alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ"
        for _ in range(100):
            code = "".join(random.choices(alphabet, k=GROUP_CODE_LENGTH))
            if code not in self._rooms:
                return code
        return "".join(random.choices(string.ascii_uppercase, k=GROUP_CODE_LENGTH))

    async def create_room(
        self,
        *,
        host_client_id: str,
        rounds: int = 7,
        max_players: int = 30,
    ) -> GroupRoom:
        async with self._lock:
            self._cleanup_expired_rooms()
            code = self._generate_code()
            room = GroupRoom(
                code=code,
                host_client_id=host_client_id.strip(),
                rounds=10 if rounds == 10 else 7,
                max_players=max(2, min(30, max_players)),
            )
            self._rooms[code] = room
            return room

    async def get_room_summary(self, code: str) -> Optional[dict[str, Any]]:
        normalized = code.upper().strip()
        async with self._lock:
            self._cleanup_expired_rooms()
            room = self._rooms.get(normalized)
            if room is None:
                return None
            return {
                "code": room.code,
                "rounds": room.rounds,
                "max_players": room.max_players,
                "status": room.status,
                "players_count": len(room.connected_players()),
            }

    def live_stats(self) -> tuple[int, int]:
        """Retorna (active_group_rooms, total_connected_group_players)."""
        self._cleanup_expired_rooms()
        active_rooms = 0
        total_players = 0
        for room in self._rooms.values():
            count = len(room.connected_players())
            if count > 0:
                active_rooms += 1
                total_players += count
        return active_rooms, total_players

    @staticmethod
    async def _send_json(player: GroupPlayer, payload: dict[str, Any]) -> None:
        if not player.connected:
            return
        try:
            await player.websocket.send_json(payload)
        except Exception:
            player.connected = False

    async def _broadcast(self, room: GroupRoom, payload: dict[str, Any]) -> None:
        targets = room.connected_players()
        if not targets:
            return
        await asyncio.gather(*(self._send_json(p, payload) for p in targets))

    async def _broadcast_lobby_update(self, room: GroupRoom) -> None:
        room.ensure_host()
        payload = {
            "type": "lobby_update",
            "room_code": room.code,
            "host_client_id": room.host_client_id,
            "rounds": room.rounds,
            "max_players": room.max_players,
            "status": room.status,
            "players": [
                p.lobby_dict(is_host=(p.client_id == room.host_client_id))
                for p in room.connected_players()
            ],
        }
        await self._broadcast(room, payload)

    @staticmethod
    def _build_question_sequence(
        pool: dict[str, list[QuestionRecord]],
        total_rounds: int,
    ) -> list[QuestionRecord]:
        """Seleciona perguntas balanceadas com a última rodada sendo Gol do Título 2x."""
        used_ids: set[int] = set()

        def pick(difficulty: str, count: int) -> list[QuestionRecord]:
            picked: list[QuestionRecord] = []
            candidates = [q for q in pool.get(difficulty, []) if q.id not in used_ids]
            random.shuffle(candidates)
            for q in candidates[:count]:
                picked.append(q)
                used_ids.add(q.id)
            return picked

        if total_rounds == 10:
            selected = pick("easy", 3) + pick("medium", 3) + pick("hard", 4)
        else:
            selected = pick("easy", 2) + pick("medium", 2) + pick("hard", 3)

        remaining = [q for group in pool.values() for q in group if q.id not in used_ids]
        random.shuffle(remaining)
        while len(selected) < total_rounds and remaining:
            q = remaining.pop()
            selected.append(q)
            used_ids.add(q.id)
        return selected[:total_rounds]

    @staticmethod
    def _sorted_players(room: GroupRoom) -> list[GroupPlayer]:
        return sorted(
            room.players.values(),
            key=lambda p: (-p.score, -p.correct_count, p.joined_at),
        )

    async def _run_group_match(self, room: GroupRoom) -> None:
        try:
            questions_pool = await database.fetch_questions_pool()
            questions = self._build_question_sequence(questions_pool, room.rounds)
            if len(questions) < room.rounds:
                await self._broadcast(
                    room,
                    {
                        "type": "error",
                        "message": "Perguntas insuficientes no banco para iniciar a sala.",
                    },
                )
                room.status = "lobby"
                await self._broadcast_lobby_update(room)
                return

            await self._broadcast(
                room,
                {
                    "type": "group_match_start",
                    "room_code": room.code,
                    "host_client_id": room.host_client_id,
                    "total_rounds": room.rounds,
                    "players_count": len(room.connected_players()),
                },
            )

            await asyncio.sleep(1.0)

            for round_num, question in enumerate(questions, start=1):
                room.touch()
                prepared = GameSession.prepare_question(question)
                is_title_goal = round_num == room.rounds
                multiplier = 2 if is_title_goal else 1

                room.current_round = round_num
                room.submissions = {}
                room.all_answered_event = asyncio.Event()
                room.accepting_answers = False

                # Fase 1: Leitura (2s) - NUNCA envia correct_index
                await self._broadcast(
                    room,
                    {
                        "type": "round_start",
                        "round": round_num,
                        "total_regular_rounds": room.rounds,
                        "difficulty": prepared.difficulty,
                        "category": prepared.category,
                        "prompt": prepared.prompt,
                        "options": prepared.shuffled_options,
                        "read_phase_ms": GROUP_READ_PHASE_MS,
                        "answer_phase_ms": GROUP_ANSWER_PHASE_MS,
                        "reveal_phase_ms": GROUP_REVEAL_PHASE_MS,
                        "multiplier": multiplier,
                        "is_title_goal": is_title_goal,
                        "is_penalty": False,
                        "server_time_ms": int(time.time() * 1000),
                    },
                )

                await asyncio.sleep(GROUP_READ_PHASE_MS / 1000.0)

                # Fase 2: Resposta (8s) - encerra cedo se todos responderem
                room.answer_phase_start = time.monotonic()
                room.answer_phase_deadline = room.answer_phase_start + (GROUP_ANSWER_PHASE_MS / 1000.0)
                room.accepting_answers = True

                total_connected = len(room.connected_players())
                await self._broadcast(
                    room,
                    {
                        "type": "group_answer_progress",
                        "round": round_num,
                        "answered_count": 0,
                        "total_players": total_connected,
                    },
                )

                if total_connected > 0:
                    try:
                        await asyncio.wait_for(
                            room.all_answered_event.wait(),
                            timeout=GROUP_ANSWER_PHASE_MS / 1000.0,
                        )
                    except asyncio.TimeoutError:
                        pass

                room.accepting_answers = False

                # Calcula pontuação de cada jogador pelo relógio do servidor
                player_round_outcomes: dict[str, dict[str, Any]] = {}
                for player in room.players.values():
                    sub = room.submissions.get(player.client_id)
                    if sub is None:
                        is_correct = False
                        points_earned = 0
                        selected_index: Optional[int] = None
                        tab_hidden = False
                    else:
                        selected_index = sub.selected_index
                        tab_hidden = sub.tab_hidden
                        is_correct = selected_index == prepared.correct_index
                        remaining_ms = max(0.0, (room.answer_phase_deadline - sub.submitted_at) * 1000.0)
                        points_earned = GameSession.calculate_points(
                            is_correct=is_correct,
                            remaining_ms=remaining_ms,
                            multiplier=multiplier,
                            tab_hidden=tab_hidden,
                        )

                    player.score += points_earned
                    if is_correct:
                        player.correct_count += 1
                    player.last_round_points = points_earned
                    player.last_round_correct = is_correct

                    player_round_outcomes[player.client_id] = {
                        "selected_index": selected_index,
                        "is_correct": is_correct,
                        "points_earned": points_earned,
                        "tab_hidden": tab_hidden,
                        "total_score": player.score,
                    }

                # Ordena ranking e calcula variação de posição
                ordered = self._sorted_players(room)
                leaderboard: list[dict[str, Any]] = []
                ranks_by_id: dict[str, tuple[int, int]] = {}

                for rank, p in enumerate(ordered, start=1):
                    delta = (p.last_rank - rank) if p.last_rank is not None else 0
                    p.last_rank = rank
                    ranks_by_id[p.client_id] = (rank, delta)
                    leaderboard.append(
                        {
                            "rank": rank,
                            "rank_delta": delta,
                            "client_id": p.client_id,
                            "nickname": p.nickname,
                            "club": p.club.model_dump(),
                            "score": p.score,
                            "correct_count": p.correct_count,
                            "last_round_points": p.last_round_points,
                            "is_correct": p.last_round_correct,
                        }
                    )

                # Fase 3: Revelação (3.5s) com Top ranking atualizado
                send_tasks = []
                for p in room.connected_players():
                    rank, delta = ranks_by_id.get(p.client_id, (len(ordered), 0))
                    outcome = player_round_outcomes[p.client_id]
                    send_tasks.append(
                        self._send_json(
                            p,
                            {
                                "type": "group_round_result",
                                "round": round_num,
                                "total_rounds": room.rounds,
                                "correct_index": prepared.correct_index,
                                "explanation": prepared.explanation,
                                "is_title_goal": is_title_goal,
                                "multiplier": multiplier,
                                "you": {
                                    **outcome,
                                    "rank": rank,
                                    "rank_delta": delta,
                                    "total_players": len(ordered),
                                },
                                "leaderboard": leaderboard,
                            },
                        )
                    )
                if send_tasks:
                    await asyncio.gather(*send_tasks)

                await asyncio.sleep(GROUP_REVEAL_PHASE_MS / 1000.0)

            # Fim da partida em grupo
            room.status = "finished"
            room.touch()
            ordered = self._sorted_players(room)
            final_leaderboard = [
                {
                    "rank": rank,
                    "rank_delta": 0,
                    "client_id": p.client_id,
                    "nickname": p.nickname,
                    "club": p.club.model_dump(),
                    "score": p.score,
                    "correct_count": p.correct_count,
                    "last_round_points": p.last_round_points,
                    "is_correct": p.last_round_correct,
                }
                for rank, p in enumerate(ordered, start=1)
            ]

            total_unique_players = len(ordered)
            ranking_points_awarded = 0
            winner_club_id: Optional[int] = None

            if total_unique_players >= GROUP_MIN_PLAYERS_FOR_RANKING and ordered:
                winner = ordered[0]
                try:
                    await database.award_group_winner_points(
                        winner.club.id,
                        GROUP_WINNER_RANKING_POINTS,
                    )
                    ranking_points_awarded = GROUP_WINNER_RANKING_POINTS
                    winner_club_id = winner.club.id
                except Exception as exc:
                    logger.exception("Erro ao premiar clube campeão da sala %s: %s", room.code, exc)

            podium = final_leaderboard[:3]
            last_place = final_leaderboard[-1] if len(final_leaderboard) >= 2 else None

            await self._broadcast(
                room,
                {
                    "type": "group_match_end",
                    "room_code": room.code,
                    "host_client_id": room.host_client_id,
                    "total_rounds": room.rounds,
                    "total_players": total_unique_players,
                    "ranking_points_awarded": ranking_points_awarded,
                    "winner_club_id": winner_club_id,
                    "podium": podium,
                    "last_place": last_place,
                    "leaderboard": final_leaderboard,
                },
            )
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.exception("Erro na partida da sala %s: %s", room.code, exc)
            room.status = "lobby"
            await self._broadcast(
                room,
                {"type": "error", "message": "Erro inesperado durante a partida da sala."},
            )
        finally:
            room.game_task = None

    async def _register_group_answer(
        self,
        room: GroupRoom,
        player: GroupPlayer,
        *,
        round_number: int,
        selected_index: int,
        tab_hidden: bool,
    ) -> None:
        if not room.accepting_answers or round_number != room.current_round:
            return
        if player.client_id in room.submissions:
            return
        if selected_index not in (0, 1, 2, 3):
            return

        now = time.monotonic()
        if now > room.answer_phase_deadline:
            return

        room.submissions[player.client_id] = RoundSubmission(
            selected_index=selected_index,
            tab_hidden=bool(tab_hidden),
            submitted_at=now,
        )
        room.touch()

        connected = room.connected_players()
        connected_ids = {p.client_id for p in connected}
        answered_connected = sum(1 for cid in room.submissions if cid in connected_ids)
        total_connected = len(connected)

        await self._broadcast(
            room,
            {
                "type": "group_answer_progress",
                "round": round_number,
                "answered_count": answered_connected,
                "total_players": total_connected,
            },
        )

        if total_connected > 0 and answered_connected >= total_connected and room.all_answered_event is not None:
            room.all_answered_event.set()

    async def handle_connection(self, code: str, websocket: WebSocket) -> None:
        normalized = code.upper().strip()
        async with self._lock:
            self._cleanup_expired_rooms()
            room = self._rooms.get(normalized)

        if room is None:
            await websocket.send_json({"type": "error", "message": "Sala da Galera não encontrada ou expirada."})
            await websocket.close(code=4004)
            return

        # Handshake inicial join_group
        try:
            raw = await websocket.receive_json()
            join_msg = JoinGroupMessage.model_validate(raw)
        except ValidationError as exc:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": "Mensagem inicial inválida. Envie join_group com client_id, nickname e club_id.",
                    "details": exc.errors(),
                }
            )
            await websocket.close(code=4000)
            return
        except WebSocketDisconnect:
            return

        club = await database.fetch_club_by_id(join_msg.club_id)
        if club is None:
            await websocket.send_json({"type": "error", "message": "Clube não encontrado."})
            await websocket.close(code=4004)
            return

        client_id = join_msg.client_id.strip()
        nickname = join_msg.nickname.strip()[:24] or "Torcedor"

        async with self._lock:
            if room.status == "playing" and client_id not in room.players:
                await websocket.send_json({"type": "error", "message": "Esta partida já começou. Aguarde a próxima rodada!"})
                await websocket.close(code=4009)
                return

            if client_id not in room.players and len(room.connected_players()) >= room.max_players:
                await websocket.send_json({"type": "error", "message": f"Sala lotada (máximo de {room.max_players} jogadores)."})
                await websocket.close(code=4008)
                return

            existing = room.players.get(client_id)
            if existing is not None:
                existing.websocket = websocket
                existing.nickname = nickname
                existing.club = club
                existing.connected = True
                player = existing
            else:
                player = GroupPlayer(
                    client_id=client_id,
                    nickname=nickname,
                    club=club,
                    websocket=websocket,
                )
                room.players[client_id] = player

            room.touch()
            room.ensure_host()

        await self._broadcast_lobby_update(room)

        try:
            while player.connected:
                msg = await websocket.receive_json()
                if not isinstance(msg, dict):
                    continue
                msg_type = msg.get("type")
                room.touch()

                if msg_type == "update_club":
                    try:
                        new_club_id = int(msg.get("club_id", 0))
                    except (TypeError, ValueError):
                        continue
                    new_club = await database.fetch_club_by_id(new_club_id)
                    if new_club is not None:
                        player.club = new_club
                        await self._broadcast_lobby_update(room)

                elif msg_type == "start_group_match":
                    async with self._lock:
                        if player.client_id != room.host_client_id:
                            await self._send_json(player, {"type": "error", "message": "Apenas o Host pode apitar o início."})
                            continue
                        if room.status == "playing":
                            continue
                        if len(room.connected_players()) < GROUP_MIN_PLAYERS_TO_START:
                            await self._send_json(
                                player,
                                {"type": "error", "message": "Precisa de pelo menos 2 jogadores conectados para começar."},
                            )
                            continue
                        # Limpa jogadores desconectados e zera placares
                        room.players = {
                            cid: p for cid, p in room.players.items() if p.connected
                        }
                        for p in room.players.values():
                            p.score = 0
                            p.correct_count = 0
                            p.last_rank = None
                            p.last_round_points = 0
                            p.last_round_correct = False
                        room.status = "playing"
                        room.game_task = asyncio.create_task(self._run_group_match(room))

                elif msg_type == "restart_group_match":
                    async with self._lock:
                        if player.client_id != room.host_client_id:
                            await self._send_json(player, {"type": "error", "message": "Apenas o Host pode iniciar nova partida."})
                            continue
                        if room.status == "playing":
                            continue
                        if len(room.connected_players()) < GROUP_MIN_PLAYERS_TO_START:
                            await self._send_json(
                                player,
                                {"type": "error", "message": "Precisa de pelo menos 2 jogadores na sala para reiniciar."},
                            )
                            continue
                        room.players = {
                            cid: p for cid, p in room.players.items() if p.connected
                        }
                        for p in room.players.values():
                            p.score = 0
                            p.correct_count = 0
                            p.last_rank = None
                            p.last_round_points = 0
                            p.last_round_correct = False
                        room.status = "playing"
                        room.game_task = asyncio.create_task(self._run_group_match(room))

                elif msg_type == "submit_answer":
                    try:
                        round_num = int(msg.get("round", 0))
                        selected_idx = int(msg.get("selected_index", -1))
                        tab_hidden = bool(msg.get("tab_hidden", False))
                    except (TypeError, ValueError):
                        continue
                    await self._register_group_answer(
                        room,
                        player,
                        round_number=round_num,
                        selected_index=selected_idx,
                        tab_hidden=tab_hidden,
                    )

        except WebSocketDisconnect:
            pass
        except Exception as exc:
            logger.exception("Erro no WebSocket /ws/group/%s: %s", room.code, exc)
        finally:
            async with self._lock:
                player.connected = False
                if room.status != "playing":
                    room.players.pop(player.client_id, None)
                room.ensure_host()
                room.touch()

                # Se desconectou durante rodada ativa, checa se todos os restantes já responderam
                if room.status == "playing" and room.accepting_answers and room.all_answered_event is not None:
                    connected_ids = {p.client_id for p in room.connected_players()}
                    answered_connected = sum(1 for cid in room.submissions if cid in connected_ids)
                    if len(connected_ids) > 0 and answered_connected >= len(connected_ids):
                        room.all_answered_event.set()

            await self._broadcast_lobby_update(room)
