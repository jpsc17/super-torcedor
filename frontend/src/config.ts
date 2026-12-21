import type {
  AdminOverviewResponse,
  Club,
  CreateGroupRoomResponse,
  CreateRoomResponse,
  DailyAnswerPayload,
  DailyChallengeResponse,
  DailySubmitResponse,
  LiveStats,
  OpenChallenge,
  RankingEntry,
  RankingSort,
  SavedDailyResult,
} from './types';

const rawApiUrl = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:8000';
const rawWsUrl = import.meta.env.VITE_WS_URL as string | undefined;

export const API_URL = rawApiUrl.replace(/\/+$/, '');

function resolveWsUrl(): string {
  const base = (rawWsUrl || API_URL).replace(/\/+$/, '');
  if (base.startsWith('https://')) {
    return `wss://${base.slice('https://'.length)}`;
  }
  if (base.startsWith('http://')) {
    return `ws://${base.slice('http://'.length)}`;
  }
  return base;
}

export const WS_URL = resolveWsUrl();
export const CLUB_STORAGE_KEY = 'super_torcedor_club_id';
export const CLIENT_ID_STORAGE_KEY = 'super_torcedor_client_id';
export const DAILY_RESULT_STORAGE_KEY = 'super_torcedor_daily_result';
export const NICKNAME_STORAGE_KEY = 'super_torcedor_nickname';

export function getSavedNickname(): string {
  try {
    return localStorage.getItem(NICKNAME_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveNickname(nickname: string): void {
  try {
    localStorage.setItem(NICKNAME_STORAGE_KEY, nickname.trim().slice(0, 24));
  } catch {
    // ignore storage errors
  }
}

export function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_STORAGE_KEY);
    if (existing && existing.length >= 8) {
      return existing;
    }
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `st-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `st-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getSavedDailyResult(expectedDate?: string): SavedDailyResult | null {
  try {
    const raw = localStorage.getItem(DAILY_RESULT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedDailyResult;
    const target = expectedDate || getTodayIsoLocal();
    if (!parsed || parsed.date !== target) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveDailyResult(result: SavedDailyResult): void {
  try {
    localStorage.setItem(DAILY_RESULT_STORAGE_KEY, JSON.stringify(result));
  } catch {
    // ignore storage errors
  }
}

export async function fetchClubs(): Promise<Club[]> {
  const res = await fetch(`${API_URL}/api/clubs`);
  if (!res.ok) {
    throw new Error('Não foi possível carregar os clubes.');
  }
  return res.json();
}

export async function fetchTodayRanking(sortBy: RankingSort = 'points'): Promise<RankingEntry[]> {
  const params = new URLSearchParams();
  params.set('sort_by', sortBy);
  if (sortBy === 'efficiency') {
    params.set('min_matches', '3');
  }
  const res = await fetch(`${API_URL}/api/ranking/today?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Não foi possível carregar o ranking de hoje.');
  }
  return res.json();
}

export async function fetchDailyChallenge(clientId: string): Promise<DailyChallengeResponse> {
  const params = new URLSearchParams({ client_id: clientId });
  const res = await fetch(`${API_URL}/api/daily?${params.toString()}`);
  if (!res.ok) {
    throw new Error('Não foi possível carregar o Desafio Diário.');
  }
  return res.json();
}

export async function submitDailyChallenge(payload: {
  client_id: string;
  club_id: number;
  answers: DailyAnswerPayload[];
}): Promise<DailySubmitResponse> {
  const res = await fetch(`${API_URL}/api/daily/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Não foi possível enviar o Desafio Diário.');
  }
  return res.json();
}

export async function createRoom(clubId?: number): Promise<CreateRoomResponse> {
  const res = await fetch(`${API_URL}/api/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(clubId ? { club_id: clubId } : {}),
  });
  if (!res.ok) {
    throw new Error('Não foi possível criar a sala privada.');
  }
  return res.json();
}

export async function createGroupRoom(
  hostClientId: string,
  rounds: 7 | 10 = 7,
): Promise<CreateGroupRoomResponse> {
  const res = await fetch(`${API_URL}/api/group-rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      host_client_id: hostClientId,
      rounds,
      max_players: 30,
    }),
  });
  if (!res.ok) {
    throw new Error('Não foi possível criar a Sala da Galera.');
  }
  return res.json();
}

export async function fetchOpenChallenges(): Promise<OpenChallenge[]> {
  const res = await fetch(`${API_URL}/api/challenges/open`);
  if (!res.ok) {
    throw new Error('Não foi possível carregar os desafios abertos.');
  }
  return res.json();
}

export async function fetchLiveStats(): Promise<LiveStats> {
  const res = await fetch(`${API_URL}/api/stats/live`);
  if (!res.ok) {
    throw new Error('Não foi possível carregar estatísticas ao vivo.');
  }
  return res.json();
}

export async function fetchAdminOverview(adminKey: string): Promise<AdminOverviewResponse> {
  const res = await fetch(`${API_URL}/api/admin/overview`, {
    headers: {
      'X-Admin-Key': adminKey,
    },
  });
  if (res.status === 401) {
    throw new Error('Chave de acesso inválida.');
  }
  if (!res.ok) {
    throw new Error('Erro ao consultar o painel administrativo.');
  }
  return res.json();
}

export function getSavedClubId(): number | null {
  try {
    const raw = localStorage.getItem(CLUB_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveClubId(clubId: number): void {
  try {
    localStorage.setItem(CLUB_STORAGE_KEY, String(clubId));
  } catch {
    // ignore storage errors
  }
}

export function formatPoints(value: number): string {
  return value.toLocaleString('pt-BR');
}
