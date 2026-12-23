import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Play,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  CategoryKey,
  GameModeId,
  GamePreset,
  GameSettings,
  Lang,
  QuestionType,
  QuizGame,
  QuizQuestion,
  Visibility,
} from '../types/quiz';
import { CATEGORY_COLORS, getCategoryLabel, getModeTitle } from '../data/i18n';
import {
  ALL_GAME_MODES,
  ALL_QUESTION_TYPES,
  GameModeIdSchema,
  getDefaultSettingsForMode,
  isLiveSupportedMode,
  validateGameSettings,
} from '../game/settings';
import { formatQuestionCount, translate, type I18nKey } from '../i18n';
import {
  locPresetDesc,
  locPresetTitle,
  locQuizDesc,
  locQuizTitle,
} from '../i18n/contentTranslations';
import { csvToQuestions, questionsToCsv } from '../game/scoring';
import { CtaButton, Plate } from './DesignSystem';
import SettingsEditor from './SettingsEditor';
import { sfx } from '../utils/sound';

const ALL_CATEGORIES = Object.keys(CATEGORY_COLORS) as CategoryKey[];
const CULTURAL_MEDIA_ICONS = [
  'dombra',
  'yurt',
  'lighthouse',
  'camel',
  'shanyrak',
  'eagle',
  'star',
] as const;

export default function ConstructorView({
  quizzes,
  presets,
  initialPreset,
  lang,
  onSaveQuiz,
  onDeleteQuiz,
  onSavePreset,
  onDeletePreset,
  onLaunchQuiz,
  onLaunchPreset,
}: {
  quizzes: QuizGame[];
  presets: GamePreset[];
  initialPreset?: GamePreset | null;
  lang: Lang;
  onSaveQuiz: (quiz: QuizGame) => Promise<void>;
  onDeleteQuiz: (id: string) => Promise<void>;
  onSavePreset: (preset: Partial<GamePreset>) => Promise<GamePreset>;
  onDeletePreset: (id: string) => Promise<void>;
  onLaunchQuiz: (quiz: QuizGame, asLive: boolean, settings?: GameSettings, mode?: GameModeId) => void;
  onLaunchPreset: (preset: GamePreset, asLive: boolean) => void;
}) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) =>
    translate(lang, key, params);
  const [title, setTitle] = useState(() => translate(lang, 'constructor.defaultTitle'));
  const [description, setDescription] = useState(() => translate(lang, 'constructor.defaultDesc'));
  const [visibility, setVisibility] = useState<Visibility>('public');
  const [mode, setMode] = useState<GameModeId>('kahoot');
  const [settings, setSettings] = useState<GameSettings>(() =>
    getDefaultSettingsForMode('kahoot'),
  );
  const [presetTitle, setPresetTitle] = useState('');
  const [presetDesc, setPresetDesc] = useState('');
  const [copiedPresetId, setCopiedPresetId] = useState<string | null>(null);
  const [selectedBankId, setSelectedBankId] = useState<string>(
    quizzes[0]?.id || 'qpack-kazakh-20',
  );

  const [questions, setQuestions] = useState<QuizQuestion[]>(() => [
    {
      id: 'draft-1',
      type: 'single',
      category: 'leksika',
      prompt: translate(lang, 'constructor.defaultSamplePrompt'),
      options: [
        { id: 'a', text: 'Hello', isCorrect: true },
        { id: 'b', text: 'Goodbye', isCorrect: false },
        { id: 'c', text: 'Thanks', isCorrect: false },
        { id: 'd', text: 'Please', isCorrect: false },
      ],
      timeLimitSec: 20,
      basePoints: 1000,
      difficulty: 1,
    },
  ]);
  const [statusMsg, setStatusMsg] = useState<{
    key: I18nKey;
    params?: Record<string, string | number>;
  } | null>(null);

  // Load shared preset if passed from /?preset=CODE
  useEffect(() => {
    if (!initialPreset) return;
    setMode(initialPreset.mode);
    setSettings(validateGameSettings(initialPreset.mode, initialPreset.settings));
    setSelectedBankId(initialPreset.bankId);
    setPresetTitle(locPresetTitle(initialPreset, lang));
    setPresetDesc(locPresetDesc(initialPreset, lang));
    setStatusMsg({
      key: 'preset.loadedStatus',
      params: { title: locPresetTitle(initialPreset, lang) },
    });
  }, [initialPreset, lang]);

  // Draft new question form
  const [qPrompt, setQPrompt] = useState('');
  const [qType, setQType] = useState<QuestionType>('single');
  const [qCat, setQCat] = useState<CategoryKey>('leksika');
  const [qOpts, setQOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [qCorrectIdx, setQCorrectIdx] = useState(0);
  const [qTime, setQTime] = useState(20);
  const [qHint, setQHint] = useState('');
  const [qExplanation, setQExplanation] = useState('');
  const [qTags, setQTags] = useState('');
  const [qSvgIcon, setQSvgIcon] = useState('');
  const [qAudioText, setQAudioText] = useState('');

  const handleModeChange = (nextMode: GameModeId) => {
    setMode(nextMode);
    setSettings(getDefaultSettingsForMode(nextMode));
  };

  const handleAddQuestion = () => {
    if (!qPrompt.trim()) {
      setStatusMsg({ key: 'constructor.statusNeedPrompt' });
      return;
    }
    const filled = qOpts.map((x) => x.trim());
    if (filled.filter(Boolean).length < 2) {
      setStatusMsg({ key: 'constructor.statusNeedOptions' });
      return;
    }
    const tags = qTags
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    const newQ: QuizQuestion = {
      id: `q-${Date.now()}`,
      type: qType,
      category: qCat,
      prompt: qPrompt.trim(),
      options: filled
        .map((text, i) => ({
          id: String.fromCharCode(97 + i),
          text,
          isCorrect: i === qCorrectIdx,
        }))
        .filter((o) => o.text.length > 0),
      hint: qHint.trim() || undefined,
      explanation: qExplanation.trim() || undefined,
      tags: tags.length > 0 ? tags : undefined,
      svgIcon: qSvgIcon || undefined,
      audioText: qAudioText.trim() || undefined,
      timeLimitSec: Math.max(5, Math.min(120, qTime)),
      basePoints: settings.basePoints || 1000,
      difficulty: 1,
    };
    setQuestions((prev) => [...prev, newQ]);
    setQPrompt('');
    setQOpts(['', '', '', '']);
    setQCorrectIdx(0);
    setQHint('');
    setQExplanation('');
    setQTags('');
    setQSvgIcon('');
    setQAudioText('');
    setStatusMsg({ key: 'constructor.statusQuestionAdded' });
    sfx.correct();
  };

  const buildDraftQuiz = (idOverride?: string): QuizGame => {
    const id = idOverride || `custom-${Date.now()}`;
    return {
      id,
      code: id.slice(-5).toUpperCase(),
      title: title.trim() || tr('constructor.defaultTitle'),
      description: description.trim(),
      author: tr('common.teacher'),
      visibility,
      defaultMode: mode,
      shuffleQuestions: settings.shuffleQuestions,
      penaltyWrong: settings.penaltyWrong,
      speedBonus: settings.speedBonusEnabled,
      settings,
      questions,
      createdAt: new Date().toISOString().slice(0, 10),
    };
  };

  const handleSaveQuiz = async () => {
    if (!title.trim() || questions.length === 0) {
      setStatusMsg({ key: 'constructor.statusNeedTitleOrQuestion' });
      return;
    }
    const game = buildDraftQuiz();
    await onSaveQuiz(game);
    setSelectedBankId(game.id);
    setStatusMsg({
      key: 'constructor.statusSaved',
      params: { title: game.title, code: game.code },
    });
    sfx.victory();
  };

  const handleSavePresetClick = async () => {
    const cleanTitle = presetTitle.trim();
    if (!cleanTitle) {
      setStatusMsg({ key: 'errors.preset.missingFields' });
      return;
    }
    try {
      const saved = await onSavePreset({
        title: cleanTitle,
        description: presetDesc.trim(),
        mode,
        bankId: selectedBankId || quizzes[0]?.id || 'qpack-kazakh-20',
        selectedQuestionIds: [],
        settings,
        visibility,
        author: tr('common.teacher'),
      });
      setPresetTitle('');
      setPresetDesc('');
      setStatusMsg({
        key: 'preset.savedStatus',
        params: { title: saved.title, code: saved.code },
      });
      sfx.victory();
    } catch {
      setStatusMsg({ key: 'errors.preset.saveFailed' });
    }
  };

  const handleLoadPreset = (preset: GamePreset) => {
    setMode(preset.mode);
    setSettings(validateGameSettings(preset.mode, preset.settings));
    setSelectedBankId(preset.bankId);
    setStatusMsg({
      key: 'preset.loadedStatus',
      params: { title: locPresetTitle(preset, lang) },
    });
    sfx.click();
  };

  const handleSharePreset = (preset: GamePreset) => {
    const url = `${window.location.origin}/?preset=${encodeURIComponent(preset.code)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedPresetId(preset.id);
    setStatusMsg({ key: 'preset.linkCopied' });
    setTimeout(() => setCopiedPresetId(null), 1800);
  };

  const downloadBlob = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      if (file.name.endsWith('.json')) {
        const parsed = JSON.parse(text);
        if (parsed && !Array.isArray(parsed)) {
          if (parsed.title && typeof parsed.title === 'string') setTitle(parsed.title);
          if (parsed.description && typeof parsed.description === 'string') {
            setDescription(parsed.description);
          }
          const modeCheck = GameModeIdSchema.safeParse(parsed.mode ?? parsed.defaultMode);
          const importedMode: GameModeId = modeCheck.success ? modeCheck.data : mode;
          if (modeCheck.success) setMode(importedMode);
          if (parsed.settings_json || parsed.settings) {
            setSettings(
              validateGameSettings(importedMode, parsed.settings_json ?? parsed.settings),
            );
          }
        }
        const list = Array.isArray(parsed) ? parsed : parsed.questions;
        if (Array.isArray(list) && list.length > 0) {
          setQuestions((prev) => [...prev, ...list]);
          setStatusMsg({
            key: 'constructor.statusJsonImported',
            params: { count: list.length },
          });
          sfx.correct();
        }
      } else {
        const parsed = csvToQuestions(text);
        if (parsed.length > 0) {
          setQuestions((prev) => [...prev, ...parsed]);
          setStatusMsg({
            key: 'constructor.statusCsvImported',
            params: { count: parsed.length },
          });
          sfx.correct();
        } else {
          setStatusMsg({ key: 'constructor.statusCsvEmpty' });
        }
      }
    } catch {
      setStatusMsg({ key: 'constructor.statusInvalidFile' });
    }
    e.target.value = '';
  };

  const isStarterPreset = (id: string) =>
    id === 'preset-kahoot-7' ||
    id === 'preset-fast-vocab' ||
    id === 'preset-daily-challenge';

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-20 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-display font-black uppercase text-[#D96B43]">
            {tr('constructor.eyebrow')}
          </p>
          <h2 className="font-display font-black uppercase text-3xl sm:text-4xl text-[#2B2B2B]">
            {tr('nav.constructor')}
          </h2>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap w-full sm:w-auto gap-2">
          <CtaButton
            variant="white"
            className="text-xs px-3 py-2.5 sm:py-2 justify-center"
            onClick={() =>
              downloadBlob(
                JSON.stringify(
                  {
                    title,
                    description,
                    defaultMode: mode,
                    settings_json: settings,
                    questions,
                  },
                  null,
                  2,
                ),
                'quizverse.json',
                'application/json',
              )
            }
          >
            <Download className="w-3.5 h-3.5 inline mr-1" />{' '}
            {tr('constructor.exportJson')}
          </CtaButton>
          <CtaButton
            variant="white"
            className="text-xs px-3 py-2.5 sm:py-2 justify-center"
            onClick={() =>
              downloadBlob(
                questionsToCsv(questions),
                'quizverse.csv',
                'text/csv;charset=utf-8',
              )
            }
          >
            <Download className="w-3.5 h-3.5 inline mr-1" />{' '}
            {tr('constructor.exportCsv')}
          </CtaButton>
          <label className="col-span-2 sm:col-auto qv-btn bg-[#2E9CA6] text-[#FFFDF7] font-display font-black uppercase text-xs px-3 py-2.5 sm:py-2 inline-flex items-center justify-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{tr('constructor.importFile')}</span>
            <input
              type="file"
              accept=".json,.csv"
              onChange={handleImport}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {statusMsg && (
        <Plate small className="px-4 py-2.5 bg-[#F2C94C] font-display font-bold text-sm">
          {tr(statusMsg.key, statusMsg.params)}
        </Plate>
      )}

      {/* Core Metadata + Mode Selection */}
      <Plate className="p-5 sm:p-6 bg-[#FFFDF7] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="quiz-title-input"
              className="block text-xs font-display font-black uppercase mb-1"
            >
              {tr('constructor.quizTitleLabel')}
            </label>
            <input
              id="quiz-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] font-semibold"
            />
          </div>
          <div>
            <label
              htmlFor="quiz-mode-select"
              className="block text-xs font-display font-black uppercase mb-1"
            >
              {tr('constructor.modeLabel')}
            </label>
            <select
              id="quiz-mode-select"
              value={mode}
              onChange={(e) => handleModeChange(e.target.value as GameModeId)}
              className="w-full px-3.5 py-2.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] font-semibold"
            >
              {ALL_GAME_MODES.map((m) => (
                <option key={m} value={m}>
                  {getModeTitle(m, lang)}
                  {isLiveSupportedMode(m) ? ' · Live' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="quiz-vis-select"
              className="block text-xs font-display font-black uppercase mb-1"
            >
              {tr('constructor.visibilityLabel')}
            </label>
            <select
              id="quiz-vis-select"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as Visibility)}
              className="w-full px-3.5 py-2.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] font-semibold"
            >
              <option value="public">{tr('constructor.visPublic')}</option>
              <option value="link">{tr('constructor.visLink')}</option>
              <option value="private">{tr('constructor.visPrivate')}</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="quiz-desc-input"
            className="block text-xs font-display font-black uppercase mb-1"
          >
            {tr('constructor.descLabel')}
          </label>
          <input
            id="quiz-desc-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3.5 py-2.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] font-medium"
          />
          <p className="text-[11px] text-[#2B2B2B]/65 mt-1 font-medium">
            {tr('constructor.settingsExportedNote')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <CtaButton
            variant="mustard"
            className="text-xs px-4 py-2"
            onClick={() => onLaunchQuiz(buildDraftQuiz('draft-play'), false, settings, mode)}
          >
            <Play className="w-3.5 h-3.5 inline mr-1" />
            {tr('constructor.launchWithSettings')}
          </CtaButton>
        </div>
      </Plate>

      {/* Full Mechanics / Rules / Content Filters Editor */}
      <SettingsEditor
        mode={mode}
        settings={settings}
        onChange={setSettings}
        lang={lang}
      />

      {/* Presets Save & Share Library */}
      <Plate className="p-5 sm:p-6 bg-[#FFFDF7] space-y-4">
        <h3 className="font-display font-black uppercase text-lg">
          {tr('preset.heading')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            value={presetTitle}
            onChange={(e) => setPresetTitle(e.target.value)}
            placeholder={tr('preset.titlePlaceholder')}
            className="px-3 py-2 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-sm font-semibold"
          />
          <input
            type="text"
            value={presetDesc}
            onChange={(e) => setPresetDesc(e.target.value)}
            placeholder={tr('preset.descPlaceholder')}
            className="px-3 py-2 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-sm font-medium"
          />
          <CtaButton
            variant="turquoise"
            onClick={handleSavePresetClick}
            className="text-xs px-4 py-2"
          >
            <Save className="w-4 h-4 inline mr-1" /> {tr('preset.saveBtn')}
          </CtaButton>
        </div>

        {presets.length === 0 ? (
          <p className="text-xs text-[#2B2B2B]/65">{tr('preset.noneSaved')}</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {presets.map((p) => {
              const pTitle = locPresetTitle(p, lang);
              const pDesc = locPresetDesc(p, lang);
              return (
                <div
                  key={p.id}
                  className="border-2 border-[#2B2B2B] bg-[#F4EBD8] p-3.5 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-display font-black uppercase text-[#2B2B2B]/70">
                      <span>{getModeTitle(p.mode, lang)}</span>
                      <span>{tr('preset.codeLabel', { code: p.code })}</span>
                    </div>
                    <h4 className="font-display font-black text-base text-[#2B2B2B] mt-1">
                      {pTitle}
                    </h4>
                    {pDesc && (
                      <p className="text-xs text-[#2B2B2B]/75 mt-0.5">{pDesc}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleLoadPreset(p)}
                      className="qv-btn bg-[#FFFDF7] px-2.5 py-1 text-[11px] font-display font-black uppercase cursor-pointer"
                    >
                      {tr('preset.loadBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSharePreset(p)}
                      className="qv-btn bg-[#F2C94C] px-2.5 py-1 text-[11px] font-display font-black uppercase inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedPresetId === p.id ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      {tr('preset.shareBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => onLaunchPreset(p, false)}
                      className="qv-btn bg-[#8FBF6A] px-2.5 py-1 text-[11px] font-display font-black uppercase cursor-pointer"
                    >
                      {tr('preset.launchSolo')}
                    </button>
                    {isLiveSupportedMode(p.mode) && (
                      <button
                        type="button"
                        onClick={() => onLaunchPreset(p, true)}
                        className="qv-btn bg-[#D96B43] text-[#FFFDF7] px-2.5 py-1 text-[11px] font-display font-black uppercase cursor-pointer"
                      >
                        {tr('preset.launchLive')}
                      </button>
                    )}
                    {!isStarterPreset(p.id) && (
                      <button
                        type="button"
                        aria-label={tr('common.removeItem', { item: pTitle })}
                        onClick={async () => {
                          await onDeletePreset(p.id);
                          setStatusMsg({ key: 'preset.deletedStatus' });
                        }}
                        className="qv-btn bg-[#FFFDF7] px-2 py-1 text-[11px] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Plate>

      {/* Add Question Editor */}
      <Plate className="p-5 sm:p-6 bg-[#FFFDF7] space-y-4">
        <h3 className="font-display font-black uppercase text-lg">
          {tr('constructor.addQuestionHeading')}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <div className="md:col-span-2">
            <label
              htmlFor="new-q-prompt"
              className="block text-[11px] font-bold uppercase mb-1"
            >
              {tr('constructor.questionLabel')}
            </label>
            <input
              id="new-q-prompt"
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder={tr('constructor.questionPlaceholder')}
              className="w-full px-3 py-2 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-sm font-medium"
            />
          </div>
          <div>
            <label
              htmlFor="new-q-type"
              className="block text-[11px] font-bold uppercase mb-1"
            >
              {tr('constructor.questionTypeLabel')}
            </label>
            <select
              id="new-q-type"
              value={qType}
              onChange={(e) => setQType(e.target.value as QuestionType)}
              className="w-full px-3 py-2 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-sm font-medium"
            >
              {ALL_QUESTION_TYPES.map((qt) => (
                <option key={qt} value={qt}>
                  {tr(`qtype.${qt}` as I18nKey)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="new-q-cat"
              className="block text-[11px] font-bold uppercase mb-1"
            >
              {tr('constructor.categoryLabel')}
            </label>
            <select
              id="new-q-cat"
              value={qCat}
              onChange={(e) => setQCat(e.target.value as CategoryKey)}
              className="w-full px-3 py-2 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-sm font-medium"
            >
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {getCategoryLabel(c, lang)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              htmlFor="new-q-time"
              className="block text-[11px] font-bold uppercase mb-1"
            >
              {tr('constructor.timeLabel')}
            </label>
            <input
              id="new-q-time"
              type="number"
              min={5}
              max={120}
              value={qTime}
              onChange={(e) => setQTime(Number(e.target.value) || 20)}
              className="w-full px-3 py-2 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-sm font-bold tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="radio"
                name="correctOpt"
                checked={qCorrectIdx === i}
                onChange={() => setQCorrectIdx(i)}
                aria-label={tr('constructor.correctOptionAria', { num: i + 1 })}
                className="w-4 h-4 accent-[#8FBF6A]"
              />
              <input
                value={qOpts[i]}
                onChange={(e) => {
                  const copy = [...qOpts] as [string, string, string, string];
                  copy[i] = e.target.value;
                  setQOpts(copy);
                }}
                placeholder={tr('constructor.optionPlaceholder', { num: i + 1 })}
                className="flex-1 px-3 py-2 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-sm"
              />
            </div>
          ))}
        </div>

        {/* Hint, Explanation, Tags, Media */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <label className="block space-y-1">
            <span className="block text-[11px] font-bold uppercase">
              {tr('constructor.hintLabel')}
            </span>
            <input
              value={qHint}
              onChange={(e) => setQHint(e.target.value)}
              placeholder={tr('constructor.hintPlaceholder')}
              className="w-full px-3 py-1.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="block text-[11px] font-bold uppercase">
              {tr('constructor.explanationLabel')}
            </span>
            <input
              value={qExplanation}
              onChange={(e) => setQExplanation(e.target.value)}
              placeholder={tr('constructor.explanationPlaceholder')}
              className="w-full px-3 py-1.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="block text-[11px] font-bold uppercase">
              {tr('constructor.tagsLabel')}
            </span>
            <input
              value={qTags}
              onChange={(e) => setQTags(e.target.value)}
              placeholder={tr('constructor.tagsPlaceholder')}
              className="w-full px-3 py-1.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-sm"
            />
          </label>
          <div className="space-y-1">
            <span className="block text-[11px] font-bold uppercase">
              {tr('constructor.mediaLabel')}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={qSvgIcon}
                onChange={(e) => setQSvgIcon(e.target.value)}
                className="px-2.5 py-1.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-xs font-semibold"
              >
                <option value="">{tr('constructor.mediaNone')}</option>
                {CULTURAL_MEDIA_ICONS.map((iconName) => (
                  <option key={iconName} value={iconName}>
                    {tr(`svg.${iconName}` as I18nKey)}
                  </option>
                ))}
              </select>
              <input
                value={qAudioText}
                onChange={(e) => setQAudioText(e.target.value)}
                placeholder={tr('constructor.audioTextPlaceholder')}
                className="px-2.5 py-1.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-between items-center gap-3">
          <CtaButton
            variant="turquoise"
            onClick={handleAddQuestion}
            className="text-xs px-4 py-2"
          >
            <Plus className="w-4 h-4 inline mr-1" />{' '}
            {tr('constructor.addQuestionBtn')}
          </CtaButton>
          <CtaButton variant="mustard" showArrow onClick={handleSaveQuiz}>
            <Save className="w-4 h-4 inline mr-1" />{' '}
            {tr('constructor.saveQuizBtn', { count: questions.length })}
          </CtaButton>
        </div>
      </Plate>

      {/* Draft Questions List */}
      <Plate small className="p-4 sm:p-5 bg-[#FFFDF7] space-y-2.5">
        <h3 className="font-display font-black uppercase text-sm">
          {tr('constructor.draftListTitle', { count: questions.length })}
        </h3>
        {questions.map((q, i) => (
          <div
            key={q.id}
            className="border-2 border-[#2B2B2B] bg-[#F4EBD8] px-3.5 py-2.5 flex items-center justify-between gap-3"
          >
            <div className="text-sm font-medium">
              <span className="font-display font-black mr-2">{i + 1}.</span>
              <span>{q.prompt}</span>
              <span className="ml-2 text-xs opacity-65">
                ({tr(`qtype.${q.type}` as I18nKey)} · {getCategoryLabel(q.category, lang)} ·{' '}
                {tr('common.secondsShort', { count: q.timeLimitSec })})
              </span>
              {q.tags && q.tags.length > 0 && (
                <span className="ml-2 text-[11px] font-bold text-[#2E9CA6]">
                  #{q.tags.join(' #')}
                </span>
              )}
            </div>
            <button
              type="button"
              aria-label={tr('constructor.deleteQuestionAria', { num: i + 1 })}
              onClick={() =>
                setQuestions((prev) => prev.filter((item) => item.id !== q.id))
              }
              className="p-1.5 border-2 border-[#2B2B2B] bg-[#FFFDF7] hover:bg-[#D96B43] hover:text-[#FFFDF7] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </Plate>

      {/* Saved Quizzes Library */}
      <div className="space-y-3">
        <h3 className="font-display font-black uppercase text-xl text-[#2B2B2B]">
          {tr('constructor.savedListTitle', { count: quizzes.length })}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {quizzes.map((qz) => {
            const displayTitle = locQuizTitle(qz, lang);
            const visKey: I18nKey =
              qz.visibility === 'private'
                ? 'constructor.visPrivate'
                : qz.visibility === 'link'
                  ? 'constructor.visLink'
                  : 'constructor.visPublic';
            return (
              <Plate
                key={qz.id}
                small
                className="p-4 bg-[#FFFDF7] flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase text-[#2B2B2B]/65">
                    <span>
                      {tr('constructor.codeMeta', {
                        code: qz.code,
                        visibility: tr(visKey),
                      })}
                    </span>
                    <span>{formatQuestionCount(lang, qz.questions.length)}</span>
                  </div>
                  <h4 className="font-display font-black text-lg text-[#2B2B2B] mt-1">
                    {displayTitle}
                  </h4>
                  <p className="text-xs text-[#2B2B2B]/75 mt-1">
                    {locQuizDesc(qz, lang)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <CtaButton
                    variant="mustard"
                    className="text-xs px-3 py-1.5"
                    onClick={() => onLaunchQuiz(qz, false, qz.settings, qz.defaultMode)}
                  >
                    <Play className="w-3.5 h-3.5 inline mr-1" /> {tr('common.play')}
                  </CtaButton>
                  <CtaButton
                    variant="terracotta"
                    className="text-xs px-3 py-1.5"
                    onClick={() => onLaunchQuiz(qz, true, qz.settings, qz.defaultMode)}
                  >
                    {tr('constructor.livePinBtn')}
                  </CtaButton>
                  {qz.id.startsWith('custom-') && (
                    <button
                      type="button"
                      aria-label={tr('common.removeItem', { item: displayTitle })}
                      onClick={() => onDeleteQuiz(qz.id)}
                      className="qv-btn bg-[#FFFDF7] px-2.5 py-1.5 text-xs cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </Plate>
            );
          })}
        </div>
      </div>
    </div>
  );
}
