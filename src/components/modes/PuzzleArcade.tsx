import { useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Check, RotateCcw, Trophy, X } from 'lucide-react';
import type { GameModeId, Lang } from '../../types/quiz';
import { getModeTitle } from '../../data/i18n';
import { formatNumber, translate, type I18nKey } from '../../i18n';
import {
  locAnagramHint,
  locCrosswordClue,
  locMatchingRight,
  locOddOne,
  locSequenceStep,
  locSequenceTitle,
  locSortingGroup,
  locTrueFalse,
  MEMORY_RIGHT_I18N,
  TOURNAMENT_TEAMS,
} from '../../i18n/contentTranslations';
import {
  ANAGRAM_ITEMS,
  CROSSWORD_DATA,
  FILL_BLANK_ITEMS,
  MATCHING_PAIRS,
  MEMORY_PAIRS,
  ODD_ONE_OUT_ITEMS,
  SEQUENCE_ITEMS,
  SORTING_PUZZLE,
  TRUE_FALSE_ITEMS,
} from '../../data/kazakhContent';
import { CtaButton, Plate } from '../DesignSystem';
import { sfx } from '../../utils/sound';
import type { RunSummaryPayload } from './QuizRunner';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function PuzzleArcade({
  mode,
  lang,
  onExit,
  onComplete,
}: {
  mode: GameModeId;
  lang: Lang;
  onExit: () => void;
  onComplete: (summary: RunSummaryPayload) => void;
}) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) => translate(lang, key, params);
  const [done, setDone] = useState<{ score: number; correct: number; total: number } | null>(null);

  const finish = (score: number, correct: number, total: number) => {
    sfx.victory();
    setDone({ score, correct, total });
    onComplete({
      mode,
      title: getModeTitle(mode, lang),
      score,
      correct,
      total,
      bestStreak: Math.min(correct, 5),
      perTopic: [],
    });
  };

  if (done) {
    return (
      <div className="max-w-xl mx-auto px-4 py-10">
        <Plate className="p-8 bg-[#FFFDF7] text-center space-y-5 animate-qv-pop">
          <div className="w-16 h-16 mx-auto border-[3px] border-[#2B2B2B] bg-[#F2C94C] shadow-[4px_4px_0px_#2B2B2B] flex items-center justify-center">
            <Trophy className="w-8 h-8 stroke-[2.5]" />
          </div>
          <h2 className="font-display font-black uppercase text-3xl text-[#2B2B2B]">
            {getModeTitle(mode, lang)}
          </h2>
          <div className="font-display font-black text-5xl tabular-nums text-[#2E9CA6]">
            +{formatNumber(lang, done.score)}
          </div>
          <p className="text-sm font-bold text-[#2B2B2B]/75">
            {tr('common.correct')}: {done.correct} / {done.total}
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <CtaButton variant="mustard" onClick={() => setDone(null)} showArrow>
              <RotateCcw className="w-4 h-4 inline mr-1" /> {tr('common.restart')}
            </CtaButton>
            <CtaButton variant="white" onClick={onExit}>
              {tr('common.backModes')}
            </CtaButton>
          </div>
        </Plate>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 pb-16 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <CtaButton variant="white" onClick={onExit} className="px-4 py-2 text-xs">
          <ArrowLeft className="w-4 h-4 inline mr-1" /> {tr('common.backModes')}
        </CtaButton>
      </div>

      {mode === 'matching' && <MatchingGame lang={lang} onFinish={finish} />}
      {mode === 'sorting' && <SortingGame lang={lang} onFinish={finish} />}
      {mode === 'fill_blank' && <FillBlankGame lang={lang} onFinish={finish} />}
      {mode === 'anagram' && <AnagramGame lang={lang} onFinish={finish} />}
      {mode === 'crossword' && <CrosswordGame lang={lang} onFinish={finish} />}
      {mode === 'odd_one' && <OddOneGame lang={lang} onFinish={finish} />}
      {mode === 'true_false' && <TrueFalseGame lang={lang} onFinish={finish} />}
      {mode === 'sequence' && <SequenceGame lang={lang} onFinish={finish} />}
      {mode === 'memory' && <MemoryGame lang={lang} onFinish={finish} />}
      {mode === 'tournament' && <TournamentBracket lang={lang} onFinish={finish} />}
    </div>
  );
}

/* 1. MATCHING PAIRS */
function MatchingGame({ lang, onFinish }: { lang: Lang; onFinish: (s: number, c: number, t: number) => void }) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) => translate(lang, key, params);
  const rightOrder = useMemo(() => shuffle(MATCHING_PAIRS), []);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [wrongId, setWrongId] = useState<string | null>(null);

  const tryMatch = (rightId: string) => {
    if (!selectedLeft || matched.includes(rightId)) return;
    if (selectedLeft === rightId) {
      sfx.correct();
      const next = [...matched, rightId];
      setMatched(next);
      setSelectedLeft(null);
      if (next.length === MATCHING_PAIRS.length) {
        const score = Math.max(400, MATCHING_PAIRS.length * 300 - mistakes * 100);
        window.setTimeout(() => onFinish(score, MATCHING_PAIRS.length, MATCHING_PAIRS.length), 350);
      }
    } else {
      sfx.wrong();
      setMistakes((m) => m + 1);
      setWrongId(rightId);
      window.setTimeout(() => {
        setWrongId(null);
        setSelectedLeft(null);
      }, 360);
    }
  };

  return (
    <Plate className="p-5 sm:p-7 bg-[#FFFDF7] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-black uppercase text-2xl text-[#2B2B2B]">
            {getModeTitle('matching', lang)}
          </h2>
          <p className="text-sm text-[#2B2B2B]/75">{tr('puzzle.matching.subtitle')}</p>
        </div>
        <span className="qv-plate-sm bg-[#F2C94C] px-3 py-1.5 font-display font-black text-sm tabular-nums">
          {matched.length} / {MATCHING_PAIRS.length}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2.5">
          {MATCHING_PAIRS.map((p) => {
            const isMatched = matched.includes(p.id);
            const active = selectedLeft === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={isMatched}
                onClick={() => {
                  sfx.click();
                  setSelectedLeft(p.id);
                }}
                className={`qv-btn w-full px-4 py-3.5 text-left font-display font-black text-base flex items-center justify-between ${
                  isMatched
                    ? 'bg-[#8FBF6A] text-[#2B2B2B] opacity-80'
                    : active
                      ? 'bg-[#F2C94C] text-[#2B2B2B]'
                      : 'bg-[#F4EBD8] text-[#2B2B2B]'
                }`}
              >
                <span>{p.left}</span>
                {isMatched && <Check className="w-5 h-5 stroke-[3]" />}
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          {rightOrder.map((p) => {
            const isMatched = matched.includes(p.id);
            const isWrong = wrongId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={isMatched}
                onClick={() => tryMatch(p.id)}
                className={`qv-btn w-full px-4 py-3.5 text-left font-semibold text-sm flex items-center justify-between ${
                  isWrong ? 'animate-qv-shake bg-[#D96B43] text-[#FFFDF7]' : ''
                } ${
                  isMatched
                    ? 'bg-[#8FBF6A] text-[#2B2B2B] opacity-80'
                    : 'bg-[#FFFDF7] text-[#2B2B2B] hover:bg-[#F4EBD8]'
                }`}
              >
                <span>{locMatchingRight(p.id, p.right, lang)}</span>
                {isMatched && <Check className="w-5 h-5 stroke-[3] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </Plate>
  );
}

/* 2. SORTING (Drag & Drop + Click-to-Assign) */
function SortingGame({ lang, onFinish }: { lang: Lang; onFinish: (s: number, c: number, t: number) => void }) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) => translate(lang, key, params);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [dragId, setDragId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const assign = (itemId: string, groupId: string) => {
    sfx.click();
    setPlaced((prev) => ({ ...prev, [itemId]: groupId }));
    setSelectedItemId(null);
    setChecked(false);
  };

  const unplaced = SORTING_PUZZLE.items.filter((it) => !placed[it.id]);

  const checkAnswers = () => {
    let ok = 0;
    for (const it of SORTING_PUZZLE.items) {
      if (placed[it.id] === it.groupId) ok++;
    }
    setChecked(true);
    if (ok === SORTING_PUZZLE.items.length) {
      onFinish(ok * 200, ok, SORTING_PUZZLE.items.length);
    } else {
      sfx.wrong();
    }
  };

  return (
    <Plate className="p-5 sm:p-7 bg-[#FFFDF7] space-y-5">
      <div>
        <h2 className="font-display font-black uppercase text-2xl text-[#2B2B2B]">
          {getModeTitle('sorting', lang)}
        </h2>
        <p className="text-sm text-[#2B2B2B]/75">{tr('puzzle.sorting.subtitle')}</p>
      </div>

      {/* Pool */}
      <div className="min-h-[64px] border-2 border-dashed border-[#2B2B2B] bg-[#F4EBD8] p-3 flex flex-wrap gap-2">
        {unplaced.length === 0 ? (
          <span className="text-sm font-bold text-[#2B2B2B]/60">{tr('puzzle.sorting.allPlaced')}</span>
        ) : (
          unplaced.map((it) => (
            <button
              key={it.id}
              type="button"
              draggable
              onDragStart={() => setDragId(it.id)}
              onClick={() => {
                sfx.click();
                setSelectedItemId(it.id);
              }}
              className={`qv-btn px-3.5 py-2 text-sm font-display font-bold ${
                selectedItemId === it.id ? 'bg-[#F2C94C]' : 'bg-[#FFFDF7]'
              }`}
            >
              {it.text}
            </button>
          ))
        )}
      </div>

      {/* Buckets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {SORTING_PUZZLE.groups.map((g) => {
          const itemsHere = SORTING_PUZZLE.items.filter((it) => placed[it.id] === g.id);
          return (
            <div
              key={g.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragId) assign(dragId, g.id);
                setDragId(null);
              }}
              onClick={() => {
                if (selectedItemId) assign(selectedItemId, g.id);
              }}
              className="border-[3px] border-[#2B2B2B] bg-[#FFFDF7] p-3 min-h-[150px] space-y-2 cursor-pointer"
            >
              <div
                className="font-display font-black uppercase text-xs px-2.5 py-1.5 border-2 border-[#2B2B2B] text-[#2B2B2B]"
                style={{ backgroundColor: g.color }}
              >
                {locSortingGroup(g.id, g.label, lang)}
              </div>
              <div className="flex flex-wrap gap-2">
                {itemsHere.map((it) => {
                  const wrong = checked && it.groupId !== g.id;
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPlaced((prev) => {
                          const copy = { ...prev };
                          delete copy[it.id];
                          return copy;
                        });
                        setChecked(false);
                      }}
                      className={`px-2.5 py-1 border-2 border-[#2B2B2B] text-xs font-bold cursor-pointer ${
                        wrong ? 'bg-[#D96B43] text-[#FFFDF7]' : 'bg-[#F4EBD8]'
                      }`}
                    >
                      {it.text} ×
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end gap-3">
        <CtaButton variant="mustard" showArrow onClick={checkAnswers} disabled={unplaced.length > 0}>
          {tr('common.check')}
        </CtaButton>
      </div>
    </Plate>
  );
}

/* 3. FILL IN THE BLANK */
function FillBlankGame({ lang, onFinish }: { lang: Lang; onFinish: (s: number, c: number, t: number) => void }) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) => translate(lang, key, params);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const item = FILL_BLANK_ITEMS[idx];

  const pick = (opt: string) => {
    if (picked) return;
    setPicked(opt);
    const ok = opt === item.blank;
    if (ok) {
      sfx.correct();
      setScore((s) => s + 300);
      setCorrect((c) => c + 1);
    } else {
      sfx.wrong();
    }
    window.setTimeout(() => {
      if (idx + 1 >= FILL_BLANK_ITEMS.length) {
        onFinish(score + (ok ? 300 : 0), correct + (ok ? 1 : 0), FILL_BLANK_ITEMS.length);
      } else {
        setIdx((i) => i + 1);
        setPicked(null);
      }
    }, 650);
  };

  return (
    <Plate className="p-6 sm:p-8 bg-[#FFFDF7] space-y-6 text-center">
      <div className="text-xs font-display font-black uppercase text-[#D96B43]">
        {tr('puzzle.fillBlank.counter', { current: idx + 1, total: FILL_BLANK_ITEMS.length })}
      </div>
      <h2 className="font-display font-black text-2xl sm:text-3xl text-[#2B2B2B] leading-relaxed">
        «{item.before}{' '}
        <span className="inline-block min-w-[110px] border-b-4 border-[#D96B43] text-[#2E9CA6] px-2">
          {picked || '______'}
        </span>{' '}
        {item.after}»
      </h2>
      <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
        {item.options.map((opt) => (
          <CtaButton
            key={opt}
            variant={picked === opt ? (opt === item.blank ? 'grass' : 'terracotta') : 'white'}
            onClick={() => pick(opt)}
            disabled={picked !== null}
          >
            {opt}
          </CtaButton>
        ))}
      </div>
    </Plate>
  );
}

/* 4. ANAGRAM */
function AnagramGame({ lang, onFinish }: { lang: Lang; onFinish: (s: number, c: number, t: number) => void }) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) => translate(lang, key, params);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const item = ANAGRAM_ITEMS[idx];
  const letters = useMemo(
    () => shuffle(item.word.split('').map((ch, i) => ({ ch, id: `${idx}-${i}` }))),
    [idx, item.word],
  );
  const [chosen, setChosen] = useState<Array<{ ch: string; id: string }>>([]);
  const [wrongShake, setWrongShake] = useState(false);

  const built = chosen.map((c) => c.ch).join('');

  const addLetter = (l: { ch: string; id: string }) => {
    if (chosen.some((c) => c.id === l.id)) return;
    sfx.click();
    const next = [...chosen, l];
    setChosen(next);
    if (next.length === item.word.length) {
      const attempt = next.map((c) => c.ch).join('');
      if (attempt === item.word) {
        sfx.correct();
        const ns = score + 350;
        const nc = correct + 1;
        setScore(ns);
        setCorrect(nc);
        window.setTimeout(() => {
          setChosen([]);
          if (idx + 1 >= ANAGRAM_ITEMS.length) onFinish(ns, nc, ANAGRAM_ITEMS.length);
          else setIdx((i) => i + 1);
        }, 480);
      } else {
        sfx.wrong();
        setWrongShake(true);
        window.setTimeout(() => {
          setWrongShake(false);
          setChosen([]);
        }, 420);
      }
    }
  };

  return (
    <Plate className={`p-6 sm:p-8 bg-[#FFFDF7] space-y-6 text-center ${wrongShake ? 'animate-qv-shake' : ''}`}>
      <div className="text-xs font-display font-black uppercase text-[#2E9CA6]">
        {tr('puzzle.anagram.counter', { current: idx + 1, total: ANAGRAM_ITEMS.length })}
      </div>
      <p className="font-display font-bold text-lg text-[#2B2B2B]">
        {tr('puzzle.anagram.hintPrefix', { hint: locAnagramHint(item.id, item.hint, lang) })}
      </p>

      <div className="flex justify-center gap-2 flex-wrap">
        {item.word.split('').map((_, slot) => (
          <div
            key={slot}
            className="w-12 h-14 border-[3px] border-[#2B2B2B] bg-[#F4EBD8] flex items-center justify-center font-display font-black text-2xl"
          >
            {built[slot] || ''}
          </div>
        ))}
      </div>

      <div className="flex justify-center gap-2.5 flex-wrap">
        {letters.map((l) => {
          const used = chosen.some((c) => c.id === l.id);
          return (
            <button
              key={l.id}
              type="button"
              disabled={used}
              onClick={() => addLetter(l)}
              className={`qv-btn w-12 h-12 font-display font-black text-xl ${
                used ? 'bg-[#E6DEC9] opacity-40' : 'bg-[#F2C94C]'
              }`}
            >
              {l.ch}
            </button>
          );
        })}
      </div>

      <div className="flex justify-center gap-3">
        <CtaButton variant="white" onClick={() => setChosen([])} className="text-xs px-4 py-2">
          {tr('common.clear')}
        </CtaButton>
        <CtaButton
          variant="turquoise"
          className="text-xs px-4 py-2"
          onClick={() => {
            setChosen([]);
            if (idx + 1 >= ANAGRAM_ITEMS.length) onFinish(score, correct, ANAGRAM_ITEMS.length);
            else setIdx((i) => i + 1);
          }}
        >
          {tr('common.skip')}
        </CtaButton>
      </div>
    </Plate>
  );
}

/* 5. MINI CROSSWORD */
function CrosswordGame({ lang, onFinish }: { lang: Lang; onFinish: (s: number, c: number, t: number) => void }) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) => translate(lang, key, params);
  const { size, words } = CROSSWORD_DATA;
  const solutionGrid = useMemo(() => {
    const grid: Record<string, string> = {};
    for (const w of words) {
      for (let i = 0; i < w.answer.length; i++) {
        const r = w.dir === 'across' ? w.row : w.row + i;
        const c = w.dir === 'across' ? w.col + i : w.col;
        grid[`${r}-${c}`] = w.answer[i];
      }
    }
    return grid;
  }, [words]);

  const [values, setValues] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);

  const check = () => {
    const keys = Object.keys(solutionGrid);
    let ok = 0;
    for (const k of keys) {
      if ((values[k] || '').toUpperCase() === solutionGrid[k]) ok++;
    }
    setChecked(true);
    if (ok === keys.length) {
      onFinish(1500, words.length, words.length);
    } else {
      sfx.wrong();
    }
  };

  return (
    <Plate className="p-5 sm:p-7 bg-[#FFFDF7] space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-2">
        <h2 className="font-display font-black uppercase text-2xl text-[#2B2B2B]">
          {tr('puzzle.crossword.title')}
        </h2>
        <div className="flex gap-2">
          <CtaButton
            variant="white"
            className="text-xs px-3 py-1.5"
            onClick={() => {
              const filled: Record<string, string> = {};
              const keys = Object.keys(solutionGrid);
              keys.slice(0, 4).forEach((k) => { filled[k] = solutionGrid[k]; });
              setValues((prev) => ({ ...prev, ...filled }));
            }}
          >
            {tr('common.hint')}
          </CtaButton>
          <CtaButton variant="mustard" className="text-xs px-4 py-1.5" onClick={check}>
            {tr('common.check')}
          </CtaButton>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        <div className="grid gap-1.5 max-w-[330px] mx-auto w-full" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
          {Array.from({ length: size * size }).map((_, idx) => {
            const r = Math.floor(idx / size);
            const c = idx % size;
            const key = `${r}-${c}`;
            const target = solutionGrid[key];
            if (!target) {
              return <div key={key} className="aspect-square bg-[#2B2B2B]/10" />;
            }
            const isCorrect = checked && (values[key] || '').toUpperCase() === target;
            const isWrong = checked && (values[key] || '') !== '' && (values[key] || '').toUpperCase() !== target;
            return (
              <input
                key={key}
                type="text"
                maxLength={1}
                aria-label={tr('puzzle.crossword.cellAria', { row: r + 1, col: c + 1 })}
                value={values[key] || ''}
                onChange={(e) => {
                  const ch = e.target.value.slice(-1).toUpperCase();
                  setValues((prev) => ({ ...prev, [key]: ch }));
                  setChecked(false);
                }}
                className={`aspect-square w-full border-2 border-[#2B2B2B] text-center font-display font-black text-lg uppercase focus:outline-none focus:bg-[#F2C94C] ${
                  isCorrect ? 'bg-[#8FBF6A]' : isWrong ? 'bg-[#D96B43] text-[#FFFDF7]' : 'bg-[#FFFDF7]'
                }`}
              />
            );
          })}
        </div>

        <div className="space-y-2 text-sm font-medium">
          {words.map((w) => (
            <div key={w.id} className="border-2 border-[#2B2B2B] bg-[#F4EBD8] px-3.5 py-2.5">
              {locCrosswordClue(w.id, w.clue, lang)}
            </div>
          ))}
        </div>
      </div>
    </Plate>
  );
}

/* 6. ODD ONE OUT */
function OddOneGame({ lang, onFinish }: { lang: Lang; onFinish: (s: number, c: number, t: number) => void }) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) => translate(lang, key, params);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const item = ODD_ONE_OUT_ITEMS[idx];
  const loc = locOddOne(item.id, item.prompt, item.reason, lang);

  const pick = (oi: number) => {
    if (picked !== null) return;
    setPicked(oi);
    const ok = oi === item.oddIndex;
    if (ok) {
      sfx.correct();
      setScore((s) => s + 300);
      setCorrect((c) => c + 1);
    } else {
      sfx.wrong();
    }
  };

  return (
    <Plate className="p-6 sm:p-8 bg-[#FFFDF7] space-y-5">
      <div className="text-xs font-display font-black uppercase text-[#D96B43]">
        {tr('puzzle.oddOne.counter', { current: idx + 1, total: ODD_ONE_OUT_ITEMS.length })}
      </div>
      <h2 className="font-display font-black text-2xl text-[#2B2B2B]">{loc.prompt}</h2>
      <div className="grid grid-cols-2 gap-3.5">
        {item.items.map((txt, oi) => (
          <button
            key={txt}
            type="button"
            disabled={picked !== null}
            onClick={() => pick(oi)}
            className={`qv-btn p-5 font-display font-black text-xl ${
              picked !== null && oi === item.oddIndex
                ? 'bg-[#8FBF6A]'
                : picked === oi && oi !== item.oddIndex
                  ? 'bg-[#D96B43] text-[#FFFDF7]'
                  : 'bg-[#F4EBD8]'
            }`}
          >
            {txt}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t-2 border-[#2B2B2B]">
          <p className="text-sm font-medium text-[#2B2B2B]/85 max-w-md">{loc.reason}</p>
          <CtaButton
            variant="mustard"
            showArrow
            onClick={() => {
              if (idx + 1 >= ODD_ONE_OUT_ITEMS.length) onFinish(score, correct, ODD_ONE_OUT_ITEMS.length);
              else {
                setIdx((i) => i + 1);
                setPicked(null);
              }
            }}
          >
            {tr('common.next')}
          </CtaButton>
        </div>
      )}
    </Plate>
  );
}

/* 7. TRUE / FALSE */
function TrueFalseGame({ lang, onFinish }: { lang: Lang; onFinish: (s: number, c: number, t: number) => void }) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) => translate(lang, key, params);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const item = TRUE_FALSE_ITEMS[idx];
  const loc = locTrueFalse(item.id, item.statement, item.explanation, lang);

  const answer = (val: boolean) => {
    if (picked !== null) return;
    setPicked(val);
    const ok = val === item.isTrue;
    if (ok) {
      sfx.correct();
      setScore((s) => s + 250);
      setCorrect((c) => c + 1);
    } else {
      sfx.wrong();
    }
  };

  return (
    <Plate className="p-6 sm:p-8 bg-[#FFFDF7] space-y-6 text-center">
      <div className="text-xs font-display font-black uppercase text-[#2E9CA6]">
        {tr('puzzle.trueFalse.counter', { current: idx + 1, total: TRUE_FALSE_ITEMS.length })}
      </div>
      <h2 className="font-display font-black text-2xl sm:text-3xl text-[#2B2B2B]">{loc.statement}</h2>
      <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
        <CtaButton variant="grass" onClick={() => answer(true)} disabled={picked !== null} className="py-5 text-lg">
          <Check className="w-5 h-5 inline mr-1 stroke-[3]" /> {tr('puzzle.trueFalse.true')}
        </CtaButton>
        <CtaButton variant="terracotta" onClick={() => answer(false)} disabled={picked !== null} className="py-5 text-lg">
          <X className="w-5 h-5 inline mr-1 stroke-[3]" /> {tr('puzzle.trueFalse.false')}
        </CtaButton>
      </div>
      {picked !== null && (
        <div className="space-y-3 pt-3 border-t-2 border-[#2B2B2B]">
          <p className="text-sm font-medium">{loc.explanation}</p>
          <CtaButton
            variant="mustard"
            showArrow
            onClick={() => {
              if (idx + 1 >= TRUE_FALSE_ITEMS.length) onFinish(score, correct, TRUE_FALSE_ITEMS.length);
              else {
                setIdx((i) => i + 1);
                setPicked(null);
              }
            }}
          >
            {tr('common.next')}
          </CtaButton>
        </div>
      )}
    </Plate>
  );
}

/* 8. SEQUENCE */
function SequenceGame({ lang, onFinish }: { lang: Lang; onFinish: (s: number, c: number, t: number) => void }) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) => translate(lang, key, params);
  const [idx, setIdx] = useState(0);
  const puzzle = SEQUENCE_ITEMS[idx];
  const [order, setOrder] = useState(() => shuffle(puzzle.steps));
  const [checked, setChecked] = useState(false);

  const move = (from: number, dir: -1 | 1) => {
    const to = from + dir;
    if (to < 0 || to >= order.length) return;
    sfx.click();
    const copy = [...order];
    [copy[from], copy[to]] = [copy[to], copy[from]];
    setOrder(copy);
    setChecked(false);
  };

  const check = () => {
    const ok = order.every((step, i) => step.id === puzzle.steps[i].id);
    setChecked(true);
    if (ok) {
      sfx.correct();
      if (idx + 1 >= SEQUENCE_ITEMS.length) {
        onFinish(1000, SEQUENCE_ITEMS.length, SEQUENCE_ITEMS.length);
      } else {
        window.setTimeout(() => {
          const next = SEQUENCE_ITEMS[idx + 1];
          setIdx(idx + 1);
          setOrder(shuffle(next.steps));
          setChecked(false);
        }, 600);
      }
    } else {
      sfx.wrong();
    }
  };

  return (
    <Plate className="p-6 sm:p-7 bg-[#FFFDF7] space-y-5">
      <div className="text-xs font-display font-black uppercase text-[#8FBF6A]">
        {tr('puzzle.sequence.counter', { current: idx + 1, total: SEQUENCE_ITEMS.length })}
      </div>
      <h2 className="font-display font-black text-2xl text-[#2B2B2B]">
        {locSequenceTitle(puzzle.id, puzzle.title, lang)}
      </h2>
      <div className="space-y-2.5">
        {order.map((step, i) => {
          const rightSpot = checked && step.id === puzzle.steps[i].id;
          return (
            <div
              key={step.id}
              className={`border-[3px] border-[#2B2B2B] p-3.5 flex items-center justify-between gap-3 ${
                rightSpot ? 'bg-[#8FBF6A]' : checked ? 'bg-[#D96B43]/25' : 'bg-[#F4EBD8]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 border-2 border-[#2B2B2B] bg-[#FFFDF7] font-display font-black flex items-center justify-center">
                  {i + 1}
                </span>
                <span className="font-display font-bold text-sm sm:text-base">
                  {locSequenceStep(puzzle.id, step.id, step.label, lang)}
                </span>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  aria-label={tr('common.moveUp')}
                  onClick={() => move(i, -1)}
                  className="qv-btn bg-[#FFFDF7] w-9 h-9 flex items-center justify-center"
                >
                  <ArrowUp className="w-4 h-4 stroke-[3]" />
                </button>
                <button
                  type="button"
                  aria-label={tr('common.moveDown')}
                  onClick={() => move(i, 1)}
                  className="qv-btn bg-[#FFFDF7] w-9 h-9 flex items-center justify-center"
                >
                  <ArrowDown className="w-4 h-4 stroke-[3]" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex justify-end">
        <CtaButton variant="mustard" showArrow onClick={check}>
          {tr('common.check')}
        </CtaButton>
      </div>
    </Plate>
  );
}

/* 9. MEMORY MATCH */
function MemoryGame({ lang, onFinish }: { lang: Lang; onFinish: (s: number, c: number, t: number) => void }) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) => translate(lang, key, params);
  const deck = useMemo(
    () =>
      shuffle(
        MEMORY_PAIRS.flatMap((p) => [
          { uid: `${p.id}-a`, pairId: p.id, side: 'a' as const, fallback: p.a },
          { uid: `${p.id}-b`, pairId: p.id, side: 'b' as const, fallback: p.b },
        ]),
      ),
    [],
  );
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);

  const flip = (uid: string, pairId: string) => {
    if (flipped.length === 2 || flipped.includes(uid) || matched.includes(pairId)) return;
    sfx.click();
    const next = [...flipped, uid];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const firstCard = deck.find((d) => d.uid === next[0]);
      if (firstCard && firstCard.pairId === pairId) {
        sfx.correct();
        const nm = [...matched, pairId];
        setMatched(nm);
        setFlipped([]);
        if (nm.length === MEMORY_PAIRS.length) {
          onFinish(Math.max(400, 1400 - moves * 40), MEMORY_PAIRS.length, MEMORY_PAIRS.length);
        }
      } else {
        window.setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  return (
    <Plate className="p-5 sm:p-7 bg-[#FFFDF7] space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-black uppercase text-2xl text-[#2B2B2B]">
          {getModeTitle('memory', lang)}
        </h2>
        <span className="qv-plate-sm bg-[#F2C94C] px-3 py-1 font-display font-black text-sm tabular-nums">
          {tr('puzzle.memory.moves', { moves, matched: matched.length, total: MEMORY_PAIRS.length })}
        </span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {deck.map((card) => {
          const open = flipped.includes(card.uid) || matched.includes(card.pairId);
          const label =
            card.side === 'b'
              ? MEMORY_RIGHT_I18N[card.pairId]?.[lang] ?? card.fallback
              : card.fallback;
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => flip(card.uid, card.pairId)}
              className={`qv-btn h-20 sm:h-24 font-display font-black text-base flex items-center justify-center ${
                matched.includes(card.pairId)
                  ? 'bg-[#8FBF6A]'
                  : open
                    ? 'bg-[#F2C94C]'
                    : 'bg-[#2E9CA6] text-[#FFFDF7]'
              }`}
            >
              {open ? label : 'Q.'}
            </button>
          );
        })}
      </div>
    </Plate>
  );
}

/* 10. TOURNAMENT BRACKET (8-team elimination bracket) */
function TournamentBracket({ lang, onFinish }: { lang: Lang; onFinish: (s: number, c: number, t: number) => void }) {
  const tr = (key: I18nKey, params?: Record<string, string | number>) => translate(lang, key, params);
  const [qfWinners, setQfWinners] = useState<(string | null)[]>([null, null, null, null]);
  const [sfWinners, setSfWinners] = useState<(string | null)[]>([null, null]);
  const [champId, setChampId] = useState<string | null>(null);

  const teamLabel = (id: string | null) =>
    TOURNAMENT_TEAMS.find((t) => t.id === id)?.label[lang] ?? '';

  const pickQf = (matchIdx: number, teamId: string) => {
    sfx.click();
    const copy = [...qfWinners];
    copy[matchIdx] = teamId;
    setQfWinners(copy);
  };

  const pickSf = (matchIdx: number, teamId: string) => {
    sfx.click();
    const copy = [...sfWinners];
    copy[matchIdx] = teamId;
    setSfWinners(copy);
  };

  return (
    <Plate className="p-5 sm:p-7 bg-[#FFFDF7] space-y-5">
      <div>
        <h2 className="font-display font-black uppercase text-2xl text-[#2B2B2B]">
          {tr('puzzle.tournament.title')}
        </h2>
        <p className="text-sm text-[#2B2B2B]/75">{tr('puzzle.tournament.subtitle')}</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        {/* QF */}
        <div className="space-y-3">
          <div className="text-xs font-display font-black uppercase text-[#2E9CA6]">
            {tr('puzzle.tournament.qf')}
          </div>
          {[0, 1, 2, 3].map((m) => (
            <div key={m} className="border-2 border-[#2B2B2B] bg-[#F4EBD8] p-2 space-y-1.5">
              {[TOURNAMENT_TEAMS[m * 2], TOURNAMENT_TEAMS[m * 2 + 1]].map((team) => (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => pickQf(m, team.id)}
                  className={`w-full text-left px-3 py-1.5 border-2 border-[#2B2B2B] font-display font-bold text-sm cursor-pointer ${
                    qfWinners[m] === team.id ? 'bg-[#F2C94C]' : 'bg-[#FFFDF7]'
                  }`}
                >
                  {team.label[lang]}
                </button>
              ))}
            </div>
          ))}
        </div>

        {/* SF */}
        <div className="space-y-4">
          <div className="text-xs font-display font-black uppercase text-[#D96B43]">
            {tr('puzzle.tournament.sf')}
          </div>
          {[0, 1].map((m) => (
            <div key={m} className="border-2 border-[#2B2B2B] bg-[#F4EBD8] p-2 space-y-1.5">
              {[qfWinners[m * 2], qfWinners[m * 2 + 1]].map((id, slot) => (
                <button
                  key={slot}
                  type="button"
                  disabled={!id}
                  onClick={() => id && pickSf(m, id)}
                  className={`w-full text-left px-3 py-2 border-2 border-[#2B2B2B] font-display font-bold text-sm cursor-pointer disabled:opacity-50 ${
                    sfWinners[m] === id && id ? 'bg-[#2E9CA6] text-[#FFFDF7]' : 'bg-[#FFFDF7]'
                  }`}
                >
                  {id ? teamLabel(id) : '—'}
                </button>
              ))}
            </div>
          ))}
        </div>

        {/* Final */}
        <div className="space-y-3">
          <div className="text-xs font-display font-black uppercase text-[#2B2B2B]">
            {tr('puzzle.tournament.final')}
          </div>
          <div className="border-[3px] border-[#2B2B2B] bg-[#F2C94C] p-3 space-y-2 shadow-[4px_4px_0px_#2B2B2B]">
            {sfWinners.map((id, slot) => (
              <button
                key={slot}
                type="button"
                disabled={!id}
                onClick={() => {
                  if (!id) return;
                  setChampId(id);
                  sfx.victory();
                }}
                className={`w-full text-left px-3 py-2.5 border-2 border-[#2B2B2B] font-display font-black text-base cursor-pointer disabled:opacity-50 ${
                  champId === id && id ? 'bg-[#8FBF6A]' : 'bg-[#FFFDF7]'
                }`}
              >
                {id ? teamLabel(id) : tr('puzzle.tournament.finalistPlaceholder')}
              </button>
            ))}
          </div>
          {champId && (
            <div className="text-center space-y-2">
              <div className="font-display font-black uppercase text-lg text-[#D96B43]">
                {tr('puzzle.tournament.champion', { name: teamLabel(champId) })}
              </div>
              <CtaButton variant="mustard" onClick={() => onFinish(1200, 1, 1)}>
                {tr('common.save')}
              </CtaButton>
            </div>
          )}
        </div>
      </div>
    </Plate>
  );
}
