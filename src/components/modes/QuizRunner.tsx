import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  Heart,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Share2,
  ShieldAlert,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import type {
  CategoryKey,
  GameModeId,
  GameSettings,
  Lang,
  QuizGame,
  QuizQuestion,
} from '../../types/quiz';
import { CATEGORY_COLORS, getCategoryLabel } from '../../data/i18n';
import { PICTURE_WORD_ITEMS } from '../../data/kazakhContent';
import { formatNumber, translate, type I18nKey } from '../../i18n';
import {
  locExplanation,
  locOptionText,
  locQuestionPrompt,
  locQuizTitle,
} from '../../i18n/contentTranslations';
import {
  applyWager,
  calculateAnswerScore,
  computeAccuracy,
  getDailySeedIndex,
} from '../../game/scoring';
import {
  applySettingsToQuestions,
  getDefaultSettingsForMode,
} from '../../game/settings';
import { CtaButton, CulturalIconSvg, Plate } from '../DesignSystem';
import { sfx, speakKazakh } from '../../utils/sound';
import { createAsyncChallenge } from '../../utils/api';

const OPTION_COLORS = ['#D96B43', '#2E9CA6', '#F2C94C', '#5B8FB9'];

export interface RunSummaryPayload {
  mode: GameModeId;
  title: string;
  score: number;
  correct: number;
  total: number;
  bestStreak: number;
  perTopic: Array<{ category: CategoryKey; correct: boolean; timeMs: number }>;
}

export default function QuizRunner({
  mode,
  quiz,
  settings: settingsProp,
  lang,
  nickname,
  onExit,
  onComplete,
}: {
  mode: GameModeId;
  quiz: QuizGame;
  settings?: GameSettings;
  lang: Lang;
  nickname: string;
  onExit: () => void;
  onComplete: (summary: RunSummaryPayload) => void;
}) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) =>
    translate(lang, key, params);

  const effectiveSettings = useMemo<GameSettings>(() => {
    const base = settingsProp ?? quiz.settings ?? getDefaultSettingsForMode(mode);
    return {
      ...base,
      penaltyWrong: settingsProp || quiz.settings ? base.penaltyWrong : quiz.penaltyWrong,
      speedBonusEnabled:
        settingsProp || quiz.settings ? base.speedBonusEnabled : quiz.speedBonus,
      shuffleQuestions:
        settingsProp || quiz.settings ? base.shuffleQuestions : quiz.shuffleQuestions,
    };
  }, [mode, quiz, settingsProp]);

  const [runSeed, setRunSeed] = useState(1);

  const questions = useMemo<QuizQuestion[]>(() => {
    let basePool: QuizQuestion[];
    if (mode === 'picture_word') {
      basePool = PICTURE_WORD_ITEMS;
    } else if (mode === 'audio') {
      const aud = quiz.questions.filter((q) => q.type === 'audio' || q.audioText);
      basePool =
        aud.length > 0
          ? aud
          : quiz.questions.slice(0, 5).map((q) => ({ ...q, audioText: q.prompt }));
    } else if (mode === 'daily') {
      const today = new Date().toISOString().slice(0, 10);
      const idxs = getDailySeedIndex(
        today,
        quiz.questions.length,
        Math.min(quiz.questions.length, effectiveSettings.questionCount || 5),
      );
      basePool = idxs.map((i) => quiz.questions[i]);
    } else if (mode === 'marathon' || mode === 'sprint') {
      basePool = [...quiz.questions, ...quiz.questions];
    } else {
      basePool = quiz.questions;
    }
    return applySettingsToQuestions(basePool, effectiveSettings, {
      seed: effectiveSettings.shuffleQuestions || effectiveSettings.shuffleOptions
        ? `${quiz.id}-${mode}-${runSeed}`
        : undefined,
    });
  }, [mode, quiz, effectiveSettings, runSeed]);

  // Mode-specific sub-state
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [selectedOptId, setSelectedOptId] = useState<string | null>(null);
  const [lastFeedback, setLastFeedback] = useState<{
    correct: boolean;
    points: number;
    msgKey: I18nKey;
  } | null>(null);
  const [finished, setFinished] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [attemptsUsed, setAttemptsUsed] = useState(1);
  const [shake, setShake] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [perTopic, setPerTopic] = useState<
    Array<{ category: CategoryKey; correct: boolean; timeMs: number }>
  >([]);
  const [challengeCode, setChallengeCode] = useState<string | null>(null);

  // Timer state
  const currentQ = questions[idx];
  const initialGlobalSec =
    effectiveSettings.totalGameTimeSec > 0
      ? effectiveSettings.totalGameTimeSec
      : mode === 'sprint'
        ? 60
        : 0;
  const initialLimit =
    mode === 'sprint'
      ? initialGlobalSec || 60
      : effectiveSettings.timePerQuestionSec > 0
        ? effectiveSettings.timePerQuestionSec
        : currentQ?.timeLimitSec || 20;
  const [timeLeft, setTimeLeft] = useState(initialLimit);
  const [totalTimeLeft, setTotalTimeLeft] = useState(initialGlobalSec);
  const startedAtRef = useRef(Date.now());
  const finishedOnceRef = useRef(false);

  // Exam mode state
  const [examAnswers, setExamAnswers] = useState<Record<string, string>>({});

  // Survival / Boss state
  const maxLives = Math.max(1, effectiveSettings.lives || 3);
  const [lives, setLives] = useState(maxLives);
  const [bossHp, setBossHp] = useState(100);

  // Duel 1v1 local split state
  const [duelScores, setDuelScores] = useState<[number, number]>([0, 0]);
  const [duelTurn, setDuelTurn] = useState<0 | 1>(0);

  // Wager state
  const wagerActive = mode === 'wager' || (effectiveSettings.wagerEnabled && mode !== 'exam' && mode !== 'sprint');
  const [wagerLocked, setWagerLocked] = useState(false);
  const [wagerAmount, setWagerAmount] = useState(250);

  // Wheel state
  const [wheelSpun, setWheelSpun] = useState(false);
  const [wheelDeg, setWheelDeg] = useState(0);
  const [wheelBonus, setWheelBonus] = useState(1);
  const [wheelSpinning, setWheelSpinning] = useState(false);

  // Audio state
  const [speaking, setSpeaking] = useState(false);

  const finishRun = (finalScore: number, finalCorrect: number, finalTotal: number, finalBestStreak: number, log = perTopic) => {
    if (finishedOnceRef.current) return;
    finishedOnceRef.current = true;
    setFinished(true);
    sfx.victory();
    onComplete({
      mode,
      title: quiz.title,
      score: finalScore,
      correct: finalCorrect,
      total: Math.max(1, finalTotal),
      bestStreak: finalBestStreak,
      perTopic: log,
    });
  };

  // Timer loop (Sprint uses global countdown; others use per-question timer)
  useEffect(() => {
    if (finished || paused || mode === 'exam') return;
    if (wagerActive && !wagerLocked) return;
    if (mode === 'wheel' && !wheelSpun) return;
    if (selectedOptId !== null && mode !== 'sprint') return;
    if (mode !== 'sprint' && effectiveSettings.timePerQuestionSec === 0 && !currentQ?.timeLimitSec) return;

    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          if (mode === 'sprint') {
            finishRun(score, correctCount, answeredCount, bestStreak);
            return 0;
          }
          if (selectedOptId === null && currentQ) {
            sfx.wrong();
            setSelectedOptId('__timeout__');
            setStreak(0);
            setAnsweredCount((c) => c + 1);
            setLastFeedback({ correct: false, points: 0, msgKey: 'common.timeUp' });
            setPerTopic((p) => [
              ...p,
              {
                category: currentQ.category,
                correct: false,
                timeMs: (currentQ.timeLimitSec || 20) * 1000,
              },
            ]);
            if (mode === 'marathon' || mode === 'boss') {
              setLives((l) => Math.max(0, l - 1));
            }
          }
          return 0;
        }
        if (prev <= 5) sfx.tick();
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    finished,
    paused,
    mode,
    idx,
    selectedOptId,
    wagerActive,
    wagerLocked,
    wheelSpun,
    score,
    correctCount,
    answeredCount,
    bestStreak,
    effectiveSettings.timePerQuestionSec,
  ]);

  // Optional total game timer for non-sprint modes (e.g. exam, classic with total limit)
  useEffect(() => {
    if (finished || paused || mode === 'sprint' || initialGlobalSec <= 0) return;
    const id = window.setInterval(() => {
      setTotalTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          if (mode === 'exam') {
            let c = 0;
            const log: Array<{ category: CategoryKey; correct: boolean; timeMs: number }> = [];
            for (const q of questions) {
              const picked = examAnswers[q.id];
              const ok = Boolean(q.options.find((o) => o.id === picked)?.isCorrect);
              if (ok) c++;
              log.push({ category: q.category, correct: ok, timeMs: 4000 });
            }
            finishRun(c * (effectiveSettings.basePoints || 1000), c, questions.length, c, log);
          } else {
            finishRun(score, correctCount, answeredCount, bestStreak);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    finished,
    paused,
    mode,
    initialGlobalSec,
    questions,
    examAnswers,
    score,
    correctCount,
    answeredCount,
    bestStreak,
    effectiveSettings.basePoints,
  ]);

  // Reset per-question controls when advancing
  const advanceQuestion = () => {
    if (mode === 'marathon' && lives <= 0) {
      finishRun(score, correctCount, answeredCount, bestStreak);
      return;
    }
    if (mode === 'boss' && (bossHp <= 0 || lives <= 0)) {
      finishRun(score, correctCount, answeredCount, bestStreak);
      return;
    }
    if (idx + 1 >= questions.length) {
      finishRun(score, correctCount, answeredCount, bestStreak);
      return;
    }
    const nextIdx = idx + 1;
    setIdx(nextIdx);
    setSelectedOptId(null);
    setLastFeedback(null);
    setShowHint(false);
    setWagerLocked(false);
    setWheelSpun(false);
    startedAtRef.current = Date.now();
    if (mode !== 'sprint') {
      const nextLimit =
        effectiveSettings.timePerQuestionSec > 0
          ? effectiveSettings.timePerQuestionSec
          : questions[nextIdx]?.timeLimitSec || 20;
      setTimeLeft(nextLimit);
    }
    if (mode === 'duel') {
      setDuelTurn((prev) => (prev === 0 ? 1 : 0));
    }
  };

  const handleSelectOption = (optionId: string) => {
    if (finished || paused || selectedOptId !== null || !currentQ) return;
    if (wagerActive && !wagerLocked) return;
    if (mode === 'wheel' && !wheelSpun) return;

    const chosen = currentQ.options.find((o) => o.id === optionId);
    const isCorrect = Boolean(chosen?.isCorrect);
    const elapsedMs = Date.now() - startedAtRef.current;

    let pointsDelta = 0;
    let newScore = score;
    let newStreak = streak;

    if (wagerActive) {
      newScore = applyWager(score, wagerAmount, isCorrect);
      pointsDelta = newScore - score;
      newStreak = isCorrect ? streak + 1 : 0;
    } else {
      const scored = calculateAnswerScore(isCorrect, {
        basePoints: effectiveSettings.basePoints || currentQ.basePoints || 1000,
        maxSpeedBonus: effectiveSettings.maxSpeedBonus,
        timeLimitSec:
          mode === 'sprint'
            ? 15
            : effectiveSettings.timePerQuestionSec > 0
              ? effectiveSettings.timePerQuestionSec
              : currentQ.timeLimitSec || 20,
        elapsedMs,
        streak,
        penaltyWrong: effectiveSettings.penaltyWrong,
        speedBonusEnabled: effectiveSettings.speedBonusEnabled,
        penaltyPercent: effectiveSettings.penaltyPercent,
        streakMultiplierEnabled: effectiveSettings.streakMultiplierEnabled,
        streakStep: effectiveSettings.streakStep,
        streakCap: effectiveSettings.streakCap,
      });
      pointsDelta = mode === 'wheel' ? Math.round(scored.points * wheelBonus) : scored.points;
      newScore = Math.max(0, score + pointsDelta);
      newStreak = scored.newStreak;
    }

    const nextBest = Math.max(bestStreak, newStreak);
    const nextCorrect = correctCount + (isCorrect ? 1 : 0);
    const nextAnswered = answeredCount + 1;
    const nextLog = [
      ...perTopic,
      { category: currentQ.category, correct: isCorrect, timeMs: elapsedMs },
    ];

    setSelectedOptId(optionId);
    setScore(newScore);
    setStreak(newStreak);
    setBestStreak(nextBest);
    setCorrectCount(nextCorrect);
    setAnsweredCount(nextAnswered);
    setPerTopic(nextLog);

    if (mode === 'duel') {
      setDuelScores((prev) => {
        const copy: [number, number] = [prev[0], prev[1]];
        if (isCorrect) copy[duelTurn] += Math.max(500, pointsDelta);
        return copy;
      });
    }

    if (isCorrect) {
      sfx.correct();
      setConfettiKey((k) => k + 1);
      setLastFeedback({ correct: true, points: pointsDelta, msgKey: 'common.correct' });
      if (mode === 'boss') {
        const dmg = newStreak >= 3 ? 34 : 20;
        setBossHp((hp) => Math.max(0, hp - dmg));
      }
    } else {
      sfx.wrong();
      setShake(true);
      window.setTimeout(() => setShake(false), 350);
      setLastFeedback({ correct: false, points: pointsDelta, msgKey: 'common.wrong' });
      if (mode === 'marathon' || mode === 'boss') {
        setLives((l) => Math.max(0, l - 1));
      }
    }

    // In sprint mode auto-advance quickly so flow stays electric
    if (mode === 'sprint') {
      window.setTimeout(() => {
        if (idx + 1 < questions.length) {
          setIdx((i) => i + 1);
          setSelectedOptId(null);
          setLastFeedback(null);
          startedAtRef.current = Date.now();
        } else {
          finishRun(newScore, nextCorrect, nextAnswered, nextBest, nextLog);
        }
      }, 360);
    }
  };

  // Keyboard shortcuts: 1-4 answer, Space next
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished || mode === 'exam') return;
      if (['1', '2', '3', '4'].includes(e.key) && currentQ && selectedOptId === null) {
        const opt = currentQ.options[Number(e.key) - 1];
        if (opt) handleSelectOption(opt.id);
      } else if (e.key === ' ' && selectedOptId !== null && mode !== 'sprint') {
        e.preventDefault();
        advanceQuestion();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finished, mode, currentQ, selectedOptId, idx, lives, bossHp, score]);

  const handleSpinWheel = () => {
    if (wheelSpinning) return;
    setWheelSpinning(true);
    sfx.click();
    const sectors = [1, 1.5, 2, 1.2, 1.5, 2];
    const pick = Math.floor(Math.random() * sectors.length);
    const targetDeg = wheelDeg + 1080 + pick * 60 + 30;
    setWheelDeg(targetDeg);
    window.setTimeout(() => {
      setWheelBonus(sectors[pick]);
      setWheelSpinning(false);
      setWheelSpun(true);
      startedAtRef.current = Date.now();
      sfx.correct();
    }, 950);
  };

  const handleShareChallenge = async () => {
    try {
      const ch = await createAsyncChallenge(quiz.id, nickname, score);
      setChallengeCode(ch.code);
      if (navigator.clipboard) {
        navigator.clipboard.writeText(`${window.location.origin}/?challenge=${ch.code}`).catch(() => {});
      }
    } catch {
      // Ignore offline error
    }
  };

  const handleReset = () => {
    if (attemptsUsed >= effectiveSettings.maxAttempts) return;
    finishedOnceRef.current = false;
    setAttemptsUsed((a) => a + 1);
    setRunSeed((s) => s + 1);
    setIdx(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setSelectedOptId(null);
    setLastFeedback(null);
    setFinished(false);
    setPaused(false);
    setShowHint(false);
    setLives(maxLives);
    setBossHp(100);
    setDuelScores([0, 0]);
    setDuelTurn(0);
    setPerTopic([]);
    setExamAnswers({});
    setWagerLocked(false);
    setWheelSpun(false);
    setChallengeCode(null);
    startedAtRef.current = Date.now();
    setTotalTimeLeft(initialGlobalSec);
    setTimeLeft(
      mode === 'sprint'
        ? initialGlobalSec || 60
        : effectiveSettings.timePerQuestionSec > 0
          ? effectiveSettings.timePerQuestionSec
          : questions[0]?.timeLimitSec || 20,
    );
  };

  // --- EXAM MODE (all questions visible on one scrollable sheet) ---
  if (mode === 'exam' && !finished) {
    const answeredAll = Object.keys(examAnswers).length;
    const submitExam = () => {
      let c = 0;
      const log: Array<{ category: CategoryKey; correct: boolean; timeMs: number }> = [];
      for (const q of questions) {
        const picked = examAnswers[q.id];
        const ok = Boolean(q.options.find((o) => o.id === picked)?.isCorrect);
        if (ok) c++;
        log.push({ category: q.category, correct: ok, timeMs: 4000 });
      }
      const totalPts = c * 1000;
      setScore(totalPts);
      setCorrectCount(c);
      setAnsweredCount(questions.length);
      setPerTopic(log);
      finishRun(totalPts, c, questions.length, c, log);
    };

    return (
      <div className="max-w-4xl mx-auto px-4 py-6 pb-20 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CtaButton variant="white" onClick={onExit} className="px-4 py-2 text-xs">
            <ArrowLeft className="w-4 h-4 inline mr-1" /> {tr('common.backModes')}
          </CtaButton>
          <div className="flex items-center gap-2">
            {initialGlobalSec > 0 && (
              <Plate small className={`px-3 py-2 font-display font-black text-sm tabular-nums ${totalTimeLeft <= 15 ? 'bg-[#D96B43] text-[#FFFDF7]' : 'bg-[#FFFDF7]'}`}>
                <Clock className="w-4 h-4 inline mr-1" />
                {tr('quiz.totalTimerLabel', { time: tr('common.secondsShort', { count: totalTimeLeft }) })}
              </Plate>
            )}
            <Plate small className="px-4 py-2 font-display font-black uppercase text-sm tabular-nums bg-[#F2C94C]">
              {answeredAll} / {questions.length}
            </Plate>
          </div>
        </div>

        <Plate className="p-5 sm:p-6 bg-[#FFFDF7]">
          <h2 className="font-display font-black uppercase text-2xl text-[#2B2B2B]">
            {tr('quiz.examHeading', { title: locQuizTitle(quiz, lang) })}
          </h2>
          <p className="text-sm text-[#2B2B2B]/75 mt-1">
            {tr('quiz.examHelp')}
          </p>
        </Plate>

        <div className="space-y-4">
          {questions.map((q, qi) => (
            <Plate key={q.id} small className="p-5 bg-[#FFFDF7]">
              <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase text-[#2B2B2B]/65 mb-2">
                <span>{tr('common.questionOf')} {qi + 1}</span>
                <span>{getCategoryLabel(q.category, lang)}</span>
              </div>
              <p className="font-display font-extrabold text-base sm:text-lg text-[#2B2B2B] mb-3">
                {locQuestionPrompt(q, lang)}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {q.options.map((opt, oi) => {
                  const chosen = examAnswers[q.id] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        sfx.click();
                        setExamAnswers((prev) => ({ ...prev, [q.id]: opt.id }));
                      }}
                      className={`text-left px-4 py-3 border-2 border-[#2B2B2B] font-semibold text-sm cursor-pointer transition-all ${
                        chosen
                          ? 'bg-[#F2C94C] shadow-[3px_3px_0px_#2B2B2B] -translate-x-0.5 -translate-y-0.5'
                          : 'bg-[#F4EBD8] hover:bg-[#FFFDF7]'
                      }`}
                    >
                      <span className="font-display font-black mr-2">{oi + 1}.</span>
                      {locOptionText(opt.text, lang)}
                    </button>
                  );
                })}
              </div>
            </Plate>
          ))}
        </div>

        <div className="flex justify-end">
          <CtaButton variant="terracotta" showArrow onClick={submitExam} className="text-base px-8 py-4">
            {tr('common.finish')} ({answeredAll}/{questions.length})
          </CtaButton>
        </div>
      </div>
    );
  }

  // --- SUMMARY / RESULTS SCREEN ---
  if (finished) {
    const acc = computeAccuracy(correctCount, answeredCount || questions.length);
    const threshold = effectiveSettings.passThresholdPercent;
    const passed = acc >= threshold;
    const canRetry = attemptsUsed < effectiveSettings.maxAttempts;
    return (
      <div className="max-w-2xl mx-auto px-4 py-10">
        <Plate className="p-6 sm:p-8 bg-[#FFFDF7] text-center space-y-6 animate-qv-pop">
          <div className="w-20 h-20 mx-auto border-[3px] border-[#2B2B2B] bg-[#F2C94C] shadow-[4px_4px_0px_#2B2B2B] flex items-center justify-center">
            <Trophy className="w-10 h-10 text-[#2B2B2B] stroke-[2.5]" />
          </div>

          <div>
            <p className="text-xs font-display font-black uppercase tracking-widest text-[#D96B43]">
              {mode === 'boss' && bossHp <= 0
                ? tr('quiz.bossDefeated')
                : mode === 'boss' && lives <= 0
                  ? tr('quiz.bossRetry')
                  : locQuizTitle(quiz, lang)}
            </p>
            <h2 className="font-display font-black uppercase text-4xl sm:text-5xl text-[#2B2B2B] mt-1 tabular-nums">
              {formatNumber(lang, score)} <span className="text-xl">{tr('common.score')}</span>
            </h2>
            {threshold > 0 && (
              <div className="mt-2 inline-block">
                <span
                  className={`px-3 py-1 border-2 border-[#2B2B2B] font-display font-black uppercase text-xs ${
                    passed ? 'bg-[#8FBF6A] text-[#2B2B2B]' : 'bg-[#D96B43] text-[#FFFDF7]'
                  }`}
                >
                  {tr(passed ? 'quiz.passedBadge' : 'quiz.failedBadge', {
                    acc,
                    threshold,
                  })}
                </span>
              </div>
            )}
            <p className="text-xs font-bold text-[#2B2B2B]/65 mt-2">
              {tr('quiz.attemptsUsed', {
                used: attemptsUsed,
                max: effectiveSettings.maxAttempts,
              })}
            </p>
          </div>

          {mode === 'duel' ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="border-[3px] border-[#2B2B2B] bg-[#2E9CA6] text-[#FFFDF7] p-4 shadow-[4px_4px_0px_#2B2B2B]">
                <div className="text-xs font-display font-black uppercase">{tr('quiz.playerLabel', { num: 1 })}</div>
                <div className="text-3xl font-display font-black tabular-nums mt-1">{formatNumber(lang, duelScores[0])}</div>
              </div>
              <div className="border-[3px] border-[#2B2B2B] bg-[#D96B43] text-[#FFFDF7] p-4 shadow-[4px_4px_0px_#2B2B2B]">
                <div className="text-xs font-display font-black uppercase">{tr('quiz.playerLabel', { num: 2 })}</div>
                <div className="text-3xl font-display font-black tabular-nums mt-1">{formatNumber(lang, duelScores[1])}</div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <div className="border-2 border-[#2B2B2B] bg-[#F4EBD8] p-3">
                <div className="text-[11px] font-bold uppercase text-[#2B2B2B]/65">{tr('common.accuracy')}</div>
                <div className="text-2xl font-display font-black tabular-nums">{acc}%</div>
              </div>
              <div className="border-2 border-[#2B2B2B] bg-[#F4EBD8] p-3">
                <div className="text-[11px] font-bold uppercase text-[#2B2B2B]/65">{tr('common.correct')}</div>
                <div className="text-2xl font-display font-black tabular-nums">
                  {correctCount}/{answeredCount || questions.length}
                </div>
              </div>
              <div className="border-2 border-[#2B2B2B] bg-[#F4EBD8] p-3">
                <div className="text-[11px] font-bold uppercase text-[#2B2B2B]/65">{tr('common.streak')}</div>
                <div className="text-2xl font-display font-black tabular-nums">{bestStreak}x</div>
              </div>
            </div>
          )}

          {challengeCode ? (
            <div className="border-2 border-[#2B2B2B] bg-[#8FBF6A] p-3 font-display font-black text-sm">
              {tr('quiz.challengeCode')}{' '}
              <span className="underline text-lg tracking-wider">{challengeCode}</span>{' '}
              {tr('quiz.copied')}
            </div>
          ) : null}

          {!canRetry && (
            <p className="text-xs font-display font-bold text-[#D96B43]">
              {tr('quiz.attemptsExhausted')}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {canRetry && (
              <CtaButton variant="mustard" onClick={handleReset} showArrow>
                <RotateCcw className="w-4 h-4 inline mr-1" /> {tr('common.restart')}
              </CtaButton>
            )}
            <CtaButton variant="turquoise" onClick={handleShareChallenge}>
              <Share2 className="w-4 h-4 inline mr-1" /> {tr('quiz.shareChallenge')}
            </CtaButton>
            <CtaButton variant="white" onClick={onExit}>
              {tr('common.backModes')}
            </CtaButton>
          </div>
        </Plate>
      </div>
    );
  }

  if (!currentQ) return null;

  const pct = mode === 'sprint'
    ? Math.max(0, (timeLeft / 60) * 100)
    : Math.max(0, (timeLeft / Math.max(1, currentQ.timeLimitSec || 20)) * 100);
  const explanationText = locExplanation(currentQ, lang);

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 pb-16 space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <CtaButton variant="white" onClick={onExit} className="px-4 py-2 text-xs">
          <ArrowLeft className="w-4 h-4 inline mr-1" /> {tr('common.backModes')}
        </CtaButton>

        <div className="flex items-center gap-2 flex-wrap">
          {mode === 'duel' ? (
            <Plate small className="px-3 py-1.5 bg-[#FFFDF7] font-display font-black text-xs tabular-nums flex gap-3">
              <span className={duelTurn === 0 ? 'text-[#2E9CA6] underline' : 'text-[#2B2B2B]/60'}>
                {tr('quiz.playerShort', { num: 1 })}: {formatNumber(lang, duelScores[0])}
              </span>
              <span className={duelTurn === 1 ? 'text-[#D96B43] underline' : 'text-[#2B2B2B]/60'}>
                {tr('quiz.playerShort', { num: 2 })}: {formatNumber(lang, duelScores[1])}
              </span>
            </Plate>
          ) : (
            <Plate small className="px-3.5 py-1.5 bg-[#F2C94C] font-display font-black text-sm tabular-nums">
              {formatNumber(lang, score)}
            </Plate>
          )}

          {streak >= 2 && (
            <Plate small className="px-3 py-1.5 bg-[#D96B43] text-[#FFFDF7] font-display font-black text-xs flex items-center gap-1 tabular-nums">
              <Zap className="w-3.5 h-3.5 fill-current" /> {streak}x
            </Plate>
          )}

          {(mode === 'marathon' || mode === 'boss') && (
            <Plate small className="px-3 py-1.5 bg-[#FFFDF7] flex items-center gap-1" aria-label={tr('quiz.livesAria', { count: lives })}>
              {Array.from({ length: maxLives }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 stroke-[2.5] ${i < lives ? 'fill-[#D96B43] text-[#2B2B2B]' : 'text-[#2B2B2B]/25'}`}
                />
              ))}
            </Plate>
          )}

          {effectiveSettings.allowPause && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="qv-btn px-3 py-1.5 bg-[#FFFDF7] text-[#2B2B2B] font-display font-black uppercase text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              {paused ? (
                <>
                  <Play className="w-3.5 h-3.5" /> {tr('quiz.resumeBtn')}
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" /> {tr('quiz.pauseBtn')}
                </>
              )}
            </button>
          )}

          {initialGlobalSec > 0 && mode !== 'sprint' && (
            <Plate small className="px-3 py-1.5 bg-[#FFFDF7] font-display font-black text-xs tabular-nums">
              {tr('quiz.totalTimerLabel', { time: tr('common.secondsShort', { count: totalTimeLeft }) })}
            </Plate>
          )}

          <Plate small className={`px-3 py-1.5 font-display font-black text-sm tabular-nums flex items-center gap-1.5 ${timeLeft <= 5 ? 'bg-[#D96B43] text-[#FFFDF7]' : 'bg-[#FFFDF7]'}`}>
            <Clock className="w-4 h-4" /> {tr('common.secondsShort', { count: timeLeft })}
          </Plate>
        </div>
      </div>

      {paused && (
        <Plate small className="p-4 bg-[#F2C94C] flex flex-wrap items-center justify-between gap-3">
          <span className="font-display font-black uppercase text-base">
            {tr('quiz.pausedTitle')}
          </span>
          <CtaButton variant="white" className="text-xs px-4 py-1.5" onClick={() => setPaused(false)}>
            <Play className="w-3.5 h-3.5 inline mr-1" /> {tr('quiz.resumeBtn')}
          </CtaButton>
        </Plate>
      )}

      {/* Timer bar */}
      <div className="w-full h-3.5 bg-[#FFFDF7] border-2 border-[#2B2B2B] overflow-hidden">
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${pct}%`,
            backgroundColor: timeLeft <= 5 ? '#D96B43' : '#2E9CA6',
          }}
        />
      </div>

      {/* Boss Battle HP Bar */}
      {mode === 'boss' && (
        <Plate small className="p-3 bg-[#2B2B2B] text-[#FFFDF7] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <ShieldAlert className="w-6 h-6 text-[#F2C94C]" />
            <div>
              <div className="font-display font-black uppercase text-xs text-[#F2C94C]">{tr('quiz.bossName')}</div>
              <div className="text-[11px] opacity-80">{tr('quiz.bossHint')}</div>
            </div>
          </div>
          <div className="flex-1 h-5 bg-[#444] border-2 border-[#FFFDF7]">
            <div className="h-full bg-[#D96B43] transition-all duration-300" style={{ width: `${bossHp}%` }} />
          </div>
          <span className="font-display font-black tabular-nums text-sm shrink-0">{bossHp}%</span>
        </Plate>
      )}

      {/* Confetti burst */}
      {confettiKey > 0 && lastFeedback?.correct && (
        <div key={confettiKey} className="pointer-events-none relative h-0 overflow-visible flex justify-center" aria-hidden="true">
          {['#F2C94C', '#2E9CA6', '#D96B43', '#8FBF6A', '#5B8FB9', '#F2C94C'].map((c, i) => (
            <span
              key={i}
              className="animate-qv-confetti absolute w-3.5 h-3.5 border-2 border-[#2B2B2B]"
              style={{
                backgroundColor: c,
                left: `${25 + i * 10}%`,
                animationDelay: `${i * 40}ms`,
              }}
            />
          ))}
        </div>
      )}

      {/* Wager pre-question step */}
      {wagerActive && !wagerLocked ? (
        <Plate className="p-6 sm:p-8 bg-[#FFFDF7] text-center space-y-5">
          <div className="text-xs font-display font-black uppercase text-[#D96B43]">
            {tr('common.questionOf')} {idx + 1} / {questions.length} · {getCategoryLabel(currentQ.category, lang)}
          </div>
          <h2 className="font-display font-black uppercase text-2xl sm:text-3xl text-[#2B2B2B]">
            {tr('quiz.wagerPrompt')}
          </h2>
          <div className="flex flex-wrap justify-center gap-3">
            {[100, 250, 500, 750].map((amt) => (
              <CtaButton
                key={amt}
                variant={wagerAmount === amt ? 'mustard' : 'white'}
                onClick={() => setWagerAmount(amt)}
                className="tabular-nums"
              >
                {formatNumber(lang, amt)}
              </CtaButton>
            ))}
          </div>
          <CtaButton
            variant="terracotta"
            showArrow
            onClick={() => {
              setWagerLocked(true);
              startedAtRef.current = Date.now();
            }}
          >
            {tr('quiz.wagerOpen', { amount: formatNumber(lang, wagerAmount) })}
          </CtaButton>
        </Plate>
      ) : mode === 'wheel' && !wheelSpun ? (
        <Plate className="p-6 sm:p-8 bg-[#FFFDF7] text-center space-y-5">
          <h2 className="font-display font-black uppercase text-2xl text-[#2B2B2B]">
            {tr('quiz.wheelPrompt')}
          </h2>
          <div className="relative w-52 h-52 mx-auto">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-[#2B2B2B]" />
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full transition-transform duration-1000 ease-out"
              style={{ transform: `rotate(${wheelDeg}deg)` }}
            >
              <circle cx="100" cy="100" r="95" fill="#2B2B2B" />
              {['#F2C94C', '#2E9CA6', '#D96B43', '#8FBF6A', '#5B8FB9', '#F2C94C'].map((col, i) => {
                const start = (i * 60 - 90) * (Math.PI / 180);
                const end = ((i + 1) * 60 - 90) * (Math.PI / 180);
                const x1 = 100 + 88 * Math.cos(start);
                const y1 = 100 + 88 * Math.sin(start);
                const x2 = 100 + 88 * Math.cos(end);
                const y2 = 100 + 88 * Math.sin(end);
                const label = ['1x', '1.5x', '2x', '1.2x', '1.5x', '2x'][i];
                const mid = ((i + 0.5) * 60 - 90) * (Math.PI / 180);
                return (
                  <g key={i}>
                    <path
                      d={`M100,100 L${x1},${y1} A88,88 0 0,1 ${x2},${y2} Z`}
                      fill={col}
                      stroke="#2B2B2B"
                      strokeWidth="3"
                    />
                    <text
                      x={100 + 55 * Math.cos(mid)}
                      y={100 + 55 * Math.sin(mid)}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="font-display font-black fill-[#2B2B2B] text-sm"
                    >
                      {label}
                    </text>
                  </g>
                );
              })}
              <circle cx="100" cy="100" r="14" fill="#FFFDF7" stroke="#2B2B2B" strokeWidth="4" />
            </svg>
          </div>
          <CtaButton variant="mustard" onClick={handleSpinWheel} disabled={wheelSpinning} showArrow>
            {wheelSpinning ? tr('quiz.wheelSpinning') : tr('quiz.wheelSpinBtn')}
          </CtaButton>
        </Plate>
      ) : (
        /* Main Question Stage */
        <div className={shake ? 'animate-qv-shake space-y-4' : 'space-y-4'}>
          <Plate className="p-5 sm:p-7 bg-[#FFFDF7]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold uppercase text-[#2B2B2B]/70 mb-3">
              <span>
                {tr('common.questionOf')} {idx + 1} / {questions.length}
                {mode === 'wheel' ? ` · ${tr('quiz.wheelBonusBadge', { bonus: wheelBonus })}` : ''}
                {mode === 'wager' ? ` · ${tr('quiz.wagerBadge', { amount: formatNumber(lang, wagerAmount) })}` : ''}
                {mode === 'duel' ? ` · ${tr('quiz.duelTurnBadge', { num: duelTurn + 1 })}` : ''}
              </span>
              <span
                className="px-2 py-0.5 border-2 border-[#2B2B2B] text-[#2B2B2B]"
                style={{ backgroundColor: CATEGORY_COLORS[currentQ.category] }}
              >
                {getCategoryLabel(currentQ.category, lang)}
              </span>
            </div>

            {currentQ.svgIcon && (
              <div className="flex justify-center my-4">
                <CulturalIconSvg name={currentQ.svgIcon} lang={lang} className="w-32 h-32 shadow-[4px_4px_0px_#2B2B2B]" />
              </div>
            )}

            <h2 className="font-display font-black text-xl sm:text-2xl md:text-3xl text-[#2B2B2B] leading-snug">
              {locQuestionPrompt(currentQ, lang)}
            </h2>

            {(mode === 'audio' || currentQ.audioText) && effectiveSettings.mediaEnabled && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <CtaButton
                  variant="turquoise"
                  className="text-xs px-4 py-2"
                  onClick={() => {
                    setSpeaking(true);
                    speakKazakh(currentQ.audioText || currentQ.prompt, 0.9, () => setSpeaking(false));
                  }}
                >
                  <Volume2 className="w-4 h-4 inline mr-1" />
                  {speaking ? tr('quiz.audioPlaying') : tr('quiz.audioListen')}
                </CtaButton>
                <span className="text-xs font-medium text-[#2B2B2B]/65">
                  «{currentQ.audioText || currentQ.prompt}»
                </span>
              </div>
            )}

            {effectiveSettings.hintsEnabled && currentQ.hint && (
              <div className="mt-4">
                {showHint ? (
                  <div className="border-2 border-[#2B2B2B] bg-[#F2C94C] px-3.5 py-2 text-xs font-display font-bold">
                    {tr('common.hint')}: {currentQ.hint}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowHint(true)}
                    className="qv-btn bg-[#F4EBD8] px-3 py-1.5 text-xs font-display font-black uppercase inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" /> {tr('quiz.showHint')}
                  </button>
                )}
              </div>
            )}
          </Plate>

          {/* Answer Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentQ.options.map((opt, oi) => {
              const revealed = selectedOptId !== null;
              const isChosen = selectedOptId === opt.id;
              let bg = OPTION_COLORS[oi % OPTION_COLORS.length];
              let textColor = oi === 2 ? '#2B2B2B' : '#FFFDF7';

              if (revealed) {
                if (effectiveSettings.showCorrectAnswer && opt.isCorrect) {
                  bg = '#8FBF6A';
                  textColor = '#2B2B2B';
                } else if (isChosen && !opt.isCorrect) {
                  bg = '#D96B43';
                  textColor = '#FFFDF7';
                } else if (effectiveSettings.showCorrectAnswer) {
                  bg = '#E6DEC9';
                  textColor = '#2B2B2B';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={revealed || paused}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`qv-btn p-4 sm:p-5 text-left flex items-center gap-3.5 min-h-[72px] ${
                    revealed && effectiveSettings.showCorrectAnswer && !opt.isCorrect && !isChosen ? 'opacity-65' : ''
                  }`}
                  style={{ backgroundColor: bg, color: textColor }}
                >
                  <span className="w-9 h-9 border-2 border-[#2B2B2B] bg-[#FFFDF7] text-[#2B2B2B] font-display font-black text-base flex items-center justify-center shrink-0">
                    {revealed && effectiveSettings.showCorrectAnswer && opt.isCorrect ? (
                      <Check className="w-5 h-5 stroke-[3]" />
                    ) : revealed && isChosen && !opt.isCorrect ? (
                      <X className="w-5 h-5 stroke-[3]" />
                    ) : (
                      oi + 1
                    )}
                  </span>
                  <span className="font-display font-bold text-base sm:text-lg leading-snug">
                    {locOptionText(opt.text, lang)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Explanation & Next Button */}
          {lastFeedback && mode !== 'sprint' && (
            <Plate className="p-4 sm:p-5 bg-[#FFFDF7] flex flex-wrap items-center justify-between gap-4 animate-qv-pop">
              <div className="space-y-1 max-w-xl">
                <div className="flex items-center gap-2 font-display font-black uppercase text-base">
                  <span className={lastFeedback.correct ? 'text-[#2E9CA6]' : 'text-[#D96B43]'}>
                    {tr(lastFeedback.msgKey)}
                  </span>
                  {lastFeedback.points !== 0 && (
                    <span className="tabular-nums text-[#2B2B2B]">
                      {lastFeedback.points > 0 ? `+${formatNumber(lang, lastFeedback.points)}` : formatNumber(lang, lastFeedback.points)}
                    </span>
                  )}
                </div>
                {!effectiveSettings.showCorrectAnswer && (
                  <p className="text-xs font-bold text-[#2B2B2B]/65">
                    {tr('quiz.correctAnswerHidden')}
                  </p>
                )}
                {effectiveSettings.showExplanation && explanationText && (
                  <p className="text-sm text-[#2B2B2B]/80 font-medium">{explanationText}</p>
                )}
              </div>

              <CtaButton variant="mustard" showArrow onClick={advanceQuestion}>
                {idx + 1 >= questions.length || ((mode === 'marathon' || mode === 'boss') && (lives <= 0 || bossHp <= 0))
                  ? tr('common.showResults')
                  : tr('common.nextQuestion')}
              </CtaButton>
            </Plate>
          )}
        </div>
      )}
    </div>
  );
}
