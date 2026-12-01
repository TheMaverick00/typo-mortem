import { describe, expect, it } from 'vitest';
import { MAX_ABS_TIMESTAMP_MS, readTimestamp } from '../../../src/engine/timestamp';

describe('readTimestamp', () => {
  it.each([NaN, Infinity, -Infinity])('returns null for %d', (t) => {
    expect(readTimestamp(t)).toBeNull();
  });

  it.each([0, 1, 1234, -500, 1e10, -1e10])('passes the in-range whole-millisecond value %d through', (t) => {
    expect(readTimestamp(t)).toBe(t);
  });

  it('allows an absolute value of exactly 1e10', () => {
    expect(MAX_ABS_TIMESTAMP_MS).toBe(1e10);
    expect(readTimestamp(1e10)).toBe(1e10);
    expect(readTimestamp(-1e10)).toBe(-1e10);
  });

  it.each([1e300, -1e300, 1e10 + 1, -(1e10 + 1), 1e10 + 0.4, 1e12, Number.MAX_VALUE, -Number.MAX_VALUE])(
    'returns null for %d, whose absolute value is greater than 1e10',
    (t) => {
      expect(readTimestamp(t)).toBeNull();
    },
  );

  it.each([
    [1234.4, 1234],
    [1234.5, 1235],
    [1234.6, 1235],
    [0.4, 0],
    [0.5, 1],
    [-1.5, -1], // halves round up, toward +Infinity
    [-1.6, -2],
    [99.99999999, 100],
  ])('rounds %d to %d', (t, expected) => {
    expect(readTimestamp(t)).toBe(expected);
  });

  it.each([-0.4, -0.5, -0])('returns 0, not -0, for %d', (t) => {
    expect(Object.is(readTimestamp(t), 0)).toBe(true);
  });
});
