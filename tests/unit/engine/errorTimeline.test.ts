import { describe, expect, it } from 'vitest';
import { errorTimeline } from '../../../src/engine/errorTimeline';

describe('errorTimeline', () => {
  it('gives [0] for a zero-duration session', () => {
    expect(errorTimeline([null], 0)).toEqual([0]);
  });

  it('counts an error at time 0 in a zero-duration session', () => {
    expect(errorTimeline([0], 0)).toEqual([1]);
  });

  it('gives 1 bucket for 4999 ms', () => {
    expect(errorTimeline([null, null], 4999)).toEqual([0]);
  });

  it('gives 2 buckets for exactly 5000 ms', () => {
    expect(errorTimeline([null, null], 5000)).toEqual([0, 0]);
  });

  it('gives floor(duration / 5000) + 1 buckets for fractional durations', () => {
    expect(errorTimeline([], 14_999.9)).toHaveLength(3);
    expect(errorTimeline([], 15_000)).toHaveLength(4);
  });

  it('keeps empty trailing buckets', () => {
    expect(errorTimeline([100, null, null], 12_000)).toEqual([1, 0, 0]);
  });

  it('puts an error at exactly 5000 ms in bucket 1', () => {
    expect(errorTimeline([5000, null], 9000)).toEqual([0, 1]);
  });

  it('puts errors at 0 and 4999 ms in bucket 0', () => {
    expect(errorTimeline([0, 4999, null], 6000)).toEqual([2, 0]);
  });

  it('counts each error once and skips positions without one', () => {
    expect(errorTimeline([1000, null, 6000, 7000, null, 21_000], 21_000)).toEqual([1, 2, 0, 0, 1]);
  });

  it('places out-of-range error times in the nearest bucket so the sum still equals the error count', () => {
    const timeline = errorTimeline([-5, 99_999], 5000);
    expect(timeline).toEqual([1, 1]);
  });
});
