import { createRng } from '../coach';
import type { Mode } from '../curriculum';
import type { Session } from '../engine';

/**
 * The mid-lesson scare (Nightmare mode): 3 wrong keystrokes trigger it (in total, not in a row:
 * correct keys in between do not reset the count), at most twice
 * per lesson, and never within 15 seconds of the last scare of either kind. Pure logic only;
 * Lesson.tsx and MidScare.tsx do the rest.
 */

/** Wrong keystrokes since the lesson began or the last scare, in any order, that trigger a scare. */
export const MID_SCARE_MISSES = 3;
/** Scares per lesson, at most. */
export const MID_SCARE_MAX = 2;
/** No mid-lesson scare within this long of the last scare of either kind. */
export const MID_SCARE_COOLDOWN_MS = 15_000;
/** It dismisses itself after this long. */
export const MID_SCARE_SHOW_MS = 1500;

export type Keystroke = 'correct' | 'wrong' | 'ignored';

/**
 * What the keystrokes between two sessions did: correct if the cursor moved on, wrong if a key
 * was counted but the cursor stayed, ignored otherwise (keys the engine skips, blur, focus).
 */
export function keystrokeOutcome(before: Session, after: Session): Keystroke {
  if (after.cursor > before.cursor) return 'correct';
  if (after.totalKeystrokes > before.totalKeystrokes) return 'wrong';
  return 'ignored';
}

export type MidScareState = {
  /** Wrong keystrokes since the lesson began or the last scare. Correct keys never reset it. */
  readonly misses: number;
  /** Scares so far this lesson. */
  readonly count: number;
};

export const MID_SCARE_START: MidScareState = { misses: 0, count: 0 };

export type MidScareInput = {
  readonly mode: Mode;
  readonly outcome: Keystroke;
  /** performance.now() of the keystroke. */
  readonly now: number;
  /** performance.now() when the last scare of either kind began, or null. */
  readonly lastScareAt: number | null;
};

/** True when a mid-lesson scare may start at `now`. Non-finite or backwards times never allow it. */
export function midScareCooldownOver(lastScareAt: number | null, now: number): boolean {
  if (lastScareAt === null) return Number.isFinite(now);
  return now - lastScareAt >= MID_SCARE_COOLDOWN_MS;
}

/**
 * One keystroke's step. A wrong key adds to the misses; correct and ignored keys change nothing.
 * The scare triggers at MID_SCARE_MISSES or more in Nightmare mode, outside the cooldown and under
 * MID_SCARE_MAX, and then the misses reset. Inside the cooldown the misses keep counting, so the
 * next wrong key after it triggers the scare.
 */
export function midScareStep(state: MidScareState, input: MidScareInput): { readonly state: MidScareState; readonly trigger: boolean } {
  if (input.outcome !== 'wrong') return { state, trigger: false };
  const misses = state.misses + 1;
  const trigger =
    input.mode === 'nightmare' &&
    misses >= MID_SCARE_MISSES &&
    state.count < MID_SCARE_MAX &&
    midScareCooldownOver(input.lastScareAt, input.now);
  return trigger ? { state: { misses: 0, count: state.count + 1 }, trigger } : { state: { ...state, misses }, trigger };
}

export type MidScareKind = 'hand' | 'spiders';

/**
 * Which scare the nth one of a lesson is (0 first). The first is picked from the lesson's seed;
 * the second is always the other one, so a lesson with two scares shows both.
 */
export function midScareKind(seed: number, index: number): MidScareKind {
  const first = createRng(Math.floor(Number.isFinite(seed) ? seed : 0) | 0)() < 0.5 ? 0 : 1;
  const i = Number.isFinite(index) ? Math.abs(Math.floor(index)) : 0;
  return (first + i) % 2 === 0 ? 'hand' : 'spiders';
}

// ---- Spider paths ----

export type Rect = { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number };
export type Point = readonly [x: number, y: number];
export type SpiderPath = {
  /** Centre points in screen pixels: the drawer, then where it skitters to. */
  readonly points: readonly Point[];
  /** Spider size in pixels. */
  readonly size: number;
  /** Start delay in ms. */
  readonly delayMs: number;
};

export const SPIDER_COUNT = 12;
export const SPIDER_WAYPOINTS = 3;
/** Extra clearance around the passage, in pixels, on top of the spider's half-size. */
export const SPIDER_CLEARANCE = 12;

/** True when the segment a-b touches the rectangle (Liang-Barsky clipping). */
export function segmentHitsRect(a: Point, b: Point, r: Rect): boolean {
  const [x0, y0] = a;
  const dx = b[0] - x0;
  const dy = b[1] - y0;
  let t0 = 0;
  let t1 = 1;
  const edges: [number, number][] = [
    [-dx, x0 - r.left],
    [dx, r.right - x0],
    [-dy, y0 - r.top],
    [dy, r.bottom - y0],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return false;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return true;
}

function inflate(r: Rect, by: number): Rect {
  return { left: r.left - by, top: r.top - by, right: r.right + by, bottom: r.bottom + by };
}

/**
 * Seeded paths for the spiders: each starts at the drawer in a bottom corner and skitters to
 * SPIDER_WAYPOINTS points on the screen, along the edges and across the keyboard. No point or
 * straight run between points ever comes within the spider's half-size plus SPIDER_CLEARANCE of
 * the passage. A spider that cannot find a clear run stays at its last clear point, and one
 * whose drawer is too close to the passage is left out.
 */
export function spiderPaths(seed: number, width: number, height: number, passage: Rect | null): SpiderPath[] {
  const rng = createRng(seed);
  const w = Number.isFinite(width) && width > 0 ? width : 0;
  const h = Number.isFinite(height) && height > 0 ? height : 0;
  const paths = Array.from({ length: SPIDER_COUNT }, (_, i): SpiderPath | null => {
    const size = Math.round(36 + rng() * 44);
    const half = size / 2;
    const keepOut = passage === null ? null : inflate(passage, half + SPIDER_CLEARANCE);
    const clear = (p: Point) => keepOut === null || !segmentHitsRect(p, p, keepOut);
    const runClear = (a: Point, b: Point) => keepOut === null || !segmentHitsRect(a, b, keepOut);
    const drawer: Point = [i % 2 === 0 ? w * 0.12 : w * 0.88, Math.max(0, h - half)];
    if (!clear(drawer)) return null; // the passage reaches the drawer: leave this spider out
    const points: Point[] = [drawer];
    for (let k = 0; k < SPIDER_WAYPOINTS; k++) {
      const from = points[points.length - 1]!;
      let next: Point = from;
      for (let tries = 0; tries < 24; tries++) {
        const candidate: Point = [half + rng() * Math.max(0, w - size), half + rng() * Math.max(0, h - size)];
        if (clear(candidate) && runClear(from, candidate)) {
          next = candidate;
          break;
        }
      }
      points.push(next);
    }
    return { points, size, delayMs: Math.round(rng() * 300) };
  });
  return paths.filter((p): p is SpiderPath => p !== null);
}
