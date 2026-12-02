import { describe, expect, it } from 'vitest';
import * as C from '../../../src/coach/constants';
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
