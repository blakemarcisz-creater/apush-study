import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FLASHCARDS, QUESTIONS, QUESTION_BY_ID, VIDEOS, videoLookup } from '../lib/content';
import { computeMastery, loadAnswers, loadLeitner, loadStreak, weakestThemes } from '../lib/progress';
import { loadDiagnostic, buildStudyPlan } from '../lib/diagnostic';
import { THEME_NAMES, UNITS, themeLabel } from '../lib/themes';
import { clearAll } from '../lib/storage';
import { ProgressBar } from '../components/ProgressBar';
import { VideoButton } from '../components/VideoButton';
import { CardsIcon, FlameIcon, TestIcon } from '../components/Icons';

export default function Home() {
  const [version, setVersion] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  const data = useMemo(() => {
    void version;
    const answers = loadAnswers();
    const leitner = loadLeitner();
    const units = UNITS.map((u) => ({
      info: u,
      m: computeMastery(QUESTIONS.filter((q) => q.unit === u.unit), FLASHCARDS.filter((f) => f.unit === u.unit), answers, leitner),
    }));
    const themes = THEME_NAMES.map((t) => ({
      theme: t,
      m: computeMastery(QUESTIONS.filter((q) => q.theme === t), FLASHCARDS.filter((f) => f.theme === t), answers, leitner),
    }));
    const last = loadDiagnostic();
    let weak: { theme: string; detail: string }[] = [];
    if (last) {
      const qs = last.ids.map((id) => QUESTION_BY_ID.get(id)).filter((q) => q != null);
      if (qs.length === last.ids.length) {
        weak = buildStudyPlan(qs, last.answers, FLASHCARDS, videoLookup)
          .slice(0, 3)
          .map((p) => ({ theme: p.theme, detail: `${p.correct}/${p.total} on your last diagnostic` }));
      }
    }
    if (!weak.length) {
      weak = weakestThemes(QUESTIONS, answers).map((w) => ({ theme: w.theme, detail: `${w.accuracy}% accuracy over ${w.attempts} answers` }));
    }
    return { units, themes, weak, last, streak: loadStreak(), overall: computeMastery(QUESTIONS, FLASHCARDS, answers, leitner) };
  }, [version]);

  return (
    <div className="space-y-5">
      <section className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">APUSH Final Review</h1>
          <p className="muted text-sm">Units 1–5 · 1491–1877 · Give Me Liberty! ch. 1–15</p>
        </div>
        <div className="card flex shrink-0 items-center gap-2 !px-3 !py-2" aria-label={`Study streak: ${data.streak} days`}>
          <FlameIcon className="text-orange-600 dark:text-orange-400" />
          <div className="leading-tight">
            <div className="text-lg font-extrabold">{data.streak}</div>
            <div className="muted text-xs">day streak</div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <motion.div whileTap={{ scale: 0.98 }}>
          <Link to="/diagnostic" className="flex min-h-[96px] items-center gap-4 rounded-2xl bg-indigo-600 p-5 text-white shadow-lg shadow-indigo-600/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-400/60">
            <TestIcon width={36} height={36} />
            <div>
              <div className="text-xl font-extrabold">Diagnostic test</div>
              <div className="text-sm text-indigo-100">Find your weak spots, then get a study plan</div>
            </div>
          </Link>
        </motion.div>
        <motion.div whileTap={{ scale: 0.98 }}>
          <Link to="/flashcards" className="flex min-h-[96px] items-center gap-4 rounded-2xl bg-slate-900 p-5 text-white shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-400/60 dark:bg-slate-100 dark:text-slate-900">
            <CardsIcon width={36} height={36} />
            <div>
              <div className="text-xl font-extrabold">Flashcards</div>
              <div className="text-sm opacity-80">{FLASHCARDS.length} cards with spaced repetition</div>
            </div>
          </Link>
        </motion.div>
      </section>

      <section className="card" aria-labelledby="weak-h">
        <h2 id="weak-h" className="text-lg font-bold">Weakest themes</h2>
        {data.weak.length === 0 ? (
          <p className="muted mt-1 text-sm">Take the diagnostic test to find out what to work on. Your weakest themes and matching Heimler&apos;s History videos will show up here.</p>
        ) : (
          <ul className="mt-2 space-y-3">
            {data.weak.map((w) => {
              const v = videoLookup.forTheme(w.theme);
              return (
                <li key={w.theme} className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{themeLabel(w.theme)}</div>
                    <div className="muted text-xs">{w.detail}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {v && <VideoButton topic={v} />}
                    <Link className="btn-ghost text-sm" to={`/flashcards?theme=${encodeURIComponent(w.theme)}`}>Cards</Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {data.last && (
          <Link to="/diagnostic?plan=last" className="btn-primary mt-3 w-full text-sm">Open my full study plan</Link>
        )}
      </section>

      <section className="card" aria-labelledby="units-h">
        <div className="flex items-baseline justify-between">
          <h2 id="units-h" className="text-lg font-bold">Mastery by unit</h2>
          <span className="muted text-sm">Overall {data.overall.percent}%</span>
        </div>
        <ul className="mt-3 space-y-3">
          {data.units.map(({ info, m }) => (
            <li key={info.unit}>
              <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-2">
                  <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${info.color.solid}`}>Unit {info.unit}</span>
                  <span className="font-semibold">{info.title}</span>
                  <span className="muted hidden text-xs sm:inline">{info.years}</span>
                </span>
                <span className={`font-bold ${info.color.text}`}>{m.percent}%</span>
              </div>
              <ProgressBar percent={m.percent} barClass={info.color.bar} label={`Unit ${info.unit} mastery`} />
            </li>
          ))}
        </ul>
        <p className="muted mt-3 text-xs">Mastery counts questions whose latest answer was right plus flashcards in box 3 or higher.</p>
      </section>

      <section className="card" aria-labelledby="themes-h">
        <h2 id="themes-h" className="text-lg font-bold">Mastery by theme</h2>
        <ul className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {data.themes.map(({ theme, m }) => (
            <li key={theme}>
              <div className="mb-1 flex justify-between gap-2 text-sm">
                <Link to={`/flashcards?theme=${encodeURIComponent(theme)}`} className="truncate font-medium hover:underline">{themeLabel(theme)}</Link>
                <span className="font-semibold">{m.percent}%</span>
              </div>
              <ProgressBar percent={m.percent} label={`${theme} mastery`} />
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-3 text-sm">
        <p>
          Videos come from{' '}
          <a className="font-semibold text-indigo-700 underline dark:text-indigo-300" href={VIDEOS.channel.url} target="_blank" rel="noopener noreferrer">
            Heimler&apos;s History on YouTube
          </a>
          . Your progress is saved only on this device.
        </p>
        <p className="muted text-xs">
          Version {__BUILD__} ·{' '}
          <button type="button" className="underline" onClick={() => (window as unknown as { __clearCacheAndReload?: () => void }).__clearCacheAndReload?.()}>
            Clear cache &amp; reload
          </button>
        </p>
        {confirmReset ? (
          <div className="flex flex-wrap items-center gap-2" role="alert">
            <span className="font-semibold">Erase all progress on this device?</span>
            <button type="button" className="btn bg-red-700 text-sm text-white hover:bg-red-800" onClick={() => { clearAll(); setConfirmReset(false); setVersion((v) => v + 1); }}>Yes, erase</button>
            <button type="button" className="btn-ghost text-sm" onClick={() => setConfirmReset(false)}>Cancel</button>
          </div>
        ) : (
          <button type="button" className="btn-ghost text-sm" onClick={() => setConfirmReset(true)}>Reset progress</button>
        )}
      </section>
    </div>
  );
}
