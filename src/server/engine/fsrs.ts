/**
 * FSRS (Free Spaced Repetition Scheduler) — v4.5 formulas with the published default
 * parameters. Pure functions, no I/O: easy to test and to swap for per-user optimised
 * weights later.
 *
 *   R(t, S)  = (1 + FACTOR · t / S) ^ DECAY            retrievability after t days
 *   I(r, S)  = S / FACTOR · (r^(1/DECAY) − 1)          interval giving target retention r
 *
 * Ratings: 1 Again · 2 Hard · 3 Good · 4 Easy.
 */

export type Rating = 1 | 2 | 3 | 4;
export type CardState = "new" | "learning" | "review" | "relearning";

export interface CardMemory {
  state: CardState;
  stability: number;
  difficulty: number;
  due: Date;
  lastReview: Date | null;
  reps: number;
  lapses: number;
}

export const DEFAULT_WEIGHTS = [
  0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246,
  1.587, 0.2272, 2.8755,
] as const;

const DECAY = -0.5;
const FACTOR = 19 / 81; // so that R(S, S) = 0.9
const DAY_MS = 86_400_000;

export interface FsrsOptions {
  requestRetention: number; // desired probability of recall at review time
  maximumInterval: number; // days
  weights: readonly number[];
}

export const DEFAULT_OPTIONS: FsrsOptions = {
  requestRetention: 0.9,
  maximumInterval: 365,
  weights: DEFAULT_WEIGHTS,
};

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

export function retrievability(elapsedDays: number, stability: number): number {
  if (stability <= 0) return 0;
  return Math.pow(1 + (FACTOR * elapsedDays) / stability, DECAY);
}

export function nextInterval(stability: number, opts: FsrsOptions = DEFAULT_OPTIONS): number {
  const raw = (stability / FACTOR) * (Math.pow(opts.requestRetention, 1 / DECAY) - 1);
  return clamp(Math.round(raw), 1, opts.maximumInterval);
}

const initStability = (g: Rating, w: readonly number[]) => Math.max(w[g - 1]!, 0.1);
const initDifficulty = (g: Rating, w: readonly number[]) => clamp(w[4]! - (g - 3) * w[5]!, 1, 10);

function nextDifficulty(d: number, g: Rating, w: readonly number[]): number {
  const delta = d - w[6]! * (g - 3);
  // mean reversion towards the initial difficulty of a "Good" answer
  return clamp(w[7]! * initDifficulty(3, w) + (1 - w[7]!) * delta, 1, 10);
}

function recallStability(d: number, s: number, r: number, g: Rating, w: readonly number[]): number {
  const hardPenalty = g === 2 ? w[15]! : 1;
  const easyBonus = g === 4 ? w[16]! : 1;
  return s * (1 + Math.exp(w[8]!) * (11 - d) * Math.pow(s, -w[9]!) * (Math.exp((1 - r) * w[10]!) - 1) * hardPenalty * easyBonus);
}

function forgetStability(d: number, s: number, r: number, w: readonly number[]): number {
  return Math.min(s, w[11]! * Math.pow(d, -w[12]!) * (Math.pow(s + 1, w[13]!) - 1) * Math.exp((1 - r) * w[14]!));
}

export function newCard(now: Date): CardMemory {
  return { state: "new", stability: 0, difficulty: 0, due: now, lastReview: null, reps: 0, lapses: 0 };
}

export interface ReviewOutcome {
  card: CardMemory;
  scheduledDays: number;
  elapsedDays: number;
}

/**
 * Applies one review. Short-term behaviour: a failed card (Again) comes back after
 * 10 minutes in the same session; a first "Hard" after 5 minutes. Everything else is
 * scheduled in days by the FSRS memory model.
 */
export function review(card: CardMemory, rating: Rating, now: Date, opts: FsrsOptions = DEFAULT_OPTIONS): ReviewOutcome {
  const w = opts.weights;
  const elapsedDays = card.lastReview ? Math.max(0, (now.getTime() - card.lastReview.getTime()) / DAY_MS) : 0;
  let { stability, difficulty, lapses, state } = card;

  if (card.state === "new") {
    stability = initStability(rating, w);
    difficulty = initDifficulty(rating, w);
  } else {
    const r = retrievability(elapsedDays, card.stability);
    difficulty = nextDifficulty(card.difficulty, rating, w);
    stability = rating === 1 ? forgetStability(card.difficulty, card.stability, r, w) : recallStability(card.difficulty, card.stability, r, rating, w);
  }

  let dueMs: number;
  let scheduledDays: number;
  if (rating === 1) {
    if (card.state === "review") lapses += 1;
    state = card.state === "new" || card.state === "learning" ? "learning" : "relearning";
    dueMs = now.getTime() + 10 * 60_000;
    scheduledDays = 0;
  } else if (rating === 2 && card.state === "new") {
    state = "learning";
    dueMs = now.getTime() + 5 * 60_000;
    scheduledDays = 0;
  } else {
    state = "review";
    scheduledDays = nextInterval(stability, opts);
    dueMs = now.getTime() + scheduledDays * DAY_MS;
  }

  return {
    card: { state, stability, difficulty, due: new Date(dueMs), lastReview: now, reps: card.reps + 1, lapses },
    scheduledDays,
    elapsedDays,
  };
}

/**
 * Maps an auto-graded production answer to an FSRS rating, using correctness and
 * response latency as a proxy for retrieval effort.
 */
export function ratingFromPerformance(verdict: "correct" | "almost" | "incorrect", responseMs: number, length: number): Rating {
  if (verdict === "incorrect") return 1;
  if (verdict === "almost") return 2;
  const expectedMs = 2500 + length * 250;
  if (responseMs < expectedMs * 0.6) return 4;
  if (responseMs > expectedMs * 2.5) return 2;
  return 3;
}
