import type { CategoryKey, GameModeId, Lang, ModeGroup } from '../types/quiz';
import { translate } from '../i18n';

export const CATEGORY_COLORS: Record<CategoryKey, string> = {
  leksika: '#2E9CA6',
  grammatika: '#5B8FB9',
  maqal: '#D96B43',
  tarih: '#F2C94C',
  geografiya: '#8FBF6A',
};

export function getCategoryLabel(category: CategoryKey, lang: Lang): string {
  return translate(lang, `category.${category}`);
}

export interface ModeMeta {
  id: GameModeId;
  group: ModeGroup;
  color: string;
  badge?: string;
}

export const GAME_MODES: ModeMeta[] = [
  { id: 'kahoot', group: 'live', color: '#D96B43', badge: 'LIVE' },
  { id: 'classic', group: 'live', color: '#F2C94C' },
  { id: 'exam', group: 'live', color: '#5B8FB9' },
  { id: 'sprint', group: 'live', color: '#2E9CA6' },
  { id: 'duel', group: 'live', color: '#D96B43' },
  { id: 'team', group: 'live', color: '#8FBF6A' },
  { id: 'async', group: 'live', color: '#F2C94C' },
  { id: 'matching', group: 'puzzle', color: '#2E9CA6' },
  { id: 'sorting', group: 'puzzle', color: '#8FBF6A' },
  { id: 'fill_blank', group: 'puzzle', color: '#F2C94C' },
  { id: 'anagram', group: 'puzzle', color: '#D96B43' },
  { id: 'crossword', group: 'puzzle', color: '#5B8FB9' },
  { id: 'odd_one', group: 'puzzle', color: '#D96B43' },
  { id: 'true_false', group: 'puzzle', color: '#2E9CA6' },
  { id: 'audio', group: 'puzzle', color: '#5B8FB9' },
  { id: 'picture_word', group: 'puzzle', color: '#F2C94C' },
  { id: 'sequence', group: 'puzzle', color: '#8FBF6A' },
  { id: 'memory', group: 'puzzle', color: '#2E9CA6' },
  { id: 'wager', group: 'puzzle', color: '#D96B43' },
  { id: 'wheel', group: 'puzzle', color: '#F2C94C' },
  { id: 'boss', group: 'puzzle', color: '#2B2B2B' },
  { id: 'tournament', group: 'meta', color: '#D96B43' },
  { id: 'marathon', group: 'meta', color: '#8FBF6A' },
  { id: 'daily', group: 'meta', color: '#F2C94C', badge: 'DAILY' },
];

export function getModeTitle(id: GameModeId, lang: Lang): string {
  return translate(lang, `mode.${id}.title`);
}

export function getModeDesc(id: GameModeId, lang: Lang): string {
  return translate(lang, `mode.${id}.desc`);
}
