import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Flashcard } from '../lib/types';
import { FLASHCARDS, videoLookup } from '../lib/content';
import { buildQueue, boxCounts, requeueIndex, review, type LeitnerStates } from '../lib/leitner';
import { loadLeitner, loadStarred, markActive, saveLeitner, saveStarred } from '../lib/progress';
import { play } from '../lib/sound';
import { THEME_NAMES, UNITS, themeLabel, unitInfo } from '../lib/themes';
import { VideoButton } from '../components/VideoButton';
import { CheckIcon, ShuffleIcon, StarIcon, XIcon } from '../components/Icons';

const SWIPE = 90;

export default function Flashcards() {
  const [sp] = useSearchParams();
  const [units, setUnits] = useState<number[]>([]);
  const [theme, setTheme] = useState<string>(() => sp.get('theme') ?? '');
  const [shuffleOn, setShuffleOn] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);
  const [reverse, setReverse] = useState(false);
  const [starred, setStarred] = useState<string[]>(loadStarred);
  const [states, setStates] = useState<LeitnerStates>(loadLeitner);
  const [session, setSession] = useState(0); // bump to rebuild the queue
  const [queue, setQueue] = useState<Flashcard[]>([]);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tally, setTally] = useState({ known: 0, missed: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = sp.get('theme');
    if (t) setTheme(t);
  }, [sp]);

  const pool = useMemo(
    () =>
      FLASHCARDS.filter(
        (c) => (!units.length || units.includes(c.unit)) && (!theme || c.theme === theme) && (!starredOnly || starred.includes(c.id)),
      ),
    // starred changes shouldn't reshuffle mid-session unless the filter depends on it
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [units, theme, starredOnly, session],
  );

  // Rebuild the session queue when filters change.
  useEffect(() => {
    setQueue(buildQueue(pool, loadLeitner(), Date.now(), { shuffle: shuffleOn }));
    setPos(0);
    setFlipped(false);
    setTally({ known: 0, missed: 0 });
  }, [pool, shuffleOn]);

  const card = queue[pos];
  const done = queue.length > 0 && pos >= queue.length;
  const counts = useMemo(() => boxCounts(pool.map((c) => c.id), states), [pool, states]);

  const flip = useCallback(() => {
    if (!card) return;
    setFlipped((f) => !f);
    play('flip');
  }, [card]);

  const rate = useCallback(
    (known: boolean) => {
      if (!card) return;
      const next = { ...states, [card.id]: review(states[card.id], known, Date.now()) };
      setStates(next);
      saveLeitner(next);
      markActive();
      play(known ? 'correct' : 'wrong');
      setTally((t) => (known ? { ...t, known: t.known + 1 } : { ...t, missed: t.missed + 1 }));
      if (!known) {
        // Missed cards come back a few cards later in this session.
        setQueue((q) => {
          const copy = [...q];
          copy.splice(requeueIndex(pos, copy.length), 0, card);
          return copy;
        });
      }
      setFlipped(false);
      setPos((p) => p + 1);
      // Release focus from the rating button right away so Space flips the next card
      // instead of pressing the button again, then focus the new card.
      if (document.activeElement instanceof HTMLElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur();
      window.setTimeout(() => cardRef.current?.focus({ preventScroll: true }), 220);
    },
    [card, pos, states],
  );

  const toggleStar = () => {
    if (!card) return;
    const next = starred.includes(card.id) ? starred.filter((id) => id !== card.id) : [...starred, card.id];
    setStarred(next);
    saveStarred(next);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) return;
      if (e.key === ' ' && !(el && ['BUTTON', 'A'].includes(el.tagName))) {
        e.preventDefault();
        flip();
      } else if (e.key === 'ArrowRight') rate(true);
      else if (e.key === 'ArrowLeft') rate(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flip, rate]);

  // Swipe handling with plain pointer events (no animation library).
  const dragStart = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const [dx, setDx] = useState(0);
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('a')) return; // let video links work normally
    dragStart.current = e.clientX;
    suppressClick.current = false;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (dragStart.current == null) return;
    const d = e.clientX - dragStart.current;
    if (Math.abs(d) > 8) suppressClick.current = true;
    setDx(d);
  };
  const endDrag = () => {
    if (dragStart.current == null) return;
    const d = dx;
    dragStart.current = null;
    setDx(0);
    if (d > SWIPE) rate(true);
    else if (d < -SWIPE) rate(false);
  };

  const toggleUnit = (u: number) => setUnits((prev) => (prev.includes(u) ? prev.filter((x) => x !== u) : [...prev, u].sort()));
  const frontText = card ? (reverse ? card.back : card.front) : '';
  const backText = card ? (reverse ? card.front : card.back) : '';
  const u = card ? unitInfo(card.unit) : null;
  const box = card ? states[card.id]?.box : undefined;

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight">Flashcards</h1>
        <p className="muted text-sm">Tap or press Space to flip. Swipe right or press → if you know it, left or ← if you don&apos;t.</p>
      </header>

      <details className="card" open={!card}>
        <summary className="cursor-pointer select-none font-bold">Filters &amp; options</summary>
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Units">
            {UNITS.map((x) => (
              <button key={x.unit} type="button" aria-pressed={units.includes(x.unit)} onClick={() => toggleUnit(x.unit)} className={units.includes(x.unit) ? `chip border-transparent ${x.color.solid}` : 'chip-off'}>
                Unit {x.unit}
              </button>
            ))}
          </div>
          <label className="block text-sm font-semibold">
            Theme
            <select value={theme} onChange={(e) => setTheme(e.target.value)} className="mt-1 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 dark:border-slate-700 dark:bg-slate-900">
              <option value="">All themes</option>
              {THEME_NAMES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={shuffleOn} onClick={() => setShuffleOn((s) => !s)} className={shuffleOn ? 'chip-on' : 'chip-off'}><ShuffleIcon width={16} height={16} /> Shuffle</button>
            <button type="button" aria-pressed={starredOnly} onClick={() => setStarredOnly((s) => !s)} className={starredOnly ? 'chip-on' : 'chip-off'}><StarIcon width={16} height={16} filled={starredOnly} /> Starred only ({starred.length})</button>
            <button type="button" aria-pressed={reverse} onClick={() => setReverse((s) => !s)} className={reverse ? 'chip-on' : 'chip-off'}>Reverse (back first)</button>
          </div>
          <p className="muted text-xs" aria-label="Leitner box counts">
            {pool.length} cards · new {counts[0]} · box 1: {counts[1]} · 2: {counts[2]} · 3: {counts[3]} · 4: {counts[4]} · 5: {counts[5]}
          </p>
        </div>
      </details>

      {pool.length === 0 ? (
        <p className="card">No cards match these filters{starredOnly ? '. Star some cards first' : ''}.</p>
      ) : done ? (
        <section className="card text-center" aria-live="polite">
          <h2 className="text-xl font-bold">Session complete</h2>
          <p className="mt-1">
            <span className="font-semibold text-emerald-700 dark:text-emerald-300">{tally.known} known</span> ·{' '}
            <span className="font-semibold text-red-700 dark:text-red-300">{tally.missed} to review</span>
          </p>
          <p className="muted mt-1 text-sm">Missed cards went back to box 1, so they&apos;ll come up first next time.</p>
          <button type="button" className="btn-primary mt-4" onClick={() => setSession((s) => s + 1)}>Start another round</button>
        </section>
      ) : card && u ? (
        <section aria-label="Flashcard">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-semibold" aria-live="polite">Card {Math.min(pos + 1, queue.length)} of {queue.length}</span>
            <span className="muted">{box ? `Box ${box}` : 'New card'}</span>
          </div>

            <div
              key={`${card.id}-${pos}`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onPointerLeave={endDrag}
              style={{ transform: dx ? `translateX(${dx}px) rotate(${dx / 25}deg)` : undefined, transition: dx ? 'none' : 'transform 0.2s ease-out' }}
              className="flip-scene fade-in touch-pan-y"
            >
              <div
                role="button"
                tabIndex={0}
                aria-label={flipped ? 'Card back. Press to flip to the front.' : 'Card front. Press to flip and see the answer.'}
                aria-pressed={flipped}
                data-testid="flashcard"
                ref={cardRef}
                onClick={() => {
                  if (suppressClick.current) {
                    suppressClick.current = false;
                    return;
                  }
                  flip();
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') flip();
                }}
                style={{ transformStyle: 'preserve-3d', transform: `rotateY(${flipped ? 180 : 0}deg)`, transition: 'transform 0.4s ease-in-out' }}
                className="relative min-h-[300px] cursor-pointer select-none rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-400/60"
              >
                <div className={`flip-face absolute inset-0 flex flex-col rounded-2xl border-2 bg-white p-5 shadow-md dark:bg-slate-900 ${u.color.ring}`} aria-hidden={flipped}>
                  <div className="flex gap-2 text-xs font-semibold">
                    <span className={`rounded-md px-2 py-0.5 ${u.color.solid}`}>Unit {card.unit}</span>
                    <span className={`rounded-md px-2 py-0.5 ${u.color.soft}`}>{themeLabel(card.theme)}</span>
                  </div>
                  <div className={`flex flex-1 items-center justify-center text-center ${reverse ? 'text-base' : 'text-2xl font-extrabold'}`}>{frontText}</div>
                  <div className="muted text-center text-xs">Tap to flip</div>
                </div>
                <div
                  className="flip-face absolute inset-0 flex flex-col overflow-y-auto rounded-2xl border-2 border-slate-300 bg-slate-50 p-5 shadow-md dark:border-slate-700 dark:bg-slate-950"
                  style={{ transform: 'rotateY(180deg)' }}
                  aria-hidden={!flipped}
                  data-testid="flashcard-back"
                >
                  <div className={`text-center ${reverse ? 'text-xl font-extrabold' : 'text-base'} flex-1`}>
                    {backText}
                    {card.year && <div className={`mt-2 text-sm font-bold ${u.color.text}`}>{card.year}</div>}
                  </div>
                  <div className="mt-3 flex justify-center" onClick={(e) => e.stopPropagation()}>
                    {flipped && <VideoButton topic={videoLookup.topicOrSearch(card.videoKey)} showTitle />}
                  </div>
                </div>
              </div>
            </div>

          <div className="mt-4 grid grid-cols-[1fr_auto_1fr] gap-2">
            <button type="button" onClick={() => rate(false)} className="btn border-2 border-red-700 bg-white !min-h-[56px] text-red-800 hover:bg-red-50 dark:border-red-400 dark:bg-slate-900 dark:text-red-300" data-testid="dont-know">
              <XIcon /> Don&apos;t know
            </button>
            <button type="button" onClick={toggleStar} aria-pressed={starred.includes(card.id)} aria-label={starred.includes(card.id) ? 'Unstar this card' : 'Star this card'} className="btn-ghost !min-h-[56px] w-14 !px-0 text-amber-600 dark:text-amber-400">
              <StarIcon filled={starred.includes(card.id)} width={24} height={24} />
            </button>
            <button type="button" onClick={() => rate(true)} className="btn bg-emerald-700 !min-h-[56px] text-white hover:bg-emerald-800" data-testid="know">
              <CheckIcon /> Know it
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
