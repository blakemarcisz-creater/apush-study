import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { Question } from '../lib/types';
import { QUESTIONS, QUESTION_BY_ID } from '../lib/content';
import { buildDiagnostic, loadDiagnostic, PER_THEME, saveDiagnostic, SKIPPED, type DiagnosticLength } from '../lib/diagnostic';
import { recordAnswers } from '../lib/progress';
import { play } from '../lib/sound';
import { UNITS, unitInfo } from '../lib/themes';
import type { AnswerSheet } from '../lib/scoring';
import { ProgressBar } from '../components/ProgressBar';
import { StudyPlan } from '../components/StudyPlan';
import { ArrowLeftIcon, ArrowRightIcon } from '../components/Icons';

const LETTERS = ['A', 'B', 'C', 'D'];

type Phase =
  | { kind: 'setup' }
  | { kind: 'test'; questions: Question[]; answers: AnswerSheet; index: number; start: number }
  | { kind: 'results'; questions: Question[]; answers: AnswerSheet; durationMs: number };

function initialPhase(sp: URLSearchParams): Phase {
  if (sp.get('plan') === 'last') {
    const last = loadDiagnostic();
    const qs = last?.ids.map((id) => QUESTION_BY_ID.get(id)).filter((q): q is Question => !!q) ?? [];
    if (last && qs.length === last.ids.length) return { kind: 'results', questions: qs, answers: last.answers, durationMs: last.durationMs };
  }
  const ids = sp.get('ids');
  if (ids) {
    const qs = ids.split(',').map((id) => QUESTION_BY_ID.get(id)).filter((q): q is Question => !!q);
    if (qs.length) return { kind: 'test', questions: qs, answers: qs.map(() => null), index: 0, start: Date.now() };
  }
  return { kind: 'setup' };
}

export default function Diagnostic() {
  const [sp] = useSearchParams();
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>(() => initialPhase(sp));
  const [units, setUnits] = useState<number[]>([1, 2, 3, 4, 5]);
  const [length, setLength] = useState<DiagnosticLength>('quick');

  // Re-read the URL when it changes (e.g. "Retry missed questions" link).
  const spKey = sp.toString();
  useEffect(() => setPhase(initialPhase(new URLSearchParams(spKey))), [spKey]);

  const limit = Number(sp.get('n')) || 0; // optional cap, e.g. ?n=5 for a very short test
  const preview = useMemo(() => {
    const qs = buildDiagnostic(QUESTIONS, units, PER_THEME[length]);
    return limit ? qs.slice(0, limit) : qs;
  }, [units, length, limit]);

  const start = () => {
    setPhase({ kind: 'test', questions: preview, answers: preview.map(() => null), index: 0, start: Date.now() });
  };

  const finish = useCallback((p: Extract<Phase, { kind: 'test' }>) => {
    const durationMs = Date.now() - p.start;
    recordAnswers(p.questions.map((q, i) => ({ id: q.id, correct: p.answers[i] === q.answerIndex })));
    saveDiagnostic({ ids: p.questions.map((q) => q.id), answers: p.answers, durationMs, at: Date.now() });
    play('done');
    setPhase({ kind: 'results', questions: p.questions, answers: p.answers, durationMs });
    window.scrollTo(0, 0);
  }, []);

  if (phase.kind === 'results') {
    return (
      <StudyPlan
        questions={phase.questions}
        answers={phase.answers}
        durationMs={phase.durationMs}
        onNewTest={() => {
          navigate('/diagnostic');
          setPhase({ kind: 'setup' });
        }}
      />
    );
  }
  if (phase.kind === 'test') return <TestRunner phase={phase} setPhase={setPhase} onFinish={finish} />;

  const toggleUnit = (u: number) =>
    setUnits((prev) => (prev.includes(u) ? (prev.length > 1 ? prev.filter((x) => x !== u) : prev) : [...prev, u].sort()));

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight">Diagnostic test</h1>
        <p className="muted text-sm">
          Questions from every theme in the units you pick. No feedback until the end, then you get a study plan with Heimler&apos;s
          History videos and an explanation for every miss. Use “I don&apos;t know” instead of guessing so the plan is accurate.
        </p>
      </header>

      <fieldset className="card">
        <legend className="sr-only">Units</legend>
        <h2 className="mb-2 font-bold" aria-hidden>Units</h2>
        <div className="flex flex-wrap gap-2">
          {UNITS.map((u) => {
            const on = units.includes(u.unit);
            return (
              <button
                key={u.unit}
                type="button"
                aria-pressed={on}
                onClick={() => toggleUnit(u.unit)}
                className={on ? `chip border-transparent ${u.color.solid}` : 'chip-off'}
              >
                Unit {u.unit} <span className="hidden sm:inline">· {u.title}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="card">
        <legend className="sr-only">Length</legend>
        <h2 className="mb-2 font-bold" aria-hidden>Length</h2>
        <div className="grid grid-cols-2 gap-2">
          {(['quick', 'full'] as const).map((l) => (
            <button key={l} type="button" aria-pressed={length === l} onClick={() => setLength(l)} className={`${length === l ? 'chip-on' : 'chip-off'} !min-h-[56px] justify-center !rounded-xl`}>
              {l === 'quick' ? `Quick · ${PER_THEME.quick} per theme` : `Full · ${PER_THEME.full} per theme`}
            </button>
          ))}
        </div>
      </fieldset>

      <button type="button" className="btn-primary w-full !min-h-[56px] text-lg" onClick={start} disabled={!preview.length} data-testid="start-diagnostic">
        Start · {preview.length} questions
      </button>
    </div>
  );
}

function TestRunner({
  phase,
  setPhase,
  onFinish,
}: {
  phase: Extract<Phase, { kind: 'test' }>;
  setPhase: (p: Phase) => void;
  onFinish: (p: Extract<Phase, { kind: 'test' }>) => void;
}) {
  const { questions, answers, index } = phase;
  const q = questions[index];
  const u = unitInfo(q.unit);
  const answeredCount = answers.filter((a) => a != null).length;
  const isLast = index === questions.length - 1;

  const go = useCallback((i: number) => setPhase({ ...phase, index: Math.max(0, Math.min(questions.length - 1, i)) }), [phase, questions.length, setPhase]);

  const choose = useCallback(
    (choice: number) => {
      const next = [...answers];
      next[index] = choice;
      const updated = { ...phase, answers: next };
      setPhase(updated);
      play('flip');
      if (!isLast) window.setTimeout(() => setPhase({ ...updated, index: index + 1 }), 220);
    },
    [answers, index, isLast, phase, setPhase],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      const n = ['1', '2', '3', '4'].indexOf(k) >= 0 ? Number(k) - 1 : ['a', 'b', 'c', 'd'].indexOf(k);
      if (n >= 0) { e.preventDefault(); choose(n); }
      else if (k === '?' || k === '0') choose(SKIPPED);
      else if (k === 'arrowright') go(index + 1);
      else if (k === 'arrowleft') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choose, go, index]);

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1 flex items-center justify-between text-sm">
          <span className="font-semibold" aria-live="polite">Question {index + 1} of {questions.length}</span>
          <span className="muted">{answeredCount} answered</span>
        </div>
        <ProgressBar percent={(answeredCount / questions.length) * 100} label="Test progress" />
      </div>

      <AnimatePresence mode="wait">
        <motion.section
          key={q.id}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -24 }}
          transition={{ duration: 0.18 }}
          className="card"
          aria-labelledby={`stem-${q.id}`}
          data-testid="question"
        >
          <div className="mb-3 flex flex-wrap gap-2 text-xs font-semibold">
            <span className={`rounded-md px-2 py-0.5 ${u.color.solid}`}>Unit {q.unit}</span>
            <span className={`rounded-md px-2 py-0.5 ${u.color.soft}`}>{q.theme}</span>
          </div>
          <h2 id={`stem-${q.id}`} className="text-lg font-semibold leading-snug">{q.stem}</h2>
          <div role="radiogroup" aria-labelledby={`stem-${q.id}`} className="mt-4 space-y-2">
            {q.choices.map((c, i) => {
              const selected = answers[index] === i;
              return (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => choose(i)}
                  data-testid="choice"
                  className={`flex min-h-[52px] w-full items-start gap-3 rounded-xl border-2 p-3 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-400/60 ${
                    selected
                      ? 'border-indigo-600 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950'
                      : 'border-slate-200 bg-white hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-500'
                  }`}
                >
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-sm font-bold ${selected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>
                    {LETTERS[i]}
                  </span>
                  <span>{c}</span>
                </button>
              );
            })}
            <button
              type="button"
              role="radio"
              aria-checked={answers[index] === SKIPPED}
              onClick={() => choose(SKIPPED)}
              className={`flex min-h-[48px] w-full items-center justify-center rounded-xl border-2 border-dashed p-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-400/60 ${
                answers[index] === SKIPPED ? 'border-indigo-600 bg-indigo-50 text-indigo-800 dark:border-indigo-400 dark:bg-indigo-950 dark:text-indigo-200' : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-400'
              }`}
            >
              I don&apos;t know
            </button>
          </div>
        </motion.section>
      </AnimatePresence>

      <div className="flex gap-2">
        <button type="button" className="btn-ghost" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous question">
          <ArrowLeftIcon />
        </button>
        {isLast || answeredCount === questions.length ? (
          <button type="button" className="btn-primary flex-1" onClick={() => onFinish(phase)} data-testid="finish">
            Finish &amp; see my study plan{answeredCount < questions.length ? ` (${questions.length - answeredCount} blank)` : ''}
          </button>
        ) : (
          <button type="button" className="btn-ghost flex-1" onClick={() => go(index + 1)}>
            Next <ArrowRightIcon />
          </button>
        )}
      </div>
      <p className="muted hidden text-center text-xs sm:block">Keys: 1–4 or A–D to answer · 0 for “I don’t know” · ← → to move</p>
    </div>
  );
}
