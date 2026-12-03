import type { KeyStat, Result } from '../engine';

export type ResultKind = 'lesson' | 'drill';

/** Facts about a finished session (case) that the engine does not know. */
export type ResultMeta = {
  readonly stageId: number;
  readonly kind: ResultKind;
  /** Milliseconds since the Unix epoch, supplied by the caller. The curriculum never reads the clock. */
  readonly finishedAt: number;
};

/** One finished lesson or drill, as kept in progress. */
export type SavedResult = ResultMeta & {
  readonly wpm: number;
  readonly accuracy: number;
  readonly errorCount: number;
  readonly durationMs: number;
  readonly keyStats: readonly KeyStat[];
  readonly errorTimeline: readonly number[];
};

/** Copies the fields the app needs from an engine result and adds the meta fields. */
export function toSavedResult(result: Result, meta: ResultMeta): SavedResult {
  return {
    stageId: meta.stageId,
    kind: meta.kind,
    finishedAt: meta.finishedAt,
    wpm: result.wpm,
    accuracy: result.accuracy,
    errorCount: result.errorCount,
    durationMs: result.durationMs,
    keyStats: result.keyStats.map((s) => ({
      char: s.char,
      attempts: s.attempts,
      errors: s.errors,
      meanLatencyMs: s.meanLatencyMs,
    })),
    errorTimeline: [...result.errorTimeline],
  };
}
