import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  ExternalLink,
  Pause,
  Play,
  Save,
  SlidersHorizontal,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  CategoryKey,
  GameModeId,
  GamePreset,
  GameSettings,
  Lang,
  LiveRoomState,
  QuizGame,
} from '../../types/quiz';
import { CATEGORY_COLORS, getCategoryLabel, getModeTitle } from '../../data/i18n';
import {
  getDefaultSettingsForMode,
  isLiveSupportedMode,
  LIVE_SUPPORTED_MODES,
  validateGameSettings,
} from '../../game/settings';
import {
  formatNumber,
  formatQuestionCount,
  translate,
  translateError,
  type I18nKey,
} from '../../i18n';
import {
  locExplanation,
  locOptionText,
  locPresetTitle,
  locQuestionPrompt,
  locQuizTitle,
} from '../../i18n/contentTranslations';
import {
  createLiveRoom,
  fetchLiveRoom,
  getWsUrl,
  joinLiveRoom,
  submitAnswerFallback,
} from '../../utils/api';
import { CtaButton, Plate } from '../DesignSystem';
import SettingsEditor from '../SettingsEditor';
import { sfx } from '../../utils/sound';

const OPT_BG = ['#D96B43', '#2E9CA6', '#F2C94C', '#5B8FB9'];
const ALL_CATEGORIES = Object.keys(CATEGORY_COLORS) as CategoryKey[];

export default function LiveKahoot({
  initialRole,
  initialPin,
  initialPreset,
  initialBankId,
  quizzes,
  presets,
  lang,
  defaultNickname,
  onSavePreset,
  onExit,
}: {
  initialRole: 'host' | 'player';
  initialPin?: string;
  initialPreset?: GamePreset | null;
  initialBankId?: string;
  quizzes: QuizGame[];
  presets: GamePreset[];
  lang: Lang;
  defaultNickname: string;
  onSavePreset?: (preset: Partial<GamePreset>) => Promise<GamePreset>;
  onExit: () => void;
}) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) =>
    translate(lang, key, params);
  const [role, setRole] = useState<'host' | 'player'>(initialRole);
  const [selectedQuizId, setSelectedQuizId] = useState(
    initialPreset?.bankId || initialBankId || quizzes[0]?.id || '',
  );
  const [selectedMode, setSelectedMode] = useState<GameModeId>(
    initialPreset && isLiveSupportedMode(initialPreset.mode)
      ? initialPreset.mode
      : 'kahoot',
  );
  const [settings, setSettings] = useState<GameSettings>(() =>
    initialPreset && isLiveSupportedMode(initialPreset.mode)
      ? validateGameSettings(initialPreset.mode, initialPreset.settings)
      : getDefaultSettingsForMode('kahoot'),
  );
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [showPickerPanel, setShowPickerPanel] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialPreset?.selectedQuestionIds || [],
  );
  const [pickerCategory, setPickerCategory] = useState<CategoryKey | 'all'>('all');
  const [pickerTag, setPickerTag] = useState('');
  const [presetNameInput, setPresetNameInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<{
    key: I18nKey;
    params?: Record<string, string | number>;
  } | null>(null);

  // Sync preset when passed from App
  useEffect(() => {
    if (!initialPreset || !isLiveSupportedMode(initialPreset.mode)) return;
    setSelectedQuizId(initialPreset.bankId);
    setSelectedMode(initialPreset.mode);
    setSettings(validateGameSettings(initialPreset.mode, initialPreset.settings));
    setSelectedIds(initialPreset.selectedQuestionIds || []);
  }, [initialPreset]);

  const activeBank = quizzes.find((q) => q.id === selectedQuizId) || quizzes[0];
  const filteredBankQuestions = useMemo(() => {
    if (!activeBank) return [];
    const tagQuery = pickerTag.trim().toLowerCase();
    return activeBank.questions.filter((q) => {
      if (pickerCategory !== 'all' && q.category !== pickerCategory) return false;
      if (tagQuery && !(q.tags ?? []).some((t) => t.toLowerCase().includes(tagQuery))) {
        return false;
      }
      return true;
    });
  }, [activeBank, pickerCategory, pickerTag]);

  // Room & WS state
  const [pin, setPin] = useState(initialPin || '');
  const [hostToken, setHostToken] = useState('');
  const [playerId, setPlayerId] = useState('');
  const [playerName, setPlayerName] = useState(defaultNickname);
  const [room, setRoom] = useState<LiveRoomState | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [errorCode, setErrorCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [remainingSec, setRemainingSec] = useState(20);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Connect WebSocket whenever we have a room PIN
  useEffect(() => {
    if (!room?.pin) return;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      try {
        const ws = new WebSocket(getWsUrl());
        wsRef.current = ws;

        ws.onopen = () => {
          if (disposed) return;
          setWsConnected(true);
          ws.send(
            JSON.stringify({
              type: 'room:subscribe',
              pin: room.pin,
              role,
              hostToken: role === 'host' ? hostToken : undefined,
              playerId: role === 'player' ? playerId : undefined,
            }),
          );
        };

        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            if (msg.type === 'error') {
              setErrorCode(msg.code || msg.message || 'errors.network');
              return;
            }
            if (msg.room) {
              setRoom((prev) => {
                if (prev && prev.questionIndex !== msg.room.questionIndex) {
                  setSelectedOpt(null);
                }
                return msg.room as LiveRoomState;
              });
            }
          } catch {
            // ignore
          }
        };

        ws.onclose = () => {
          setWsConnected(false);
          if (!disposed) {
            reconnectTimer.current = setTimeout(connect, 2000);
          }
        };

        ws.onerror = () => {
          setWsConnected(false);
        };
      } catch {
        setWsConnected(false);
      }
    };

    connect();

    // Polling fallback while WS is disconnected
    const pollId = window.setInterval(async () => {
      if (wsRef.current?.readyState === WebSocket.OPEN) return;
      try {
        const latest = await fetchLiveRoom(room.pin);
        setRoom((prev) => {
          if (prev && prev.questionIndex !== latest.questionIndex) {
            setSelectedOpt(null);
          }
          return latest;
        });
      } catch {
        // ignore transient error
      }
    }, 2500);

    return () => {
      disposed = true;
      window.clearInterval(pollId);
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [room?.pin, role, hostToken, playerId]);

  // Local display countdown synced to server questionStartedAt (halts while paused)
  useEffect(() => {
    if (!room || room.phase !== 'question' || room.paused || !room.questionStartedAt) {
      return;
    }
    const tick = () => {
      const elapsed = (Date.now() - (room.questionStartedAt || Date.now())) / 1000;
      setRemainingSec(Math.max(0, Math.ceil(room.timeLimitSec - elapsed)));
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [
    room?.phase,
    room?.paused,
    room?.questionIndex,
    room?.questionStartedAt,
    room?.timeLimitSec,
  ]);

  const handleModeChange = (nextMode: GameModeId) => {
    setSelectedMode(nextMode);
    setSettings((prev) => ({
      ...getDefaultSettingsForMode(nextMode),
      teamMode: nextMode === 'team' ? true : prev.teamMode,
    }));
  };

  const handleApplyPreset = (presetId: string) => {
    const found = presets.find((p) => p.id === presetId);
    if (!found) return;
    if (isLiveSupportedMode(found.mode)) {
      setSelectedMode(found.mode);
      setSettings(validateGameSettings(found.mode, found.settings));
    } else {
      setSelectedMode('kahoot');
      setSettings(validateGameSettings('kahoot', found.settings));
    }
    if (quizzes.some((q) => q.id === found.bankId)) {
      setSelectedQuizId(found.bankId);
    }
    setSelectedIds(found.selectedQuestionIds || []);
    setStatusMsg({
      key: 'preset.loadedStatus',
      params: { title: locPresetTitle(found, lang) },
    });
    sfx.click();
  };

  const handleSaveCurrentPreset = async () => {
    if (!onSavePreset) return;
    const clean = presetNameInput.trim();
    if (!clean) {
      setErrorCode('errors.preset.missingFields');
      return;
    }
    setErrorCode('');
    try {
      const saved = await onSavePreset({
        title: clean,
        description: `${getModeTitle(selectedMode, lang)} · ${formatQuestionCount(
          lang,
          selectedIds.length > 0 ? selectedIds.length : settings.questionCount,
        )}`,
        mode: selectedMode,
        bankId: selectedQuizId || quizzes[0]?.id || 'qpack-kazakh-20',
        selectedQuestionIds: selectedIds,
        settings,
        visibility: 'public',
        author: tr('common.teacher'),
      });
      setPresetNameInput('');
      setStatusMsg({
        key: 'preset.savedStatus',
        params: { title: saved.title, code: saved.code },
      });
      sfx.victory();
    } catch (err) {
      setErrorCode(err instanceof Error ? err.message : 'errors.preset.saveFailed');
    }
  };

  const toggleQuestionId = (qId: string) => {
    setSelectedIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId],
    );
  };

  const moveSelectedId = (qId: string, dir: -1 | 1) => {
    setSelectedIds((prev) => {
      const idx = prev.indexOf(qId);
      if (idx === -1) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const handleCreateRoom = async () => {
    setErrorCode('');
    try {
      const created = await createLiveRoom({
        bankId: selectedQuizId || quizzes[0]?.id,
        mode: selectedMode,
        teamMode: settings.teamMode || selectedMode === 'team',
        selectedQuestionIds: selectedIds.length > 0 ? selectedIds : undefined,
        settings,
      });
      setPin(created.pin);
      setHostToken(created.hostToken);
      setRoom(created.room);
      setRole('host');
      sfx.correct();
    } catch (err) {
      setErrorCode(err instanceof Error ? err.message : 'errors.room.createFailed');
    }
  };

  const handleJoinRoom = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorCode('');
    if (!pin.trim() || !playerName.trim()) {
      setErrorCode('errors.room.pinAndNameRequired');
      return;
    }
    try {
      const joined = await joinLiveRoom(pin.trim(), playerName.trim());
      setPlayerId(joined.playerId);
      setRoom(joined.room);
      setRole('player');
      sfx.correct();
    } catch (err) {
      setErrorCode(err instanceof Error ? err.message : 'errors.room.joinFailed');
    }
  };

  const sendWs = (type: string, extra?: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, ...extra }));
      return true;
    }
    return false;
  };

  const handlePlayerAnswer = async (optionId: string) => {
    if (!room || selectedOpt || room.phase !== 'question' || room.paused) return;
    setSelectedOpt(optionId);
    sfx.click();
    const sent = sendWs('answer:submit', { optionId });
    if (!sent && playerId) {
      try {
        const updated = await submitAnswerFallback(room.pin, playerId, optionId);
        setRoom(updated);
      } catch {
        // ignore
      }
    }
  };

  const copyJoinUrl = () => {
    if (!room) return;
    const url = `${window.location.origin}/?pin=${room.pin}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  // --- SETUP SCREEN (Create Host Room OR Join by PIN) ---
  if (!room) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <CtaButton variant="white" onClick={onExit} className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-xs">
            <ArrowLeft className="w-4 h-4 inline mr-1" /> {tr('common.backModes')}
          </CtaButton>
          <div className="qv-plate-sm grid grid-cols-2 sm:inline-flex w-full sm:w-auto bg-[#FFFDF7] p-0.5">
            <button
              type="button"
              onClick={() => setRole('player')}
              className={`px-3 sm:px-4 py-2.5 sm:py-2 font-display font-black uppercase text-xs whitespace-nowrap cursor-pointer ${
                role === 'player' ? 'bg-[#F2C94C] text-[#2B2B2B]' : 'text-[#2B2B2B]'
              }`}
            >
              {tr('live.joinRoom')}
            </button>
            <button
              type="button"
              onClick={() => setRole('host')}
              className={`px-3 sm:px-4 py-2.5 sm:py-2 font-display font-black uppercase text-xs whitespace-nowrap cursor-pointer ${
                role === 'host' ? 'bg-[#2E9CA6] text-[#FFFDF7]' : 'text-[#2B2B2B]'
              }`}
            >
              {tr('live.createRoom')}
            </button>
          </div>
        </div>

        <Plate className="p-4 sm:p-8 bg-[#FFFDF7] space-y-5">
          <div>
            <p className="text-xs font-display font-black uppercase text-[#D96B43]">
              {tr('live.eyebrow')}
            </p>
            <h2 className="font-display font-black uppercase text-3xl text-[#2B2B2B] mt-1">
              {role === 'host' ? tr('live.createRoom') : tr('live.joinRoom')}
            </h2>
          </div>

          {errorCode && (
            <div className="border-2 border-[#2B2B2B] bg-[#D96B43] text-[#FFFDF7] px-4 py-2.5 text-sm font-bold">
              {translateError(lang, errorCode)}
            </div>
          )}

          {statusMsg && (
            <div className="border-2 border-[#2B2B2B] bg-[#F2C94C] text-[#2B2B2B] px-4 py-2 text-sm font-display font-bold">
              {tr(statusMsg.key, statusMsg.params)}
            </div>
          )}

          {role === 'player' ? (
            <form onSubmit={handleJoinRoom} className="space-y-4">
              <div>
                <label
                  htmlFor="live-pin-input"
                  className="block text-xs font-display font-black uppercase mb-1.5"
                >
                  {tr('live.pinLabel')}
                </label>
                <input
                  id="live-pin-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  placeholder={tr('live.pinPlaceholder')}
                  className="w-full px-4 py-3 border-[3px] border-[#2B2B2B] bg-[#F4EBD8] font-display font-black text-2xl tracking-[0.25em] text-center focus:outline-none focus:bg-[#FFFDF7]"
                />
              </div>
              <div>
                <label
                  htmlFor="live-name-input"
                  className="block text-xs font-display font-black uppercase mb-1.5"
                >
                  {tr('live.playerNameLabel')}
                </label>
                <input
                  id="live-name-input"
                  type="text"
                  maxLength={28}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder={tr('live.playerNamePlaceholder')}
                  className="w-full px-4 py-3 border-[3px] border-[#2B2B2B] bg-[#F4EBD8] font-semibold text-base focus:outline-none focus:bg-[#FFFDF7]"
                />
              </div>
              <CtaButton
                type="submit"
                variant="mustard"
                showArrow
                className="w-full py-4 text-lg"
              >
                {tr('live.joinRoom')}
              </CtaButton>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Mode, Bank, Preset selectors */}
              <div className="grid grid-cols-1 md:grid-cols-[1fr_1.45fr_1fr] gap-3.5">
                <div>
                  <label
                    htmlFor="live-mode-select"
                    className="block text-xs font-display font-black uppercase mb-1.5"
                  >
                    {tr('live.modeLabel')}
                  </label>
                  <select
                    id="live-mode-select"
                    value={selectedMode}
                    onChange={(e) => handleModeChange(e.target.value as GameModeId)}
                    className="w-full px-3.5 py-2.5 border-[3px] border-[#2B2B2B] bg-[#F4EBD8] font-semibold text-sm focus:outline-none"
                  >
                    {LIVE_SUPPORTED_MODES.map((m) => (
                      <option key={m} value={m}>
                        {getModeTitle(m, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="live-quiz-select"
                    className="block text-xs font-display font-black uppercase mb-1.5"
                  >
                    {tr('live.bankLabel')}
                  </label>
                  <select
                    id="live-quiz-select"
                    value={selectedQuizId}
                    onChange={(e) => {
                      setSelectedQuizId(e.target.value);
                      setSelectedIds([]);
                    }}
                    className="w-full px-3.5 py-2.5 border-[3px] border-[#2B2B2B] bg-[#F4EBD8] font-semibold text-sm focus:outline-none"
                  >
                    {quizzes.map((q) => (
                      <option key={q.id} value={q.id}>
                        {locQuizTitle(q, lang)} (
                        {formatQuestionCount(lang, q.questions.length)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="live-preset-select"
                    className="block text-xs font-display font-black uppercase mb-1.5"
                  >
                    {tr('live.presetLabel')}
                  </label>
                  <select
                    id="live-preset-select"
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) handleApplyPreset(e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 border-[3px] border-[#2B2B2B] bg-[#F4EBD8] font-semibold text-sm focus:outline-none"
                  >
                    <option value="">{tr('preset.selectPlaceholder')}</option>
                    {presets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {locPresetTitle(p, lang)} ({getModeTitle(p.mode, lang)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-3 cursor-pointer p-3 border-2 border-[#2B2B2B] bg-[#F4EBD8]">
                <input
                  type="checkbox"
                  checked={settings.teamMode}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, teamMode: e.target.checked }))
                  }
                  className="w-5 h-5 accent-[#2E9CA6]"
                />
                <span className="font-display font-bold text-sm">
                  {tr('live.teamCheckbox')}
                </span>
              </label>

              {/* Toggleable Quick Settings & Question Picker */}
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowSettingsPanel((v) => !v)}
                  className={`qv-btn px-3.5 py-2 text-xs font-display font-black uppercase inline-flex items-center gap-1.5 cursor-pointer ${
                    showSettingsPanel
                      ? 'bg-[#2B2B2B] text-[#F2C94C]'
                      : 'bg-[#FFFDF7] text-[#2B2B2B]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {showSettingsPanel
                    ? tr('live.hideSettings')
                    : tr('live.quickSettings')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPickerPanel((v) => !v)}
                  className={`qv-btn px-3.5 py-2 text-xs font-display font-black uppercase inline-flex items-center gap-1.5 cursor-pointer ${
                    showPickerPanel
                      ? 'bg-[#2B2B2B] text-[#F2C94C]'
                      : 'bg-[#FFFDF7] text-[#2B2B2B]'
                  }`}
                >
                  {showPickerPanel
                    ? tr('live.hidePicker')
                    : tr('live.questionPicker', {
                        selected:
                          selectedIds.length > 0
                            ? selectedIds.length
                            : activeBank?.questions.length || 0,
                        total: activeBank?.questions.length || 0,
                      })}
                </button>
              </div>

              {showSettingsPanel && (
                <SettingsEditor
                  mode={selectedMode}
                  settings={settings}
                  onChange={setSettings}
                  lang={lang}
                  compact
                />
              )}

              {showPickerPanel && activeBank && (
                <Plate small className="p-4 bg-[#FFFDF7] space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={pickerCategory}
                      onChange={(e) =>
                        setPickerCategory(e.target.value as CategoryKey | 'all')
                      }
                      className="px-2.5 py-1.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-xs font-bold"
                    >
                      <option value="all">{tr('live.filterByCategory')}</option>
                      {ALL_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {getCategoryLabel(c, lang)}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={pickerTag}
                      onChange={(e) => setPickerTag(e.target.value)}
                      placeholder={tr('live.filterByTagPlaceholder')}
                      className="px-2.5 py-1.5 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedIds(filteredBankQuestions.map((q) => q.id))
                      }
                      className="qv-btn bg-[#F4EBD8] px-2.5 py-1 text-[11px] font-display font-bold uppercase cursor-pointer"
                    >
                      {tr('live.selectAll')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="qv-btn bg-[#FFFDF7] px-2.5 py-1 text-[11px] font-display font-bold uppercase cursor-pointer"
                    >
                      {tr('live.clearSelection')}
                    </button>
                  </div>

                  <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                    {filteredBankQuestions.map((q) => {
                      const checked = selectedIds.includes(q.id);
                      const orderIdx = selectedIds.indexOf(q.id);
                      return (
                        <div
                          key={q.id}
                          className={`border-2 border-[#2B2B2B] px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                            checked ? 'bg-[#F2C94C]' : 'bg-[#F4EBD8]'
                          }`}
                        >
                          <label className="flex items-center gap-2 cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleQuestionId(q.id)}
                              className="w-4 h-4 accent-[#2E9CA6] shrink-0"
                            />
                            <span className="font-semibold">
                              {orderIdx >= 0 ? `#${orderIdx + 1} ` : ''}
                              {locQuestionPrompt(q, lang)}
                            </span>
                            <span className="opacity-65 hidden sm:inline">
                              ({getCategoryLabel(q.category, lang)})
                            </span>
                          </label>
                          {checked && (
                            <div className="flex gap-1 shrink-0">
                              <button
                                type="button"
                                aria-label={tr('common.moveUp')}
                                onClick={() => moveSelectedId(q.id, -1)}
                                className="p-1 border border-[#2B2B2B] bg-[#FFFDF7] cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                aria-label={tr('common.moveDown')}
                                onClick={() => moveSelectedId(q.id, 1)}
                                className="p-1 border border-[#2B2B2B] bg-[#FFFDF7] cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Plate>
              )}

              {/* Quick Save Current Room Config as Preset */}
              {onSavePreset && (
                <div className="flex flex-wrap gap-2 items-center pt-1">
                  <input
                    type="text"
                    value={presetNameInput}
                    onChange={(e) => setPresetNameInput(e.target.value)}
                    placeholder={tr('live.presetNamePromptPlaceholder')}
                    className="flex-1 min-w-[200px] px-3 py-2 border-2 border-[#2B2B2B] bg-[#F4EBD8] text-xs font-semibold"
                  />
                  <button
                    type="button"
                    onClick={handleSaveCurrentPreset}
                    className="qv-btn bg-[#2E9CA6] text-[#FFFDF7] px-3.5 py-2 text-xs font-display font-black uppercase inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {tr('live.savePreset')}
                  </button>
                </div>
              )}

              <CtaButton
                variant="terracotta"
                showArrow
                onClick={handleCreateRoom}
                className="w-full py-4 text-lg"
              >
                {tr('live.createRoom')}
              </CtaButton>
            </div>
          )}
        </Plate>
      </div>
    );
  }

  // --- ACTIVE ROOM ---
  const myPlayer = room.players.find((p) => p.id === playerId);
  const tulparScore = room.players
    .filter((p) => p.team === 'tulpar')
    .reduce((s, p) => s + p.score, 0);
  const qyranScore = room.players
    .filter((p) => p.team === 'qyran')
    .reduce((s, p) => s + p.score, 0);
  const matchedQuiz = quizzes.find((q) => q.id === room.quizId);
  const displayQuizTitle = matchedQuiz ? locQuizTitle(matchedQuiz, lang) : room.quizTitle;
  const matchedQuestion = room.currentQuestion
    ? matchedQuiz?.questions.find((q) => q.id === room.currentQuestion?.id)
    : undefined;
  const displayPrompt = room.currentQuestion
    ? matchedQuestion
      ? locQuestionPrompt(matchedQuestion, lang)
      : room.currentQuestion.prompt
    : '';
  const displayExplanation =
    room.explanation && room.settings.showExplanation
      ? matchedQuestion
        ? locExplanation(matchedQuestion, lang) || room.explanation
        : room.explanation
      : '';

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 pb-16 space-y-5">
      {/* Room header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CtaButton variant="white" onClick={onExit} className="px-4 py-2 text-xs">
          <ArrowLeft className="w-4 h-4 inline mr-1" /> {tr('common.backModes')}
        </CtaButton>
        <div className="flex flex-wrap items-center gap-2">
          <Plate small className="px-3 py-1.5 bg-[#FFFDF7] font-display font-black uppercase text-xs">
            {getModeTitle(room.mode, lang)}
          </Plate>
          <Plate
            small
            className="px-3.5 py-1.5 bg-[#F2C94C] font-display font-black text-base tracking-widest tabular-nums"
          >
            {tr('live.pinDisplay', { pin: room.pin })}
          </Plate>
          <Plate
            small
            className={`px-3 py-1.5 text-xs font-display font-black flex items-center gap-1.5 ${
              wsConnected ? 'bg-[#8FBF6A] text-[#2B2B2B]' : 'bg-[#D96B43] text-[#FFFDF7]'
            }`}
          >
            {wsConnected ? (
              <Wifi className="w-3.5 h-3.5" />
            ) : (
              <WifiOff className="w-3.5 h-3.5" />
            )}
            <span>{wsConnected ? tr('live.wsStatus') : tr('live.httpStatus')}</span>
          </Plate>
        </div>
      </div>

      {/* LOBBY PHASE */}
      {room.phase === 'lobby' && (
        <Plate className="p-6 sm:p-8 bg-[#FFFDF7] space-y-6 text-center">
          <div>
            <p className="text-xs font-display font-black uppercase text-[#2E9CA6]">
              {displayQuizTitle} · {getModeTitle(room.mode, lang)}
            </p>
            <div className="font-display font-black text-5xl sm:text-7xl tracking-[0.14em] text-[#2B2B2B] mt-2 tabular-nums">
              {room.pin}
            </div>
            <p className="text-sm text-[#2B2B2B]/75 mt-2">
              {role === 'host' ? tr('live.lobbyHostHint') : tr('live.lobbyPlayerHint')}
            </p>
          </div>

          {role === 'host' && (
            <div className="flex flex-wrap justify-center gap-3">
              <CtaButton
                variant="white"
                onClick={copyJoinUrl}
                className="text-xs px-4 py-2"
              >
                {copied ? (
                  <Check className="w-4 h-4 inline mr-1" />
                ) : (
                  <Copy className="w-4 h-4 inline mr-1" />
                )}
                {copied ? tr('live.linkCopied') : tr('live.copyLink')}
              </CtaButton>
              <a
                href={`/?pin=${room.pin}`}
                target="_blank"
                rel="noreferrer"
                className="qv-btn inline-flex items-center gap-1.5 bg-[#2E9CA6] text-[#FFFDF7] font-display font-black uppercase text-xs px-4 py-2"
              >
                <ExternalLink className="w-4 h-4" />
                {tr('live.openPlayer')}
              </a>
            </div>
          )}

          <div className="border-t-[3px] border-[#2B2B2B] pt-5">
            <div className="flex items-center justify-center gap-2 text-sm font-display font-black uppercase mb-3">
              <Users className="w-4 h-4" />{' '}
              {tr('common.countPlayers', { count: room.players.length })}
            </div>
            {room.players.length === 0 ? (
              <p className="text-sm text-[#2B2B2B]/60">{tr('live.noPlayers')}</p>
            ) : (
              <div className="flex flex-wrap justify-center gap-2.5">
                {room.players.map((p) => (
                  <span
                    key={p.id}
                    className={`qv-plate-sm px-4 py-2 font-display font-bold text-sm ${
                      p.team === 'tulpar'
                        ? 'bg-[#2E9CA6] text-[#FFFDF7]'
                        : p.team === 'qyran'
                          ? 'bg-[#D96B43] text-[#FFFDF7]'
                          : 'bg-[#F4EBD8] text-[#2B2B2B]'
                    }`}
                  >
                    {p.name}
                    {p.team
                      ? ` (${
                          p.team === 'tulpar'
                            ? tr('live.teamTulpar')
                            : tr('live.teamQyran')
                        })`
                      : ''}
                  </span>
                ))}
              </div>
            )}
          </div>

          {role === 'host' && (
            <CtaButton
              variant="mustard"
              showArrow
              onClick={() => {
                sendWs('host:start');
                sfx.correct();
              }}
              className="px-10 py-4 text-lg"
            >
              <Play className="w-5 h-5 inline mr-1 fill-current" />{' '}
              {tr('live.startGame')}
            </CtaButton>
          )}
        </Plate>
      )}

      {/* QUESTION & RESULTS PHASES */}
      {(room.phase === 'question' || room.phase === 'results') && room.currentQuestion && (
        <div className="space-y-4">
          {room.paused && (
            <Plate small className="px-4 py-2.5 bg-[#F2C94C] text-center font-display font-black uppercase text-sm">
              {tr('live.pausedBanner')}
            </Plate>
          )}

          <Plate className="p-5 sm:p-7 bg-[#FFFDF7]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-display font-black uppercase mb-2">
              <span>
                {tr('common.questionOf')} {room.questionIndex + 1} / {room.totalQuestions}
              </span>
              <span className="px-3 py-1 border-2 border-[#2B2B2B] bg-[#F2C94C] tabular-nums text-sm">
                {room.phase === 'question'
                  ? tr('common.secondsShort', { count: remainingSec })
                  : tr('live.resultBadge')}
              </span>
            </div>
            <h2 className="font-display font-black text-xl sm:text-3xl text-[#2B2B2B] leading-snug">
              {displayPrompt}
            </h2>
          </Plate>

          {/* Answer Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {room.currentQuestion.options.map((opt, oi) => {
              const isCorrect = room.revealedCorrectOptionIds.includes(opt.id);
              const count = room.answerCounts[opt.id] || 0;
              const chosen = selectedOpt === opt.id;
              const revealed = room.phase === 'results';
              const showCorrectHighlight =
                revealed && room.settings.showCorrectAnswer && isCorrect;

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={
                    role === 'host' || revealed || room.paused || selectedOpt !== null
                  }
                  onClick={() => handlePlayerAnswer(opt.id)}
                  className={`qv-btn p-4 sm:p-5 text-left flex items-center justify-between gap-3 min-h-[76px] ${
                    revealed && room.settings.showCorrectAnswer && !isCorrect
                      ? 'opacity-50'
                      : ''
                  }`}
                  style={{
                    backgroundColor: showCorrectHighlight ? '#8FBF6A' : OPT_BG[oi % 4],
                    color: oi === 2 || showCorrectHighlight ? '#2B2B2B' : '#FFFDF7',
                  }}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 border-2 border-[#2B2B2B] bg-[#FFFDF7] text-[#2B2B2B] font-display font-black flex items-center justify-center shrink-0">
                      {showCorrectHighlight ? (
                        <Check className="w-5 h-5 stroke-[3]" />
                      ) : chosen ? (
                        '✓'
                      ) : (
                        oi + 1
                      )}
                    </span>
                    <span className="font-display font-bold text-base sm:text-lg">
                      {locOptionText(opt.text, lang)}
                    </span>
                  </div>
                  {(role === 'host' || revealed) && (
                    <span className="font-display font-black text-lg tabular-nums px-2 py-0.5 bg-[#FFFDF7] text-[#2B2B2B] border-2 border-[#2B2B2B]">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {room.phase === 'results' && !room.settings.showCorrectAnswer && (
            <Plate small className="px-4 py-2 bg-[#F4EBD8] text-xs font-display font-bold">
              {tr('quiz.correctAnswerHidden')}
            </Plate>
          )}

          {/* Player feedback banner */}
          {role === 'player' && room.phase === 'results' && myPlayer && (
            <Plate
              className={`p-4 flex items-center justify-between ${
                myPlayer.lastCorrect ? 'bg-[#8FBF6A]' : 'bg-[#D96B43] text-[#FFFDF7]'
              }`}
            >
              <div className="flex items-center gap-2 font-display font-black text-lg uppercase">
                {myPlayer.lastCorrect ? (
                  <Check className="w-6 h-6 stroke-[3]" />
                ) : (
                  <X className="w-6 h-6 stroke-[3]" />
                )}
                <span>
                  {myPlayer.lastCorrect ? tr('common.correct') : tr('common.wrong')}
                </span>
              </div>
              <span className="font-display font-black text-xl tabular-nums">
                {myPlayer.lastPoints > 0
                  ? `+${formatNumber(lang, myPlayer.lastPoints)}`
                  : formatNumber(lang, myPlayer.lastPoints)}{' '}
                ·{' '}
                {tr('live.totalScoreInline', {
                  score: formatNumber(lang, myPlayer.score),
                })}
              </span>
            </Plate>
          )}

          {/* Host Controls */}
          {role === 'host' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-display font-bold">
                {tr('live.answeredCount', {
                  answered: room.players.filter((p) => p.answeredCurrent).length,
                  total: room.players.length,
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                {room.phase === 'question' && room.settings.allowPause && (
                  <CtaButton
                    variant="white"
                    onClick={() => sendWs(room.paused ? 'host:resume' : 'host:pause')}
                    className="text-xs px-4 py-2"
                  >
                    {room.paused ? (
                      <>
                        <Play className="w-4 h-4 inline mr-1" /> {tr('live.resume')}
                      </>
                    ) : (
                      <>
                        <Pause className="w-4 h-4 inline mr-1" /> {tr('live.pause')}
                      </>
                    )}
                  </CtaButton>
                )}
                {room.phase === 'question' ? (
                  <CtaButton variant="terracotta" onClick={() => sendWs('host:reveal')}>
                    {tr('live.revealAnswer')}
                  </CtaButton>
                ) : (
                  <CtaButton variant="mustard" showArrow onClick={() => sendWs('host:next')}>
                    {room.questionIndex + 1 >= room.totalQuestions
                      ? tr('common.showResults')
                      : tr('common.nextQuestion')}
                  </CtaButton>
                )}
              </div>
            </div>
          )}

          {room.phase === 'results' && displayExplanation && (
            <Plate small className="p-4 bg-[#FFFDF7] text-sm font-medium text-[#2B2B2B]/85">
              {displayExplanation}
            </Plate>
          )}

          {room.phase === 'results' &&
            room.settings.showLeaderboardAfterEach &&
            room.players.length > 0 && (
              <Plate small className="p-4 bg-[#FFFDF7] space-y-2">
                <div className="text-xs font-display font-black uppercase text-[#2E9CA6]">
                  {tr('live.miniLeaderboard')}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {room.players.slice(0, 6).map((p, idx) => (
                    <div
                      key={p.id}
                      className={`border-2 border-[#2B2B2B] px-3 py-1.5 flex items-center justify-between text-xs font-display font-bold ${
                        idx === 0 ? 'bg-[#F2C94C]' : 'bg-[#F4EBD8]'
                      }`}
                    >
                      <span>
                        #{idx + 1} {p.name}
                      </span>
                      <span className="tabular-nums">{formatNumber(lang, p.score)}</span>
                    </div>
                  ))}
                </div>
              </Plate>
            )}

          {room.teamMode && (
            <div className="grid grid-cols-2 gap-3">
              <Plate
                small
                className="p-3 bg-[#2E9CA6] text-[#FFFDF7] flex justify-between font-display font-black uppercase"
              >
                <span>{tr('live.teamTulpar')}</span>
                <span className="tabular-nums">{formatNumber(lang, tulparScore)}</span>
              </Plate>
              <Plate
                small
                className="p-3 bg-[#D96B43] text-[#FFFDF7] flex justify-between font-display font-black uppercase"
              >
                <span>{tr('live.teamQyran')}</span>
                <span className="tabular-nums">{formatNumber(lang, qyranScore)}</span>
              </Plate>
            </div>
          )}
        </div>
      )}

      {/* ENDED / PODIUM */}
      {room.phase === 'ended' && (
        <Plate className="p-6 sm:p-8 bg-[#FFFDF7] space-y-5 text-center">
          <h2 className="font-display font-black uppercase text-4xl text-[#2B2B2B]">
            {tr('live.podiumTitle')}
          </h2>
          <div className="max-w-md mx-auto space-y-2.5 text-left">
            {room.players.map((p, i) => (
              <div
                key={p.id}
                className={`border-[3px] border-[#2B2B2B] p-3.5 flex items-center justify-between font-display font-black ${
                  i === 0 ? 'bg-[#F2C94C]' : 'bg-[#F4EBD8]'
                }`}
              >
                <span>
                  #{i + 1} {p.name}
                </span>
                <span className="tabular-nums">{formatNumber(lang, p.score)}</span>
              </div>
            ))}
          </div>
          <CtaButton variant="mustard" onClick={onExit}>
            {tr('common.backModes')}
          </CtaButton>
        </Plate>
      )}
    </div>
  );
}
