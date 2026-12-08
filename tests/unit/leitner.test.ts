import { describe, expect, it } from 'vitest';
import { BOX_INTERVAL_DAYS, DAY_MS, boxCounts, buildQueue, isDue, requeueIndex, review, type LeitnerStates } from '../../src/lib/leitner';
import { seededRng } from '../../src/lib/random';

const NOW = 1_700_000_000_000;

describe('review', () => {
  it('moves a new card from box 1 to box 2 when known', () => {
    const s = review(undefined, true, NOW);
    expect(s.box).toBe(2);
    expect(s.due).toBe(NOW + BOX_INTERVAL_DAYS[2] * DAY_MS);
    expect(s.reviews).toBe(1);
  });
  it('caps at box 5', () => {
    let s = review(undefined, true, NOW);
    for (let i = 0; i < 10; i++) s = review(s, true, NOW);
    expect(s.box).toBe(5);
    expect(s.due).toBe(NOW + 14 * DAY_MS);
  });
  it('sends a missed card back to box 1, due immediately', () => {
    const s = review({ box: 4, due: NOW, reviews: 3 }, false, NOW);
    expect(s.box).toBe(1);
    expect(s.due).toBe(NOW);
    expect(isDue(s, NOW)).toBe(true);
  });
  it('higher boxes wait longer', () => {
    const intervals = [1, 2, 3, 4, 5].map((b) => BOX_INTERVAL_DAYS[b]);
    expect([...intervals].sort((a, b) => a - b)).toEqual(intervals);
  });
});

describe('buildQueue', () => {
  const cards = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  it('puts due cards first (lowest box first), then new cards, and skips not-yet-due cards', () => {
    const states: LeitnerStates = {
      a: { box: 3, due: NOW - 1, reviews: 2 },
      b: { box: 1, due: NOW - 1, reviews: 1 },
      c: { box: 5, due: NOW + DAY_MS, reviews: 5 },
    };
    expect(buildQueue(cards, states, NOW).map((c) => c.id)).toEqual(['b', 'a', 'd']);
  });
  it('offers every card when nothing is due (study ahead)', () => {
    const states: LeitnerStates = Object.fromEntries(cards.map((c, i) => [c.id, { box: 5 - i, due: NOW + DAY_MS, reviews: 1 }]));
    expect(buildQueue(cards, states, NOW).map((c) => c.id)).toEqual(['d', 'c', 'b', 'a']);
  });
  it('shuffles deterministically with a seeded rng', () => {
    const a = buildQueue(cards, {}, NOW, { shuffle: true, rng: seededRng(1) }).map((c) => c.id);
    const b = buildQueue(cards, {}, NOW, { shuffle: true, rng: seededRng(1) }).map((c) => c.id);
    expect(a).toEqual(b);
    expect([...a].sort()).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('session helpers', () => {
  it('requeues a missed card a few cards later, never past the end', () => {
    expect(requeueIndex(0, 10)).toBe(4);
    expect(requeueIndex(8, 10)).toBe(10);
  });
  it('counts cards per box with index 0 = new', () => {
    expect(boxCounts(['a', 'b', 'c'], { a: { box: 2, due: 0, reviews: 1 } })).toEqual([2, 0, 1, 0, 0, 0]);
  });
});
