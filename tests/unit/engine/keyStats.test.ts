import { describe, expect, it } from 'vitest';
import { keyStats } from '../../../src/engine/keyStats';

describe('keyStats', () => {
  it('lists each distinct character once, in order of first appearance', () => {
    const stats = keyStats('abca', [null, null, null, null], [null, 100, 100, 100]);
    expect(stats.map((s) => s.char)).toEqual(['a', 'b', 'c']);
  });

  it('counts attempts as the target positions holding the character', () => {
    const stats = keyStats('aab a', [null, null, null, null, null], [null, 1, 1, 1, 1]);
    expect(stats).toEqual([
      { char: 'a', attempts: 3, errors: 0, meanLatencyMs: 1 },
      { char: 'b', attempts: 1, errors: 0, meanLatencyMs: 1 },
      { char: ' ', attempts: 1, errors: 0, meanLatencyMs: 1 },
    ]);
  });

  it('gives null mean latency to a character that only appears at position 0', () => {
    const stats = keyStats('xyz', [null, null, null], [null, 120, 80]);
    expect(stats[0]).toEqual({ char: 'x', attempts: 1, errors: 0, meanLatencyMs: null });
  });

  it('averages only the samples a character has, skipping position 0', () => {
    const stats = keyStats('aba', [null, null, null], [null, 300, 500]);
    expect(stats.find((s) => s.char === 'a')?.meanLatencyMs).toBe(500);
  });

  it('counts errors per character as missed positions', () => {
    const stats = keyStats('abab', [10, null, 20, 30], [null, 100, 200, 300]);
    expect(stats).toEqual([
      { char: 'a', attempts: 2, errors: 2, meanLatencyMs: 200 },
      { char: 'b', attempts: 2, errors: 1, meanLatencyMs: 200 },
    ]);
  });

  it('computes the mean over several samples, including zero latencies', () => {
    const stats = keyStats('-eee', [null, null, null, null], [null, 0, 150, 300]);
    expect(stats.find((s) => s.char === 'e')?.meanLatencyMs).toBe(150);
  });

  it('is case-sensitive', () => {
    const stats = keyStats('aA', [null, 5], [null, 40]);
    expect(stats).toEqual([
      { char: 'a', attempts: 1, errors: 0, meanLatencyMs: null },
      { char: 'A', attempts: 1, errors: 1, meanLatencyMs: 40 },
    ]);
  });
});
