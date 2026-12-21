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
  expires_in_seconds?: number;
  bot_fallback_seconds: number | null;
}

export interface QueueStatusEvent {
  type: 'queue_status';
  challenge_id: string;
  online_count: number;
  waiting_count: number;
  bot_fallback_seconds: number;
}

export interface ChallengeUnavailableEvent {
  type: 'challenge_unavailable';
  message: string;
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
  | QueueStatusEvent
  | ChallengeUnavailableEvent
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

export interface CreateGroupRoomResponse {
  code: string;
  ws_path: string;
  rounds: number;
  max_players: number;
  expires_in_seconds: number;
}

export interface GroupPlayerPublic {
  client_id: string;
  nickname: string;
  club: Club;
  is_host: boolean;
  connected?: boolean;
}

export interface GroupLobbyUpdateEvent {
  type: 'lobby_update';
  room_code: string;
  host_client_id: string;
  rounds: number;
  max_players: number;
  status: 'lobby' | 'playing' | 'finished';
  players: GroupPlayerPublic[];
}

export interface GroupMatchStartEvent {
  type: 'group_match_start';
  room_code: string;
  host_client_id: string;
  total_rounds: number;
  players_count: number;
}

export interface GroupAnswerProgressEvent {
  type: 'group_answer_progress';
  round: number;
  answered_count: number;
  total_players: number;
}

export interface GroupLeaderboardEntry {
  rank: number;
  rank_delta: number;
  client_id: string;
  nickname: string;
  club: Club;
  score: number;
  correct_count: number;
  last_round_points: number;
  is_correct: boolean;
}

export interface GroupRoundResultEvent {
  type: 'group_round_result';
  round: number;
  total_rounds: number;
  correct_index: number;
  explanation: string | null;
  is_title_goal: boolean;
  multiplier: number;
  you: {
    selected_index: number | null;
    is_correct: boolean;
    points_earned: number;
    tab_hidden: boolean;
    total_score: number;
    rank: number;
    rank_delta: number;
    total_players: number;
  };
  leaderboard: GroupLeaderboardEntry[];
}

export interface GroupMatchEndEvent {
  type: 'group_match_end';
  room_code: string;
  host_client_id: string;
  total_rounds: number;
  total_players: number;
  ranking_points_awarded: number;
  winner_club_id: number | null;
  podium: GroupLeaderboardEntry[];
  last_place: GroupLeaderboardEntry | null;
  leaderboard: GroupLeaderboardEntry[];
}

export type GroupServerEvent =
  | GroupLobbyUpdateEvent
  | GroupMatchStartEvent
  | RoundStartEvent
  | GroupAnswerProgressEvent
  | GroupRoundResultEvent
  | GroupMatchEndEvent
  | ErrorEvent;

export interface OpenChallenge {
  challenge_id: string;
  club: Club;
  player_name: string;
  waiting_seconds: number;
}

export interface LiveStats {
  online_now: number;
  in_queue: number;
  active_matches: number;
  active_group_rooms: number;
}

export interface AdminPeriodMetrics {
  unique_players: number;
  total_matches: number;
  human_vs_human: number;
  human_vs_bot: number;
  avg_matches_per_player: number;
  daily_completions: number;
}

export interface AdminOverviewResponse {
  live: LiveStats;
  today: AdminPeriodMetrics;
  all_time: AdminPeriodMetrics;
  top_clubs_today: RankingEntry[];
}

export type Screen =
  | 'landing'
  | 'home'
  | 'clubs'
  | 'matchmaking'
  | 'arena'
  | 'result'
  | 'daily'
  | 'group_lobby'
  | 'group_arena'
  | 'group_podium'
  | 'admin'
  | 'legal';
