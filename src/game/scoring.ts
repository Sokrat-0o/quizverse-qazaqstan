import type {
  CategoryKey,
  PlayerProgress,
  QuizQuestion,
  ScoreResult,
  ScoringRules,
  TopicStat,
} from '../types/quiz';

/**
 * Pure server-compatible scoring formula with anti-cheat time clamping.
 * Base points + linear speed bonus * streak multiplier (up to 2.0x).
 */
export function calculateAnswerScore(
  isCorrect: boolean,
  rules: ScoringRules,
): ScoreResult {
  const safeTimeLimitMs = Math.max(1000, rules.timeLimitSec * 1000);
  // Anti-cheat clamp: negative or oversized client elapsed times are bounded.
  const clampedElapsedMs = Math.min(Math.max(0, rules.elapsedMs), safeTimeLimitMs);

  if (!isCorrect) {
    const pct = rules.penaltyPercent !== undefined ? Math.max(0, Math.min(100, rules.penaltyPercent)) : 25;
    return {
      points: rules.penaltyWrong ? -Math.round((Math.max(0, rules.basePoints) * pct) / 100) : 0,
      base: 0,
      speedBonus: 0,
      multiplier: 1,
      newStreak: 0,
    };
  }

  const newStreak = Math.max(0, rules.streak) + 1;
  const streakEnabled = rules.streakMultiplierEnabled !== false;
  const step = rules.streakStep !== undefined ? Math.max(0, Math.min(0.5, rules.streakStep)) : 0.1;
  const cap = rules.streakCap !== undefined ? Math.max(1, Math.min(3, rules.streakCap)) : 2;
  const multiplier = streakEnabled
    ? Math.min(cap, 1 + Math.max(0, newStreak - 1) * step)
    : 1;
  const ratioLeft = 1 - clampedElapsedMs / safeTimeLimitMs;
  const speedBonus = rules.speedBonusEnabled
    ? Math.round(Math.max(0, rules.maxSpeedBonus) * ratioLeft)
    : 0;
  const base = Math.max(0, rules.basePoints);
  const points = Math.round((base + speedBonus) * multiplier);

  return {
    points,
    base,
    speedBonus,
    multiplier: Number(multiplier.toFixed(1)),
    newStreak,
  };
}

/**
 * Wager mode settlement helper.
 */
export function applyWager(currentScore: number, wager: number, isCorrect: boolean): number {
  const safeWager = Math.max(0, Math.min(Math.round(wager), Math.max(500, currentScore)));
  return isCorrect ? currentScore + safeWager : Math.max(0, currentScore - safeWager);
}

/**
 * Compute accuracy percentage safely as an integer (0..100).
 */
export function computeAccuracy(correct: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((Math.min(Math.max(0, correct), total) / total) * 100);
}

/**
 * Deterministic daily seed from YYYY-MM-DD so everyone gets the same daily challenge.
 */
export function getDailySeedIndex(dateStr: string, poolSize: number, count = 5): number[] {
  if (poolSize <= 0) return [];
  let hash = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const indices: number[] = [];
  const used = new Set<number>();
  const target = Math.min(count, poolSize);
  let step = 0;
  while (indices.length < target && step < poolSize * 4) {
    hash ^= step * 2654435761;
    hash = Math.imul(hash, 1597334677);
    const idx = Math.abs(hash) % poolSize;
    if (!used.has(idx)) {
      used.add(idx);
      indices.push(idx);
    }
    step++;
  }
  return indices;
}

/**
 * Identify weakest categories sorted by lowest accuracy (only categories with answers).
 */
export function getWeakTopics(
  topicStats: Record<CategoryKey, TopicStat>,
): Array<{ category: CategoryKey; accuracy: number; total: number }> {
  return (Object.values(topicStats) as TopicStat[])
    .filter((s) => s.total > 0)
    .map((s) => ({
      category: s.category,
      accuracy: computeAccuracy(s.correct, s.total),
      total: s.total,
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);
}

/**
 * Evaluate which achievement badges should be unlocked.
 */
export function evaluateBadges(progress: PlayerProgress, modePlayed?: string): string[] {
  const unlocked = new Set(progress.unlockedBadges);
  if (progress.gamesPlayed >= 1) unlocked.add('first_win');
  if (progress.bestStreak >= 3) unlocked.add('streak_3');
  if (progress.totalScore >= 1500) unlocked.add('dombra_master');
  if (progress.gamesPlayed >= 3) unlocked.add('shanyrak_keeper');
  if (modePlayed === 'matching' || modePlayed === 'crossword') {
    unlocked.add('caravan_guide');
  }
  if (progress.totalAnswered >= 5 && computeAccuracy(progress.totalCorrect, progress.totalAnswered) >= 80) {
    unlocked.add('lighthouse_ace');
  }
  return Array.from(unlocked);
}

/**
 * Export quiz questions to safe RFC-4180 CSV.
 */
export function questionsToCsv(questions: QuizQuestion[]): string {
  const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const header = ['category', 'prompt', 'optA', 'optB', 'optC', 'optD', 'correct', 'timeLimitSec', 'explanation'].join(',');
  const rows = questions.map((q) => {
    const opts = [0, 1, 2, 3].map((i) => q.options[i]?.text ?? '');
    const correctIdx = Math.max(0, q.options.findIndex((o) => o.isCorrect));
    const correctLetter = ['A', 'B', 'C', 'D'][correctIdx] ?? 'A';
    return [
      esc(q.category),
      esc(q.prompt),
      esc(opts[0]),
      esc(opts[1]),
      esc(opts[2]),
      esc(opts[3]),
      esc(correctLetter),
      String(q.timeLimitSec || 20),
      esc(q.explanation ?? ''),
    ].join(',');
  });
  return [header, ...rows].join('\n');
}

/**
 * Minimal CSV parser supporting quoted fields for importing question packs.
 */
export function csvToQuestions(csvText: string): QuizQuestion[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"' && line[i + 1] === '"' && inQuotes) {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  };

  const validCats: CategoryKey[] = ['leksika', 'grammatika', 'maqal', 'tarih', 'geografiya'];
  const letterMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };

  return lines.slice(1).map((line, idx) => {
    const cols = parseLine(line);
    const rawCat = (cols[0] ?? 'leksika').toLowerCase() as CategoryKey;
    const category = validCats.includes(rawCat) ? rawCat : 'leksika';
    const correctIdx = letterMap[(cols[6] ?? 'A').toUpperCase()] ?? 0;
    const optTexts = [cols[2] ?? '', cols[3] ?? '', cols[4] ?? '', cols[5] ?? ''].filter(Boolean);
    const safeOpts = optTexts.length >= 2 ? optTexts : ['True', 'False'];
    return {
      id: `imp-${Date.now()}-${idx}`,
      type: 'single' as const,
      category,
      prompt: cols[1] || `#${idx + 1}`,
      options: safeOpts.map((text, oi) => ({
        id: String.fromCharCode(97 + oi),
        text,
        isCorrect: oi === Math.min(correctIdx, safeOpts.length - 1),
      })),
      timeLimitSec: Math.max(5, Math.min(120, Number(cols[7]) || 20)),
      basePoints: 1000,
      explanation: cols[8] || '',
      difficulty: 1 as const,
    };
  });
}

/**
 * Generate a random 6-digit room PIN for Kahoot live mode.
 */
export function generateRoomPin(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function createDefaultProgress(): PlayerProgress {
  const emptyTopic = (category: CategoryKey): TopicStat => ({
    category,
    total: 0,
    correct: 0,
    totalTimeMs: 0,
  });
  return {
    nickname: '',
    avatarIcon: 'eagle',
    totalScore: 0,
    gamesPlayed: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    bestStreak: 0,
    dailyStreak: 0,
    lastDailyDate: '',
    unlockedBadges: [],
    topicStats: {
      leksika: emptyTopic('leksika'),
      grammatika: emptyTopic('grammatika'),
      maqal: emptyTopic('maqal'),
      tarih: emptyTopic('tarih'),
      geografiya: emptyTopic('geografiya'),
    },
    recentResults: [],
  };
}
