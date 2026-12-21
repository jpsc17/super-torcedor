"""Conexão assíncrona com PostgreSQL via asyncpg e consultas do domínio."""

from __future__ import annotations

import json
import os
import random
from datetime import date
from pathlib import Path
from typing import Any, Optional
from uuid import UUID

import asyncpg
from dotenv import load_dotenv

from app.models import (
    ClubOut,
    DailyAnswerIn,
    DailySubmissionSummary,
    DailySubmitResponse,
    QuestionRecord,
    RankingEntryOut,
)

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DAILY_EPOCH = date(2026, 12, 21)
BOT_DAILY_POINT_CAP = 5
DAILY_ANSWER_PHASE_MS = 8000
DAILY_BASE_POINTS = 500
DAILY_MAX_SPEED_BONUS = 500

RIVAL_SLUGS: dict[str, str] = {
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


def is_rivalry(slug1: str, slug2: str) -> bool:
    """Retorna True se os dois clubes formam um clássico direto."""
    return RIVAL_SLUGS.get(slug1) == slug2 or RIVAL_SLUGS.get(slug2) == slug1


def get_daily_edition(target_date: date) -> int:
    return max(1, (target_date - DAILY_EPOCH).days + 1)


_pool: Optional[asyncpg.Pool] = None


def get_database_url() -> str:
    url = os.getenv("DATABASE_URL")
    if not url:
        raise RuntimeError(
            "Variável de ambiente DATABASE_URL não definida. "
            "Crie backend/.env com base em backend/.env.example."
        )
    return url


async def init_pool() -> asyncpg.Pool:
    global _pool
    if _pool is None:
        _pool = await asyncpg.create_pool(
            dsn=get_database_url(),
            min_size=2,
            max_size=10,
            command_timeout=15,
        )
    return _pool


async def close_pool() -> None:
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None


def get_pool() -> asyncpg.Pool:
    if _pool is None:
        raise RuntimeError("Pool de conexões com o PostgreSQL não inicializado.")
    return _pool


async def fetch_clubs() -> list[ClubOut]:
    pool = get_pool()
    rows = await pool.fetch(
        """
        SELECT id, name, short_name, slug, country, primary_color, secondary_color, badge_url
        FROM clubs
        ORDER BY name ASC;
        """
    )
    return [ClubOut(**dict(row)) for row in rows]


async def fetch_club_by_id(club_id: int) -> Optional[ClubOut]:
    pool = get_pool()
    row = await pool.fetchrow(
        """
        SELECT id, name, short_name, slug, country, primary_color, secondary_color, badge_url
        FROM clubs
        WHERE id = $1;
        """,
        club_id,
    )
    return ClubOut(**dict(row)) if row else None


async def fetch_daily_ranking(
    limit: int = 10,
    target_date: Optional[date] = None,
    sort_by: str = "points",
    min_matches: int = 0,
) -> list[RankingEntryOut]:
    pool = get_pool()
    stat_date = target_date or date.today()

    if sort_by == "efficiency":
        effective_min = max(min_matches, 3)
        rows = await pool.fetch(
            """
            SELECT
                ROW_NUMBER() OVER (
                    ORDER BY
                        CASE WHEN s.matches_played > 0 THEN (s.wins::numeric / s.matches_played::numeric) ELSE 0 END DESC,
                        CASE WHEN s.matches_played > 0 THEN (s.points::numeric / s.matches_played::numeric) ELSE 0 END DESC,
                        s.points DESC,
                        c.name ASC
                )::int AS position,
                c.id AS club_id,
                c.name AS club_name,
                c.short_name,
                c.slug,
                c.primary_color,
                c.secondary_color,
                c.badge_url,
                s.points,
                s.wins,
                s.draws,
                s.losses,
                s.matches_played,
                CASE
                    WHEN s.matches_played > 0 THEN ROUND((s.wins::numeric / s.matches_played::numeric) * 100.0, 1)::float
                    ELSE 0.0
                END AS win_rate,
                CASE
                    WHEN s.matches_played > 0 THEN ROUND((s.points::numeric / s.matches_played::numeric), 2)::float
                    ELSE 0.0
                END AS avg_points,
                s.stat_date
            FROM club_daily_stats s
            INNER JOIN clubs c ON c.id = s.club_id
            WHERE s.stat_date = $1 AND s.matches_played >= $3
            ORDER BY win_rate DESC, avg_points DESC, s.points DESC, c.name ASC
            LIMIT $2;
            """,
            stat_date,
            limit,
            effective_min,
        )
    else:
        rows = await pool.fetch(
            """
            SELECT
                ROW_NUMBER() OVER (
                    ORDER BY s.points DESC, s.wins DESC, s.matches_played DESC, c.name ASC
                )::int AS position,
                c.id AS club_id,
                c.name AS club_name,
                c.short_name,
                c.slug,
                c.primary_color,
                c.secondary_color,
                c.badge_url,
                s.points,
                s.wins,
                s.draws,
                s.losses,
                s.matches_played,
                CASE
                    WHEN s.matches_played > 0 THEN ROUND((s.wins::numeric / s.matches_played::numeric) * 100.0, 1)::float
                    ELSE 0.0
                END AS win_rate,
                CASE
                    WHEN s.matches_played > 0 THEN ROUND((s.points::numeric / s.matches_played::numeric), 2)::float
                    ELSE 0.0
                END AS avg_points,
                s.stat_date
            FROM club_daily_stats s
            INNER JOIN clubs c ON c.id = s.club_id
            WHERE s.stat_date = $1
            ORDER BY s.points DESC, s.wins DESC, s.matches_played DESC, c.name ASC
            LIMIT $2;
            """,
            stat_date,
            limit,
        )

    return [RankingEntryOut(**dict(row)) for row in rows]


def _parse_options(raw_options: Any) -> list[str]:
    if isinstance(raw_options, str):
        parsed = json.loads(raw_options)
    else:
        parsed = list(raw_options)
    return [str(opt) for opt in parsed]


async def fetch_questions_pool() -> dict[str, list[QuestionRecord]]:
    """Busca todas as perguntas agrupadas por dificuldade."""
    pool = get_pool()
    rows = await pool.fetch(
        """
        SELECT id, difficulty, category, prompt, options, correct_index, explanation
        FROM questions
        ORDER BY RANDOM();
        """
    )
    grouped: dict[str, list[QuestionRecord]] = {"easy": [], "medium": [], "hard": []}
    for row in rows:
        record = QuestionRecord(
            id=row["id"],
            difficulty=row["difficulty"],
            category=row["category"],
            prompt=row["prompt"],
            options=_parse_options(row["options"]),
            correct_index=int(row["correct_index"]),
            explanation=row["explanation"],
        )
        grouped.setdefault(record.difficulty, []).append(record)
    return grouped


async def get_daily_prepared_questions(target_date: date) -> list[dict[str, Any]]:
    """Seleciona deterministicamente 5 perguntas fixas (2 fáceis, 2 médias, 1 difícil) para a data."""
    pool = get_pool()
    rows = await pool.fetch(
        """
        SELECT id, difficulty, category, prompt, options, correct_index, explanation
        FROM questions
        ORDER BY id ASC;
        """
    )

    grouped: dict[str, list[QuestionRecord]] = {"easy": [], "medium": [], "hard": []}
    for row in rows:
        record = QuestionRecord(
            id=row["id"],
            difficulty=row["difficulty"],
            category=row["category"],
            prompt=row["prompt"],
            options=_parse_options(row["options"]),
            correct_index=int(row["correct_index"]),
            explanation=row["explanation"],
        )
        grouped.setdefault(record.difficulty, []).append(record)

    rng = random.Random(f"super-torcedor-daily-{target_date.isoformat()}")

    def pick(difficulty: str, count: int) -> list[QuestionRecord]:
        items = list(grouped.get(difficulty, []))
        rng.shuffle(items)
        return items[:count]

    selected = pick("easy", 2) + pick("medium", 2) + pick("hard", 1)

    prepared: list[dict[str, Any]] = []
    for idx, q in enumerate(selected, start=1):
        indexed = list(enumerate(q.options))
        rng.shuffle(indexed)
        shuffled_options = [text for _, text in indexed]
        new_correct_index = next(
            new_i for new_i, (orig_i, _) in enumerate(indexed) if orig_i == q.correct_index
        )
        prepared.append(
            {
                "index": idx,
                "id": q.id,
                "difficulty": q.difficulty,
                "category": q.category,
                "prompt": q.prompt,
                "options": shuffled_options,
                "correct_index": new_correct_index,
                "explanation": q.explanation,
            }
        )
    return prepared


async def fetch_daily_submission(
    target_date: date,
    client_id: str,
) -> Optional[DailySubmissionSummary]:
    pool = get_pool()
    row = await pool.fetchrow(
        """
        SELECT club_id, correct_count, total_score, ranking_points_awarded, results
        FROM daily_submissions
        WHERE challenge_date = $1 AND client_id = $2;
        """,
        target_date,
        client_id,
    )
    if not row:
        return None
    raw_results = row["results"]
    parsed_results = json.loads(raw_results) if isinstance(raw_results, str) else list(raw_results)
    return DailySubmissionSummary(
        club_id=int(row["club_id"]),
        correct_count=int(row["correct_count"]),
        total_score=int(row["total_score"]),
        ranking_points_awarded=int(row["ranking_points_awarded"]),
        results=[bool(x) for x in parsed_results],
    )


async def submit_daily_challenge(
    *,
    target_date: date,
    client_id: str,
    club_id: int,
    answers: list[DailyAnswerIn],
) -> DailySubmitResponse:
    """Valida respostas do Desafio Diário, calcula pontos e premia +2 pts (1x por dia por client_id)."""
    prepared = await get_daily_prepared_questions(target_date)
    answers_by_qid = {a.question_id: a for a in answers}

    results: list[bool] = []
    correct_indices: list[int] = []
    total_score = 0

    for q in prepared:
        correct_idx = int(q["correct_index"])
        correct_indices.append(correct_idx)
        ans = answers_by_qid.get(int(q["id"]))
        if ans is None or ans.selected_index is None:
            results.append(False)
            continue

        is_correct = ans.selected_index == correct_idx
        results.append(is_correct)
        if is_correct:
            elapsed_ms = max(0, min(DAILY_ANSWER_PHASE_MS, int(ans.elapsed_ms)))
            remaining_ms = max(0, DAILY_ANSWER_PHASE_MS - elapsed_ms)
            speed_bonus = (
                0.0
                if ans.tab_hidden
                else (float(remaining_ms) / float(DAILY_ANSWER_PHASE_MS)) * DAILY_MAX_SPEED_BONUS
            )
            total_score += int(round(DAILY_BASE_POINTS + speed_bonus))

    correct_count = sum(1 for r in results if r)
    edition = get_daily_edition(target_date)
    potential_ranking_pts = 2 if correct_count >= 3 else 0

    pool = get_pool()
    async with pool.acquire() as conn:
        async with conn.transaction():
            existing = await conn.fetchrow(
                """
                SELECT ranking_points_awarded
                FROM daily_submissions
                WHERE challenge_date = $1 AND client_id = $2;
                """,
                target_date,
                client_id,
            )
            if existing is not None:
                return DailySubmitResponse(
                    date=target_date.isoformat(),
                    edition=edition,
                    results=results,
                    correct_indices=correct_indices,
                    correct_count=correct_count,
                    total_score=total_score,
                    ranking_points_awarded=0,
                    already_submitted=True,
                )

            await conn.execute(
                """
                INSERT INTO daily_submissions (
                    challenge_date, client_id, club_id, correct_count,
                    total_score, ranking_points_awarded, results
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb);
                """,
                target_date,
                client_id,
                club_id,
                correct_count,
                total_score,
                potential_ranking_pts,
                json.dumps(results),
            )

            if potential_ranking_pts > 0:
                await conn.execute(
                    """
                    INSERT INTO club_daily_stats (
                        stat_date, club_id, points, wins, draws, losses, matches_played, updated_at
                    )
                    VALUES ($1, $2, $3, 0, 0, 0, 0, NOW())
                    ON CONFLICT (stat_date, club_id) DO UPDATE SET
                        points = club_daily_stats.points + EXCLUDED.points,
                        updated_at = NOW();
                    """,
                    target_date,
                    club_id,
                    potential_ranking_pts,
                )

    return DailySubmitResponse(
        date=target_date.isoformat(),
        edition=edition,
        results=results,
        correct_indices=correct_indices,
        correct_count=correct_count,
        total_score=total_score,
        ranking_points_awarded=potential_ranking_pts,
        already_submitted=False,
    )


async def save_match_result(
    *,
    mode: str,
    room_code: Optional[str],
    player1_club_id: int,
    player2_club_id: int,
    player1_name: str,
    player2_name: str,
    player1_client_id: Optional[str] = None,
    player2_client_id: Optional[str] = None,
    player1_score: int,
    player2_score: int,
    winner_side: str,
    winner_club_id: Optional[int],
    is_bot_match: bool,
    went_to_penalties: bool,
    total_rounds: int,
    is_rivalry_match: bool = False,
) -> tuple[UUID, int, int]:
    """Salva a partida em matches e atualiza club_daily_stats com blindagem contra farming de bot."""
    pool = get_pool()
    async with pool.acquire() as conn:
        async with conn.transaction():
            match_id: UUID = await conn.fetchval(
                """
                INSERT INTO matches (
                    mode,
                    room_code,
                    player1_club_id,
                    player2_club_id,
                    player1_name,
                    player2_name,
                    player1_client_id,
                    player2_client_id,
                    player1_score,
                    player2_score,
                    winner_side,
                    winner_club_id,
                    is_bot_match,
                    went_to_penalties,
                    total_rounds,
                    finished_at
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW())
                RETURNING id;
                """,
                mode,
                room_code,
                player1_club_id,
                player2_club_id,
                player1_name,
                player2_name,
                player1_client_id,
                player2_client_id,
                player1_score,
                player2_score,
                winner_side,
                winner_club_id,
                is_bot_match,
                went_to_penalties,
                total_rounds,
            )

            p1_pts = 0
            p2_pts = 0

            if is_bot_match or mode == "bot_fallback":
                # Apenas o jogador humano (player1) pontua e contabiliza; teto de 5 pts/dia contra bot
                effective_client_id = (player1_client_id or "").strip() or f"anon-{player1_name}"
                if winner_side == "player1":
                    already_earned = await conn.fetchval(
                        """
                        SELECT points_earned
                        FROM bot_daily_points
                        WHERE stat_date = CURRENT_DATE AND client_id = $1;
                        """,
                        effective_client_id,
                    )
                    current_bot_pts = int(already_earned or 0)
                    if current_bot_pts < BOT_DAILY_POINT_CAP:
                        p1_pts = 1
                        await conn.execute(
                            """
                            INSERT INTO bot_daily_points (stat_date, client_id, points_earned, updated_at)
                            VALUES (CURRENT_DATE, $1, 1, NOW())
                            ON CONFLICT (stat_date, client_id) DO UPDATE SET
                                points_earned = bot_daily_points.points_earned + 1,
                                updated_at = NOW();
                            """,
                            effective_client_id,
                        )
                    p1_delta = (p1_pts, 1, 0, 0)
                elif winner_side == "draw":
                    p1_delta = (0, 0, 1, 0)
                else:
                    p1_delta = (0, 0, 0, 1)

                pts, wins, draws, losses = p1_delta
                await conn.execute(
                    """
                    INSERT INTO club_daily_stats (
                        stat_date, club_id, points, wins, draws, losses, matches_played, updated_at
                    )
                    VALUES (CURRENT_DATE, $1, $2, $3, $4, $5, 1, NOW())
                    ON CONFLICT (stat_date, club_id) DO UPDATE SET
                        points = club_daily_stats.points + EXCLUDED.points,
                        wins = club_daily_stats.wins + EXCLUDED.wins,
                        draws = club_daily_stats.draws + EXCLUDED.draws,
                        losses = club_daily_stats.losses + EXCLUDED.losses,
                        matches_played = club_daily_stats.matches_played + 1,
                        updated_at = NOW();
                    """,
                    player1_club_id,
                    pts,
                    wins,
                    draws,
                    losses,
                )
            else:
                # Humano vs Humano: vitória +3 (ou +5 se for clássico direto); empate +1
                win_pts = 5 if is_rivalry_match else 3
                if winner_side == "player1":
                    p1_pts, p2_pts = win_pts, 0
                    p1_delta = (p1_pts, 1, 0, 0)
                    p2_delta = (0, 0, 0, 1)
                elif winner_side == "player2":
                    p1_pts, p2_pts = 0, win_pts
                    p1_delta = (0, 0, 0, 1)
                    p2_delta = (p2_pts, 1, 0, 0)
                else:
                    p1_pts, p2_pts = 1, 1
                    p1_delta = (1, 0, 1, 0)
                    p2_delta = (1, 0, 1, 0)

                for club_id, (pts, wins, draws, losses) in (
                    (player1_club_id, p1_delta),
                    (player2_club_id, p2_delta),
                ):
                    await conn.execute(
                        """
                        INSERT INTO club_daily_stats (
                            stat_date, club_id, points, wins, draws, losses, matches_played, updated_at
                        )
                        VALUES (CURRENT_DATE, $1, $2, $3, $4, $5, 1, NOW())
                        ON CONFLICT (stat_date, club_id) DO UPDATE SET
                            points = club_daily_stats.points + EXCLUDED.points,
                            wins = club_daily_stats.wins + EXCLUDED.wins,
                            draws = club_daily_stats.draws + EXCLUDED.draws,
                            losses = club_daily_stats.losses + EXCLUDED.losses,
                            matches_played = club_daily_stats.matches_played + 1,
                            updated_at = NOW();
                        """,
                        club_id,
                        pts,
                        wins,
                        draws,
                        losses,
                    )

            return match_id, p1_pts, p2_pts


async def award_group_winner_points(club_id: int, points: int = 3) -> None:
    """Soma pontos ao clube do campeão de uma Sala da Galera (>= 4 jogadores únicos)."""
    pool = get_pool()
    await pool.execute(
        """
        INSERT INTO club_daily_stats (
            stat_date, club_id, points, wins, draws, losses, matches_played, updated_at
        )
        VALUES (CURRENT_DATE, $1, $2, 1, 0, 0, 1, NOW())
        ON CONFLICT (stat_date, club_id) DO UPDATE SET
            points = club_daily_stats.points + EXCLUDED.points,
            wins = club_daily_stats.wins + 1,
            matches_played = club_daily_stats.matches_played + 1,
            updated_at = NOW();
        """,
        club_id,
        points,
    )


async def fetch_admin_metrics() -> dict[str, Any]:
    """Coleta métricas de hoje e acumuladas do PostgreSQL para o painel /admin."""
    pool = get_pool()

    async def _period(today_only: bool) -> dict[str, Any]:
        match_filter = "WHERE created_at::date = CURRENT_DATE" if today_only else ""
        daily_filter = "WHERE challenge_date = CURRENT_DATE" if today_only else ""

        match_row = await pool.fetchrow(
            f"""
            SELECT
                COUNT(*)::int AS total_matches,
                COUNT(*) FILTER (WHERE NOT is_bot_match)::int AS human_vs_human,
                COUNT(*) FILTER (WHERE is_bot_match)::int AS human_vs_bot
            FROM matches
            {match_filter};
            """
        )

        unique_players = await pool.fetchval(
            f"""
            SELECT COUNT(DISTINCT cid)::int
            FROM (
                SELECT player1_client_id AS cid FROM matches {match_filter}
                UNION
                SELECT player2_client_id AS cid FROM matches {match_filter}
                UNION
                SELECT client_id AS cid FROM daily_submissions {daily_filter}
            ) sub
            WHERE cid IS NOT NULL AND cid <> '';
            """
        )

        daily_completions = await pool.fetchval(
            f"SELECT COUNT(*)::int FROM daily_submissions {daily_filter};"
        )

        total_matches = int(match_row["total_matches"] or 0)
        unique_cnt = int(unique_players or 0)
        avg_per_player = round(total_matches / unique_cnt, 2) if unique_cnt > 0 else 0.0

        return {
            "unique_players": unique_cnt,
            "total_matches": total_matches,
            "human_vs_human": int(match_row["human_vs_human"] or 0),
            "human_vs_bot": int(match_row["human_vs_bot"] or 0),
            "avg_matches_per_player": avg_per_player,
            "daily_completions": int(daily_completions or 0),
        }

    today_metrics = await _period(today_only=True)
    all_time_metrics = await _period(today_only=False)
    top_clubs = await fetch_daily_ranking(limit=10)

    return {
        "today": today_metrics,
        "all_time": all_time_metrics,
        "top_clubs_today": top_clubs,
    }
