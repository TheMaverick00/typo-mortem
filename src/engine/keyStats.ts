import type { KeyStat } from './types';

/**
 * Per-key statistics, one entry per distinct target character in order of first appearance.
 * - attempts: target positions holding the character.
 * - errors: those positions that have an error.
 * - meanLatencyMs: mean of the character's latency samples, or null if it has none.
 */
export function keyStats(
  target: string,
  errorAtMs: readonly (number | null)[],
  latencyMs: readonly (number | null)[],
): KeyStat[] {
  const acc = new Map<string, { attempts: number; errors: number; latencySum: number; samples: number }>();
  for (let i = 0; i < target.length; i++) {
    const char = target.charAt(i);
    const entry = acc.get(char) ?? { attempts: 0, errors: 0, latencySum: 0, samples: 0 };
    entry.attempts++;
    if ((errorAtMs[i] ?? null) !== null) entry.errors++;
    const latency = latencyMs[i] ?? null;
    if (latency !== null) {
      entry.latencySum += latency;
      entry.samples++;
    }
    acc.set(char, entry);
  }
  return [...acc].map(([char, e]) => ({
    char,
    attempts: e.attempts,
    errors: e.errors,
    meanLatencyMs: e.samples > 0 ? e.latencySum / e.samples : null,
  }));
}
