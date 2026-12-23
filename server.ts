import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { z } from 'zod';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import { SEED_LEADERBOARD, STARTER_PRESETS, STARTER_QUIZZES } from './src/data/kazakhContent';
import { calculateAnswerScore, generateRoomPin } from './src/game/scoring';
import {
  applySettingsToQuestions,
  GameModeIdSchema,
  GamePresetSchema,
  getDefaultSettingsForMode,
  isLiveSupportedMode,
  LiveRoomCreateSchema,
  validateGameSettings,
} from './src/game/settings';
import type {
  AsyncChallenge,
  AuthUser,
  GameModeId,
  GamePreset,
  GameSettings,
  LeaderboardEntry,
  LivePlayer,
  LiveRoomState,
  QuizGame,
  QuizQuestion,
} from './src/types/quiz';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Persistent lightweight store for quizzes, presets, leaderboard, and async challenges
const quizzes = new Map<string, QuizGame>();
for (const q of STARTER_QUIZZES) quizzes.set(q.id, q);

const presets = new Map<string, GamePreset>();
for (const p of STARTER_PRESETS) presets.set(p.id, p);

const leaderboard: LeaderboardEntry[] = [...SEED_LEADERBOARD];
const challenges = new Map<string, AsyncChallenge>();

// Simple in-memory user accounts & opaque session tokens (passwords hashed with scrypt)
interface StoredUser {
  id: string;
  login: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

const users = new Map<string, StoredUser>();
const sessions = new Map<string, { userId: string; createdAt: number }>();

const AuthCredentialsSchema = z.object({
  login: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9._-]+$/),
  password: z.string().min(4).max(100),
});

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const actualBuf = Buffer.from(hashPassword(password, salt), 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function toPublicUser(u: StoredUser): AuthUser {
  return { id: u.id, login: u.login, createdAt: u.createdAt };
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function getSessionUser(req: express.Request): StoredUser | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  for (const user of users.values()) {
    if (user.id === session.userId) return user;
  }
  return null;
}

function createSessionToken(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, { userId, createdAt: Date.now() });
  return token;
}

// Live Kahoot rooms (server-authoritative state)
interface ServerRoom {
  pin: string;
  hostToken: string;
  quiz: QuizGame;
  bankId: string;
  mode: GameModeId;
  settings: GameSettings;
  sessionQuestions: QuizQuestion[];
  phase: 'lobby' | 'question' | 'results' | 'ended';
  paused: boolean;
  pausedRemainingMs: number | null;
  questionIndex: number;
  questionStartedAt: number | null;
  timeLimitSec: number;
  teamMode: boolean;
  players: Map<string, LivePlayer>;
  answersForCurrent: Map<string, { optionId: string; elapsedMs: number; correct: boolean }>;
  sockets: Map<string, { ws: WebSocket; role: 'host' | 'player'; playerId?: string }>;
  timerHandle: ReturnType<typeof setTimeout> | null;
  broadcastTimer: ReturnType<typeof setTimeout> | null;
  createdAt: number;
}

const rooms = new Map<string, ServerRoom>();

function sanitizeRoom(room: ServerRoom): LiveRoomState {
  const q = room.questionIndex >= 0 ? room.sessionQuestions[room.questionIndex] : null;
  const answerCounts: Record<string, number> = {};
  for (const ans of room.answersForCurrent.values()) {
    answerCounts[ans.optionId] = (answerCounts[ans.optionId] || 0) + 1;
  }

  const canRevealCorrect = room.settings.showCorrectAnswer;
  const revealedCorrectOptionIds =
    q && canRevealCorrect && (room.phase === 'results' || room.phase === 'ended')
      ? q.options.filter((o) => o.isCorrect).map((o) => o.id)
      : [];

  return {
    pin: room.pin,
    quizId: room.quiz.id,
    bankId: room.bankId,
    quizTitle: room.quiz.title,
    mode: room.mode,
    phase: room.phase,
    paused: room.paused,
    questionIndex: room.questionIndex,
    totalQuestions: room.sessionQuestions.length,
    questionStartedAt: room.questionStartedAt,
    timeLimitSec: room.timeLimitSec,
    currentQuestion: q
      ? {
          ...q,
          // Never leak isCorrect to clients while answering
          options: q.options.map((o) => ({ id: o.id, text: o.text })),
        }
      : null,
    revealedCorrectOptionIds,
    answerCounts,
    players: Array.from(room.players.values()).sort((a, b) => b.score - a.score),
    teamMode: room.teamMode,
    settings: room.settings,
    explanation:
      q && room.phase === 'results' && room.settings.showExplanation
        ? q.explanation
        : undefined,
  };
}

function broadcastRoomImmediate(room: ServerRoom, eventType = 'room:state') {
  if (room.broadcastTimer) {
    clearTimeout(room.broadcastTimer);
    room.broadcastTimer = null;
  }
  const payload = JSON.stringify({ type: eventType, room: sanitizeRoom(room) });
  for (const client of room.sockets.values()) {
    if (client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(payload);
    }
  }
}

// Coalesce high-frequency leaderboard/answer updates to at most once every 220ms
function broadcastRoomBatched(room: ServerRoom, eventType = 'leaderboard:update') {
  if (room.broadcastTimer) return;
  room.broadcastTimer = setTimeout(() => {
    broadcastRoomImmediate(room, eventType);
  }, 220);
}

function revealResults(room: ServerRoom) {
  if (room.phase !== 'question') return;
  if (room.timerHandle) {
    clearTimeout(room.timerHandle);
    room.timerHandle = null;
  }
  room.paused = false;
  room.pausedRemainingMs = null;
  room.phase = 'results';
  broadcastRoomImmediate(room, 'question:results');
}

function startQuestion(room: ServerRoom, index: number) {
  if (room.timerHandle) {
    clearTimeout(room.timerHandle);
    room.timerHandle = null;
  }
  room.paused = false;
  room.pausedRemainingMs = null;
  if (index >= room.sessionQuestions.length) {
    room.phase = 'ended';
    room.questionStartedAt = null;
    // Save top players to global leaderboard
    const topPlayers = Array.from(room.players.values()).sort((a, b) => b.score - a.score).slice(0, 5);
    for (const p of topPlayers) {
      if (p.score > 0) {
        leaderboard.push({
          id: `live-${room.pin}-${p.id}`,
          nickname: p.name,
          mode: room.teamMode ? 'team' : room.mode,
          score: p.score,
          accuracy: 0,
          date: new Date().toISOString().slice(0, 10),
          team: p.team,
        });
      }
    }
    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard.splice(50);
    broadcastRoomImmediate(room, 'session:end');
    return;
  }

  room.questionIndex = index;
  room.phase = 'question';
  room.answersForCurrent.clear();
  const q = room.sessionQuestions[index];
  const configuredLimit = room.settings.timePerQuestionSec > 0
    ? room.settings.timePerQuestionSec
    : (q.timeLimitSec || 20);
  room.timeLimitSec = Math.max(5, Math.min(120, configuredLimit));
  room.questionStartedAt = Date.now();
  for (const p of room.players.values()) {
    p.answeredCurrent = false;
    p.lastCorrect = null;
    p.lastPoints = 0;
  }

  broadcastRoomImmediate(room, 'question:show');

  // Server-authoritative countdown timer
  room.timerHandle = setTimeout(() => {
    revealResults(room);
  }, room.timeLimitSec * 1000 + 300);
}

function pauseRoom(room: ServerRoom) {
  if (!room.settings.allowPause || room.phase !== 'question' || room.paused || !room.questionStartedAt) {
    return;
  }
  const totalMs = room.timeLimitSec * 1000;
  const elapsedMs = Date.now() - room.questionStartedAt;
  room.pausedRemainingMs = Math.max(0, totalMs - elapsedMs);
  room.paused = true;
  if (room.timerHandle) {
    clearTimeout(room.timerHandle);
    room.timerHandle = null;
  }
  broadcastRoomImmediate(room, 'room:state');
}

function resumeRoom(room: ServerRoom) {
  if (!room.settings.allowPause || room.phase !== 'question' || !room.paused) {
    return;
  }
  const remainingMs = Math.max(500, room.pausedRemainingMs ?? room.timeLimitSec * 1000);
  room.paused = false;
  room.pausedRemainingMs = null;
  room.questionStartedAt = Date.now() - (room.timeLimitSec * 1000 - remainingMs);
  if (room.timerHandle) clearTimeout(room.timerHandle);
  room.timerHandle = setTimeout(() => {
    revealResults(room);
  }, remainingMs + 300);
  broadcastRoomImmediate(room, 'room:state');
}

function processPlayerAnswer(room: ServerRoom, playerId: string, optionId: string) {
  if (room.phase !== 'question' || room.paused || !room.questionStartedAt) return false;
  const player = room.players.get(playerId);
  if (!player || room.answersForCurrent.has(playerId)) return false;

  const q = room.sessionQuestions[room.questionIndex];
  if (!q) return false;

  const serverElapsedMs = Date.now() - room.questionStartedAt;
  const chosen = q.options.find((o) => o.id === optionId);
  const isCorrect = Boolean(chosen?.isCorrect);

  const scored = calculateAnswerScore(isCorrect, {
    basePoints: room.settings.basePoints || q.basePoints || 1000,
    maxSpeedBonus: room.settings.maxSpeedBonus,
    timeLimitSec: room.timeLimitSec,
    elapsedMs: serverElapsedMs,
    streak: player.streak,
    penaltyWrong: room.settings.penaltyWrong,
    speedBonusEnabled: room.settings.speedBonusEnabled,
    penaltyPercent: room.settings.penaltyPercent,
    streakMultiplierEnabled: room.settings.streakMultiplierEnabled,
    streakStep: room.settings.streakStep,
    streakCap: room.settings.streakCap,
  });

  room.answersForCurrent.set(playerId, {
    optionId,
    elapsedMs: serverElapsedMs,
    correct: isCorrect,
  });

  player.answeredCurrent = true;
  player.lastCorrect = isCorrect;
  player.lastPoints = scored.points;
  player.streak = scored.newStreak;
  player.score = Math.max(0, player.score + scored.points);

  // Auto-advance to results if every connected player has answered
  const connectedPlayers = Array.from(room.players.values()).filter((p) => p.connected);
  if (connectedPlayers.length > 0 && connectedPlayers.every((p) => p.answeredCurrent)) {
    revealResults(room);
  } else {
    broadcastRoomBatched(room, 'leaderboard:update');
  }
  return true;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size, quizzes: quizzes.size });
  });

  // Auth routes (simple login + password, scrypt-hashed, opaque Bearer session token)
  app.post('/api/auth/register', (req, res) => {
    const parsed = AuthCredentialsSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'errors.auth.invalidInput' });
      return;
    }
    const loginKey = parsed.data.login.toLowerCase();
    if (users.has(loginKey)) {
      res.status(409).json({ error: 'errors.auth.loginTaken' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const user: StoredUser = {
      id: `u-${crypto.randomUUID()}`,
      login: parsed.data.login,
      salt,
      passwordHash: hashPassword(parsed.data.password, salt),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    users.set(loginKey, user);
    const token = createSessionToken(user.id);
    res.status(201).json({ token, user: toPublicUser(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const parsed = AuthCredentialsSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'errors.auth.invalidInput' });
      return;
    }
    const loginKey = parsed.data.login.toLowerCase();
    const user = users.get(loginKey);
    if (!user || !verifyPassword(parsed.data.password, user.salt, user.passwordHash)) {
      res.status(401).json({ error: 'errors.auth.invalidCredentials' });
      return;
    }
    const token = createSessionToken(user.id);
    res.json({ token, user: toPublicUser(user) });
  });

  app.get('/api/auth/me', (req, res) => {
    const user = getSessionUser(req);
    if (!user) {
      res.status(401).json({ error: 'errors.auth.unauthorized' });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) sessions.delete(token);
    res.json({ ok: true });
  });

  // Quizzes CRUD
  app.get('/api/quizzes', (_req, res) => {
    res.json(Array.from(quizzes.values()));
  });

  app.post('/api/quizzes', (req, res) => {
    const body = req.body as Partial<QuizGame> & { settings_json?: unknown };
    if (!body.title || !Array.isArray(body.questions) || body.questions.length === 0) {
      res.status(400).json({ error: 'errors.quiz.missingFields' });
      return;
    }
    const modeParsed = GameModeIdSchema.safeParse(body.defaultMode || 'classic');
    const defaultMode: GameModeId = modeParsed.success ? modeParsed.data : 'classic';
    let validatedSettings: GameSettings;
    try {
      validatedSettings = validateGameSettings(defaultMode, body.settings ?? body.settings_json);
    } catch {
      res.status(400).json({ error: 'errors.settings.invalid' });
      return;
    }
    const id = body.id && typeof body.id === 'string' ? body.id : `q-${Date.now()}`;
    const quiz: QuizGame = {
      id,
      code: (body.code || id.slice(-5)).toUpperCase(),
      title: String(body.title).slice(0, 120),
      description: String(body.description || '').slice(0, 300),
      author: String(body.author || '').slice(0, 60),
      visibility: body.visibility === 'private' || body.visibility === 'link' ? body.visibility : 'public',
      defaultMode,
      shuffleQuestions: validatedSettings.shuffleQuestions || Boolean(body.shuffleQuestions),
      penaltyWrong: validatedSettings.penaltyWrong || Boolean(body.penaltyWrong),
      speedBonus: body.settings ? validatedSettings.speedBonusEnabled : body.speedBonus !== false,
      settings: validatedSettings,
      questions: body.questions,
      createdAt: body.createdAt || new Date().toISOString().slice(0, 10),
    };
    quizzes.set(id, quiz);
    res.status(201).json(quiz);
  });

  app.delete('/api/quizzes/:id', (req, res) => {
    const existed = quizzes.delete(req.params.id);
    res.json({ ok: existed });
  });

  // Presets CRUD
  app.get('/api/presets', (_req, res) => {
    res.json(Array.from(presets.values()));
  });

  app.get('/api/presets/code/:code', (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase();
    const found = Array.from(presets.values()).find((p) => p.code.toUpperCase() === code);
    if (!found) {
      res.status(404).json({ error: 'errors.preset.notFound' });
      return;
    }
    res.json(found);
  });

  app.post('/api/presets', (req, res) => {
    const raw = req.body ?? {};
    const parsed = GamePresetSchema.safeParse({
      ...raw,
      settings: raw.settings ?? raw.settings_json ?? getDefaultSettingsForMode(raw.mode || 'kahoot'),
    });
    if (!parsed.success) {
      res.status(400).json({ error: 'errors.settings.invalid' });
      return;
    }
    const data = parsed.data;
    const id = data.id || `preset-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    let code = (data.code || Math.random().toString(36).slice(2, 7)).toUpperCase();
    if (!data.id) {
      while (Array.from(presets.values()).some((p) => p.code === code)) {
        code = Math.random().toString(36).slice(2, 7).toUpperCase();
      }
    }
    const preset: GamePreset = {
      id,
      code,
      title: data.title,
      description: data.description,
      mode: data.mode,
      bankId: data.bankId,
      selectedQuestionIds: data.selectedQuestionIds,
      settings: validateGameSettings(data.mode, data.settings),
      visibility: data.visibility,
      author: data.author,
      createdAt: data.createdAt || new Date().toISOString().slice(0, 10),
    };
    presets.set(id, preset);
    res.status(201).json(preset);
  });

  app.delete('/api/presets/:id', (req, res) => {
    const existed = presets.delete(req.params.id);
    res.json({ ok: existed });
  });

  // Leaderboard
  app.get('/api/leaderboard', (_req, res) => {
    res.json(leaderboard.slice(0, 30));
  });

  app.post('/api/leaderboard', (req, res) => {
    const { nickname, mode, score, accuracy, team } = req.body ?? {};
    if (!nickname || typeof score !== 'number' || !Number.isFinite(score)) {
      res.status(400).json({ error: 'errors.leaderboard.invalid' });
      return;
    }
    const cleanNickname = String(nickname).trim().slice(0, 32);
    if (!cleanNickname) {
      res.status(400).json({ error: 'errors.leaderboard.invalid' });
      return;
    }
    const entry: LeaderboardEntry = {
      id: `lb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nickname: cleanNickname,
      mode: String(mode || 'classic').slice(0, 24),
      score: Math.max(0, Math.round(score)),
      accuracy: Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0))),
      date: new Date().toISOString().slice(0, 10),
      team: team ? String(team) : undefined,
    };
    leaderboard.push(entry);
    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard.splice(50);
    res.status(201).json(entry);
  });

  // Async challenges
  app.post('/api/challenges', (req, res) => {
    const { quizId, creator, targetScore } = req.body ?? {};
    const quiz = quizzes.get(String(quizId)) || STARTER_QUIZZES[0];
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const ch: AsyncChallenge = {
      code,
      quizId: quiz.id,
      quizTitle: quiz.title,
      creator: String(creator || '').slice(0, 32),
      targetScore: Math.max(0, Math.round(Number(targetScore) || 0)),
      createdAt: new Date().toISOString().slice(0, 10),
      attempts: [],
    };
    challenges.set(code, ch);
    res.status(201).json(ch);
  });

  app.get('/api/challenges/:code', (req, res) => {
    const ch = challenges.get(req.params.code.toUpperCase());
    if (!ch) {
      res.status(404).json({ error: 'errors.challenge.notFound' });
      return;
    }
    res.json(ch);
  });

  app.post('/api/challenges/:code/attempt', (req, res) => {
    const ch = challenges.get(req.params.code.toUpperCase());
    if (!ch) {
      res.status(404).json({ error: 'errors.challenge.notFound' });
      return;
    }
    const { nickname, score, accuracy } = req.body ?? {};
    ch.attempts.push({
      nickname: String(nickname || '').trim().slice(0, 32),
      score: Math.max(0, Math.round(Number(score) || 0)),
      accuracy: Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0))),
      date: new Date().toISOString().slice(0, 10),
    });
    ch.attempts.sort((a, b) => b.score - a.score);
    res.json(ch);
  });

  // Live Kahoot rooms REST API (creation + polling fallback)
  app.post('/api/rooms', (req, res) => {
    const parsed = LiveRoomCreateSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: 'errors.settings.invalid' });
      return;
    }
    const { bankId, quizId, mode, teamMode, selectedQuestionIds, settings: rawSettings } = parsed.data;
    if (!isLiveSupportedMode(mode)) {
      res.status(400).json({ error: 'errors.room.modeNotLive' });
      return;
    }

    const resolvedBankId = bankId || quizId || STARTER_QUIZZES[0].id;
    const quiz = quizzes.get(resolvedBankId) || STARTER_QUIZZES[0];
    let settings: GameSettings;
    try {
      settings = validateGameSettings(mode, rawSettings ?? quiz.settings);
    } catch {
      res.status(400).json({ error: 'errors.settings.invalid' });
      return;
    }
    const finalTeamMode = typeof teamMode === 'boolean' ? teamMode : settings.teamMode || mode === 'team';
    settings = { ...settings, teamMode: finalTeamMode };

    let pin = generateRoomPin();
    while (rooms.has(pin)) pin = generateRoomPin();

    const sessionQuestions = applySettingsToQuestions(quiz.questions, settings, {
      selectedIds: selectedQuestionIds,
      seed: pin,
    });
    if (sessionQuestions.length === 0) {
      res.status(400).json({ error: 'errors.room.noQuestions' });
      return;
    }

    const hostToken = `h-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const room: ServerRoom = {
      pin,
      hostToken,
      quiz,
      bankId: quiz.id,
      mode,
      settings,
      sessionQuestions,
      phase: 'lobby',
      paused: false,
      pausedRemainingMs: null,
      questionIndex: -1,
      questionStartedAt: null,
      timeLimitSec: settings.timePerQuestionSec > 0 ? settings.timePerQuestionSec : 20,
      teamMode: finalTeamMode,
      players: new Map(),
      answersForCurrent: new Map(),
      sockets: new Map(),
      timerHandle: null,
      broadcastTimer: null,
      createdAt: Date.now(),
    };
    rooms.set(pin, room);
    res.status(201).json({ pin, hostToken, room: sanitizeRoom(room) });
  });

  app.get('/api/rooms/:pin', (req, res) => {
    const room = rooms.get(String(req.params.pin));
    if (!room) {
      res.status(404).json({ error: 'errors.room.notFound' });
      return;
    }
    res.json(sanitizeRoom(room));
  });

  app.post('/api/rooms/:pin/join', (req, res) => {
    const room = rooms.get(String(req.params.pin));
    if (!room) {
      res.status(404).json({ error: 'errors.room.notFound' });
      return;
    }
    const name = String(req.body?.name || '').trim().slice(0, 28);
    if (!name) {
      res.status(400).json({ error: 'errors.room.nameRequired' });
      return;
    }
    const id = `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const tulparCount = Array.from(room.players.values()).filter((p) => p.team === 'tulpar').length;
    const qyranCount = Array.from(room.players.values()).filter((p) => p.team === 'qyran').length;
    const team: 'tulpar' | 'qyran' | undefined = room.teamMode
      ? tulparCount <= qyranCount
        ? 'tulpar'
        : 'qyran'
      : undefined;

    const player: LivePlayer = {
      id,
      name,
      team,
      score: 0,
      streak: 0,
      connected: true,
      answeredCurrent: false,
      lastPoints: 0,
      lastCorrect: null,
    };
    room.players.set(id, player);
    broadcastRoomImmediate(room, 'lobby:update');
    res.status(201).json({ playerId: id, team, room: sanitizeRoom(room) });
  });

  // Polling fallback endpoint for submitting answers if WS drops
  app.post('/api/rooms/:pin/answer', (req, res) => {
    const room = rooms.get(String(req.params.pin));
    if (!room) {
      res.status(404).json({ error: 'errors.room.notFound' });
      return;
    }
    const ok = processPlayerAnswer(room, String(req.body?.playerId), String(req.body?.optionId));
    res.json({ ok, room: sanitizeRoom(room) });
  });

  // Mount Vite middleware in dev, static dist in prod
  const server = http.createServer(app);

  // Attach WebSocket server in noServer mode so we ONLY handle /ws upgrades
  // and never destroy Vite HMR or proxy WebSocket upgrade sockets.
  const wss = new WebSocketServer({ noServer: true });
  server.on('upgrade', (req, socket, head) => {
    const pathname = (req.url || '').split('?')[0];
    if (pathname !== '/ws') return;
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', (ws) => {
    const socketId = `ws-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    let attachedPin: string | null = null;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (!msg || typeof msg.type !== 'string') return;

        if (msg.type === 'room:subscribe') {
          const pin = String(msg.pin || '');
          const room = rooms.get(pin);
          if (!room) {
            ws.send(JSON.stringify({ type: 'error', code: 'errors.room.notFound' }));
            return;
          }
          attachedPin = pin;
          const isHost = msg.role === 'host' && msg.hostToken === room.hostToken;
          const playerId = typeof msg.playerId === 'string' ? msg.playerId : undefined;
          room.sockets.set(socketId, { ws, role: isHost ? 'host' : 'player', playerId });

          if (playerId) {
            const p = room.players.get(playerId);
            if (p) {
              p.connected = true;
              broadcastRoomBatched(room, 'lobby:update');
            }
          }
          ws.send(JSON.stringify({ type: 'room:state', room: sanitizeRoom(room) }));
          return;
        }

        if (!attachedPin) return;
        const room = rooms.get(attachedPin);
        if (!room) return;
        const clientMeta = room.sockets.get(socketId);
        if (!clientMeta) return;

        if (msg.type === 'host:start' && clientMeta.role === 'host') {
          startQuestion(room, 0);
        } else if (msg.type === 'host:reveal' && clientMeta.role === 'host') {
          revealResults(room);
        } else if (msg.type === 'host:next' && clientMeta.role === 'host') {
          startQuestion(room, room.questionIndex + 1);
        } else if (msg.type === 'host:pause' && clientMeta.role === 'host') {
          pauseRoom(room);
        } else if (msg.type === 'host:resume' && clientMeta.role === 'host') {
          resumeRoom(room);
        } else if (msg.type === 'answer:submit' && clientMeta.playerId) {
          processPlayerAnswer(room, clientMeta.playerId, String(msg.optionId || ''));
        }
      } catch {
        // Ignore malformed messages
      }
    });

    ws.on('close', () => {
      if (!attachedPin) return;
      const room = rooms.get(attachedPin);
      if (!room) return;
      const meta = room.sockets.get(socketId);
      room.sockets.delete(socketId);
      if (meta?.playerId) {
        const p = room.players.get(meta.playerId);
        if (p) {
          p.connected = false;
          broadcastRoomBatched(room, 'lobby:update');
        }
      }
    });
  });

  // Periodic room cleanup (remove rooms older than 2 hours)
  setInterval(() => {
    const cutoff = Date.now() - 2 * 60 * 60 * 1000;
    for (const [pin, room] of rooms.entries()) {
      if (room.createdAt < cutoff && room.sockets.size === 0) {
        if (room.timerHandle) clearTimeout(room.timerHandle);
        if (room.broadcastTimer) clearTimeout(room.broadcastTimer);
        rooms.delete(pin);
      }
    }
  }, 15 * 60 * 1000);

  if (!isProd) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    if (hmrDisabled) {
      // Vite 8 still injects /@vite/client pointing at ws://host:24678 even when
      // hmr/ws are false in middlewareMode. Serve a lightweight shim that keeps
      // CSS injection and HMR context APIs intact without opening a dead socket.
      app.get('/@vite/client', (_req, res) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url) { return url; }
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`.trimStart());
      });
    }

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : true,
        ws: hmrDisabled ? false : { server, path: '/__vite_hmr' },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir, { maxAge: '1d', etag: true }));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`QuizVerse Qazaqstan server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
