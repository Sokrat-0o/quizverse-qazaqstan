export type Lang = 'kk' | 'ru' | 'en';

export type CategoryKey =
  | 'leksika'
  | 'grammatika'
  | 'maqal'
  | 'tarih'
  | 'geografiya';

export type QuestionType =
  | 'single'
  | 'multi'
  | 'true_false'
  | 'text'
  | 'audio'
  | 'image'
  | 'matching'
  | 'sorting';

export type GameModeId =
  | 'kahoot'
  | 'classic'
  | 'exam'
  | 'sprint'
  | 'duel'
  | 'team'
  | 'async'
  | 'matching'
  | 'sorting'
  | 'fill_blank'
  | 'anagram'
  | 'crossword'
  | 'odd_one'
  | 'true_false'
  | 'audio'
  | 'picture_word'
  | 'sequence'
  | 'memory'
  | 'wager'
  | 'wheel'
  | 'boss'
  | 'tournament'
  | 'marathon'
  | 'daily';

export type ModeGroup = 'live' | 'puzzle' | 'meta';

export type ViewRoute =
  | 'landing'
  | 'hub'
  | 'play'
  | 'live_host'
  | 'live_join'
  | 'constructor'
  | 'profile'
  | 'docs';

export interface QuestionOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  category: CategoryKey;
  prompt: string;
  promptRu?: string;
  promptEn?: string;
  options: QuestionOption[];
  correctText?: string;
  explanation?: string;
  hint?: string;
  tags?: string[];
  timeLimitSec: number;
  basePoints: number;
  audioText?: string;
  svgIcon?: string;
  difficulty: 1 | 2 | 3;
}

export type Visibility = 'private' | 'link' | 'public';

export interface GameSettings {
  timePerQuestionSec: number;
  totalGameTimeSec: number;
  basePoints: number;
  maxSpeedBonus: number;
  speedBonusEnabled: boolean;
  penaltyWrong: boolean;
  penaltyPercent: number;
  streakMultiplierEnabled: boolean;
  streakStep: number;
  streakCap: number;
  wagerEnabled: boolean;
  questionCount: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showCorrectAnswer: boolean;
  showExplanation: boolean;
  showLeaderboardAfterEach: boolean;
  allowPause: boolean;
  maxAttempts: number;
  passThresholdPercent: number;
  lives: number;
  teamMode: boolean;
  categories: CategoryKey[];
  questionTypes: QuestionType[];
  tags: string[];
  hintsEnabled: boolean;
  mediaEnabled: boolean;
}

export interface GamePreset {
  id: string;
  code: string;
  title: string;
  description: string;
  mode: GameModeId;
  bankId: string;
  selectedQuestionIds: string[];
  settings: GameSettings;
  visibility: Visibility;
  author: string;
  createdAt: string;
}

export interface QuizGame {
  id: string;
  code: string;
  title: string;
  description: string;
  author: string;
  visibility: Visibility;
  defaultMode: GameModeId;
  shuffleQuestions: boolean;
  penaltyWrong: boolean;
  speedBonus: boolean;
  settings?: GameSettings;
  questions: QuizQuestion[];
  createdAt: string;
}

export interface ScoringRules {
  basePoints: number;
  maxSpeedBonus: number;
  timeLimitSec: number;
  elapsedMs: number;
  streak: number;
  penaltyWrong: boolean;
  speedBonusEnabled: boolean;
  penaltyPercent?: number;
  streakMultiplierEnabled?: boolean;
  streakStep?: number;
  streakCap?: number;
}

export interface ScoreResult {
  points: number;
  base: number;
  speedBonus: number;
  multiplier: number;
  newStreak: number;
}

export interface TopicStat {
  category: CategoryKey;
  total: number;
  correct: number;
  totalTimeMs: number;
}

export interface PlayerProgress {
  nickname: string;
  avatarIcon: string;
  totalScore: number;
  gamesPlayed: number;
  totalAnswered: number;
  totalCorrect: number;
  bestStreak: number;
  dailyStreak: number;
  lastDailyDate: string;
  unlockedBadges: string[];
  topicStats: Record<CategoryKey, TopicStat>;
  recentResults: Array<{
    id: string;
    mode: GameModeId;
    title: string;
    score: number;
    accuracy: number;
    date: string;
  }>;
}

export interface LeaderboardEntry {
  id: string;
  nickname: string;
  mode: string;
  score: number;
  accuracy: number;
  date: string;
  team?: string;
}

export interface AchievementDef {
  id: string;
  title: Record<Lang, string>;
  desc: Record<Lang, string>;
  color: string;
  icon: 'star' | 'dombra' | 'shanyrak' | 'eagle' | 'camel' | 'lighthouse';
}

export interface MatchingPair {
  id: string;
  left: string;
  right: string;
  category: CategoryKey;
}

export interface SortingPuzzle {
  id: string;
  title: string;
  groups: Array<{ id: string; label: string; color: string }>;
  items: Array<{ id: string; text: string; groupId: string }>;
}

export interface AnagramItem {
  id: string;
  word: string;
  hint: string;
  category: CategoryKey;
}

export interface FillBlankItem {
  id: string;
  before: string;
  blank: string;
  after: string;
  options: string[];
  category: CategoryKey;
}

export interface OddOneOutItem {
  id: string;
  prompt: string;
  items: string[];
  oddIndex: number;
  reason: string;
  category: CategoryKey;
}

export interface TrueFalseItem {
  id: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
  category: CategoryKey;
}

export interface SequenceItem {
  id: string;
  title: string;
  steps: Array<{ id: string; label: string; yearOrOrder: string }>;
}

export interface LivePlayer {
  id: string;
  name: string;
  team?: 'tulpar' | 'qyran';
  score: number;
  streak: number;
  connected: boolean;
  answeredCurrent: boolean;
  lastPoints: number;
  lastCorrect: boolean | null;
}

export interface LiveRoomState {
  pin: string;
  quizId: string;
  bankId: string;
  quizTitle: string;
  mode: GameModeId;
  phase: 'lobby' | 'question' | 'results' | 'ended';
  paused: boolean;
  questionIndex: number;
  totalQuestions: number;
  questionStartedAt: number | null;
  timeLimitSec: number;
  currentQuestion: Omit<QuizQuestion, 'options'> & {
    options: Array<{ id: string; text: string }>;
  } | null;
  revealedCorrectOptionIds: string[];
  answerCounts: Record<string, number>;
  players: LivePlayer[];
  teamMode: boolean;
  settings: GameSettings;
  explanation?: string;
}

export interface AsyncChallenge {
  code: string;
  quizId: string;
  quizTitle: string;
  creator: string;
  targetScore: number;
  createdAt: string;
  attempts: Array<{ nickname: string; score: number; accuracy: number; date: string }>;
}

export interface AuthUser {
  id: string;
  login: string;
  createdAt: string;
}

