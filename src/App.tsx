import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  BookOpen,
  Calendar,
  CheckSquare,
  Coins,
  Compass,
  Disc,
  Flame,
  Grid3x3,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  ListOrdered,
  Play,
  Radio,
  Share2,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Swords,
  Type,
  Users,
  Volume2,
  Zap,
} from 'lucide-react';
import type {
  AuthUser,
  GameModeId,
  GamePreset,
  GameSettings,
  Lang,
  LeaderboardEntry,
  ModeGroup,
  PlayerProgress,
  QuizGame,
  ViewRoute,
} from './types/quiz';
import { GAME_MODES, getModeDesc, getModeTitle } from './data/i18n';
import { SEED_LEADERBOARD, STARTER_PRESETS, STARTER_QUIZZES } from './data/kazakhContent';
import { computeAccuracy, evaluateBadges } from './game/scoring';
import { isLiveSupportedMode } from './game/settings';
import { formatQuestionCount, syncDocumentLocale, translate, type I18nKey } from './i18n';
import { locQuizTitle } from './i18n/contentTranslations';
import {
  deletePresetFromServer,
  deleteQuizFromServer,
  fetchLeaderboard,
  fetchPresetByCode,
  fetchPresets,
  fetchQuizzes,
  loadLocalPresets,
  loadProgress,
  logoutUser,
  postLeaderboardEntry,
  saveLocalPresets,
  savePresetToServer,
  saveProgress,
  saveQuizToServer,
  setAuthToken,
} from './utils/api';
import { sfx } from './utils/sound';
import {
  BigTitle,
  CornerHud,
  CtaButton,
  GameCard,
  KazakhOrnamentDivider,
  KeyHint,
  Plate,
} from './components/DesignSystem';
import { SteppeTownScene } from './components/SteppeTownScene';
import type { RunSummaryPayload } from './components/modes/QuizRunner';

// Dynamic imports for fast initial landing paint (Section 8 optimization)
const QuizRunner = lazy(() => import('./components/modes/QuizRunner'));
const PuzzleArcade = lazy(() => import('./components/modes/PuzzleArcade'));
const LiveKahoot = lazy(() => import('./components/modes/LiveKahoot'));
const ConstructorView = lazy(() => import('./components/ConstructorView'));
const ProfileView = lazy(() => import('./components/ProfileView'));
const DocsView = lazy(() => import('./components/DocsView'));
const AuthModal = lazy(() => import('./components/AuthModal'));

const PUZZLE_MODE_IDS: GameModeId[] = [
  'matching',
  'sorting',
  'fill_blank',
  'anagram',
  'crossword',
  'odd_one',
  'true_false',
  'sequence',
  'memory',
  'tournament',
];

function getModeIcon(id: GameModeId): React.ReactNode {
  const cls = 'w-5 h-5 stroke-[2.6] text-[#2B2B2B]';
  switch (id) {
    case 'kahoot': return <Radio className={cls} />;
    case 'classic': return <Play className={cls} />;
    case 'exam': return <BookOpen className={cls} />;
    case 'sprint': return <Zap className={cls} />;
    case 'duel': return <Swords className={cls} />;
    case 'team': return <Users className={cls} />;
    case 'async': return <Share2 className={cls} />;
    case 'matching': return <ArrowLeftRight className={cls} />;
    case 'sorting': return <Layers className={cls} />;
    case 'fill_blank': return <Type className={cls} />;
    case 'anagram': return <Shuffle className={cls} />;
    case 'crossword': return <Grid3x3 className={cls} />;
    case 'odd_one': return <HelpCircle className={cls} />;
    case 'true_false': return <CheckSquare className={cls} />;
    case 'audio': return <Volume2 className={cls} />;
    case 'picture_word': return <ImageIcon className={cls} />;
    case 'sequence': return <ListOrdered className={cls} />;
    case 'memory': return <Sparkles className={cls} />;
    case 'wager': return <Coins className={cls} />;
    case 'wheel': return <Disc className={cls} />;
    case 'boss': return <ShieldAlert className={cls} />;
    case 'tournament': return <Award className={cls} />;
    case 'marathon': return <Flame className={cls} />;
    case 'daily': return <Calendar className={cls} />;
    default: return <Compass className={cls} />;
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>('kk');
  const [muted, setMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [view, setView] = useState<ViewRoute>('landing');
  const [modeFilter, setModeFilter] = useState<'all' | ModeGroup>('all');
  const [activeMode, setActiveMode] = useState<GameModeId>('classic');
  const [initialPin, setInitialPin] = useState<string | undefined>(undefined);

  const [quizzes, setQuizzes] = useState<QuizGame[]>(STARTER_QUIZZES);
  const [selectedQuizId, setSelectedQuizId] = useState<string>(STARTER_QUIZZES[0].id);
  const [presets, setPresets] = useState<GamePreset[]>(() => {
    const local = loadLocalPresets();
    const map = new Map<string, GamePreset>();
    for (const p of STARTER_PRESETS) map.set(p.id, p);
    for (const p of local) map.set(p.id, p);
    return Array.from(map.values());
  });
  const [activeSettings, setActiveSettings] = useState<GameSettings | undefined>(undefined);
  const [activeDraftQuiz, setActiveDraftQuiz] = useState<QuizGame | null>(null);
  const [activePreset, setActivePreset] = useState<GamePreset | null>(null);
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(SEED_LEADERBOARD);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  const tr = useCallback(
    (key: I18nKey, params?: Record<string, string | number>) => translate(lang, key, params),
    [lang],
  );
  const selectedQuiz = activeDraftQuiz || quizzes.find((q) => q.id === selectedQuizId) || quizzes[0];
  const activeNickname = progress.nickname || tr('common.defaultPlayer');

  // Sync <html lang>, <title>, and <meta> tags dynamically on language switch
  useEffect(() => {
    syncDocumentLocale(lang);
  }, [lang]);

  // Sync body state attribute for accessibility & verification
  useEffect(() => {
    document.body.dataset.state = view === 'landing' ? 'title' : view === 'play' ? 'playing' : view;
  }, [view]);

  // URL parameter bootstrapping (?autostart=1, ?pin=123456, ?preset=CODE)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pinParam = params.get('pin');
    const presetParam = params.get('preset');
    if (pinParam && /^\d{4,6}$/.test(pinParam)) {
      setInitialPin(pinParam);
      setView('live_join');
    } else if (presetParam) {
      fetchPresetByCode(presetParam)
        .then((found) => {
          setActivePreset(found);
          setSelectedQuizId(found.bankId);
          setView(isLiveSupportedMode(found.mode) ? 'live_host' : 'constructor');
        })
        .catch(() => {
          setView('constructor');
        });
    } else if (params.get('autostart') === '1') {
      setView('hub');
    }
  }, []);

  // Load quizzes, presets, and leaderboard from Express backend
  useEffect(() => {
    fetchQuizzes()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setQuizzes(data);
      })
      .catch(() => {});
    fetchPresets()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setPresets((prev) => {
            const map = new Map<string, GamePreset>();
            for (const p of data) map.set(p.id, p);
            for (const p of prev) if (!map.has(p.id)) map.set(p.id, p);
            return Array.from(map.values());
          });
        }
      })
      .catch(() => {});
    fetchLeaderboard()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setLeaderboard(data);
      })
      .catch(() => {});
  }, []);

  // Landing keyboard shortcut: Enter starts
  useEffect(() => {
    if (view !== 'landing') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        sfx.click();
        setView('hub');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view]);

  // Start subtle ambient background music after first user gesture (browser autoplay rule)
  useEffect(() => {
    const startOnGesture = () => {
      sfx.startMusic();
      window.removeEventListener('pointerdown', startOnGesture);
      window.removeEventListener('keydown', startOnGesture);
    };
    window.addEventListener('pointerdown', startOnGesture, { once: true });
    window.addEventListener('keydown', startOnGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', startOnGesture);
      window.removeEventListener('keydown', startOnGesture);
      sfx.stopMusic();
    };
  }, []);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    sfx.setMuted(next);
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handleLaunchMode = useCallback((modeId: GameModeId) => {
    setActiveDraftQuiz(null);
    setActiveSettings(undefined);
    if (modeId === 'kahoot' || modeId === 'team') {
      setActivePreset(null);
      setView('live_host');
      return;
    }
    if (modeId === 'async') {
      setActiveMode('classic');
      setView('play');
      return;
    }
    setActiveMode(modeId);
    setView('play');
  }, []);

  const handleRunComplete = useCallback((summary: RunSummaryPayload) => {
    setProgress((prev) => {
      const nextTopicStats = { ...prev.topicStats };
      for (const entry of summary.perTopic) {
        const cur = nextTopicStats[entry.category];
        if (cur) {
          nextTopicStats[entry.category] = {
            ...cur,
            total: cur.total + 1,
            correct: cur.correct + (entry.correct ? 1 : 0),
            totalTimeMs: cur.totalTimeMs + entry.timeMs,
          };
        }
      }
      const next: PlayerProgress = {
        ...prev,
        totalScore: prev.totalScore + summary.score,
        gamesPlayed: prev.gamesPlayed + 1,
        totalAnswered: prev.totalAnswered + summary.total,
        totalCorrect: prev.totalCorrect + summary.correct,
        bestStreak: Math.max(prev.bestStreak, summary.bestStreak),
        topicStats: nextTopicStats,
        recentResults: [
          {
            id: `res-${Date.now()}`,
            mode: summary.mode,
            title: summary.title,
            score: summary.score,
            accuracy: computeAccuracy(summary.correct, summary.total),
            date: new Date().toISOString().slice(0, 10),
          },
          ...prev.recentResults,
        ].slice(0, 15),
      };
      next.unlockedBadges = evaluateBadges(next, summary.mode);
      saveProgress(next);
      return next;
    });

    if (summary.score > 0) {
      postLeaderboardEntry({
        nickname: activeNickname,
        mode: summary.mode,
        score: summary.score,
        accuracy: computeAccuracy(summary.correct, summary.total),
      })
        .then(() => fetchLeaderboard().then(setLeaderboard))
        .catch(() => {});
    }
  }, [activeNickname]);

  const handleSaveQuiz = async (quiz: QuizGame) => {
    try {
      const saved = await saveQuizToServer(quiz);
      setQuizzes((prev) => [saved, ...prev.filter((q) => q.id !== saved.id)]);
      setSelectedQuizId(saved.id);
    } catch {
      setQuizzes((prev) => [quiz, ...prev]);
    }
  };

  const handleDeleteQuiz = async (id: string) => {
    try {
      await deleteQuizFromServer(id);
    } catch {
      // ignore offline
    }
    setQuizzes((prev) => prev.filter((q) => q.id !== id));
  };

  const handleSavePreset = async (preset: Partial<GamePreset>): Promise<GamePreset> => {
    let saved: GamePreset;
    try {
      saved = await savePresetToServer(preset);
    } catch {
      const code = Math.random().toString(36).slice(2, 7).toUpperCase();
      saved = {
        id: preset.id || `preset-local-${Date.now()}`,
        code: preset.code || code,
        title: preset.title || tr('preset.heading'),
        description: preset.description || '',
        mode: preset.mode || 'kahoot',
        bankId: preset.bankId || selectedQuizId,
        selectedQuestionIds: preset.selectedQuestionIds || [],
        settings: preset.settings!,
        visibility: preset.visibility || 'public',
        author: preset.author || tr('common.teacher'),
        createdAt: new Date().toISOString().slice(0, 10),
      };
    }
    setPresets((prev) => {
      const next = [saved, ...prev.filter((p) => p.id !== saved.id)];
      saveLocalPresets(next.filter((p) => !STARTER_PRESETS.some((sp) => sp.id === p.id)));
      return next;
    });
    return saved;
  };

  const handleDeletePreset = async (id: string) => {
    try {
      await deletePresetFromServer(id);
    } catch {
      // ignore offline
    }
    setPresets((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveLocalPresets(next.filter((p) => !STARTER_PRESETS.some((sp) => sp.id === p.id)));
      return next;
    });
  };

  const filteredModes =
    modeFilter === 'all' ? GAME_MODES : GAME_MODES.filter((m) => m.group === modeFilter);

  const groupLabel = (g: ModeGroup) => tr(`hub.group.${g}`);

  return (
    <div className={`min-h-[100dvh] flex flex-col ${view === 'landing' ? 'relative overflow-hidden' : 'qv-sand-bg'}`}>
      {/* Corner HUD */}
      <CornerHud
        lang={lang}
        onLangChange={setLang}
        muted={muted}
        onToggleMute={handleToggleMute}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onLogoClick={() => setView('landing')}
        view={view}
        onNavigate={setView}
        totalScore={progress.totalScore}
        userLogin={authUser?.login ?? null}
        onOpenAuth={() => {
          setAuthModalMode('login');
          setAuthModalOpen(true);
        }}
      />

      {/* LANDING SCREEN (Harbor Skirmish flat 2D composition adapted for Kazakhstan) */}
      {view === 'landing' && (
        <main className="relative flex-1 min-h-[100dvh] flex flex-col items-center justify-center px-4 pt-16 pb-20">
          <SteppeTownScene />

          <div className="relative z-10 flex flex-col items-center text-center max-w-4xl mx-auto -mt-20 sm:-mt-32 w-full">
            {/* Subtitle white plate */}
            <Plate small className="px-4 sm:px-5 py-1.5 mb-4 sm:mb-5 bg-[#FFFDF7] animate-qv-pop">
              <span className="font-display font-black uppercase text-xs sm:text-sm tracking-[0.18em] text-[#2B2B2B]">
                {tr('landing.welcomePlate')}
              </span>
            </Plate>

            {/* Giant Bold Uppercase Display Title */}
            <BigTitle line1={tr('landing.heroLine1')} line2={tr('landing.heroLine2')} />

            {/* Primary CTA + Join PIN */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 mt-7 sm:mt-10 w-full max-w-[280px] sm:max-w-none">
              <CtaButton
                variant="mustard"
                showArrow
                dataStart
                onClick={() => setView('hub')}
                className="text-base sm:text-xl px-7 sm:px-9 py-3.5 sm:py-4 shadow-[6px_6px_0px_#2B2B2B]"
              >
                {tr('landing.playCta')}
              </CtaButton>
              <CtaButton
                variant="white"
                onClick={() => setView('live_join')}
                className="text-sm sm:text-lg px-6 py-3.5 sm:py-4"
              >
                {tr('landing.joinPinCta')}
              </CtaButton>
            </div>
          </div>

          {/* Bottom Key-Hint Plates (desktop/tablet keyboards) */}
          <div className="hidden sm:flex fixed bottom-[64px] left-0 right-0 z-10 flex-wrap items-center justify-center gap-2.5 px-4 pointer-events-none">
            <KeyHint keyLabel="1–4" actionLabel={tr('landing.keyAnswer')} />
            <KeyHint keyLabel="SPACE" actionLabel={tr('landing.keyNext')} />
            <KeyHint keyLabel="ENTER" actionLabel={tr('landing.keyEnter')} />
          </div>

          {/* Author Credit Plate */}
          <div className="fixed bottom-[max(14px,env(safe-area-inset-bottom))] sm:bottom-[24px] left-0 right-0 z-10 flex justify-center px-3 pointer-events-none">
            <Plate small className="px-3.5 py-1 bg-[#FFFDF7] max-w-full">
              <span className="font-display font-bold text-[11px] sm:text-xs tracking-wide text-[#2B2B2B] text-center block">
                {tr('landing.authorCredit')}
              </span>
            </Plate>
          </div>
        </main>
      )}

      {/* INNER APP SCREENS */}
      {view !== 'landing' && (
        <main className="flex-1 pb-6 md:pb-8">
          <Suspense
            fallback={
              <div className="max-w-3xl mx-auto px-4 py-20 text-center">
                <Plate small className="inline-block px-6 py-4 font-display font-black uppercase">
                  {tr('common.loading')}
                </Plate>
              </div>
            }
          >
            {view === 'hub' && (
              <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
                {/* Hub Header + Pack Picker */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                  <div>
                    <BigTitle line1={tr('hub.title')} size="section" />
                    <p className="text-sm font-semibold text-[#2B2B2B]/80 mt-2">
                      {tr('hub.subtitle')}
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <label htmlFor="hub-quiz-pack" className="sr-only">
                      {tr('hub.selectQuiz')}
                    </label>
                    <select
                      id="hub-quiz-pack"
                      value={selectedQuizId}
                      onChange={(e) => setSelectedQuizId(e.target.value)}
                      className="qv-plate-sm px-3.5 py-2.5 bg-[#FFFDF7] font-display font-bold text-sm focus:outline-none"
                    >
                      {quizzes.map((qz) => (
                        <option key={qz.id} value={qz.id}>
                          {locQuizTitle(qz, lang)} ({formatQuestionCount(lang, qz.questions.length)})
                        </option>
                      ))}
                    </select>
                    <CtaButton variant="terracotta" showArrow onClick={() => setView('live_host')} className="text-xs px-5 py-2.5">
                      {tr('hub.createRoom')}
                    </CtaButton>
                  </div>
                </div>

                {/* Live Banner */}
                <Plate className="p-4 sm:p-5 bg-[#2E9CA6] text-[#FFFDF7] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="font-display font-black uppercase text-lg sm:text-xl text-[#F2C94C]">
                      {tr('hub.liveBannerTitle')}
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-[#FFFDF7]/95">
                      {tr('hub.liveBannerSub')}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:flex gap-2.5 w-full sm:w-auto shrink-0">
                    <CtaButton variant="mustard" onClick={() => setView('live_host')} className="text-xs px-3 sm:px-4 py-2.5">
                      {tr('hub.openPin')}
                    </CtaButton>
                    <CtaButton variant="white" onClick={() => setView('live_join')} className="text-xs px-3 sm:px-4 py-2.5">
                      {tr('landing.joinPinCta')}
                    </CtaButton>
                  </div>
                </Plate>

                <KazakhOrnamentDivider />

                {/* Filter Tabs */}
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2" role="tablist" aria-label={tr('hub.filterAria')}>
                  {([
                    ['all', tr('hub.filterAll', { count: GAME_MODES.length })],
                    ['live', tr('hub.filterLive')],
                    ['puzzle', tr('hub.filterPuzzle')],
                    ['meta', tr('hub.filterMeta')],
                  ] as Array<['all' | ModeGroup, string]>).map(([f, label]) => (
                    <button
                      key={f}
                      type="button"
                      role="tab"
                      aria-selected={modeFilter === f}
                      onClick={() => {
                        sfx.click();
                        setModeFilter(f);
                      }}
                      className={`qv-btn px-4 py-2 font-display font-black uppercase text-xs ${
                        modeFilter === f
                          ? 'bg-[#2B2B2B] text-[#F2C94C]'
                          : 'bg-[#FFFDF7] text-[#2B2B2B]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* All 24 Modes Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredModes.map((m) => (
                    <GameCard
                      key={m.id}
                      title={getModeTitle(m.id, lang)}
                      description={getModeDesc(m.id, lang)}
                      accentColor={m.color}
                      badge={m.badge}
                      groupLabel={groupLabel(m.group)}
                      ctaLabel={tr('common.start')}
                      icon={getModeIcon(m.id)}
                      onClick={() => handleLaunchMode(m.id)}
                    />
                  ))}
                </div>
              </div>
            )}

            {view === 'play' &&
              (PUZZLE_MODE_IDS.includes(activeMode) ? (
                <PuzzleArcade
                  mode={activeMode}
                  lang={lang}
                  onExit={() => setView('hub')}
                  onComplete={handleRunComplete}
                />
              ) : (
                <QuizRunner
                  mode={activeMode}
                  quiz={selectedQuiz}
                  settings={activeSettings}
                  lang={lang}
                  nickname={activeNickname}
                  onExit={() => {
                    setActiveDraftQuiz(null);
                    setActiveSettings(undefined);
                    setView('hub');
                  }}
                  onComplete={handleRunComplete}
                />
              ))}

            {(view === 'live_host' || view === 'live_join') && (
              <LiveKahoot
                initialRole={view === 'live_host' ? 'host' : 'player'}
                initialPin={initialPin}
                initialPreset={activePreset}
                initialBankId={selectedQuizId}
                quizzes={quizzes}
                presets={presets}
                lang={lang}
                defaultNickname={activeNickname}
                onSavePreset={handleSavePreset}
                onExit={() => {
                  setInitialPin(undefined);
                  setActivePreset(null);
                  setView('hub');
                }}
              />
            )}

            {view === 'constructor' && (
              <ConstructorView
                quizzes={quizzes}
                presets={presets}
                initialPreset={activePreset}
                lang={lang}
                onSaveQuiz={handleSaveQuiz}
                onDeleteQuiz={handleDeleteQuiz}
                onSavePreset={handleSavePreset}
                onDeletePreset={handleDeletePreset}
                onLaunchQuiz={(qz, asLive, customSettings, customMode) => {
                  if (qz.id === 'draft-play') {
                    setActiveDraftQuiz(qz);
                  } else {
                    setActiveDraftQuiz(null);
                    setSelectedQuizId(qz.id);
                  }
                  setActiveSettings(customSettings);
                  if (asLive) {
                    setActivePreset(
                      customSettings
                        ? {
                            id: 'temp-live',
                            code: 'LIVE',
                            title: qz.title,
                            description: qz.description,
                            mode: customMode && isLiveSupportedMode(customMode) ? customMode : 'kahoot',
                            bankId: qz.id === 'draft-play' ? selectedQuizId : qz.id,
                            selectedQuestionIds: [],
                            settings: customSettings,
                            visibility: qz.visibility,
                            author: qz.author,
                            createdAt: qz.createdAt,
                          }
                        : null,
                    );
                    setView('live_host');
                  } else {
                    setActiveMode(customMode || qz.defaultMode || 'classic');
                    setView('play');
                  }
                }}
                onLaunchPreset={(preset, asLive) => {
                  setActiveDraftQuiz(null);
                  setSelectedQuizId(preset.bankId);
                  setActivePreset(preset);
                  setActiveSettings(preset.settings);
                  if (asLive && isLiveSupportedMode(preset.mode)) {
                    setView('live_host');
                  } else {
                    setActiveMode(preset.mode);
                    setView('play');
                  }
                }}
              />
            )}

            {view === 'profile' && (
              <ProfileView
                progress={progress}
                leaderboard={leaderboard}
                lang={lang}
                authUser={authUser}
                onOpenAuth={(mode) => {
                  setAuthModalMode(mode);
                  setAuthModalOpen(true);
                }}
                onLogout={async () => {
                  await logoutUser();
                  setAuthToken(null);
                  setAuthUser(null);
                }}
                onUpdateNickname={(name) => {
                  setProgress((prev) => {
                    const next = { ...prev, nickname: name };
                    saveProgress(next);
                    return next;
                  });
                }}
              />
            )}

            {view === 'docs' && <DocsView lang={lang} />}
          </Suspense>
        </main>
      )}

      {/* Subtle syrmaq strip footer on inner pages */}
      {view !== 'landing' && (
        <footer className="mt-auto pb-[calc(3.15rem+env(safe-area-inset-bottom))] md:pb-0">
          <div className="qv-syrmaq-strip" aria-hidden="true" />
          <div className="bg-[#2B2B2B] text-[#F4EBD8] px-4 py-4 text-center text-xs font-display font-bold tracking-wide flex flex-wrap items-center justify-center gap-4">
            <span>{tr('brand.name')}</span>
            <button
              type="button"
              onClick={() => setView('docs')}
              className="underline text-[#F2C94C] cursor-pointer"
            >
              {tr('common.footerDocs')}
            </button>
          </div>
        </footer>
      )}

      {/* Mobile Bottom Nav (inner pages only) */}
      {view !== 'landing' && (
        <nav
          aria-label={tr('nav.mobileAria')}
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FFFDF7] border-t-[3px] border-[#2B2B2B] grid grid-cols-5 text-[10px] font-display font-black uppercase pb-[env(safe-area-inset-bottom)]"
        >
          {([
            ['hub', tr('nav.modes')],
            ['live_join', tr('nav.mobilePin')],
            ['constructor', tr('nav.mobileBuild')],
            ['profile', tr('nav.profile')],
            ['docs', tr('nav.mobileDocs')],
          ] as Array<[ViewRoute, string]>).map(([route, label]) => (
            <button
              key={route}
              type="button"
              onClick={() => {
                sfx.click();
                setView(route);
              }}
              className={`min-h-[48px] px-1 py-2 text-center flex items-center justify-center leading-tight border-r last:border-r-0 border-[#2B2B2B]/20 ${
                view === route ? 'bg-[#F2C94C] text-[#2B2B2B]' : 'text-[#2B2B2B]'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      )}

      {/* Auth modal (login / registration) */}
      {authModalOpen && (
        <Suspense fallback={null}>
          <AuthModal
            lang={lang}
            initialMode={authModalMode}
            onClose={() => setAuthModalOpen(false)}
            onSuccess={(user) => {
              setAuthUser(user);
              setAuthModalOpen(false);
              setProgress((prev) => {
                const next = { ...prev, nickname: user.login };
                saveProgress(next);
                return next;
              });
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
