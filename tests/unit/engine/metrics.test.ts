import { describe, expect, it } from 'vitest';
import { accuracy, attempted, round1, wpm } from '../../../src/engine/metrics';

describe('round1', () => {
  it.each([
    [66.666, 66.7],
    [66.64, 66.6],
    [100, 100],
    [0, 0],
    [12.35, 12.4],
  ])('rounds %d to %d', (x, expected) => {
    expect(round1(x)).toBe(expected);
  });
});

describe('attempted', () => {
  it('is the cursor when the position at the cursor has no error', () => {
    expect(attempted(0, [null, null, null])).toBe(0);
    expect(attempted(2, [5, null, null])).toBe(2);
  });

  it('adds 1 when the position at the cursor already has an error', () => {
    expect(attempted(0, [10, null])).toBe(1);
    expect(attempted(1, [null, 0])).toBe(2);
  });

  it('equals the target length when the cursor is at the end', () => {
    expect(attempted(3, [1, null, 2])).toBe(3);
  });
});

describe('accuracy', () => {
  it('is 0 when nothing is attempted', () => {
    expect(accuracy(0, 0)).toBe(0);
  });

  it('is 100 with no errors', () => {
    expect(accuracy(1, 0)).toBe(100);
    expect(accuracy(200, 0)).toBe(100);
  });

  it('is 0 when every attempted position is an error', () => {
    expect(accuracy(4, 4)).toBe(0);
  });

  it('rounds to one decimal place', () => {
    expect(accuracy(3, 1)).toBe(66.7);
    expect(accuracy(7, 1)).toBe(85.7);
    expect(accuracy(8, 1)).toBe(87.5);
  });
});

describe('wpm', () => {
  it('is correct characters / 5 / active minutes', () => {
    expect(wpm(50, 60_000)).toBe(10);
    expect(wpm(250, 60_000)).toBe(50);
    expect(wpm(100, 30_000)).toBe(40);
    expect(wpm(1, 12_000)).toBe(1);
  });

  it('is 0 when no characters are correct', () => {
    expect(wpm(0, 60_000)).toBe(0);
    expect(wpm(0, Number.MIN_VALUE)).toBe(0);
  });

  it.each([0, -1, -60_000, Number.NaN])('is 0 when active time is %d', (ms) => {
    expect(wpm(50, ms)).toBe(0);
  });

  it('stays finite for a duration far below a microsecond', () => {
    expect(Number.isFinite(wpm(200, Number.MIN_VALUE))).toBe(true);
    expect(wpm(200, Number.MIN_VALUE)).toBe(Number.MAX_VALUE);
  });
});
