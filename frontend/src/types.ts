export interface Club {
  id: number;
  name: string;
  short_name: string;
  slug: string;
  country: string;
  primary_color: string;
  secondary_color: string;
  badge_url: string | null;
}

export interface RankingEntry {
  position: number;
  club_id: number;
  club_name: string;
  short_name: string;
  slug: string;
  primary_color: string;
  secondary_color: string;
  badge_url: string | null;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  matches_played: number;
  win_rate: number;
  avg_points: number;
  stat_date: string;
}

export type RankingSort = 'points' | 'efficiency';

export interface CreateRoomResponse {
  code: string;
  ws_path: string;
  expires_in_seconds: number;
}

export interface PlayerPublic {
  id: string;
  name: string;
  is_bot: boolean;
  club: Club;
}

export interface MatchFoundEvent {
  type: 'match_found';
  match_session_id: string;
  mode: 'random' | 'private' | 'bot_fallback';
  room_code: string | null;
  total_regular_rounds: number;
  is_bot_match: boolean;
  you: PlayerPublic;
  opponent: PlayerPublic;
}

export interface RoundStartEvent {
  type: 'round_start';
  round: number;
  total_regular_rounds: number;
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  prompt: string;
  options: string[];
  read_phase_ms: number;
  answer_phase_ms: number;
  reveal_phase_ms: number;
  multiplier: number;
  is_title_goal: boolean;
  is_penalty: boolean;
  server_time_ms: number;
}

export interface OpponentAnsweredEvent {
  type: 'opponent_answered';
  round: number;
  response_time_ms: number;
}

export interface RoundPlayerOutcome {
  selected_index: number | null;
  is_correct: boolean;
  points_earned: number;
  response_time_ms: number | null;
  tab_hidden: boolean;
  total_score: number;
  penalty_goals: number;
}

export interface RoundResultEvent {
  type: 'round_result';
  round: number;
  correct_index: number;
  explanation: string | null;
  is_title_goal: boolean;
  is_penalty: boolean;
  multiplier: number;
  you: RoundPlayerOutcome;
  opponent: RoundPlayerOutcome;
}

export interface MatchEndPlayerSummary extends PlayerPublic {
  score: number;
  penalty_goals: number;
}

export interface MatchEndEvent {
  type: 'match_end';
  match_id: string | null;
  result: 'win' | 'loss' | 'draw';
  winner_side: 'player1' | 'player2' | 'draw';
  winner_club_id: number | null;
  ranking_points_awarded: number;
  is_rivalry?: boolean;
  went_to_penalties: boolean;
  total_rounds: number;
  is_bot_match: boolean;
  you: MatchEndPlayerSummary;
  opponent: MatchEndPlayerSummary;
}

export interface RoomWaitingEvent {
  type: 'room_waiting';
  room_code: string;
  bot_fallback_seconds: number;
}

export interface ErrorEvent {
  type: 'error';
  message: string;
}

export type ServerEvent =
  | MatchFoundEvent
  | RoundStartEvent
  | OpponentAnsweredEvent
  | RoundResultEvent
  | MatchEndEvent
  | RoomWaitingEvent
  | ErrorEvent;

export interface DailyQuestion {
  index: number;
  id: number;
  difficulty: 'easy' | 'medium' | 'hard';
  category: string;
  prompt: string;
  options: string[];
  read_phase_ms: number;
  answer_phase_ms: number;
}

export interface DailySubmissionSummary {
  correct_count: number;
  total_score: number;
  ranking_points_awarded: number;
  results: boolean[];
  club_id: number;
}

export interface DailyChallengeResponse {
  date: string;
  edition: number;
  already_completed: boolean;
  previous_submission: DailySubmissionSummary | null;
  questions: DailyQuestion[];
}

export interface DailyAnswerPayload {
  question_id: number;
  selected_index: number | null;
  elapsed_ms: number;
  tab_hidden: boolean;
}

export interface DailySubmitResponse {
  date: string;
  edition: number;
  results: boolean[];
  correct_indices: number[];
  correct_count: number;
  total_score: number;
  ranking_points_awarded: number;
  already_submitted: boolean;
}

export interface SavedDailyResult {
  date: string;
  edition: number;
  club_name: string;
  results: boolean[];
  correct_count: number;
  total_score: number;
  ranking_points_awarded: number;
}

export type Screen = 'landing' | 'home' | 'clubs' | 'matchmaking' | 'arena' | 'result' | 'daily';
