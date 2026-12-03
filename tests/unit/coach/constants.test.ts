import { describe, expect, it } from 'vitest';
import * as C from '../../../src/coach/constants';
import { errorTimeline } from '../../../src/engine/errorTimeline';
import { MAX_TARGET_LENGTH } from '../../../src/engine/validateTarget';

describe('coach constants', () => {
  it('match the formulas in the requirements', () => {
    expect(C.ERROR_PRIOR_ERRORS).toBe(1);
    expect(C.ERROR_PRIOR_ATTEMPTS).toBe(4);
    expect(C.ERROR_WEIGHT).toBe(0.65);
    expect(C.SLOW_WEIGHT).toBe(0.35);
    expect(C.SLOW_SCALE).toBe(2);
    expect(C.MAD_FLOOR_MS).toBe(1);
    expect(C.MAX_USABLE_LATENCY_MS).toBe(2000);
    expect(C.TARGET_COUNT).toBe(3);
    expect(C.TARGET_MIN_OCCURRENCES).toBe(3);
    expect(C.MIN_WORD_POOL).toBe(20);
  });

  it('weights sum to 1, so weakness stays within [0, 1]', () => {
    expect(C.ERROR_WEIGHT + C.SLOW_WEIGHT).toBe(1);
  });

  it('match the autopsy values in the design', () => {
    expect(C.SLICE_MS).toBe(5000);
    expect(C.PROGNOSIS_WINDOW).toBe(5);
    expect(C.PROGNOSIS_MIN_RESULTS).toBe(3);
    expect(C.PROGNOSIS_WPM_STEP).toBe(1);
    expect(C.PROGNOSIS_ACCURACY_STEP).toBe(2);
    expect(C.PRESCRIPTION_LENGTH).toBe(120);
  });

  it('uses the same slice width as the engine error timeline', () => {
    expect(errorTimeline([], 2 * C.SLICE_MS - 1)).toHaveLength(2);
    expect(errorTimeline([], 2 * C.SLICE_MS)).toHaveLength(3);
  });

  it('makes prescriptions long enough for 3 occurrences of every target', () => {
    expect(C.PRESCRIPTION_LENGTH).toBeGreaterThanOrEqual(27 * C.TARGET_COUNT);
    expect(C.PRESCRIPTION_LENGTH).toBeLessThanOrEqual(C.MAX_DRILL_LENGTH);
  });

  it('caps drills at the engine target limit', () => {
    expect(C.MAX_DRILL_LENGTH).toBe(MAX_TARGET_LENGTH);
  });

  it('keeps pseudo-word lengths within the coverage token limit', () => {
    expect(C.PSEUDO_WORD_MIN).toBeGreaterThanOrEqual(1);
    expect(C.PSEUDO_WORD_MAX).toBeGreaterThanOrEqual(C.PSEUDO_WORD_MIN);
    expect(C.PSEUDO_WORD_MAX).toBeLessThanOrEqual(C.COVERAGE_WORD_MAX);
    expect(C.REAL_WORD_SHARE).toBeGreaterThanOrEqual(0);
    expect(C.REAL_WORD_SHARE).toBeLessThanOrEqual(1);
  });
});
