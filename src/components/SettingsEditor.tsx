import React from 'react';
import { RotateCcw } from 'lucide-react';
import type {
  CategoryKey,
  GameModeId,
  GameSettings,
  Lang,
  QuestionType,
} from '../types/quiz';
import { CATEGORY_COLORS, getCategoryLabel } from '../data/i18n';
import {
  ALL_CATEGORIES,
  ALL_QUESTION_TYPES,
  getDefaultSettingsForMode,
  MODE_CAPABILITIES,
  type SettingFieldKey,
} from '../game/settings';
import { translate, type I18nKey } from '../i18n';
import { Plate } from './DesignSystem';

interface SettingsEditorProps {
  mode: GameModeId;
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  lang: Lang;
  compact?: boolean;
}

const TIMING_FIELDS: SettingFieldKey[] = ['timePerQuestionSec', 'totalGameTimeSec'];
const SCORING_FIELDS: SettingFieldKey[] = [
  'basePoints',
  'maxSpeedBonus',
  'speedBonusEnabled',
  'penaltyWrong',
  'penaltyPercent',
  'streakMultiplierEnabled',
  'streakStep',
  'streakCap',
  'wagerEnabled',
];
const FLOW_FIELDS: SettingFieldKey[] = [
  'questionCount',
  'maxAttempts',
  'passThresholdPercent',
  'lives',
  'shuffleQuestions',
  'shuffleOptions',
  'showCorrectAnswer',
  'showExplanation',
  'showLeaderboardAfterEach',
  'allowPause',
  'teamMode',
];
const CONTENT_FIELDS: SettingFieldKey[] = [
  'hintsEnabled',
  'mediaEnabled',
  'categories',
  'questionTypes',
  'tags',
];

function qTypeKey(t: QuestionType): I18nKey {
  return `qtype.${t}` as I18nKey;
}

export default function SettingsEditor({
  mode,
  settings,
  onChange,
  lang,
  compact = false,
}: SettingsEditorProps) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) =>
    translate(lang, key, params);
  const allowed = new Set<SettingFieldKey>(MODE_CAPABILITIES[mode]?.fields ?? []);
  const has = (k: SettingFieldKey) => allowed.has(k);

  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const toggleCategory = (cat: CategoryKey) => {
    const exists = settings.categories.includes(cat);
    update(
      'categories',
      exists
        ? settings.categories.filter((c) => c !== cat)
        : [...settings.categories, cat],
    );
  };

  const toggleQuestionType = (qt: QuestionType) => {
    const exists = settings.questionTypes.includes(qt);
    update(
      'questionTypes',
      exists
        ? settings.questionTypes.filter((t) => t !== qt)
        : [...settings.questionTypes, qt],
    );
  };

  const numInput = (
    key:
      | 'timePerQuestionSec'
      | 'totalGameTimeSec'
      | 'basePoints'
      | 'maxSpeedBonus'
      | 'penaltyPercent'
      | 'streakStep'
      | 'streakCap'
      | 'questionCount'
      | 'maxAttempts'
      | 'passThresholdPercent'
      | 'lives',
    min: number,
    max: number,
    step = 1,
    disabled = false,
  ) => (
    <label key={key} className="block space-y-1">
      <span className="block text-[11px] font-bold uppercase text-[#2B2B2B]/80">
        {tr(`settings.${key}` as I18nKey)}
      </span>
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        value={settings[key]}
        onChange={(e) => {
          const raw = Number(e.target.value);
          if (!Number.isFinite(raw)) return;
          const clamped = Math.max(min, Math.min(max, step === 1 ? Math.round(raw) : raw));
          update(key, clamped as GameSettings[typeof key]);
        }}
        className={`w-full px-3 py-1.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-sm font-bold tabular-nums focus:outline-none focus:bg-[#FFFDF7] ${
          disabled ? 'opacity-50' : ''
        }`}
      />
    </label>
  );

  const checkInput = (
    key:
      | 'speedBonusEnabled'
      | 'penaltyWrong'
      | 'streakMultiplierEnabled'
      | 'wagerEnabled'
      | 'shuffleQuestions'
      | 'shuffleOptions'
      | 'showCorrectAnswer'
      | 'showExplanation'
      | 'showLeaderboardAfterEach'
      | 'allowPause'
      | 'teamMode'
      | 'hintsEnabled'
      | 'mediaEnabled',
    accent = 'accent-[#2E9CA6]',
  ) => (
    <label
      key={key}
      className="flex items-center gap-2 text-xs font-display font-bold text-[#2B2B2B] cursor-pointer"
    >
      <input
        type="checkbox"
        checked={settings[key]}
        onChange={(e) => update(key, e.target.checked)}
        className={`w-4 h-4 shrink-0 ${accent}`}
      />
      <span>{tr(`settings.${key}` as I18nKey)}</span>
    </label>
  );

  const hasTiming = TIMING_FIELDS.some(has);
  const hasScoring = SCORING_FIELDS.some(has);
  const hasFlow = FLOW_FIELDS.some(has);
  const hasContent = CONTENT_FIELDS.some(has);

  return (
    <Plate
      small
      className={`${compact ? 'p-4' : 'p-5'} bg-[#FFFDF7] space-y-4`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#2B2B2B] pb-2.5">
        <h3 className="font-display font-black uppercase text-sm text-[#2B2B2B]">
          {tr('settings.heading')}
        </h3>
        <button
          type="button"
          onClick={() => onChange(getDefaultSettingsForMode(mode))}
          className="qv-btn bg-[#F4EBD8] text-[#2B2B2B] px-2.5 py-1 text-[11px] font-display font-black uppercase inline-flex items-center gap-1 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {tr('settings.resetDefaults')}
        </button>
      </div>

      {/* Timing */}
      {hasTiming && (
        <div className="space-y-2">
          <div className="text-[11px] font-display font-black uppercase text-[#D96B43]">
            {tr('settings.group.timing')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {has('timePerQuestionSec') && numInput('timePerQuestionSec', 0, 120)}
            {has('totalGameTimeSec') && numInput('totalGameTimeSec', 0, 1800, 10)}
          </div>
        </div>
      )}

      {/* Scoring Formula */}
      {hasScoring && (
        <div className="space-y-2.5 border-t border-[#2B2B2B]/20 pt-3">
          <div className="text-[11px] font-display font-black uppercase text-[#D96B43]">
            {tr('settings.group.scoring')}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {has('basePoints') && numInput('basePoints', 100, 5000, 50)}
            {has('maxSpeedBonus') &&
              numInput('maxSpeedBonus', 0, 2000, 50, !settings.speedBonusEnabled)}
            {has('penaltyPercent') &&
              numInput('penaltyPercent', 0, 100, 5, !settings.penaltyWrong)}
            {has('streakStep') &&
              numInput('streakStep', 0, 0.5, 0.05, !settings.streakMultiplierEnabled)}
            {has('streakCap') &&
              numInput('streakCap', 1, 3, 0.1, !settings.streakMultiplierEnabled)}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
            {has('speedBonusEnabled') && checkInput('speedBonusEnabled')}
            {has('penaltyWrong') && checkInput('penaltyWrong', 'accent-[#D96B43]')}
            {has('streakMultiplierEnabled') && checkInput('streakMultiplierEnabled')}
            {has('wagerEnabled') && checkInput('wagerEnabled', 'accent-[#F2C94C]')}
          </div>
        </div>
      )}

      {/* Flow & Limits */}
      {hasFlow && (
        <div className="space-y-2.5 border-t border-[#2B2B2B]/20 pt-3">
          <div className="text-[11px] font-display font-black uppercase text-[#D96B43]">
            {tr('settings.group.flow')}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {has('questionCount') && numInput('questionCount', 1, 50)}
            {has('maxAttempts') && numInput('maxAttempts', 1, 10)}
            {has('passThresholdPercent') && numInput('passThresholdPercent', 0, 100, 5)}
            {has('lives') && numInput('lives', 1, 9)}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
            {has('shuffleQuestions') && checkInput('shuffleQuestions')}
            {has('shuffleOptions') && checkInput('shuffleOptions')}
            {has('showCorrectAnswer') && checkInput('showCorrectAnswer')}
            {has('showExplanation') && checkInput('showExplanation')}
            {has('showLeaderboardAfterEach') && checkInput('showLeaderboardAfterEach')}
            {has('allowPause') && checkInput('allowPause')}
            {has('teamMode') && checkInput('teamMode', 'accent-[#D96B43]')}
          </div>
        </div>
      )}

      {/* Content Filters */}
      {hasContent && (
        <div className="space-y-2.5 border-t border-[#2B2B2B]/20 pt-3">
          <div className="text-[11px] font-display font-black uppercase text-[#D96B43]">
            {tr('settings.group.content')}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {has('hintsEnabled') && checkInput('hintsEnabled')}
            {has('mediaEnabled') && checkInput('mediaEnabled')}
          </div>

          {has('categories') && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase text-[#2B2B2B]/80">
                {tr('settings.categories')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_CATEGORIES.map((cat) => {
                  const active = settings.categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`px-2.5 py-1 border-2 border-[#2B2B2B] text-xs font-display font-bold cursor-pointer ${
                        active
                          ? 'text-[#2B2B2B] shadow-[2px_2px_0px_#2B2B2B]'
                          : 'bg-[#F4EBD8] text-[#2B2B2B]/75'
                      }`}
                      style={active ? { backgroundColor: CATEGORY_COLORS[cat] } : undefined}
                    >
                      {getCategoryLabel(cat, lang)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {has('questionTypes') && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase text-[#2B2B2B]/80">
                {tr('settings.questionTypes')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_QUESTION_TYPES.map((qt) => {
                  const active = settings.questionTypes.includes(qt);
                  return (
                    <button
                      key={qt}
                      type="button"
                      onClick={() => toggleQuestionType(qt)}
                      className={`px-2.5 py-1 border-2 border-[#2B2B2B] text-xs font-display font-bold cursor-pointer ${
                        active
                          ? 'bg-[#2E9CA6] text-[#FFFDF7] shadow-[2px_2px_0px_#2B2B2B]'
                          : 'bg-[#F4EBD8] text-[#2B2B2B]/75'
                      }`}
                    >
                      {tr(qTypeKey(qt))}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {has('tags') && (
            <label className="block space-y-1">
              <span className="block text-[11px] font-bold uppercase text-[#2B2B2B]/80">
                {tr('settings.tags')}
              </span>
              <input
                type="text"
                value={settings.tags.join(', ')}
                onChange={(e) => {
                  const list = e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .slice(0, 20);
                  update('tags', list);
                }}
                placeholder={tr('settings.tagsPlaceholder')}
                className="w-full px-3 py-1.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-sm font-medium focus:outline-none focus:bg-[#FFFDF7]"
              />
            </label>
          )}
        </div>
      )}
    </Plate>
  );
}
