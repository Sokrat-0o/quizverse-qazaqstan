import { z } from 'zod';
import type {
  CategoryKey,
  GameModeId,
  GamePreset,
  GameSettings,
  QuestionType,
  QuizQuestion,
} from '../types/quiz';

export const ALL_CATEGORIES: CategoryKey[] = [
  'leksika',
  'grammatika',
  'maqal',
  'tarih',
  'geografiya',
];

export const ALL_QUESTION_TYPES: QuestionType[] = [
  'single',
  'multi',
  'true_false',
  'text',
  'audio',
  'image',
  'matching',
  'sorting',
];

export const ALL_GAME_MODES: GameModeId[] = [
  'kahoot',
  'classic',
  'exam',
  'sprint',
  'duel',
  'team',
  'async',
  'matching',
  'sorting',
  'fill_blank',
  'anagram',
  'crossword',
  'odd_one',
  'true_false',
  'audio',
  'picture_word',
  'sequence',
  'memory',
  'wager',
  'wheel',
  'boss',
  'tournament',
  'marathon',
  'daily',
];

export const CategoryKeySchema = z.enum([
  'leksika',
  'grammatika',
  'maqal',
  'tarih',
  'geografiya',
]);

export const QuestionTypeSchema = z.enum([
  'single',
  'multi',
  'true_false',
  'text',
  'audio',
  'image',
  'matching',
  'sorting',
]);

export const GameModeIdSchema = z.enum([
  'kahoot',
  'classic',
  'exam',
  'sprint',
  'duel',
  'team',
  'async',
  'matching',
  'sorting',
  'fill_blank',
  'anagram',
  'crossword',
  'odd_one',
  'true_false',
  'audio',
  'picture_word',
  'sequence',
  'memory',
  'wager',
  'wheel',
  'boss',
  'tournament',
  'marathon',
  'daily',
]);

export const VisibilitySchema = z.enum(['private', 'link', 'public']);

export const GameSettingsSchema = z.object({
  timePerQuestionSec: z.number().int().min(0).max(120).default(20),
  totalGameTimeSec: z.number().int().min(0).max(1800).default(0),
  basePoints: z.number().int().min(100).max(5000).default(1000),
  maxSpeedBonus: z.number().int().min(0).max(2000).default(500),
  speedBonusEnabled: z.boolean().default(true),
  penaltyWrong: z.boolean().default(false),
  penaltyPercent: z.number().int().min(0).max(100).default(25),
  streakMultiplierEnabled: z.boolean().default(true),
  streakStep: z.number().min(0).max(0.5).default(0.1),
  streakCap: z.number().min(1).max(3).default(2),
  wagerEnabled: z.boolean().default(false),
  questionCount: z.number().int().min(1).max(50).default(10),
  shuffleQuestions: z.boolean().default(false),
  shuffleOptions: z.boolean().default(false),
  showCorrectAnswer: z.boolean().default(true),
  showExplanation: z.boolean().default(true),
  showLeaderboardAfterEach: z.boolean().default(true),
  allowPause: z.boolean().default(true),
  maxAttempts: z.number().int().min(1).max(10).default(3),
  passThresholdPercent: z.number().int().min(0).max(100).default(60),
  lives: z.number().int().min(1).max(9).default(3),
  teamMode: z.boolean().default(false),
  categories: z.array(CategoryKeySchema).default([]),
  questionTypes: z.array(QuestionTypeSchema).default([]),
  tags: z.array(z.string().trim().min(1).max(32)).max(20).default([]),
  hintsEnabled: z.boolean().default(true),
  mediaEnabled: z.boolean().default(true),
});

export type SettingFieldKey = keyof GameSettings;

export interface ModeCapability {
  supportsLive: boolean;
  fields: SettingFieldKey[];
  defaults: Partial<GameSettings>;
}

const COMMON_QUIZ_FIELDS: SettingFieldKey[] = [
  'timePerQuestionSec',
  'totalGameTimeSec',
  'basePoints',
  'maxSpeedBonus',
  'speedBonusEnabled',
  'penaltyWrong',
  'penaltyPercent',
  'streakMultiplierEnabled',
  'streakStep',
  'streakCap',
  'questionCount',
  'shuffleQuestions',
  'shuffleOptions',
  'showCorrectAnswer',
  'showExplanation',
  'allowPause',
  'maxAttempts',
  'passThresholdPercent',
  'categories',
  'questionTypes',
  'tags',
  'hintsEnabled',
  'mediaEnabled',
];

const LIVE_EXTRA_FIELDS: SettingFieldKey[] = [
  'showLeaderboardAfterEach',
  'teamMode',
  'wagerEnabled',
];

const PUZZLE_BASE_FIELDS: SettingFieldKey[] = [
  'timePerQuestionSec',
  'totalGameTimeSec',
  'basePoints',
  'speedBonusEnabled',
  'penaltyWrong',
  'penaltyPercent',
  'streakMultiplierEnabled',
  'questionCount',
  'shuffleQuestions',
  'showCorrectAnswer',
  'showExplanation',
  'allowPause',
  'hintsEnabled',
  'categories',
  'tags',
];

export const MODE_CAPABILITIES: Record<GameModeId, ModeCapability> = {
  kahoot: {
    supportsLive: true,
    fields: [...COMMON_QUIZ_FIELDS, ...LIVE_EXTRA_FIELDS],
    defaults: {
      timePerQuestionSec: 20,
      showLeaderboardAfterEach: true,
      speedBonusEnabled: true,
      shuffleQuestions: false,
      questionCount: 10,
    },
  },
  classic: {
    supportsLive: true,
    fields: [...COMMON_QUIZ_FIELDS, 'showLeaderboardAfterEach'],
    defaults: {
      timePerQuestionSec: 20,
      speedBonusEnabled: true,
      showExplanation: true,
      questionCount: 10,
    },
  },
  exam: {
    supportsLive: true,
    fields: [
      'totalGameTimeSec',
      'basePoints',
      'penaltyWrong',
      'penaltyPercent',
      'questionCount',
      'shuffleQuestions',
      'shuffleOptions',
      'showCorrectAnswer',
      'showExplanation',
      'maxAttempts',
      'passThresholdPercent',
      'allowPause',
      'categories',
      'questionTypes',
      'tags',
      'hintsEnabled',
      'mediaEnabled',
    ],
    defaults: {
      timePerQuestionSec: 0,
      totalGameTimeSec: 600,
      speedBonusEnabled: false,
      streakMultiplierEnabled: false,
      showCorrectAnswer: false,
      showExplanation: false,
      passThresholdPercent: 70,
      maxAttempts: 1,
      questionCount: 15,
    },
  },
  sprint: {
    supportsLive: true,
    fields: [
      'totalGameTimeSec',
      'basePoints',
      'maxSpeedBonus',
      'speedBonusEnabled',
      'penaltyWrong',
      'penaltyPercent',
      'streakMultiplierEnabled',
      'streakStep',
      'streakCap',
      'shuffleQuestions',
      'shuffleOptions',
      'categories',
      'tags',
      'allowPause',
    ],
    defaults: {
      timePerQuestionSec: 0,
      totalGameTimeSec: 60,
      speedBonusEnabled: true,
      shuffleQuestions: true,
      questionCount: 30,
    },
  },
  duel: {
    supportsLive: true,
    fields: [...COMMON_QUIZ_FIELDS, 'showLeaderboardAfterEach'],
    defaults: {
      timePerQuestionSec: 15,
      basePoints: 1000,
      speedBonusEnabled: true,
      questionCount: 10,
      shuffleQuestions: true,
    },
  },
  team: {
    supportsLive: true,
    fields: [...COMMON_QUIZ_FIELDS, ...LIVE_EXTRA_FIELDS],
    defaults: {
      teamMode: true,
      timePerQuestionSec: 20,
      showLeaderboardAfterEach: true,
      questionCount: 12,
    },
  },
  async: {
    supportsLive: false,
    fields: [...COMMON_QUIZ_FIELDS],
    defaults: {
      timePerQuestionSec: 20,
      maxAttempts: 3,
      passThresholdPercent: 60,
      questionCount: 10,
    },
  },
  matching: {
    supportsLive: true,
    fields: [...PUZZLE_BASE_FIELDS, 'showLeaderboardAfterEach', 'teamMode'],
    defaults: {
      timePerQuestionSec: 0,
      totalGameTimeSec: 120,
      basePoints: 300,
      penaltyWrong: true,
      penaltyPercent: 30,
      questionCount: 6,
    },
  },
  sorting: {
    supportsLive: true,
    fields: [...PUZZLE_BASE_FIELDS, 'showLeaderboardAfterEach', 'teamMode'],
    defaults: {
      timePerQuestionSec: 0,
      totalGameTimeSec: 150,
      basePoints: 200,
      questionCount: 9,
    },
  },
  fill_blank: {
    supportsLive: true,
    fields: [...PUZZLE_BASE_FIELDS, 'showLeaderboardAfterEach', 'teamMode'],
    defaults: {
      timePerQuestionSec: 20,
      basePoints: 300,
      questionCount: 6,
    },
  },
  anagram: {
    supportsLive: true,
    fields: [...PUZZLE_BASE_FIELDS, 'showLeaderboardAfterEach'],
    defaults: {
      timePerQuestionSec: 30,
      basePoints: 350,
      hintsEnabled: true,
      questionCount: 5,
    },
  },
  crossword: {
    supportsLive: false,
    fields: [...PUZZLE_BASE_FIELDS],
    defaults: {
      timePerQuestionSec: 0,
      totalGameTimeSec: 300,
      basePoints: 1500,
      hintsEnabled: true,
      questionCount: 5,
    },
  },
  odd_one: {
    supportsLive: true,
    fields: [...PUZZLE_BASE_FIELDS, 'showLeaderboardAfterEach', 'teamMode'],
    defaults: {
      timePerQuestionSec: 18,
      basePoints: 300,
      questionCount: 6,
    },
  },
  true_false: {
    supportsLive: true,
    fields: [...COMMON_QUIZ_FIELDS, 'showLeaderboardAfterEach', 'teamMode'],
    defaults: {
      timePerQuestionSec: 12,
      basePoints: 250,
      questionCount: 8,
    },
  },
  audio: {
    supportsLive: true,
    fields: [...COMMON_QUIZ_FIELDS, 'showLeaderboardAfterEach', 'teamMode'],
    defaults: {
      timePerQuestionSec: 25,
      mediaEnabled: true,
      questionCount: 8,
    },
  },
  picture_word: {
    supportsLive: true,
    fields: [...COMMON_QUIZ_FIELDS, 'showLeaderboardAfterEach', 'teamMode'],
    defaults: {
      timePerQuestionSec: 15,
      mediaEnabled: true,
      questionCount: 5,
    },
  },
  sequence: {
    supportsLive: true,
    fields: [...PUZZLE_BASE_FIELDS, 'showLeaderboardAfterEach'],
    defaults: {
      timePerQuestionSec: 40,
      basePoints: 500,
      questionCount: 4,
    },
  },
  memory: {
    supportsLive: false,
    fields: [...PUZZLE_BASE_FIELDS],
    defaults: {
      timePerQuestionSec: 0,
      totalGameTimeSec: 180,
      basePoints: 200,
      questionCount: 6,
    },
  },
  wager: {
    supportsLive: true,
    fields: [...COMMON_QUIZ_FIELDS, 'wagerEnabled', 'showLeaderboardAfterEach', 'teamMode'],
    defaults: {
      wagerEnabled: true,
      timePerQuestionSec: 20,
      questionCount: 6,
    },
  },
  wheel: {
    supportsLive: true,
    fields: [...COMMON_QUIZ_FIELDS, 'showLeaderboardAfterEach', 'teamMode'],
    defaults: {
      timePerQuestionSec: 20,
      streakMultiplierEnabled: true,
      questionCount: 6,
    },
  },
  boss: {
    supportsLive: true,
    fields: [...COMMON_QUIZ_FIELDS, 'lives', 'showLeaderboardAfterEach', 'teamMode'],
    defaults: {
      lives: 3,
      timePerQuestionSec: 18,
      streakMultiplierEnabled: true,
      questionCount: 8,
    },
  },
  tournament: {
    supportsLive: true,
    fields: [
      'timePerQuestionSec',
      'basePoints',
      'speedBonusEnabled',
      'penaltyWrong',
      'shuffleQuestions',
      'showCorrectAnswer',
      'showLeaderboardAfterEach',
      'teamMode',
      'questionCount',
      'categories',
      'tags',
      'allowPause',
    ],
    defaults: {
      teamMode: true,
      timePerQuestionSec: 20,
      showLeaderboardAfterEach: true,
      questionCount: 8,
    },
  },
  marathon: {
    supportsLive: false,
    fields: [...COMMON_QUIZ_FIELDS, 'lives'],
    defaults: {
      lives: 3,
      timePerQuestionSec: 18,
      shuffleQuestions: true,
      questionCount: 20,
    },
  },
  daily: {
    supportsLive: false,
    fields: [
      'timePerQuestionSec',
      'basePoints',
      'maxSpeedBonus',
      'speedBonusEnabled',
      'streakMultiplierEnabled',
      'questionCount',
      'showCorrectAnswer',
      'showExplanation',
      'categories',
      'tags',
      'hintsEnabled',
    ],
    defaults: {
      timePerQuestionSec: 20,
      questionCount: 5,
      maxAttempts: 1,
    },
  },
};

export const LIVE_SUPPORTED_MODES: GameModeId[] = ALL_GAME_MODES.filter(
  (m) => MODE_CAPABILITIES[m].supportsLive,
);

export function isLiveSupportedMode(mode: GameModeId): boolean {
  return Boolean(MODE_CAPABILITIES[mode]?.supportsLive);
}

export function getDefaultSettingsForMode(mode: GameModeId): GameSettings {
  const base = GameSettingsSchema.parse({});
  const overrides = MODE_CAPABILITIES[mode]?.defaults ?? {};
  return GameSettingsSchema.parse({ ...base, ...overrides });
}

export function validateGameSettings(mode: GameModeId, raw: unknown): GameSettings {
  const defaults = getDefaultSettingsForMode(mode);
  if (!raw || typeof raw !== 'object') return defaults;
  const merged = { ...defaults, ...(raw as Record<string, unknown>) };
  const parsed = GameSettingsSchema.safeParse(merged);
  if (!parsed.success) {
    throw new Error('errors.settings.invalid');
  }
  return parsed.data;
}

export const LiveRoomCreateSchema = z.object({
  bankId: z.string().min(1).max(120).optional(),
  quizId: z.string().min(1).max(120).optional(),
  mode: GameModeIdSchema.default('kahoot'),
  teamMode: z.boolean().optional(),
  selectedQuestionIds: z.array(z.string().min(1).max(120)).max(100).optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
});

export const GamePresetSchema = z.object({
  id: z.string().min(1).max(120).optional(),
  code: z.string().min(2).max(16).optional(),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(300).default(''),
  mode: GameModeIdSchema.default('kahoot'),
  bankId: z.string().min(1).max(120).default('qpack-kazakh-20'),
  selectedQuestionIds: z.array(z.string().min(1).max(120)).max(100).default([]),
  settings: GameSettingsSchema.default(() => GameSettingsSchema.parse({})),
  visibility: VisibilitySchema.default('public'),
  author: z.string().trim().max(60).default(''),
  createdAt: z.string().optional(),
});

function deterministicShuffle<T>(items: T[], seed?: string): T[] {
  const copy = [...items];
  if (!seed) {
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = copy.length - 1; i > 0; i--) {
    h ^= i * 2654435761;
    h = Math.imul(h, 1597334677);
    const j = Math.abs(h) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Apply teacher/host content filters, shuffling, question count cap, and
 * media/hint stripping cleanly before a session starts.
 */
export function applySettingsToQuestions(
  questions: QuizQuestion[],
  settings: GameSettings,
  options?: { selectedIds?: string[]; seed?: string },
): QuizQuestion[] {
  let pool = [...questions];

  if (options?.selectedIds && options.selectedIds.length > 0) {
    const byId = new Map(pool.map((q) => [q.id, q]));
    const ordered: QuizQuestion[] = [];
    for (const id of options.selectedIds) {
      const found = byId.get(id);
      if (found) ordered.push(found);
    }
    if (ordered.length > 0) pool = ordered;
  } else {
    if (settings.categories.length > 0) {
      const catSet = new Set(settings.categories);
      const filtered = pool.filter((q) => catSet.has(q.category));
      if (filtered.length > 0) pool = filtered;
    }
    if (settings.questionTypes.length > 0) {
      const typeSet = new Set(settings.questionTypes);
      const filtered = pool.filter((q) => typeSet.has(q.type));
      if (filtered.length > 0) pool = filtered;
    }
    if (settings.tags.length > 0) {
      const tagSet = new Set(settings.tags.map((t) => t.toLowerCase()));
      const filtered = pool.filter((q) =>
        (q.tags ?? []).some((tag) => tagSet.has(tag.toLowerCase())),
      );
      if (filtered.length > 0) pool = filtered;
    }
  }

  if (settings.shuffleQuestions) {
    pool = deterministicShuffle(pool, options?.seed);
  }

  const limit = Math.max(1, Math.min(50, settings.questionCount || pool.length));
  if (pool.length > limit) {
    pool = pool.slice(0, limit);
  }

  return pool.map((q) => ({
    ...q,
    hint: settings.hintsEnabled ? q.hint : undefined,
    svgIcon: settings.mediaEnabled ? q.svgIcon : undefined,
    audioText: settings.mediaEnabled ? q.audioText : undefined,
    timeLimitSec:
      settings.timePerQuestionSec > 0 ? settings.timePerQuestionSec : q.timeLimitSec,
    basePoints: settings.basePoints,
    options: settings.shuffleOptions
      ? deterministicShuffle(q.options, options?.seed ? `${options.seed}:${q.id}` : undefined)
      : q.options,
  }));
}

