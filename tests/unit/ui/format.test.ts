import { describe, expect, it } from 'vitest';
import { formatAccuracy, formatDuration, formatWpm } from '../../../src/ui/format';

describe('formatDuration', () => {
  it.each([
    [0, '0:00.0'],
    [1234, '0:01.2'],
    [59_950, '1:00.0'],
    [61_000, '1:01.0'],
    [600_000, '10:00.0'],
  ])('formats %d ms as %s', (ms, text) => {
    expect(formatDuration(ms)).toBe(text);
  });

  it('shows 0:00.0 for negative or non-finite input', () => {
    expect(formatDuration(-5)).toBe('0:00.0');
    expect(formatDuration(Number.NaN)).toBe('0:00.0');
    expect(formatDuration(Infinity)).toBe('0:00.0');
  });
});

describe('formatWpm', () => {
  it('rounds to a whole number', () => {
    expect(formatWpm(42.6)).toBe('43');
    expect(formatWpm(0)).toBe('0');
  });

  it('shows 0 for non-finite input', () => {
    expect(formatWpm(Number.NaN)).toBe('0');
  });
});

describe('formatAccuracy', () => {
  it('shows one decimal place and a percent sign', () => {
    expect(formatAccuracy(100)).toBe('100.0%');
    expect(formatAccuracy(87.5)).toBe('87.5%');
  });

  it('shows 0.0% for non-finite input', () => {
    expect(formatAccuracy(Number.NaN)).toBe('0.0%');
  });
});
