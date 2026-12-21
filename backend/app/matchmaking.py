"""Matchmaking em memória (fila 1v1 aleatória, salas privadas e fallback para Bot)."""

from __future__ import annotations

import asyncio
import logging
import os
import random
import string
import time
from dataclasses import dataclass, field
from typing import Optional
from uuid import uuid4

from fastapi import WebSocket

from app import database
from app.game_engine import BOT_NAMES, GameSession, PlayerSlot
from app.models import ClubOut

logger = logging.getLogger(__name__)

BOT_TIMEOUT_SECONDS = float(os.getenv("MATCHMAKING_BOT_TIMEOUT_SECONDS", "5"))
ROOM_TTL_SECONDS = 300
ROOM_CODE_LENGTH = 4
RIVAL_SLUGS = {
    "paysandu": "remo",
    "remo": "paysandu",
    "flamengo": "botafogo",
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
    matched: asyncio.Event = field(default_factory=asyncio.Event)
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

    def _cleanup_expired_rooms(self) -> None:
        now = time.monotonic()
        expired = [
            code
            for code, room in self._rooms.items()
            if (not room.in_match and room.host is None and now - room.created_at > ROOM_TTL_SECONDS)
        ]
        for code in expired:
            self._rooms.pop(code, None)

    def _generate_code(self) -> str:
        # Alfabeto sem caracteres ambíguos (sem I, O)
        alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ"
        for _ in range(100):
            code = "".join(random.choices(alphabet, k=ROOM_CODE_LENGTH))
            if code not in self._rooms:
                return code
        return "".join(random.choices(string.ascii_uppercase, k=ROOM_CODE_LENGTH))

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

    async def _start_session(
        self,
        player1: PlayerSlot,
        player2: PlayerSlot,
        *,
        mode: str,
        room_code: Optional[str] = None,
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
        return asyncio.create_task(session.run())

    async def enqueue_random(self, websocket: WebSocket, player_slot: PlayerSlot) -> None:
        """Insere um jogador na fila aleatória ou pareia imediatamente com quem espera."""
        entry = WaitingPlayer(slot=player_slot)
        partner: Optional[WaitingPlayer] = None
        session_task: Optional[asyncio.Task[None]] = None

        async with self._lock:
            # Remove entradas desconectadas
            self._queue = [
                item
                for item in self._queue
                if item.slot.websocket is not None and self._is_ws_open(item.slot.websocket)
            ]
            if self._queue:
                partner = self._queue.pop(0)
                session_task = await self._start_session(partner.slot, entry.slot, mode="random")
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

        # Aguarda outro humano por até 5s; caso contrário, cai para o Bot calibrado
        try:
            await asyncio.wait_for(entry.matched.wait(), timeout=BOT_TIMEOUT_SECONDS)
            if entry.session_task is not None:
                await entry.session_task
            return
        except asyncio.TimeoutError:
            pass

        # Fallback automático para Bot
        async with self._lock:
            if entry in self._queue:
                self._queue.remove(entry)
            if entry.matched.is_set():
                # Pareado no último instante
                if entry.session_task is not None:
                    task_to_wait = entry.session_task
                else:
                    return
                should_spawn_bot = False
            else:
                should_spawn_bot = True
                task_to_wait = None

        if not should_spawn_bot:
            if task_to_wait is not None:
                await task_to_wait
            return

        if not self._is_ws_open(websocket):
            return

        bot_slot = await self._build_bot_slot(entry.slot.club)
        logger.info("Fallback para Bot após %.1fs: %s vs %s", BOT_TIMEOUT_SECONDS, entry.slot.name, bot_slot.name)
        session_task = await self._start_session(entry.slot, bot_slot, mode="bot_fallback")
        await session_task

    async def remove_from_queue(self, slot_id: str) -> None:
        async with self._lock:
            self._queue = [item for item in self._queue if item.slot.slot_id != slot_id]

    async def join_private_room(self, code: str, websocket: WebSocket, player_slot: PlayerSlot) -> None:
        """Entra em uma sala privada de 4 letras; se ninguém entrar em 5s, inicia contra Bot."""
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

            if room.host is not None and room.host.slot.websocket is not None and self._is_ws_open(room.host.slot.websocket):
                partner = room.host
                room.host = None
                room.in_match = True
                session_task = await self._start_session(
                    partner.slot,
                    entry.slot,
                    mode="private",
                    room_code=normalized,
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

        # Aguarda convidado por até 5s; depois inicia com Bot
        await websocket.send_json(
            {
                "type": "room_waiting",
                "room_code": normalized,
                "bot_fallback_seconds": BOT_TIMEOUT_SECONDS,
            }
        )

        try:
            await asyncio.wait_for(entry.matched.wait(), timeout=BOT_TIMEOUT_SECONDS)
            if entry.session_task is not None:
                await entry.session_task
            return
        except asyncio.TimeoutError:
            pass

        async with self._lock:
            room = self._rooms.get(normalized)
            if entry.matched.is_set():
                task_to_wait = entry.session_task
                should_spawn_bot = False
            else:
                if room is not None and room.host is entry:
                    room.host = None
                    room.in_match = True
                should_spawn_bot = True
                task_to_wait = None

        if not should_spawn_bot:
            if task_to_wait is not None:
                await task_to_wait
            return

        if not self._is_ws_open(websocket):
            async with self._lock:
                self._rooms.pop(normalized, None)
            return

        bot_slot = await self._build_bot_slot(entry.slot.club)
        logger.info("Sala privada %s fallback para Bot: %s vs %s", normalized, entry.slot.name, bot_slot.name)
        session_task = await self._start_session(
            entry.slot,
            bot_slot,
            mode="bot_fallback",
            room_code=normalized,
        )
        try:
            await session_task
        finally:
            async with self._lock:
                self._rooms.pop(normalized, None)
