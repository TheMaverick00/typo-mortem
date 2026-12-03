import type { Mode } from '../curriculum';
import { createRng } from '../coach';

/**
 * Eyes in the dark (Nightmare mode, during a lesson). As errors build up, pairs of eyes open in
 * the side margins outside the content column, blink slowly and stay. Pure layout maths only;
 * Eyes.tsx draws them.
 */

/** The first pair opens at this many errors... */
export const EYES_FIRST_ERROR = 2;
/** ...then one more pair every this many errors... */
export const EYES_EVERY = 2;
/** ...up to this many pairs. */
export const EYES_MAX = 6;
/** Each pair blinks once per this many seconds, at a random period in this range. */
export const BLINK_MIN_S = 10;
export const BLINK_MAX_S = 14;
/** A pair takes this long to open, then starts blinking. */
export const EYES_OPEN_S = 2.5;
/** Pairs sit in this vertical band of the screen (fractions of its height). */
export const EYES_TOP = 0.08;
export const EYES_BOTTOM = 0.88;

/**
 * How many pairs of eyes are open: none in Haunted mode or below EYES_FIRST_ERROR errors, then
 * one more every EYES_EVERY errors, capped at EYES_MAX. Unsafe counts give 0.
 */
export function eyeCount(mode: Mode, errorCount: number): number {
  if (mode !== 'nightmare' || !Number.isFinite(errorCount) || errorCount < EYES_FIRST_ERROR) return 0;
  return Math.min(EYES_MAX, 1 + Math.floor((Math.floor(errorCount) - EYES_FIRST_ERROR) / EYES_EVERY));
}

export type EyePair = {
  /** Which side margin the pair sits in. */
  readonly side: 'left' | 'right';
  /** Across the margin, 0 (outer edge) to 1 (next to the content column, never into it). */
  readonly x: number;
  /** Down the screen, as a fraction of its height, within EYES_TOP..EYES_BOTTOM. */
  readonly y: number;
  /** Size, as a share of the largest pair, 0.6 to 1. */
  readonly scale: number;
  /** Seconds per slow blink, BLINK_MIN_S to BLINK_MAX_S. */
  readonly blinkS: number;
  /** Seconds into its cycle the first blink starts, so pairs never blink together. */
  readonly blinkOffsetS: number;
};

/**
 * Where every pair will open, in opening order, for one case (session). Pairs alternate sides
 * (left first) and each side's pairs sit in their own vertical bands, so they never overlap.
 * The same seed always gives the same layout.
 */
export function eyeLayout(seed: number): EyePair[] {
  const rng = createRng(seed);
  const perSide = Math.ceil(EYES_MAX / 2);
  const span = EYES_BOTTOM - EYES_TOP;
  // Shuffle each side's bands, so the first pair is not always at the top.
  const bands = (): number[] => {
    const order = Array.from({ length: perSide }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    return order;
  };
  const left = bands();
  const right = bands();
  return Array.from({ length: EYES_MAX }, (_, i): EyePair => {
    const side = i % 2 === 0 ? 'left' : 'right';
    const band = (side === 'left' ? left : right)[Math.floor(i / 2)]!;
    const blinkS = BLINK_MIN_S + rng() * (BLINK_MAX_S - BLINK_MIN_S);
    return {
      side,
      x: rng(),
      y: EYES_TOP + ((band + 0.15 + rng() * 0.7) / perSide) * span,
      scale: 0.6 + rng() * 0.4,
      blinkS,
      blinkOffsetS: rng() * blinkS,
    };
  });
}