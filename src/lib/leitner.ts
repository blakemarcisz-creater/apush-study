import type { Rng } from './random';
import { shuffle } from './random';

/** Leitner boxes 1–5. Box 1 is reviewed every session; higher boxes wait longer. */
export const BOX_INTERVAL_DAYS: Record<number, number> = { 1: 0, 2: 1, 3: 3, 4: 7, 5: 14 };
export const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_BOX = 5;

export interface CardState {
  box: number;
  due: number; // epoch ms
  reviews: number;
}

export type LeitnerStates = Record<string, CardState>;

/** Applies one review. Known → move up a box; not known → back to box 1. */
export function review(prev: CardState | undefined, known: boolean, now: number): CardState {
  const current = prev?.box ?? 1;
  const box = known ? Math.min(MAX_BOX, current + 1) : 1;
  return { box, due: now + BOX_INTERVAL_DAYS[box] * DAY_MS, reviews: (prev?.reviews ?? 0) + 1 };
}

export function isDue(state: CardState | undefined, now: number): boolean {
  return !state || state.due <= now;
}

/**
 * Orders cards for a session: due cards first (lowest box, then earliest due), then
 * never-seen cards. If nothing is due, every card is offered ("study ahead"), lowest box first.
 */
export function buildQueue<T extends { id: string }>(
  cards: T[],
  states: LeitnerStates,
  now: number,
  opts: { shuffle?: boolean; rng?: Rng } = {},
): T[] {
  const rng = opts.rng ?? Math.random;
  const seen = cards.filter((c) => states[c.id]);
  const fresh = cards.filter((c) => !states[c.id]);
  const due = seen.filter((c) => isDue(states[c.id], now));
  const byBox = (a: T, b: T) => states[a.id].box - states[b.id].box || states[a.id].due - states[b.id].due;
  const order = (list: T[], sorter?: (a: T, b: T) => number) =>
    opts.shuffle ? shuffle(list, rng) : sorter ? [...list].sort(sorter) : list;
  const queue = [...order(due, byBox), ...order(fresh)];
  if (queue.length > 0) return queue;
  return order(seen, byBox);
}

/** Where a missed card goes back into the session queue so it comes back soon (a few cards later). */
export function requeueIndex(currentIndex: number, queueLength: number, gap = 3): number {
  return Math.min(currentIndex + 1 + gap, queueLength);
}

export function boxCounts(cardIds: string[], states: LeitnerStates): number[] {
  const counts = [0, 0, 0, 0, 0, 0]; // index 0 = new
  cardIds.forEach((id) => counts[states[id]?.box ?? 0]++);
  return counts;
}
