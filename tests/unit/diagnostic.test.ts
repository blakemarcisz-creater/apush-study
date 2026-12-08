import { describe, expect, it } from 'vitest';
import { FLASHCARDS, QUESTIONS, videoLookup } from '../../src/lib/content';
import { buildDiagnostic, buildStudyPlan, SKIPPED } from '../../src/lib/diagnostic';
import { applyAnswer, computeMastery, computeStreak, dayKey, mistakeIds, weakestThemes, type AnswerRecords } from '../../src/lib/progress';
import { seededRng } from '../../src/lib/random';
import { THEME_NAMES } from '../../src/lib/themes';

describe('buildDiagnostic', () => {
  it('covers every theme with N questions each', () => {
    const qs = buildDiagnostic(QUESTIONS, [1, 2, 3, 4, 5], 2, seededRng(7));
    expect(new Set(qs.map((q) => q.theme)).size).toBe(THEME_NAMES.length);
    expect(qs.length).toBe(THEME_NAMES.length * 2);
    expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length);
  });
  it('respects the unit filter', () => {
    const qs = buildDiagnostic(QUESTIONS, [1], 4, seededRng(3));
    expect(qs.length).toBeGreaterThan(0);
    expect(qs.every((q) => q.unit === 1)).toBe(true);
  });
});

describe('buildStudyPlan', () => {
  const qs = buildDiagnostic(QUESTIONS, [1, 2, 3, 4, 5], 2, seededRng(11));
  it('lists only themes with misses, weakest first, with videos, missed items, and cards', () => {
    const answers = qs.map((q, i) => (i < 10 ? SKIPPED : q.answerIndex));
    const plan = buildStudyPlan(qs, answers, FLASHCARDS, videoLookup);
    expect(plan.reduce((n, p) => n + p.missed.length, 0)).toBe(10);
    for (let i = 1; i < plan.length; i++) expect(plan[i - 1].percent).toBeLessThanOrEqual(plan[i].percent);
    for (const p of plan) {
      expect(p.videos[0].key).toBe(videoLookup.forTheme(p.theme)!.key);
      p.videos.forEach((v) => expect(v.url.startsWith('https://www.youtube.com/')).toBe(true));
      expect(p.cards.length).toBeGreaterThan(0);
    }
  });
  it('is empty for a perfect score', () => {
    expect(buildStudyPlan(qs, qs.map((q) => q.answerIndex), FLASHCARDS, videoLookup)).toEqual([]);
  });
});

describe('progress stats', () => {
  it('tracks attempts and mistakes', () => {
    let r: AnswerRecords = applyAnswer({}, 'q001', false, 1);
    r = applyAnswer(r, 'q001', true, 2);
    r = applyAnswer(r, 'q002', false, 3);
    expect(r.q001).toEqual({ attempts: 2, correct: 1, lastCorrect: true, lastAt: 2 });
    expect(mistakeIds(r)).toEqual(['q002']);
  });
  it('computes mastery from latest answers and Leitner boxes', () => {
    const qs = QUESTIONS.slice(0, 2);
    const cards = FLASHCARDS.slice(0, 2);
    const m = computeMastery(
      qs,
      cards,
      { [qs[0].id]: { attempts: 1, correct: 1, lastCorrect: true, lastAt: 0 } },
      { [cards[0].id]: { box: 3, due: 0, reviews: 2 } },
    );
    expect(m).toMatchObject({ mastered: 2, total: 4, percent: 50, accuracy: 100 });
  });
  it('finds the weakest theme by accuracy', () => {
    let r: AnswerRecords = {};
    QUESTIONS.filter((q) => q.theme === 'Wars').slice(0, 3).forEach((q) => (r = applyAnswer(r, q.id, false, 0)));
    expect(weakestThemes(QUESTIONS, r)[0]).toMatchObject({ theme: 'Wars', accuracy: 0 });
  });
  it('computes day streaks', () => {
    const now = new Date(2026, 11, 7, 15).getTime();
    const d = (n: number) => dayKey(new Date(2026, 11, 7 - n, 12).getTime());
    expect(computeStreak([d(0), d(1), d(2)], now)).toBe(3);
    expect(computeStreak([d(1), d(2)], now)).toBe(2);
    expect(computeStreak([d(2), d(3)], now)).toBe(0);
  });
});
