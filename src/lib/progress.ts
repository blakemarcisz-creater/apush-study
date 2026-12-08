import { loadJSON, saveJSON } from './storage';
import type { Flashcard, Question } from './types';
import type { LeitnerStates } from './leitner';

/** Per-question answer history used for mastery stats and "Review my mistakes". */
export interface AnswerRecord {
  attempts: number;
  correct: number;
  lastCorrect: boolean;
  lastAt: number;
}
export type AnswerRecords = Record<string, AnswerRecord>;

const ANSWERS = 'answers.v1';
const ACTIVITY = 'activity.v1';
const LEITNER = 'leitner.v1';
const STARRED = 'starred.v1';
const WATCHED = 'watched.v1';

export const loadAnswers = () => loadJSON<AnswerRecords>(ANSWERS, {});
export const loadLeitner = () => loadJSON<LeitnerStates>(LEITNER, {});
export const saveLeitner = (s: LeitnerStates) => saveJSON(LEITNER, s);
export const loadStarred = () => loadJSON<string[]>(STARRED, []);
export const saveStarred = (s: string[]) => saveJSON(STARRED, s);
export const loadWatched = () => loadJSON<string[]>(WATCHED, []);
export const saveWatched = (s: string[]) => saveJSON(WATCHED, s);

export function applyAnswer(records: AnswerRecords, id: string, correct: boolean, now: number): AnswerRecords {
  const prev = records[id] ?? { attempts: 0, correct: 0, lastCorrect: false, lastAt: 0 };
  return {
    ...records,
    [id]: { attempts: prev.attempts + 1, correct: prev.correct + (correct ? 1 : 0), lastCorrect: correct, lastAt: now },
  };
}

export function recordAnswers(results: { id: string; correct: boolean }[], now = Date.now()): void {
  let records = loadAnswers();
  results.forEach((r) => (records = applyAnswer(records, r.id, r.correct, now)));
  saveJSON(ANSWERS, records);
  markActive(now);
}

/** Question ids whose most recent answer was wrong. */
export const mistakeIds = (records: AnswerRecords) =>
  Object.entries(records)
    .filter(([, r]) => !r.lastCorrect)
    .map(([id]) => id);

// ---- Streak ----------------------------------------------------------------
export const dayKey = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function markActive(now = Date.now()): void {
  const days = loadJSON<string[]>(ACTIVITY, []);
  const k = dayKey(now);
  if (!days.includes(k)) saveJSON(ACTIVITY, [...days, k].slice(-400));
}

function previousDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(12, 0, 0, 0); // noon avoids daylight-saving edge cases
  d.setDate(d.getDate() - 1);
  return d.getTime();
}

/** Consecutive study days ending today (or yesterday, so a streak isn't lost before you study today). */
export function computeStreak(days: string[], now = Date.now()): number {
  const set = new Set(days);
  let cursor = now;
  if (!set.has(dayKey(cursor))) {
    cursor = previousDay(cursor);
    if (!set.has(dayKey(cursor))) return 0;
  }
  let streak = 0;
  while (set.has(dayKey(cursor))) {
    streak++;
    cursor = previousDay(cursor);
  }
  return streak;
}
export const loadStreak = () => computeStreak(loadJSON<string[]>(ACTIVITY, []));

// ---- Mastery ---------------------------------------------------------------
export interface Mastery {
  percent: number;
  mastered: number;
  total: number;
  attempts: number;
  accuracy: number | null;
}

/**
 * Mastery = (questions whose latest answer was right + flashcards in Leitner box 3+)
 * divided by all questions and flashcards in the group.
 */
export function computeMastery(qs: Question[], cards: Flashcard[], answers: AnswerRecords, leitner: LeitnerStates): Mastery {
  let mastered = 0;
  let attempts = 0;
  let correct = 0;
  qs.forEach((q) => {
    const r = answers[q.id];
    if (!r) return;
    attempts += r.attempts;
    correct += r.correct;
    if (r.lastCorrect) mastered++;
  });
  cards.forEach((c) => {
    if ((leitner[c.id]?.box ?? 0) >= 3) mastered++;
  });
  const total = qs.length + cards.length;
  return {
    percent: total ? Math.round((mastered / total) * 100) : 0,
    mastered,
    total,
    attempts,
    accuracy: attempts ? Math.round((correct / attempts) * 100) : null,
  };
}

/** Themes with the lowest lifetime accuracy (needs at least `minAttempts` answers in the theme). */
export function weakestThemes(qs: Question[], answers: AnswerRecords, limit = 3, minAttempts = 3) {
  const map = new Map<string, { attempts: number; correct: number }>();
  qs.forEach((q) => {
    const r = answers[q.id];
    if (!r) return;
    const s = map.get(q.theme) ?? { attempts: 0, correct: 0 };
    s.attempts += r.attempts;
    s.correct += r.correct;
    map.set(q.theme, s);
  });
  return [...map.entries()]
    .filter(([, s]) => s.attempts >= minAttempts)
    .map(([theme, s]) => ({ theme, attempts: s.attempts, accuracy: Math.round((s.correct / s.attempts) * 100) }))
    .sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts)
    .slice(0, limit);
}
