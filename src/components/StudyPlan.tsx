import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { Question } from '../lib/types';
import { FLASHCARDS, videoLookup } from '../lib/content';
import { breakdownByTheme, formatDuration, gradeFor, scoreQuiz, type AnswerSheet } from '../lib/scoring';
import { buildStudyPlan, SKIPPED } from '../lib/diagnostic';
import { themeLabel, unitInfo } from '../lib/themes';
import { ProgressBar } from './ProgressBar';
import { VideoButton } from './VideoButton';
import { CheckIcon, XIcon } from './Icons';

const LETTERS = ['A', 'B', 'C', 'D'];

interface Props {
  questions: Question[];
  answers: AnswerSheet;
  durationMs: number;
  onNewTest: () => void;
}

export function StudyPlan({ questions, answers, durationMs, onNewTest }: Props) {
  const score = useMemo(() => scoreQuiz(questions, answers), [questions, answers]);
  const breakdown = useMemo(() => breakdownByTheme(questions, answers), [questions, answers]);
  const plan = useMemo(() => buildStudyPlan(questions, answers, FLASHCARDS, videoLookup), [questions, answers]);
  const [open, setOpen] = useState<string | null>(plan[0]?.theme ?? null);

  return (
    <div className="space-y-5">
      <section className="card text-center" aria-live="polite">
        <h1 className="text-xl font-bold">Diagnostic results</h1>
        <div className="mt-2 text-5xl font-extrabold text-indigo-700 dark:text-indigo-300" data-testid="score-percent">{score.percent}%</div>
        <p className="mt-1 font-semibold">
          {score.correct} of {score.total} correct · grade estimate {gradeFor(score.percent)}
        </p>
        <p className="muted text-sm">Time: {formatDuration(durationMs)}</p>
      </section>

      <section className="card" aria-labelledby="bd-h">
        <h2 id="bd-h" className="text-lg font-bold">Score by theme</h2>
        <ul className="mt-3 space-y-3">
          {breakdown.map((s) => (
            <li key={s.theme}>
              <div className="mb-1 flex justify-between gap-2 text-sm">
                <span className="font-medium">{themeLabel(s.theme)}</span>
                <span className="font-semibold">{s.correct}/{s.total}</span>
              </div>
              <ProgressBar
                percent={s.percent}
                label={`${s.theme} score`}
                barClass={s.percent >= 80 ? 'bg-emerald-600 dark:bg-emerald-400' : s.percent >= 50 ? 'bg-amber-500 dark:bg-amber-400' : 'bg-red-600 dark:bg-red-400'}
              />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="plan-h" className="space-y-3">
        <h2 id="plan-h" className="text-xl font-extrabold">Your study plan</h2>
        {plan.length === 0 ? (
          <p className="card">Perfect score! Nothing to fix. Keep your memory fresh with flashcards.</p>
        ) : (
          <p className="muted text-sm">
            Weakest themes first. For each one, watch the Heimler&apos;s History video, read why each answer you missed is wrong,
            then lock it in with the flashcards.
          </p>
        )}

        {plan.map((item, idx) => {
          const isOpen = open === item.theme;
          return (
            <article key={item.theme} className="card !p-0 overflow-hidden" data-testid="plan-item">
              <h3>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 p-4 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-indigo-400/60"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : item.theme)}
                >
                  <span>
                    <span className="muted block text-xs font-semibold uppercase tracking-wide">Priority {idx + 1}</span>
                    <span className="text-lg font-bold">{themeLabel(item.theme)}</span>
                  </span>
                  <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-bold text-red-900 dark:bg-red-950 dark:text-red-100">
                    {item.correct}/{item.total}
                  </span>
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="space-y-5 border-t border-slate-200 p-4 dark:border-slate-800">
                      <div>
                        <h4 className="font-bold">1. Watch</h4>
                        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                          {item.videos.map((v, i) => (
                            <VideoButton key={v.key} topic={v} prominent={i === 0} showTitle />
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-bold">2. Learn what you got wrong</h4>
                        <ol className="mt-2 space-y-4">
                          {item.missed.map(({ question: q, chosen }) => {
                            const u = unitInfo(q.unit);
                            return (
                              <li key={q.id} className={`rounded-xl border-l-4 bg-slate-50 p-3 dark:bg-slate-950 ${u.color.ring}`}>
                                <div className="muted mb-1 text-xs font-semibold">Unit {q.unit} · {q.topic}</div>
                                <p className="font-medium">{q.stem}</p>
                                <div className="mt-2 space-y-1 text-sm">
                                  {chosen != null && chosen !== SKIPPED ? (
                                    <p className="flex gap-2 text-red-800 dark:text-red-300">
                                      <XIcon className="mt-0.5 shrink-0" width={16} height={16} />
                                      <span><span className="font-semibold">Your answer ({LETTERS[chosen]}):</span> {q.choices[chosen]}</span>
                                    </p>
                                  ) : (
                                    <p className="flex gap-2 text-red-800 dark:text-red-300">
                                      <XIcon className="mt-0.5 shrink-0" width={16} height={16} />
                                      <span className="font-semibold">{chosen === SKIPPED ? 'You chose “I don’t know.”' : 'Not answered.'}</span>
                                    </p>
                                  )}
                                  <p className="flex gap-2 text-emerald-800 dark:text-emerald-300">
                                    <CheckIcon className="mt-0.5 shrink-0" width={16} height={16} />
                                    <span><span className="font-semibold">Correct ({LETTERS[q.answerIndex]}):</span> {q.choices[q.answerIndex]}</span>
                                  </p>
                                  <p className="pt-1"><span className="font-semibold">Why: </span>{q.explanation}</p>
                                </div>
                                <VideoButton topic={videoLookup.topicOrSearch(q.videoKey)} prominent showTitle className="mt-3" />
                              </li>
                            );
                          })}
                        </ol>
                      </div>

                      {item.cards.length > 0 && (
                        <div>
                          <h4 className="font-bold">3. Lock it in</h4>
                          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                            {item.cards.map((c) => (
                              <li key={c.id} className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-800">
                                <div className="font-bold">{c.front}{c.year ? <span className="muted font-normal"> · {c.year}</span> : null}</div>
                                <p className="mt-1">{c.back}</p>
                              </li>
                            ))}
                          </ul>
                          <Link to={`/flashcards?theme=${encodeURIComponent(item.theme)}`} className="btn-primary mt-3 w-full text-sm sm:w-auto">
                            Study all {themeLabel(item.theme)} flashcards
                          </Link>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </article>
          );
        })}
      </section>

      <section className="flex flex-col gap-2 sm:flex-row">
        {score.missedIds.length > 0 && (
          <Link to={`/diagnostic?ids=${score.missedIds.join(',')}`} className="btn-primary flex-1" data-testid="retry-missed">
            Retry missed questions ({score.missedIds.length})
          </Link>
        )}
        <button type="button" className="btn-ghost flex-1" onClick={onNewTest}>New diagnostic</button>
        <Link to="/flashcards" className="btn-ghost flex-1">Flashcards</Link>
      </section>
    </div>
  );
}
