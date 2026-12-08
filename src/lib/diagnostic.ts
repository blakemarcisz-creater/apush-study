import type { Flashcard, Question, VideoTopic } from './types';
import { shuffle, type Rng } from './random';
import type { AnswerSheet } from './scoring';
import { breakdownByTheme } from './scoring';
import type { VideoLookup } from './videos';
import { loadJSON, saveJSON } from './storage';

export const SKIPPED = -1; // "I don't know" — counts as wrong, but is not a guess

export type DiagnosticLength = 'quick' | 'full';
export const PER_THEME: Record<DiagnosticLength, number> = { quick: 2, full: 4 };

/**
 * Builds a diagnostic test that covers every theme found in the chosen units,
 * taking up to `perTheme` questions from each with a spread of difficulties.
 */
export function buildDiagnostic(all: Question[], units: number[], perTheme: number, rng: Rng = Math.random): Question[] {
  const pool = units.length ? all.filter((q) => units.includes(q.unit)) : all;
  const byTheme = new Map<string, Question[]>();
  pool.forEach((q) => byTheme.set(q.theme, [...(byTheme.get(q.theme) ?? []), q]));
  const picked: Question[] = [];
  byTheme.forEach((qs) => {
    // Round-robin across difficulties 1→2→3 so each theme gets an easy and a harder item.
    const buckets = [1, 2, 3].map((d) => shuffle(qs.filter((q) => q.difficulty === d), rng));
    const chosen: Question[] = [];
    let d = 0;
    while (chosen.length < perTheme && buckets.some((b) => b.length)) {
      const b = buckets[d % 3];
      if (b.length) chosen.push(b.pop()!);
      d++;
    }
    picked.push(...chosen);
  });
  return shuffle(picked, rng);
}

export interface MissedItem {
  question: Question;
  chosen: number | null; // SKIPPED for "I don't know"
}

export interface StudyPlanItem {
  theme: string;
  correct: number;
  total: number;
  percent: number;
  /** Theme overview video first, then the specific topic videos for what was missed. */
  videos: VideoTopic[];
  missed: MissedItem[];
  /** Flashcards that teach the missed topics (same video topic), falling back to the theme. */
  cards: Flashcard[];
}

/** Turns a finished diagnostic into a study plan: weakest themes first, only themes with misses. */
export function buildStudyPlan(
  questions: Question[],
  answers: AnswerSheet,
  flashcards: Flashcard[],
  videos: VideoLookup,
  cardsPerTheme = 4,
): StudyPlanItem[] {
  return breakdownByTheme(questions, answers)
    .filter((s) => s.correct < s.total)
    .map((s) => {
      const missed: MissedItem[] = [];
      questions.forEach((q, i) => {
        if (q.theme === s.theme && answers[i] !== q.answerIndex) missed.push({ question: q, chosen: answers[i] });
      });
      const keys = [...new Set(missed.map((m) => m.question.videoKey))];
      const themeVideo = videos.forTheme(s.theme);
      const topicVideos = keys.map((k) => videos.topicOrSearch(k)).filter((v) => v.key !== themeVideo?.key);
      const vids = [...(themeVideo ? [themeVideo] : []), ...topicVideos];
      const topicCards = flashcards.filter((c) => keys.includes(c.videoKey));
      const themeCards = flashcards.filter((c) => c.theme === s.theme && !keys.includes(c.videoKey));
      const cards = [...topicCards, ...themeCards].slice(0, cardsPerTheme);
      return { ...s, videos: vids, missed, cards };
    });
}

// ---- Persist the last diagnostic so the home screen can show the plan again ----
export interface SavedDiagnostic {
  ids: string[];
  answers: AnswerSheet;
  durationMs: number;
  at: number;
}
const KEY = 'lastDiagnostic.v1';
export const saveDiagnostic = (d: SavedDiagnostic) => saveJSON(KEY, d);
export const loadDiagnostic = () => loadJSON<SavedDiagnostic | null>(KEY, null);
