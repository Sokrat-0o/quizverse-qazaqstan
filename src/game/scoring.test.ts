import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyWager,
  calculateAnswerScore,
  computeAccuracy,
  createDefaultProgress,
  csvToQuestions,
  evaluateBadges,
  getDailySeedIndex,
  getWeakTopics,
  questionsToCsv,
} from './scoring';
import { KAZAKH_QUESTIONS } from '../data/kazakhContent';

test('calculateAnswerScore awards base + speed bonus + streak multiplier', () => {
  const fast = calculateAnswerScore(true, {
    basePoints: 1000,
    maxSpeedBonus: 500,
    timeLimitSec: 20,
    elapsedMs: 0,
    streak: 2,
    penaltyWrong: false,
    speedBonusEnabled: true,
  });
  assert.equal(fast.newStreak, 3);
  assert.equal(fast.multiplier, 1.2);
  assert.equal(fast.speedBonus, 500);
  assert.equal(fast.points, 1800);
});

test('calculateAnswerScore clamps negative or expired elapsedMs (anti-cheat)', () => {
  const negative = calculateAnswerScore(true, {
    basePoints: 1000,
    maxSpeedBonus: 500,
    timeLimitSec: 10,
    elapsedMs: -5000,
    streak: 0,
    penaltyWrong: false,
    speedBonusEnabled: true,
  });
  assert.equal(negative.speedBonus, 500);

  const late = calculateAnswerScore(true, {
    basePoints: 1000,
    maxSpeedBonus: 500,
    timeLimitSec: 10,
    elapsedMs: 99999,
    streak: 0,
    penaltyWrong: false,
    speedBonusEnabled: true,
  });
  assert.equal(late.speedBonus, 0);
  assert.equal(late.points, 1000);
});

test('calculateAnswerScore resets streak and applies optional penalty on wrong answer', () => {
  const wrongNoPenalty = calculateAnswerScore(false, {
    basePoints: 1000,
    maxSpeedBonus: 500,
    timeLimitSec: 20,
    elapsedMs: 2000,
    streak: 5,
    penaltyWrong: false,
    speedBonusEnabled: true,
  });
  assert.equal(wrongNoPenalty.points, 0);
  assert.equal(wrongNoPenalty.newStreak, 0);

  const wrongWithPenalty = calculateAnswerScore(false, {
    basePoints: 1000,
    maxSpeedBonus: 500,
    timeLimitSec: 20,
    elapsedMs: 2000,
    streak: 5,
    penaltyWrong: true,
    speedBonusEnabled: true,
  });
  assert.equal(wrongWithPenalty.points, -250);
  assert.equal(wrongWithPenalty.newStreak, 0);
});

test('getDailySeedIndex is deterministic per date and unique', () => {
  const a = getDailySeedIndex('2026-12-23', 20, 5);
  const b = getDailySeedIndex('2026-12-23', 20, 5);
  const c = getDailySeedIndex('2026-12-24', 20, 5);
  assert.deepEqual(a, b);
  assert.equal(new Set(a).size, 5);
  assert.notDeepEqual(a, c);
});

test('questionsToCsv and csvToQuestions preserve Kazakh glyphs and correct options', () => {
  const sample = KAZAKH_QUESTIONS.slice(0, 3);
  const csv = questionsToCsv(sample);
  const parsed = csvToQuestions(csv);
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].prompt, sample[0].prompt);
  assert.equal(parsed[1].options.find((o) => o.isCorrect)?.text, 'Хан Тәңірі');
});

test('applyWager handles win and loss without dropping below zero', () => {
  assert.equal(applyWager(1000, 250, true), 1250);
  assert.equal(applyWager(100, 500, false), 0);
});

test('getWeakTopics and evaluateBadges compute expected rankings and unlocks', () => {
  const prog = createDefaultProgress();
  prog.gamesPlayed = 3;
  prog.totalScore = 2000;
  prog.totalAnswered = 10;
  prog.totalCorrect = 8;
  prog.bestStreak = 4;
  prog.topicStats.maqal = { category: 'maqal', total: 4, correct: 1, totalTimeMs: 10000 };
  prog.topicStats.tarih = { category: 'tarih', total: 4, correct: 4, totalTimeMs: 8000 };

  const weak = getWeakTopics(prog.topicStats);
  assert.equal(weak[0].category, 'maqal');
  assert.equal(weak[0].accuracy, 25);
  assert.equal(computeAccuracy(8, 10), 80);

  const badges = evaluateBadges(prog, 'matching');
  assert.ok(badges.includes('first_win'));
  assert.ok(badges.includes('streak_3'));
  assert.ok(badges.includes('dombra_master'));
  assert.ok(badges.includes('shanyrak_keeper'));
  assert.ok(badges.includes('caravan_guide'));
  assert.ok(badges.includes('lighthouse_ace'));
});
