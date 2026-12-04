import { createRng } from '../coach';
import type { Mode } from '../curriculum';
import type { Session } from '../engine';

/**
 * The mid-lesson scares (Nightmare mode), as pure logic. Lesson.tsx and useMidScare.ts do the
 * rest (scare-safety.md):
 * - Pop-ups: full scares at seeded random times. Every POP_CHECK_MS of active typing there is a
 *   small chance, raised by each wrong key in the last POP_ERROR_WINDOW_MS of active typing.
 * - Peek-ins: an image slides into a side margin at seeded times every 15 to 35 seconds of active
 *   typing, and sometimes on a new error. Atmosphere only: no pause, no cooldown.
 * Times called `activeMs` are the engine's active typing time; `now` and `lastScareAt` are
 * performance.now(), so the cooldown counts real time.
 */

/** A pop-up dismisses itself after this long. */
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

/** A number from a seed and a few integers, for one seeded roll in [0, 1). */
function roll(seed: number, ...parts: number[]): number {
  let s = Number.isFinite(seed) ? Math.floor(seed) | 0 : 0;
  for (const p of parts) s = (Math.imul(s ^ (Number.isFinite(p) ? Math.floor(p) | 0 : 0), 0x9e3779b1) + 0x6d2b79f5) | 0;
  return createRng(s)();
}

// ---- Pop-ups ----

/** One chance roll every this many ms of active typing. */
export const POP_CHECK_MS = 2000;
/** The chance per roll with no recent errors... */
export const POP_BASE_CHANCE = 0.06;
/** ...plus this much for each wrong key in the last POP_ERROR_WINDOW_MS of active typing... */
export const POP_ERROR_CHANCE = 0.04;
export const POP_ERROR_WINDOW_MS = 10_000;
/** ...never more than this. */
export const POP_MAX_CHANCE = 0.4;
/**
 * Every Nightmare lesson gets its first pop-up, even with no mistakes: at a seeded moment from
 * POP_FIRST_MIN_MS to POP_FIRST_MAX_MS of active typing (if the other rules allow it then; if not,
 * as soon as they do). Rolls can still bring it sooner.
 */
export const POP_FIRST_MIN_MS = 6000;
export const POP_FIRST_MAX_MS = 14_000;

/** The seeded moment of a lesson's guaranteed first pop-up, in active typing ms. */
export function popFirstAt(seed: number): number {
  return POP_FIRST_MIN_MS + Math.floor(roll(seed, 7) * (POP_FIRST_MAX_MS - POP_FIRST_MIN_MS + 1));
}

/** No pop-up before this much active typing. */
export const POP_GRACE_MS = 5000;
/** No pop-up within this long of the last scare of any kind (real time). */
export const POP_COOLDOWN_MS = 20_000;
/** Pop-ups per lesson, at most. */
export const POP_MAX = 3;
/**
 * No pop-up once fewer than this many characters are left to type, so the lesson ends quietly
 * and the end-of-case scare gets the last word.
 */
export const POP_QUIET_CHARS = 10;

export const POP_KINDS = ['hand', 'spiders', 'corpse', 'glass', 'crawler', 'mannequin'] as const;
export type MidScareKind = (typeof POP_KINDS)[number];

/** Wrong keys with an active time in the last POP_ERROR_WINDOW_MS before `activeMs`. */
export function recentErrors(errorTimes: readonly number[], activeMs: number): number {
  if (!Number.isFinite(activeMs)) return 0;
  return errorTimes.filter((t) => Number.isFinite(t) && t <= activeMs && t > activeMs - POP_ERROR_WINDOW_MS).length;
}

/** The chance per roll for a number of recent errors. Never lower for more errors. */
export function popChance(errors: number): number {
  const n = Number.isFinite(errors) ? Math.max(0, Math.floor(errors)) : 0;
  return Math.min(POP_MAX_CHANCE, POP_BASE_CHANCE + n * POP_ERROR_CHANCE);
}

/** True when a pop-up may start at `now`. Non-finite or backwards times never allow it. */
export function popCooldownOver(lastScareAt: number | null, now: number): boolean {
  if (lastScareAt === null) return Number.isFinite(now);
  return now - lastScareAt >= POP_COOLDOWN_MS;
}

/** The next pop-up's kind, from the seed, never the same as the last one. */
export function popKind(seed: number, index: number, last: MidScareKind | null): MidScareKind {
  const pool = POP_KINDS.filter((k) => k !== last);
  return pool[Math.floor(roll(seed, 1, index) * pool.length)] ?? pool[0]!;
}

export type PopState = {
  /** The last roll's number (activeMs / POP_CHECK_MS, rounded down). */
  readonly checks: number;
  /** Pop-ups so far this lesson. */
  readonly count: number;
  readonly last: MidScareKind | null;
};

export const POP_START: PopState = { checks: 0, count: 0, last: null };

export type PopInput = {
  readonly mode: Mode;
  readonly seed: number;
  readonly activeMs: number;
  /** Active times of the lesson's wrong keys. */
  readonly errorTimes: readonly number[];
  readonly now: number;
  readonly lastScareAt: number | null;
  /** Characters left to type in the passage. */
  readonly remaining: number;
};

/**
 * One step: when active typing has reached a new POP_CHECK_MS mark, roll once. A pop-up comes
 * when the seeded roll is under popChance(recent errors), in Nightmare mode only, after
 * POP_GRACE_MS of active typing, outside the cooldown, under POP_MAX and with at least
 * POP_QUIET_CHARS characters left to type. Between marks nothing
 * changes, so calling it often is safe.
 */
export function popStep(state: PopState, input: PopInput): { readonly state: PopState; readonly pop: MidScareKind | null } {
  if (!Number.isFinite(input.activeMs)) return { state, pop: null };
  const mark = Math.floor(input.activeMs / POP_CHECK_MS);
  if (mark <= state.checks) return { state, pop: null };
  const next: PopState = { ...state, checks: mark };
  const allowed =
    input.mode === 'nightmare' &&
    input.activeMs >= POP_GRACE_MS &&
    state.count < POP_MAX &&
    Number.isFinite(input.remaining) &&
    input.remaining >= POP_QUIET_CHARS &&
    popCooldownOver(input.lastScareAt, input.now);
  const firstDue = state.count === 0 && input.activeMs >= popFirstAt(input.seed);
  if (!allowed || (!firstDue && roll(input.seed, 0, mark) >= popChance(recentErrors(input.errorTimes, input.activeMs)))) {
    return { state: next, pop: null };
  }
  const pop = popKind(input.seed, state.count, state.last);
  return { state: { checks: mark, count: state.count + 1, last: pop }, pop };
}

// ---- Peek-ins ----

export const PEEK_MIN_MS = 15_000;
export const PEEK_MAX_MS = 35_000;
/** The chance that a new error brings a peek-in. */
export const PEEK_ERROR_CHANCE = 0.15;
/** Peek-ins are at least this far apart in active typing. */
export const PEEK_GAP_MS = 8000;
/** No peek-in in this much active typing after a pop-up ends. */
export const PEEK_AFTER_POP_MS = 3000;
/** Slide in, stay about a second, slide out. */
export const PEEK_IN_MS = 600;
export const PEEK_STAY_MS = 1000;
export const PEEK_SHOW_MS = PEEK_IN_MS + PEEK_STAY_MS + PEEK_IN_MS;

export const PEEK_KINDS = ['face', 'drawer'] as const;
export type PeekKind = (typeof PEEK_KINDS)[number];

export type Peek = {
  readonly kind: PeekKind;
  readonly side: 'left' | 'right';
  /** Down the screen, as a fraction of its height. */
  readonly y: number;
};

export type PeekState = {
  /** Active time of the next scheduled peek-in. */
  readonly nextAtMs: number;
  readonly lastAtMs: number | null;
  readonly count: number;
};

/** The seeded gap to the nth scheduled peek-in, PEEK_MIN_MS to PEEK_MAX_MS. */
export function peekGap(seed: number, index: number): number {
  return PEEK_MIN_MS + Math.floor(roll(seed, 2, index) * (PEEK_MAX_MS - PEEK_MIN_MS + 1));
}

export function peekStart(seed: number): PeekState {
  return { nextAtMs: peekGap(seed, 0), lastAtMs: null, count: 0 };
}

export type PeekInput = {
  readonly mode: Mode;
  readonly seed: number;
  readonly activeMs: number;
  /** The index of a wrong key that just happened (0 first), or null. */
  readonly newError: number | null;
  /** A pop-up is showing. */
  readonly popShowing: boolean;
  /** Active time when the last pop-up ended, or null. */
  readonly lastPopEndMs: number | null;
  /** The side margins have room for a peek-in (false on phones). */
  readonly hasRoom: boolean;
};

/**
 * One step. A peek-in comes when the scheduled time is reached, or on a new error with a seeded
 * PEEK_ERROR_CHANCE, in Nightmare mode only, at least PEEK_GAP_MS after the last, never during
 * a pop-up or within PEEK_AFTER_POP_MS after one, and only where there is room. A blocked
 * scheduled peek-in waits; a blocked error peek-in is skipped.
 */
export function peekStep(state: PeekState, input: PeekInput): { readonly state: PeekState; readonly peek: Peek | null } {
  const t = input.activeMs;
  if (input.mode !== 'nightmare' || !Number.isFinite(t)) return { state, peek: null };
  const due = t >= state.nextAtMs;
  const onError = input.newError !== null && roll(input.seed, 3, input.newError) < PEEK_ERROR_CHANCE;
  if (!due && !onError) return { state, peek: null };
  const blocked =
    input.popShowing ||
    !input.hasRoom ||
    (state.lastAtMs !== null && t - state.lastAtMs < PEEK_GAP_MS) ||
    (input.lastPopEndMs !== null && t - input.lastPopEndMs < PEEK_AFTER_POP_MS);
  if (blocked) return { state, peek: null };
  const n = state.count;
  const peek: Peek = {
    kind: PEEK_KINDS[Math.floor(roll(input.seed, 4, n) * PEEK_KINDS.length)] ?? 'face',
    side: roll(input.seed, 5, n) < 0.5 ? 'left' : 'right',
    y: 0.1 + roll(input.seed, 6, n) * 0.6,
  };
  return { state: { nextAtMs: t + peekGap(input.seed, n + 1), lastAtMs: t, count: n + 1 }, peek };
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
