import { describe, expect, it } from 'vitest';
import { mad, median } from '../../../src/coach/robustStats';

describe('median', () => {
  it('returns the middle value for an odd count', () => {
    expect(median([1, 2, 3])).toBe(2);
    expect(median([7])).toBe(7);
  });

  it('returns the mean of the two middle values for an even count', () => {
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });

  it('sorts unsorted input numerically without changing it', () => {
    const input = Object.freeze([10, 2, 33, 4, 100]);
    expect(median(input)).toBe(10);
    expect(input).toEqual([10, 2, 33, 4, 100]);
  });

  it('is null for an empty list', () => {
    expect(median([])).toBeNull();
  });
});

describe('mad', () => {
  it('gives a known value', () => {
    // median 2; deviations 1, 1, 0, 0, 2, 4, 7 → sorted 0, 0, 1, 1, 2, 4, 7 → median 1
    expect(mad([1, 1, 2, 2, 4, 6, 9])).toBe(1);
  });

  it('works for an even count and unsorted input', () => {
    // median 250; deviations 150, 50, 50, 150 → median 100
    expect(mad([400, 100, 300, 200])).toBe(100);
  });

  it('is 0 when every value is the same', () => {
    expect(mad([5, 5, 5])).toBe(0);
  });

  it('is null for an empty list', () => {
    expect(mad([])).toBeNull();
  });
});
