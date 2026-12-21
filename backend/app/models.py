"""Modelos Pydantic e estruturas de dados do Super Torcedor."""

from __future__ import annotations

from datetime import date
from typing import Literal, Optional

from pydantic import BaseModel, Field


class ClubOut(BaseModel):
    id: int
    name: str
    short_name: str
    slug: str
    country: str
    primary_color: str
    secondary_color: str
    badge_url: Optional[str] = None


class RankingEntryOut(BaseModel):
    position: int
    club_id: int
    club_name: str
    short_name: str
    slug: str
    primary_color: str
    secondary_color: str
    badge_url: Optional[str] = None
    points: int
    wins: int
    draws: int
    losses: int
    matches_played: int
    win_rate: float = 0.0
    avg_points: float = 0.0
    stat_date: date


class CreateRoomRequest(BaseModel):
    club_id: Optional[int] = Field(default=None, ge=1)
    player_name: Optional[str] = Field(default=None, max_length=50)


class CreateRoomResponse(BaseModel):
    code: str
    ws_path: str
    expires_in_seconds: int = 1200


class QuestionRecord(BaseModel):
    id: int
    difficulty: Literal["easy", "medium", "hard"]
    category: str
    prompt: str
    options: list[str] = Field(min_length=4, max_length=4)
    correct_index: int = Field(ge=0, le=3)
    explanation: Optional[str] = None


class JoinQueueMessage(BaseModel):
    type: Literal["join_queue", "accept_challenge"] = "join_queue"
    club_id: int = Field(ge=1)
    player_name: Optional[str] = Field(default=None, max_length=50)
    client_id: Optional[str] = Field(default=None, max_length=64)
    challenge_id: Optional[str] = Field(default=None, max_length=32)


class SubmitAnswerMessage(BaseModel):
    type: Literal["submit_answer"] = "submit_answer"
    round: int = Field(ge=1)
    selected_index: int = Field(ge=0, le=3)
    tab_hidden: bool = False


class DailyQuestionOut(BaseModel):
    index: int
    id: int
    difficulty: Literal["easy", "medium", "hard"]
    category: str
    prompt: str
    options: list[str] = Field(min_length=4, max_length=4)
    read_phase_ms: int = 2000
    answer_phase_ms: int = 8000


class DailySubmissionSummary(BaseModel):
    correct_count: int
    total_score: int
    ranking_points_awarded: int
    results: list[bool]
    club_id: int


class DailyChallengeResponse(BaseModel):
    date: str
    edition: int
    already_completed: bool
    previous_submission: Optional[DailySubmissionSummary] = None
    questions: list[DailyQuestionOut]


class DailyAnswerIn(BaseModel):
    question_id: int
    selected_index: Optional[int] = Field(default=None, ge=0, le=3)
    elapsed_ms: int = Field(default=8000, ge=0, le=15000)
    tab_hidden: bool = False


class DailySubmitRequest(BaseModel):
    client_id: str = Field(min_length=4, max_length=64)
    club_id: int = Field(ge=1)
    answers: list[DailyAnswerIn] = Field(min_length=1, max_length=5)


class DailySubmitResponse(BaseModel):
    date: str
    edition: int
    results: list[bool]
    correct_indices: list[int]
    correct_count: int
    total_score: int
    ranking_points_awarded: int
    already_submitted: bool


class CreateGroupRoomRequest(BaseModel):
    host_client_id: str = Field(min_length=4, max_length=64)
    rounds: Literal[7, 10] = 7
    max_players: int = Field(default=30, ge=2, le=30)


class CreateGroupRoomResponse(BaseModel):
    code: str
    ws_path: str
    rounds: int
    max_players: int
    expires_in_seconds: int = 1800


class JoinGroupMessage(BaseModel):
    type: Literal["join_group"] = "join_group"
    client_id: str = Field(min_length=4, max_length=64)
    nickname: str = Field(min_length=1, max_length=24)
    club_id: int = Field(ge=1)


class OpenChallengeOut(BaseModel):
    challenge_id: str
    club: ClubOut
    player_name: str
    waiting_seconds: int


class LiveStatsOut(BaseModel):
    online_now: int
    in_queue: int
    active_matches: int
    active_group_rooms: int


class AdminPeriodMetricsOut(BaseModel):
    unique_players: int
    total_matches: int
    human_vs_human: int
    human_vs_bot: int
    avg_matches_per_player: float
    daily_completions: int


class AdminOverviewOut(BaseModel):
    live: LiveStatsOut
    today: AdminPeriodMetricsOut
    all_time: AdminPeriodMetricsOut
    top_clubs_today: list[RankingEntryOut]
