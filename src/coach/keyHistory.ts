import type { KeyStat, Result } from '../engine';
import { MAX_USABLE_LATENCY_MS } from './constants';

/** Long-term statistics for one key. */
export type KeyRecord = {
  readonly attempts: number;
  readonly errors: number;
  /** Sum of (session mean latency × session attempts) over sessions with a usable mean. */
  readonly latencySumMs: number;
  /** The weight behind latencySumMs. 0 means no latency yet. */
  readonly latencySamples: number;
};

/** Keyed by the engine's KeyStat.char. A plain object, so storage can save it as JSON. */
export type KeyHistory = Readonly<Record<string, KeyRecord>>;

export const EMPTY_HISTORY: KeyHistory = {};

const EMPTY_RECORD: KeyRecord = { attempts: 0, errors: 0, latencySumMs: 0, latencySamples: 0 };

/** A whole, non-negative count. Anything else counts as 0. */
function count(n: number): number {
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** A session mean is usable when it is a finite number from 0 to MAX_USABLE_LATENCY_MS. */
function usableMean(mean: number | null): mean is number {
  return mean !== null && Number.isFinite(mean) && mean >= 0 && mean <= MAX_USABLE_LATENCY_MS;
}

function mergeStat(prev: KeyRecord, stat: KeyStat): KeyRecord {
  const attempts = count(stat.attempts);
  const errors = Math.min(count(stat.errors), attempts);
  // The engine reports no sample count, so the session's attempts are used as the weight.
  // A mean above the cut is skipped; its attempts and errors still count.
  const addLatency = attempts > 0 && usableMean(stat.meanLatencyMs);
  return {
    attempts: prev.attempts + attempts,
    errors: prev.errors + errors,
    latencySumMs: prev.latencySumMs + (addLatency ? (stat.meanLatencyMs as number) * attempts : 0),
    latencySamples: prev.latencySamples + (addLatency ? attempts : 0),
  };
}

/**
 * Folds a result's per-key stats into the history and returns a new history.
 * The input history is never changed, and keys not in the result are kept as they are.
 */
export function mergeResult(history: KeyHistory, result: Result): KeyHistory {
  const merged = new Map<string, KeyRecord>(Object.entries(history));
  for (const stat of result.keyStats) {
    merged.set(stat.char, mergeStat(merged.get(stat.char) ?? EMPTY_RECORD, stat));
  }
  // Object.fromEntries defines own properties, so a key such as "__proto__" stays ordinary data.
  return Object.fromEntries(merged);
}

/** The key's long-term mean latency, or null when it has no latency samples. */
export function meanLatency(record: KeyRecord): number | null {
  return record.latencySamples > 0 ? record.latencySumMs / record.latencySamples : null;
}
