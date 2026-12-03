// Progress to and from JSON. Decoding validates every field and never throws.
import type { KeyHistory, KeyRecord } from '../coach';
import { getStage, lastStageId, MAX_RESULTS, type Mode, type Progress, type ResultKind, type SavedResult, type Settings } from '../curriculum';
import type { KeyStat } from '../engine';

export type DecodeResult = { readonly ok: true; readonly progress: Progress } | { readonly ok: false };

type Obj = Readonly<Record<string, unknown>>;

/** A plain JSON object (not null, not an array). */
function isObj(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** An own property only, so names such as "toString" are never read from the prototype. */
function get(obj: Obj, key: string): unknown {
  return Object.hasOwn(obj, key) ? obj[key] : undefined;
}

function isNonNegative(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

function isWhole(v: unknown): v is number {
  return isNonNegative(v) && Number.isInteger(v);
}

function decodeKeyStat(v: unknown): KeyStat | undefined {
  if (!isObj(v)) return undefined;
  const char = get(v, 'char');
  const attempts = get(v, 'attempts');
  const errors = get(v, 'errors');
  const meanLatencyMs = get(v, 'meanLatencyMs');
  if (typeof char !== 'string' || !isWhole(attempts) || !isWhole(errors) || errors > attempts) return undefined;
  if (meanLatencyMs !== null && !isNonNegative(meanLatencyMs)) return undefined;
  return { char, attempts, errors, meanLatencyMs };
}

/** Decodes every item, or gives undefined if any item fails. */
function decodeAll<T>(v: unknown, decode: (item: unknown) => T | undefined): T[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: T[] = [];
  for (const item of v) {
    const decoded = decode(item);
    if (decoded === undefined) return undefined;
    out.push(decoded);
  }
  return out;
}

function isKind(v: unknown): v is ResultKind {
  return v === 'lesson' || v === 'drill';
}

function decodeSavedResult(v: unknown): SavedResult | undefined {
  if (!isObj(v)) return undefined;
  const stageId = get(v, 'stageId');
  const kind = get(v, 'kind');
  const finishedAt = get(v, 'finishedAt');
  const wpm = get(v, 'wpm');
  const accuracy = get(v, 'accuracy');
  const errorCount = get(v, 'errorCount');
  const durationMs = get(v, 'durationMs');
  if (typeof stageId !== 'number' || getStage(stageId) === undefined || !isKind(kind)) return undefined;
  if (!isNonNegative(finishedAt) || !isNonNegative(wpm) || !isNonNegative(errorCount) || !isNonNegative(durationMs)) {
    return undefined;
  }
  if (!isNonNegative(accuracy) || accuracy > 100) return undefined;
  const keyStats = decodeAll(get(v, 'keyStats'), decodeKeyStat);
  const errorTimeline = decodeAll(get(v, 'errorTimeline'), (n) => (isWhole(n) ? n : undefined));
  if (keyStats === undefined || errorTimeline === undefined) return undefined;
  return { stageId, kind, finishedAt, wpm, accuracy, errorCount, durationMs, keyStats, errorTimeline };
}

function decodeKeyRecord(v: unknown): KeyRecord | undefined {
  if (!isObj(v)) return undefined;
  const attempts = get(v, 'attempts');
  const errors = get(v, 'errors');
  const latencySumMs = get(v, 'latencySumMs');
  const latencySamples = get(v, 'latencySamples');
  if (!isNonNegative(attempts) || !isNonNegative(errors)) return undefined;
  if (!isNonNegative(latencySumMs) || !isNonNegative(latencySamples)) return undefined;
  return { attempts, errors, latencySumMs, latencySamples };
}

function decodeKeyHistory(v: unknown): KeyHistory | undefined {
  if (!isObj(v)) return undefined;
  const entries: [string, KeyRecord][] = [];
  for (const [key, value] of Object.entries(v)) {
    const record = decodeKeyRecord(value);
    if (record === undefined) return undefined;
    entries.push([key, record]);
  }
  // Object.fromEntries defines own properties, so a key such as "__proto__" stays ordinary data.
  return Object.fromEntries(entries);
}

function isMode(v: unknown): v is Mode {
  return v === 'haunted' || v === 'nightmare';
}

function decodeSettings(v: unknown): Settings | undefined {
  if (!isObj(v)) return undefined;
  const sound = get(v, 'sound');
  const mode = get(v, 'mode');
  const firstRunAnswered = get(v, 'firstRunAnswered');
  if (typeof sound !== 'boolean' || !isMode(mode) || typeof firstRunAnswered !== 'boolean') return undefined;
  return { sound, mode, firstRunAnswered };
}

/** Progress as JSON. */
export function encodeProgress(progress: Progress): string {
  return JSON.stringify(progress);
}

/**
 * Parses and validates stored progress. Every field must be valid, or the whole document is
 * rejected. Unknown extra fields are dropped, and only the latest MAX_RESULTS results are kept.
 */
export function decodeProgress(text: string): DecodeResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false };
  }
  if (!isObj(data) || get(data, 'schemaVersion') !== 1) return { ok: false };

  const unlockedStage = get(data, 'unlockedStage');
  if (!isWhole(unlockedStage) || unlockedStage < 1 || unlockedStage > lastStageId()) return { ok: false };

  const results = decodeAll(get(data, 'results'), decodeSavedResult);
  const keyHistory = decodeKeyHistory(get(data, 'keyHistory'));
  const settings = decodeSettings(get(data, 'settings'));
  if (results === undefined || keyHistory === undefined || settings === undefined) return { ok: false };

  return {
    ok: true,
    progress: { schemaVersion: 1, unlockedStage, results: results.slice(-MAX_RESULTS), keyHistory, settings },
  };
}
