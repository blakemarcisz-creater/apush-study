import { describe, expect, it } from 'vitest';
import { breakdownByTheme, formatDuration, gradeFor, scoreQuiz, weakestFromBreakdown } from '../../src/lib/scoring';
import type { Question } from '../../src/lib/types';

const q = (id: string, theme: string, answerIndex: number): Question => ({
  id, unit: 1, theme, topic: 't', difficulty: 1, stem: id, choices: ['a', 'b', 'c', 'd'], answerIndex, explanation: 'e', videoKey: 'k',
});
const qs = [q('q1', 'Wars', 0), q('q2', 'Wars', 1), q('q3', 'Religions', 2), q('q4', 'Religions', 3)];

describe('scoreQuiz', () => {
  it('counts correct answers and percent', () => {
    const s = scoreQuiz(qs, [0, 1, 0, 3]);
    expect(s.correct).toBe(3);
    expect(s.total).toBe(4);
    expect(s.percent).toBe(75);
    expect(s.missedIds).toEqual(['q3']);
  });
  it('treats blank and "I don’t know" (-1) as missed', () => {
    const s = scoreQuiz(qs, [null, -1, 2, 3]);
    expect(s.correct).toBe(2);
    expect(s.answered).toBe(3);
    expect(s.missedIds).toEqual(['q1', 'q2']);
  });
  it('handles an empty quiz', () => {
    expect(scoreQuiz([], []).percent).toBe(0);
  });
});

describe('breakdownByTheme', () => {
  it('groups by theme, weakest first', () => {
    const b = breakdownByTheme(qs, [0, 1, 0, 0]);
    expect(b.map((x) => x.theme)).toEqual(['Religions', 'Wars']);
    expect(b[0]).toMatchObject({ correct: 0, total: 2, percent: 0 });
    expect(b[1]).toMatchObject({ correct: 2, total: 2, percent: 100 });
  });
  it('weakestFromBreakdown filters by threshold', () => {
    const b = breakdownByTheme(qs, [0, 1, 0, 0]);
    expect(weakestFromBreakdown(b).map((x) => x.theme)).toEqual(['Religions']);
  });
});

describe('helpers', () => {
  it('grades by percent band', () => {
    expect(gradeFor(95)).toBe('A');
    expect(gradeFor(80)).toBe('B');
    expect(gradeFor(59)).toBe('F');
  });
  it('formats durations', () => {
    expect(formatDuration(65_000)).toBe('1:05');
    expect(formatDuration(0)).toBe('0:00');
  });
});
