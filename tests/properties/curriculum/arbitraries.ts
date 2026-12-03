// Shared fast-check generators for the curriculum and storage property tests.
// Saved-result and progress generators are added next to their types (tasks 2.1 and 3.1),
// and the corrupt-input generator in task 4.4.
import fc from 'fast-check';
import type { Arbitrary } from 'fast-check';
import { STAGES } from '../../../src/curriculum/stages';
import type { Result } from '../../../src/engine';
import { keyStatArb } from '../coach/arbitraries';

/** A stage id from the course data. */
export const stageIdArb: Arbitrary<number> = fc.constantFrom(...STAGES.map((s) => s.id));

/**
 * A metric value that often sits exactly on, just above or just below `threshold`,
 * and otherwise anywhere in [min, max]. Never NaN or -0, so JSON round trips are exact.
 */
export function aroundArb(threshold: number, min: number, max: number): Arbitrary<number> {
  const inRange = (x: number) => Math.min(max, Math.max(min, x));
  return fc.oneof(
    fc.constant(threshold),
    fc.constant(inRange(threshold + 0.1)),
    fc.constant(inRange(threshold - 0.1)),
    fc.double({ min, max, noNaN: true }),
  );
}

/** An engine Result with wpm 0 to 150, accuracy 0 to 100 and whole durations and timeline counts. */
export const engineResultArb: Arbitrary<Result> = fc
  .record({
    durationMs: fc.nat({ max: 600_000 }),
    wpm: fc.double({ min: 0, max: 150, noNaN: true }),
    accuracy: fc.double({ min: 0, max: 100, noNaN: true }),
    totalKeystrokes: fc.nat({ max: 2000 }),
    keyStats: fc.uniqueArray(keyStatArb, { selector: (s) => s.char, maxLength: 12 }),
    errorTimeline: fc.array(fc.nat({ max: 50 }), { minLength: 1, maxLength: 12 }),
  })
  .map((r): Result => ({ ...r, errorCount: r.keyStats.reduce((n, s) => n + s.errors, 0) }));
