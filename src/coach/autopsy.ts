// The autopsy report (summary) calculations. Pure: no React, no DOM, no clock reads, no Math.random.
import type { Result } from '../engine';
import {
  PRESCRIPTION_LENGTH,
  PROGNOSIS_ACCURACY_STEP,
  PROGNOSIS_MIN_RESULTS,
  PROGNOSIS_WINDOW,
  PROGNOSIS_WPM_STEP,
  SLICE_MS,
} from './constants';
import { generateDrill } from './drill';
import { EMPTY_HISTORY, meanLatency, mergeResult, type KeyHistory } from './keyHistory';
import { median } from './robustStats';
import { pickTargets } from './targets';
import { weaknessScores, type WeaknessScores } from './weakness';

const SPACE = ' ';

/** Time of death (worst 5 seconds): the slice of the error timeline with the most errors. */
export type TimeOfDeath = {
  /** 0 to errorTimeline.length − 1. */
  readonly index: number;
  readonly startMs: number;
  readonly endMs: number;
  /** Above 0. */
  readonly errors: number;
};

/**
 * Cause of death (weakest key) of one case (session), with what made it weak: its misses, and
 * its speed against the case's typical key, since the weakness score counts both.
 */
export type CauseOfDeath = {
  readonly char: string;
  readonly errors: number;
  readonly attempts: number;
  /** This key's mean latency in the case, or null when it has no usable latency. */
  readonly meanLatencyMs: number | null;
  /** Median of the usable mean latencies of the case's keys, or null when there are none. */
  readonly typicalLatencyMs: number | null;
};

/** Any value with these fields, such as a curriculum SavedResult. The coach does not import the curriculum. */
export type TrendPoint = { readonly kind: 'lesson' | 'drill'; readonly wpm: number; readonly accuracy: number };

export type Trend = 'improving' | 'steady' | 'slipping' | 'mixed';

/** Prognosis (trend) over the latest lesson results. */
export type Prognosis =
  | { readonly status: 'not-enough-data'; readonly have: number; readonly need: number }
  | {
      readonly status: 'ready';
      /** Lesson results in the window: PROGNOSIS_MIN_RESULTS to PROGNOSIS_WINDOW. */
      readonly cases: number;
      readonly wpmChange: number;
      readonly accuracyChange: number;
      readonly trend: Trend;
    };

/** Prescription (next drill), with the seed and targets it was built from. */
export type Prescription =
  | { readonly ok: true; readonly seed: number; readonly targetKeys: readonly string[]; readonly text: string }
  | { readonly ok: false; readonly error: 'no-allowed-keys' | 'invalid-length' };

/** Vital signs (case stats). */
export type Vitals = {
  readonly wpm: number;
  readonly accuracy: number;
  readonly errorCount: number;
  readonly durationMs: number;
};

export type AutopsyInput = {
  /** This case. */
  readonly result: Result;
  /** Long-term key history, after this case. */
  readonly history: KeyHistory;
  /** Saved results, oldest first, after this case. Drills are dropped by the prognosis. */
  readonly recent: readonly TrendPoint[];
  /** Allowed keys of the case's stage. */
  readonly allowedKeys: readonly string[];
  /** Seed for the prescription (next drill). */
  readonly seed: number;
};

export type AutopsyReport = {
  readonly timeOfDeath: TimeOfDeath | null;
  /** Null only for a result with no key stats. */
  readonly causeOfDeath: CauseOfDeath | null;
  readonly vitals: Vitals;
  readonly prognosis: Prognosis;
  readonly prescription: Prescription;
  /** weaknessScores(history). */
  readonly heatmap: WeaknessScores;
  /** Up to 3 scored keys, weakest first, never space. */
  readonly weakestKeys: readonly string[];
};

/**
 * The slice with the most errors, the earliest on a tie. Counts that are not finite and
 * positive count as 0. Null when no slice has an error. The range ends at durationMs when the
 * case ended inside the slice.
 */
export function timeOfDeath(errorTimeline: readonly number[], durationMs: number): TimeOfDeath | null {
  let index = -1;
  let errors = 0;
  for (let i = 0; i < errorTimeline.length; i++) {
    const raw = errorTimeline[i];
    const n = raw !== undefined && Number.isFinite(raw) && raw > 0 ? raw : 0;
    if (n > errors) {
      index = i;
      errors = n;
    }
  }
  if (index < 0) return null;
  const startMs = index * SLICE_MS;
  const sliceEnd = startMs + SLICE_MS;
  const endMs = Number.isFinite(durationMs) && durationMs > startMs ? Math.min(sliceEnd, durationMs) : sliceEnd;
  return { index, startMs, endMs, errors };
}

/**
 * The case's weakest key: the coach's weakness formula on this case's key stats alone, with the
 * same tie-breaks as the prescription. Space only when it is the only key. Null for no key stats.
 */
export function causeOfDeath(result: Result): CauseOfDeath | null {
  const history = mergeResult(EMPTY_HISTORY, result);
  const chars = result.keyStats.map((s) => s.char);
  const char = pickTargets(weaknessScores(history), history, chars)[0] ?? (chars.includes(SPACE) ? SPACE : undefined);
  const stat = result.keyStats.find((s) => s.char === char);
  if (stat === undefined) return null;
  // mergeResult already dropped unusable means, so these are the latencies the weakness score used.
  const means = Object.values(history).flatMap((r) => {
    const m = meanLatency(r);
    return m === null ? [] : [m];
  });
  const own = Object.hasOwn(history, stat.char) ? meanLatency(history[stat.char]!) : null;
  return {
    char: stat.char,
    errors: stat.errors,
    attempts: stat.attempts,
    meanLatencyMs: own,
    typicalLatencyMs: median(means),
  };
}

/** Least-squares slope × (n − 1): the fitted change across the values. Non-finite gives 0. */
function fittedChange(ys: readonly number[]): number {
  const n = ys.length;
  if (n < 2) return 0;
  const xMean = (n - 1) / 2;
  const yMean = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  ys.forEach((y, x) => {
    num += (x - xMean) * (y - yMean);
    den += (x - xMean) * (x - xMean);
  });
  const change = (num / den) * (n - 1);
  // Adding 0 turns -0 into 0.
  return Number.isFinite(change) ? change + 0 : 0;
}

/**
 * Prognosis (trend) over the last PROGNOSIS_WINDOW usable lesson results. Drills and results with
 * a non-finite WPM or accuracy are skipped. Needs PROGNOSIS_MIN_RESULTS usable lesson results.
 */
export function prognosis(recent: readonly TrendPoint[]): Prognosis {
  const usable = recent.filter((p) => p.kind === 'lesson' && Number.isFinite(p.wpm) && Number.isFinite(p.accuracy));
  if (usable.length < PROGNOSIS_MIN_RESULTS) {
    return { status: 'not-enough-data', have: usable.length, need: PROGNOSIS_MIN_RESULTS - usable.length };
  }
  const latest = usable.slice(-PROGNOSIS_WINDOW);
  const wpmChange = fittedChange(latest.map((p) => p.wpm));
  const accuracyChange = fittedChange(latest.map((p) => p.accuracy));
  const up = wpmChange >= PROGNOSIS_WPM_STEP || accuracyChange >= PROGNOSIS_ACCURACY_STEP;
  const down = wpmChange <= -PROGNOSIS_WPM_STEP || accuracyChange <= -PROGNOSIS_ACCURACY_STEP;
  const trend: Trend = up && down ? 'mixed' : up ? 'improving' : down ? 'slipping' : 'steady';
  return { status: 'ready', cases: latest.length, wpmChange, accuracyChange, trend };
}

function weakestFromScores(scores: WeaknessScores, history: KeyHistory): string[] {
  return pickTargets(scores, history, Object.keys(scores));
}

/** Up to 3 scored keys, weakest first. Never space, never an unattempted key. */
export function weakestKeys(history: KeyHistory): string[] {
  return weakestFromScores(weaknessScores(history), history);
}

function prescribeWith(
  scores: WeaknessScores,
  history: KeyHistory,
  allowedKeys: readonly string[],
  seed: number,
): Prescription {
  const targetKeys = pickTargets(scores, history, allowedKeys);
  const drill = generateDrill({ seed, allowedKeys, targetKeys, length: PRESCRIPTION_LENGTH });
  return drill.ok ? { ok: true, seed, targetKeys, text: drill.text } : drill;
}

/**
 * Prescription (next drill): the 3 weakest allowed keys from pickTargets, drilled with
 * generateDrill at PRESCRIPTION_LENGTH. Coach errors pass through unchanged.
 */
export function prescribe(history: KeyHistory, allowedKeys: readonly string[], seed: number): Prescription {
  return prescribeWith(weaknessScores(history), history, allowedKeys, seed);
}

/** The whole autopsy report (summary) for one case. The same input always gives the same report. */
export function buildAutopsy(input: AutopsyInput): AutopsyReport {
  const { result, history, recent, allowedKeys, seed } = input;
  const heatmap = weaknessScores(history);
  return {
    timeOfDeath: timeOfDeath(result.errorTimeline, result.durationMs),
    causeOfDeath: causeOfDeath(result),
    vitals: {
      wpm: result.wpm,
      accuracy: result.accuracy,
      errorCount: result.errorCount,
      durationMs: result.durationMs,
    },
    prognosis: prognosis(recent),
    prescription: prescribeWith(heatmap, history, allowedKeys, seed),
    heatmap,
    weakestKeys: weakestFromScores(heatmap, history),
  };
}
