import type {
  AsyncChallenge,
  AuthUser,
  GameModeId,
  GamePreset,
  GameSettings,
  LeaderboardEntry,
  LiveRoomState,
  PlayerProgress,
  QuizGame,
} from '../types/quiz';
import { createDefaultProgress } from '../game/scoring';

// Hold opaque session token in memory only (never in localStorage/sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

function getAuthHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  return headers;
}

const PROGRESS_KEY = 'quizverse_kz_progress_v1';
const PRESETS_KEY = 'quizverse_kz_presets_v1';

export function loadLocalPresets(): GamePreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GamePreset[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalPresets(presets: GamePreset[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PRESETS_KEY, JSON.stringify(presets));
  } catch {
    // ignore storage errors
  }
}

export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return {
      ...createDefaultProgress(),
      ...parsed,
      topicStats: {
        ...createDefaultProgress().topicStats,
        ...(parsed.topicStats || {}),
      },
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Storage quota full or blocked
  }
}

export async function fetchQuizzes(): Promise<QuizGame[]> {
  const res = await fetch('/api/quizzes');
  if (!res.ok) throw new Error('errors.quiz.loadFailed');
  return res.json();
}

export async function saveQuizToServer(quiz: QuizGame): Promise<QuizGame> {
  const res = await fetch('/api/quizzes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(quiz),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'errors.quiz.saveFailed' }));
    throw new Error(err.error || 'errors.quiz.saveFailed');
  }
  return res.json();
}

export async function deleteQuizFromServer(id: string): Promise<void> {
  await fetch(`/api/quizzes/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchPresets(): Promise<GamePreset[]> {
  const res = await fetch('/api/presets');
  if (!res.ok) throw new Error('errors.preset.loadFailed');
  return res.json();
}

export async function fetchPresetByCode(code: string): Promise<GamePreset> {
  const res = await fetch(`/api/presets/code/${encodeURIComponent(code)}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'errors.preset.notFound' }));
    throw new Error(err.error || 'errors.preset.notFound');
  }
  return res.json();
}

export async function savePresetToServer(preset: Partial<GamePreset>): Promise<GamePreset> {
  const res = await fetch('/api/presets', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(preset),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'errors.preset.saveFailed' }));
    throw new Error(err.error || 'errors.preset.saveFailed');
  }
  return res.json();
}

export async function deletePresetFromServer(id: string): Promise<void> {
  await fetch(`/api/presets/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const res = await fetch('/api/leaderboard');
  if (!res.ok) throw new Error('errors.leaderboard.loadFailed');
  return res.json();
}

export async function postLeaderboardEntry(entry: {
  nickname: string;
  mode: string;
  score: number;
  accuracy: number;
  team?: string;
}): Promise<LeaderboardEntry> {
  const res = await fetch('/api/leaderboard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'errors.leaderboard.submitFailed' }));
    throw new Error(err.error || 'errors.leaderboard.submitFailed');
  }
  return res.json();
}

export async function createLiveRoom(options: {
  bankId?: string;
  quizId?: string;
  mode?: GameModeId;
  teamMode?: boolean;
  selectedQuestionIds?: string[];
  settings?: GameSettings;
}): Promise<{ pin: string; hostToken: string; room: LiveRoomState }> {
  const res = await fetch('/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'errors.room.createFailed' }));
    throw new Error(err.error || 'errors.room.createFailed');
  }
  return res.json();
}

export async function joinLiveRoom(
  pin: string,
  name: string,
): Promise<{ playerId: string; team?: 'tulpar' | 'qyran'; room: LiveRoomState }> {
  const res = await fetch(`/api/rooms/${encodeURIComponent(pin)}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'errors.room.joinFailed' }));
    throw new Error(err.error || 'errors.room.joinFailed');
  }
  return res.json();
}

export async function fetchLiveRoom(pin: string): Promise<LiveRoomState> {
  const res = await fetch(`/api/rooms/${encodeURIComponent(pin)}`);
  if (!res.ok) throw new Error('errors.room.notFound');
  return res.json();
}

export async function submitAnswerFallback(
  pin: string,
  playerId: string,
  optionId: string,
): Promise<LiveRoomState> {
  const res = await fetch(`/api/rooms/${encodeURIComponent(pin)}/answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ playerId, optionId }),
  });
  const data = await res.json();
  return data.room;
}

export async function createAsyncChallenge(
  quizId: string,
  creator: string,
  targetScore: number,
): Promise<AsyncChallenge> {
  const res = await fetch('/api/challenges', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quizId, creator, targetScore }),
  });
  if (!res.ok) throw new Error('errors.challenge.createFailed');
  return res.json();
}

export async function fetchAsyncChallenge(code: string): Promise<AsyncChallenge> {
  const res = await fetch(`/api/challenges/${encodeURIComponent(code)}`);
  if (!res.ok) throw new Error('errors.challenge.notFound');
  return res.json();
}

export async function submitChallengeAttempt(
  code: string,
  nickname: string,
  score: number,
  accuracy: number,
): Promise<AsyncChallenge> {
  const res = await fetch(`/api/challenges/${encodeURIComponent(code)}/attempt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nickname, score, accuracy }),
  });
  if (!res.ok) throw new Error('errors.challenge.attemptFailed');
  return res.json();
}

export async function registerUser(
  login: string,
  password: string,
): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'errors.auth.network' }));
    throw new Error(err.error || 'errors.auth.network');
  }
  return res.json();
}

export async function loginUser(
  login: string,
  password: string,
): Promise<{ token: string; user: AuthUser }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'errors.auth.network' }));
    throw new Error(err.error || 'errors.auth.network');
  }
  return res.json();
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  if (!authToken) return null;
  const res = await fetch('/api/auth/me', {
    headers: getAuthHeaders(),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.user || null;
}

export async function logoutUser(): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: getAuthHeaders(),
    });
  } finally {
    authToken = null;
  }
}

export function getWsUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws`;
}
