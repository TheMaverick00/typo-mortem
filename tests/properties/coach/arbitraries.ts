// Shared fast-check generators for the coach property tests.
import fc from 'fast-check';
import type { Arbitrary } from 'fast-check';
import { EMPTY_HISTORY, mergeResult, type KeyHistory } from '../../../src/coach/keyHistory';
import type { KeyStat, Result } from '../../../src/engine';

const printableChar: Arbitrary<string> = fc
  .integer({ min: 0x20, max: 0x7e })
  .map((code) => String.fromCharCode(code));

/** A mean latency: mostly usable (0 to 2000 ms), sometimes null or above the 2000 ms cut. */
export const meanLatencyArb: Arbitrary<number | null> = fc.oneof(
  { weight: 5, arbitrary: fc.double({ min: 0, max: 2000, noNaN: true }) },
  { weight: 2, arbitrary: fc.constant(null) },
  { weight: 1, arbitrary: fc.double({ min: 2000, max: 60_000, noNaN: true, minExcluded: true }) },
);

/** One engine KeyStat: attempts 1 to 50, errors 0 to attempts. */
export const keyStatArb: Arbitrary<KeyStat> = fc
  .tuple(printableChar, fc.integer({ min: 1, max: 50 }), meanLatencyArb)
  .chain(([char, attempts, meanLatencyMs]) =>
    fc.integer({ min: 0, max: attempts }).map((errors): KeyStat => ({ char, attempts, errors, meanLatencyMs })),
  );

/** Key stats with distinct chars, wrapped in a Result. Fields the coach does not read are fixed. */
export const resultArb: Arbitrary<Result> = fc
  .uniqueArray(keyStatArb, { selector: (s) => s.char, maxLength: 20 })
  .map(
    (keyStats): Result => ({
      durationMs: 1000,
      wpm: 0,
      accuracy: 0,
      totalKeystrokes: 0,
      errorCount: keyStats.reduce((n, s) => n + s.errors, 0),
      keyStats,
      errorTimeline: [0],
    }),
  );

/** 0 to 5 results, to fold into a key history. */
export const resultListArb: Arbitrary<Result[]> = fc.array(resultArb, { maxLength: 5 });

/** Merges results in order into an empty history. */
export function historyOf(results: readonly Result[]): KeyHistory {
  return results.reduce(mergeResult, EMPTY_HISTORY);
}

/** A key history built by merging 0 to 5 generated results. */
export const historyArb: Arbitrary<KeyHistory> = resultListArb.map(historyOf);

const HOME_ROW = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';', ' '];
const LETTERS = [...'abcdefghijklmnopqrstuvwxyz'];

/** Allowed keys: the home row, a letter set large enough for word mode, or any printable characters. */
export const allowedKeysArb: Arbitrary<string[]> = fc.oneof(
  fc.constant(HOME_ROW),
  fc.shuffledSubarray(LETTERS, { minLength: 10 }).map((ks) => [...ks, ' ']),
  fc.uniqueArray(printableChar, { minLength: 1, maxLength: 12 }),
);

export type DrillRequestShape = {
  readonly seed: number;
  readonly allowedKeys: readonly string[];
  readonly targetKeys: readonly string[];
  readonly length: number;
};

/** A drill request: any integer seed, 0 to 3 targets drawn from the allowed keys, length 1 to 1200. */
export const drillRequestArb: Arbitrary<DrillRequestShape> = allowedKeysArb.chain((allowedKeys) =>
  fc.record({
    seed: fc.integer(),
    allowedKeys: fc.constant(allowedKeys),
    targetKeys: fc.shuffledSubarray(allowedKeys, { maxLength: Math.min(3, allowedKeys.length) }),
    length: fc.integer({ min: 1, max: 1200 }),
  }),
);
