"""Motor da partida 1v1 do Super Torcedor."""

from __future__ import annotations

import asyncio
import logging
import random
import time
from dataclasses import dataclass, field
from typing import Any, Literal, Optional
from uuid import uuid4

from fastapi import WebSocket

from app import database
from app.models import ClubOut, QuestionRecord

logger = logging.getLogger(__name__)

# Constantes de tempo e pontuação (100% controladas pelo servidor)
READ_PHASE_MS = 2000
ANSWER_PHASE_MS = 8000
REVEAL_PHASE_MS = 2000

BASE_POINTS = 500
MAX_SPEED_BONUS = 500
TITLE_GOAL_ROUND = 7
TITLE_GOAL_MULTIPLIER = 2
REGULAR_ROUNDS = 7
MAX_PENALTY_ROUNDS = 5

# Calibração do Bot por dificuldade: (chance_de_acerto, tempo_min_ms, tempo_max_ms)
BOT_PROFILE: dict[str, tuple[float, int, int]] = {
    "easy": (0.80, 1800, 4800),
    "medium": (0.60, 2400, 6100),
    "hard": (0.40, 3100, 7200),
    "penalty": (0.50, 2600, 6500),
}

BOT_NAMES = [
    "Camisa10_PA",
    "MestreDaCuruzu",
    "ReiDoBaenão",
    "TáticoBR",
    "GoleiroLinha",
    "ArtilheiroRaiz",
    "FeraDoApito",
    "BolaNaRede99",
]


@dataclass
class PlayerSlot:
    slot_id: str
    name: str
    club: ClubOut
    client_id: Optional[str] = None
    websocket: Optional[WebSocket] = None
    is_bot: bool = False
    connected: bool = True
    score: int = 0
    penalty_goals: int = 0

    def public_dict(self) -> dict[str, Any]:
        return {
            "id": self.slot_id,
            "name": self.name,
            "is_bot": self.is_bot,
            "club": self.club.model_dump(),
        }


@dataclass
class PreparedQuestion:
    question_id: int
    difficulty: str
    category: str
    prompt: str
    shuffled_options: list[str]
    correct_index: int
    explanation: Optional[str]


@dataclass
class RoundSubmission:
    selected_index: int
    tab_hidden: bool
    submitted_at: float  # time.monotonic()


@dataclass
class GameSession:
    player1: PlayerSlot
    player2: PlayerSlot
    mode: Literal["random", "private", "bot_fallback"] = "random"
    room_code: Optional[str] = None
    session_id: str = field(default_factory=lambda: str(uuid4()))

    # Estado interno da rodada atual
    _current_round: int = 0
    _accepting_answers: bool = False
    _answer_phase_start: float = 0.0
    _answer_phase_deadline: float = 0.0
    _submissions: dict[str, RoundSubmission] = field(default_factory=dict)
    _both_answered_event: Optional[asyncio.Event] = None

    def _is_bot_match(self) -> bool:
        return self.player1.is_bot or self.player2.is_bot

    @staticmethod
    def calculate_points(
        *,
        is_correct: bool,
        remaining_ms: float,
        multiplier: int,
        tab_hidden: bool,
    ) -> int:
        """Fórmula oficial: 500 + (tempo_restante_ms / 8000) * 500 (x2 na 7ª rodada)."""
        if not is_correct:
            return 0
        clamped_remaining = max(0.0, min(float(ANSWER_PHASE_MS), remaining_ms))
        speed_bonus = 0.0 if tab_hidden else (clamped_remaining / float(ANSWER_PHASE_MS)) * MAX_SPEED_BONUS
        return int(round((BASE_POINTS + speed_bonus) * multiplier))

    @staticmethod
    def prepare_question(record: QuestionRecord) -> PreparedQuestion:
        """Embaralha as 4 alternativas no servidor e remapeia o correct_index."""
        indexed = list(enumerate(record.options))
        random.shuffle(indexed)
        shuffled_options = [text for _, text in indexed]
        new_correct_index = next(
            new_idx for new_idx, (orig_idx, _) in enumerate(indexed) if orig_idx == record.correct_index
        )
        return PreparedQuestion(
            question_id=record.id,
            difficulty=record.difficulty,
            category=record.category,
            prompt=record.prompt,
            shuffled_options=shuffled_options,
            correct_index=new_correct_index,
            explanation=record.explanation,
        )

    async def _send_json(self, player: PlayerSlot, payload: dict[str, Any]) -> None:
        if player.is_bot or player.websocket is None or not player.connected:
            return
        try:
            await player.websocket.send_json(payload)
        except Exception:
            player.connected = False
            logger.info("Falha ao enviar mensagem WS para %s; desconectado.", player.name)

    async def _broadcast(self, payload: dict[str, Any]) -> None:
        await asyncio.gather(
            self._send_json(self.player1, payload),
            self._send_json(self.player2, payload),
        )

    def _opponent_of(self, player: PlayerSlot) -> PlayerSlot:
        return self.player2 if player.slot_id == self.player1.slot_id else self.player1

    async def _register_submission(
        self,
        player: PlayerSlot,
        *,
        round_number: int,
        selected_index: int,
        tab_hidden: bool,
    ) -> None:
        if not self._accepting_answers or round_number != self._current_round:
            return
        if player.slot_id in self._submissions:
            return
        if selected_index not in (0, 1, 2, 3):
            return

        now = time.monotonic()
        if now > self._answer_phase_deadline:
            return

        self._submissions[player.slot_id] = RoundSubmission(
            selected_index=selected_index,
            tab_hidden=bool(tab_hidden),
            submitted_at=now,
        )

        elapsed_ms = int(round(max(0.0, (now - self._answer_phase_start) * 1000.0)))
        opponent = self._opponent_of(player)
        await self._send_json(
            opponent,
            {
                "type": "opponent_answered",
                "round": round_number,
                "response_time_ms": min(ANSWER_PHASE_MS, elapsed_ms),
            },
        )

        if len(self._submissions) >= 2 and self._both_answered_event is not None:
            self._both_answered_event.set()

    async def _listen_player(self, player: PlayerSlot) -> None:
        if player.is_bot or player.websocket is None:
            return
        try:
            while player.connected:
                data = await player.websocket.receive_json()
                if not isinstance(data, dict):
                    continue
                if data.get("type") == "submit_answer":
                    try:
                        round_num = int(data.get("round", 0))
                        selected_idx = int(data.get("selected_index", -1))
                        tab_hidden = bool(data.get("tab_hidden", False))
                    except (TypeError, ValueError):
                        continue
                    await self._register_submission(
                        player,
                        round_number=round_num,
                        selected_index=selected_idx,
                        tab_hidden=tab_hidden,
                    )
        except Exception:
            player.connected = False

    async def _schedule_bot_answer(
        self,
        bot: PlayerSlot,
        round_number: int,
        prepared: PreparedQuestion,
        is_penalty: bool,
    ) -> None:
        profile_key = "penalty" if is_penalty else prepared.difficulty
        accuracy, min_ms, max_ms = BOT_PROFILE.get(profile_key, (0.55, 2500, 6200))
        delay_ms = random.randint(min_ms, max_ms)

        try:
            await asyncio.sleep(delay_ms / 1000.0)
        except asyncio.CancelledError:
            return

        if random.random() < accuracy:
            chosen = prepared.correct_index
        else:
            wrong_options = [i for i in range(4) if i != prepared.correct_index]
            chosen = random.choice(wrong_options)

        await self._register_submission(
            bot,
            round_number=round_number,
            selected_index=chosen,
            tab_hidden=False,
        )

    def _build_question_sequence(
        self, pool: dict[str, list[QuestionRecord]]
    ) -> tuple[list[QuestionRecord], list[QuestionRecord]]:
        """Seleciona 2 fáceis, 2 médias, 2 difíceis e 1 Gol do Título + reserva para pênaltis."""
        used_ids: set[int] = set()

        def pick(difficulty: str, count: int) -> list[QuestionRecord]:
            picked: list[QuestionRecord] = []
            candidates = [q for q in pool.get(difficulty, []) if q.id not in used_ids]
            random.shuffle(candidates)
            for q in candidates[:count]:
                picked.append(q)
                used_ids.add(q.id)
            return picked

        easy = pick("easy", 2)
        medium = pick("medium", 2)
        hard = pick("hard", 3)  # 2 difíceis + 1 Gol do Título (rodada 7)

        regular = easy + medium + hard
        all_remaining = [
            q
            for group in pool.values()
            for q in group
            if q.id not in used_ids
        ]
        random.shuffle(all_remaining)

        while len(regular) < REGULAR_ROUNDS and all_remaining:
            extra = all_remaining.pop()
            regular.append(extra)
            used_ids.add(extra.id)

        penalty_pool = all_remaining[:MAX_PENALTY_ROUNDS]
        return regular, penalty_pool

    async def _run_single_round(
        self,
        *,
        round_number: int,
        question: QuestionRecord,
        multiplier: int,
        is_title_goal: bool,
        is_penalty: bool,
    ) -> tuple[bool, bool]:
        """Executa uma rodada completa (2s leitura -> 8s resposta -> 2s revelação).

        Retorna (player1_acertou, player2_acertou).
        """
        prepared = self.prepare_question(question)
        self._current_round = round_number
        self._submissions = {}
        self._both_answered_event = asyncio.Event()
        self._accepting_answers = False

        # Fase 1: Leitura (NUNCA enviar correct_index!)
        await self._broadcast(
            {
                "type": "round_start",
                "round": round_number,
                "total_regular_rounds": REGULAR_ROUNDS,
                "difficulty": prepared.difficulty,
                "category": prepared.category,
                "prompt": prepared.prompt,
                "options": prepared.shuffled_options,
                "read_phase_ms": READ_PHASE_MS,
                "answer_phase_ms": ANSWER_PHASE_MS,
                "reveal_phase_ms": REVEAL_PHASE_MS,
                "multiplier": multiplier,
                "is_title_goal": is_title_goal,
                "is_penalty": is_penalty,
                "server_time_ms": int(time.time() * 1000),
            }
        )

        await asyncio.sleep(READ_PHASE_MS / 1000.0)

        # Fase 2: Resposta (8s)
        self._answer_phase_start = time.monotonic()
        self._answer_phase_deadline = self._answer_phase_start + (ANSWER_PHASE_MS / 1000.0)
        self._accepting_answers = True

        bot_tasks: list[asyncio.Task[None]] = []
        for player in (self.player1, self.player2):
            if player.is_bot:
                bot_tasks.append(
                    asyncio.create_task(
                        self._schedule_bot_answer(player, round_number, prepared, is_penalty)
                    )
                )

        try:
            await asyncio.wait_for(
                self._both_answered_event.wait(),
                timeout=ANSWER_PHASE_MS / 1000.0,
            )
        except asyncio.TimeoutError:
            pass
        finally:
            self._accepting_answers = False
            for task in bot_tasks:
                task.cancel()
            if bot_tasks:
                await asyncio.gather(*bot_tasks, return_exceptions=True)

        # Calcula pontuação 100% pelo relógio do servidor
        outcomes: dict[str, dict[str, Any]] = {}
        for player in (self.player1, self.player2):
            sub = self._submissions.get(player.slot_id)
            if sub is None:
                is_correct = False
                points_earned = 0
                selected_index: Optional[int] = None
                response_time_ms: Optional[int] = None
                tab_hidden = False
            else:
                selected_index = sub.selected_index
                tab_hidden = sub.tab_hidden
                is_correct = selected_index == prepared.correct_index
                remaining_ms = max(0.0, (self._answer_phase_deadline - sub.submitted_at) * 1000.0)
                response_time_ms = int(
                    round(max(0.0, min(float(ANSWER_PHASE_MS), (sub.submitted_at - self._answer_phase_start) * 1000.0)))
                )
                points_earned = self.calculate_points(
                    is_correct=is_correct,
                    remaining_ms=remaining_ms,
                    multiplier=multiplier,
                    tab_hidden=tab_hidden,
                )

            if is_penalty:
                if is_correct:
                    player.penalty_goals += 1
            else:
                player.score += points_earned

            outcomes[player.slot_id] = {
                "selected_index": selected_index,
                "is_correct": is_correct,
                "points_earned": 0 if is_penalty else points_earned,
                "response_time_ms": response_time_ms,
                "tab_hidden": tab_hidden,
                "total_score": player.score,
                "penalty_goals": player.penalty_goals,
            }

        # Fase 3: Revelação (2s)
        for player in (self.player1, self.player2):
            opponent = self._opponent_of(player)
            await self._send_json(
                player,
                {
                    "type": "round_result",
                    "round": round_number,
                    "correct_index": prepared.correct_index,
                    "explanation": prepared.explanation,
                    "is_title_goal": is_title_goal,
                    "is_penalty": is_penalty,
                    "multiplier": multiplier,
                    "you": outcomes[player.slot_id],
                    "opponent": outcomes[opponent.slot_id],
                },
            )

        await asyncio.sleep(REVEAL_PHASE_MS / 1000.0)
        return (
            bool(outcomes[self.player1.slot_id]["is_correct"]),
            bool(outcomes[self.player2.slot_id]["is_correct"]),
        )

    async def run(self) -> None:
        """Executa a partida inteira do match_found até persistência e match_end."""
        listeners = [
            asyncio.create_task(self._listen_player(self.player1)),
            asyncio.create_task(self._listen_player(self.player2)),
        ]

        try:
            # Notifica os dois jogadores que a partida foi encontrada
            for player in (self.player1, self.player2):
                opponent = self._opponent_of(player)
                await self._send_json(
                    player,
                    {
                        "type": "match_found",
                        "match_session_id": self.session_id,
                        "mode": self.mode,
                        "room_code": self.room_code,
                        "total_regular_rounds": REGULAR_ROUNDS,
                        "is_bot_match": self._is_bot_match(),
                        "you": player.public_dict(),
                        "opponent": opponent.public_dict(),
                    },
                )

            questions_pool = await database.fetch_questions_pool()
            regular_questions, penalty_questions = self._build_question_sequence(questions_pool)

            if len(regular_questions) < REGULAR_ROUNDS:
                raise RuntimeError(
                    f"Banco possui apenas {len(regular_questions)} perguntas; mínimo necessário: {REGULAR_ROUNDS}."
                )

            # Breve respiro antes da rodada 1
            await asyncio.sleep(1.0)

            total_rounds_played = 0
            for idx, question in enumerate(regular_questions, start=1):
                is_title_goal = idx == TITLE_GOAL_ROUND
                multiplier = TITLE_GOAL_MULTIPLIER if is_title_goal else 1
                await self._run_single_round(
                    round_number=idx,
                    question=question,
                    multiplier=multiplier,
                    is_title_goal=is_title_goal,
                    is_penalty=False,
                )
                total_rounds_played = idx

            # Desempate em morte súbita (Pênaltis)
            went_to_penalties = False
            winner_side: Literal["player1", "player2", "draw"]

            if self.player1.score > self.player2.score:
                winner_side = "player1"
            elif self.player2.score > self.player1.score:
                winner_side = "player2"
            else:
                went_to_penalties = True
                winner_side = "draw"
                for p_idx, p_question in enumerate(penalty_questions, start=1):
                    total_rounds_played = REGULAR_ROUNDS + p_idx
                    p1_hit, p2_hit = await self._run_single_round(
                        round_number=total_rounds_played,
                        question=p_question,
                        multiplier=1,
                        is_title_goal=False,
                        is_penalty=True,
                    )
                    if p1_hit and not p2_hit:
                        winner_side = "player1"
                        break
                    if p2_hit and not p1_hit:
                        winner_side = "player2"
                        break

            winner_club_id: Optional[int] = None
            if winner_side == "player1":
                winner_club_id = self.player1.club.id
            elif winner_side == "player2":
                winner_club_id = self.player2.club.id

            rivalry_match = (not self._is_bot_match()) and database.is_rivalry(
                self.player1.club.slug,
                self.player2.club.slug,
            )

            # Salva partida e atualiza ranking diário com blindagem contra farming de bot
            saved_match_id: Optional[str] = None
            p1_ranking_pts = 0
            p2_ranking_pts = 0
            try:
                match_uuid, p1_ranking_pts, p2_ranking_pts = await database.save_match_result(
                    mode=self.mode,
                    room_code=self.room_code,
                    player1_club_id=self.player1.club.id,
                    player2_club_id=self.player2.club.id,
                    player1_name=self.player1.name,
                    player2_name=self.player2.name,
                    player1_client_id=self.player1.client_id,
                    player2_client_id=self.player2.client_id,
                    player1_score=self.player1.score,
                    player2_score=self.player2.score,
                    winner_side=winner_side,
                    winner_club_id=winner_club_id,
                    is_bot_match=self._is_bot_match(),
                    went_to_penalties=went_to_penalties,
                    total_rounds=total_rounds_played,
                    is_rivalry_match=rivalry_match,
                )
                saved_match_id = str(match_uuid)
            except Exception as exc:
                logger.exception("Erro ao persistir partida %s: %s", self.session_id, exc)

            # Envia match_end para ambos os jogadores
            for player in (self.player1, self.player2):
                opponent = self._opponent_of(player)
                is_p1 = player.slot_id == self.player1.slot_id
                ranking_points_awarded = p1_ranking_pts if is_p1 else p2_ranking_pts
                if winner_side == "draw":
                    result_label = "draw"
                elif (winner_side == "player1" and is_p1) or (winner_side == "player2" and not is_p1):
                    result_label = "win"
                else:
                    result_label = "loss"

                await self._send_json(
                    player,
                    {
                        "type": "match_end",
                        "match_id": saved_match_id,
                        "result": result_label,
                        "winner_side": winner_side,
                        "winner_club_id": winner_club_id,
                        "ranking_points_awarded": ranking_points_awarded,
                        "is_rivalry": rivalry_match,
                        "went_to_penalties": went_to_penalties,
                        "total_rounds": total_rounds_played,
                        "is_bot_match": self._is_bot_match(),
                        "you": {
                            **player.public_dict(),
                            "score": player.score,
                            "penalty_goals": player.penalty_goals,
                        },
                        "opponent": {
                            **opponent.public_dict(),
                            "score": opponent.score,
                            "penalty_goals": opponent.penalty_goals,
                        },
                    },
                )
        finally:
            for task in listeners:
                task.cancel()
            await asyncio.gather(*listeners, return_exceptions=True)
