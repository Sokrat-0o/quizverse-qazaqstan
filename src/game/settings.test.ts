import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateAnswerScore } from './scoring';
import {
  applySettingsToQuestions,
  getDefaultSettingsForMode,
  isLiveSupportedMode,
  LIVE_SUPPORTED_MODES,
  LiveRoomCreateSchema,
  validateGameSettings,
} from './settings';
import type { QuizQuestion } from '../types/quiz';

const SAMPLE_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    type: 'single',
    category: 'leksika',
    prompt: 'Q1',
    hint: 'Hint 1',
    tags: ['grade-7', 'vocab'],
    svgIcon: 'dombra',
    audioText: 'Audio 1',
    options: [
      { id: 'a', text: 'A', isCorrect: true },
      { id: 'b', text: 'B', isCorrect: false },
    ],
    timeLimitSec: 20,
    basePoints: 1000,
    difficulty: 1,
  },
  {
    id: 'q2',
    type: 'audio',
    category: 'tarih',
    prompt: 'Q2',
    hint: 'Hint 2',
    tags: ['grade-8'],
    audioText: 'Audio 2',
    options: [
      { id: 'a', text: 'A2', isCorrect: true },
      { id: 'b', text: 'B2', isCorrect: false },
    ],
    timeLimitSec: 15,
    basePoints: 800,
    difficulty: 2,
  },
  {
    id: 'q3',
    type: 'image',
    category: 'geografiya',
    prompt: 'Q3',
    tags: ['grade-7'],
    svgIcon: 'yurt',
    options: [
      { id: 'a', text: 'A3', isCorrect: true },
      { id: 'b', text: 'B3', isCorrect: false },
    ],
    timeLimitSec: 25,
    basePoints: 900,
    difficulty: 1,
  },
];

test('per-mode defaults reflect distinct game mechanics', () => {
  const kahoot = getDefaultSettingsForMode('kahoot');
  const exam = getDefaultSettingsForMode('exam');
  const sprint = getDefaultSettingsForMode('sprint');

  assert.equal(kahoot.timePerQuestionSec, 20);
  assert.equal(kahoot.showLeaderboardAfterEach, true);
  assert.equal(exam.totalGameTimeSec, 600);
  assert.equal(exam.showCorrectAnswer, false);
  assert.equal(exam.maxAttempts, 1);
  assert.equal(sprint.totalGameTimeSec, 60);
  assert.equal(sprint.shuffleQuestions, true);
});

test('validateGameSettings enforces Zod bounds and throws semantic error key', () => {
  const valid = validateGameSettings('kahoot', {
    timePerQuestionSec: 30,
    penaltyPercent: 40,
    passThresholdPercent: 75,
  });
  assert.equal(valid.timePerQuestionSec, 30);
  assert.equal(valid.penaltyPercent, 40);
  assert.equal(valid.passThresholdPercent, 75);

  assert.throws(
    () => validateGameSettings('kahoot', { timePerQuestionSec: 999 }),
    /errors\.settings\.invalid/,
  );
  assert.throws(
    () => validateGameSettings('kahoot', { basePoints: 5 }),
    /errors\.settings\.invalid/,
  );
});

test('isLiveSupportedMode matches LIVE_SUPPORTED_MODES accurately', () => {
  assert.equal(isLiveSupportedMode('kahoot'), true);
  assert.equal(isLiveSupportedMode('exam'), true);
  assert.equal(isLiveSupportedMode('team'), true);
  assert.equal(isLiveSupportedMode('crossword'), false);
  assert.equal(isLiveSupportedMode('memory'), false);
  assert.equal(isLiveSupportedMode('daily'), false);
  assert.ok(LIVE_SUPPORTED_MODES.includes('wager'));
  assert.ok(!LIVE_SUPPORTED_MODES.includes('marathon'));

  const parsed = LiveRoomCreateSchema.safeParse({
    bankId: 'qpack-kazakh-20',
    mode: 'exam',
    selectedQuestionIds: ['q1', 'q2'],
    settings: { timePerQuestionSec: 15 },
  });
  assert.equal(parsed.success, true);
});

test('applySettingsToQuestions filters, preserves selectedIds order, caps count, and strips hints/media', () => {
  const base = getDefaultSettingsForMode('classic');

  const byOrder = applySettingsToQuestions(
    SAMPLE_QUESTIONS,
    { ...base, shuffleQuestions: false, questionCount: 2 },
    { selectedIds: ['q3', 'q1'] },
  );
  assert.deepEqual(
    byOrder.map((q) => q.id),
    ['q3', 'q1'],
  );

  const byTag = applySettingsToQuestions(SAMPLE_QUESTIONS, {
    ...base,
    tags: ['grade-8'],
    hintsEnabled: false,
    mediaEnabled: false,
    timePerQuestionSec: 35,
    basePoints: 1500,
  });
  assert.equal(byTag.length, 1);
  assert.equal(byTag[0].id, 'q2');
  assert.equal(byTag[0].hint, undefined);
  assert.equal(byTag[0].audioText, undefined);
  assert.equal(byTag[0].timeLimitSec, 35);
  assert.equal(byTag[0].basePoints, 1500);

  const byCategory = applySettingsToQuestions(SAMPLE_QUESTIONS, {
    ...base,
    categories: ['leksika', 'geografiya'],
    questionTypes: ['image'],
  });
  assert.deepEqual(
    byCategory.map((q) => q.id),
    ['q3'],
  );
});

test('calculateAnswerScore respects custom penaltyPercent, streakMultiplierEnabled, streakStep, streakCap', () => {
  const wrongCustom = calculateAnswerScore(false, {
    basePoints: 1000,
    maxSpeedBonus: 500,
    timeLimitSec: 20,
    elapsedMs: 5000,
    streak: 2,
    penaltyWrong: true,
    speedBonusEnabled: true,
    penaltyPercent: 40,
  });
  assert.equal(wrongCustom.points, -400);
  assert.equal(wrongCustom.newStreak, 0);

  const noStreak = calculateAnswerScore(true, {
    basePoints: 1000,
    maxSpeedBonus: 0,
    timeLimitSec: 20,
    elapsedMs: 5000,
    streak: 5,
    penaltyWrong: false,
    speedBonusEnabled: false,
    streakMultiplierEnabled: false,
  });
  assert.equal(noStreak.points, 1000);
  assert.equal(noStreak.multiplier, 1);

  const capped = calculateAnswerScore(true, {
    basePoints: 1000,
    maxSpeedBonus: 0,
    timeLimitSec: 20,
    elapsedMs: 5000,
    streak: 10,
    penaltyWrong: false,
    speedBonusEnabled: false,
    streakMultiplierEnabled: true,
    streakStep: 0.2,
    streakCap: 1.5,
  });
  assert.equal(capped.multiplier, 1.5);
  assert.equal(capped.points, 1500);
});
