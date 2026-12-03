import { mergeResult, type KeyHistory } from '../coach';
import type { Result } from '../engine';
import { MAX_RESULTS } from './constants';
import { toSavedResult, type ResultMeta, type SavedResult } from './results';
import { nextUnlockedStage } from './unlock';

export type Mode = 'haunted' | 'nightmare';

export type Settings = {
  /** Sound. On by default; it starts at the first user gesture, as browsers require. */
  readonly sound: boolean;
  readonly mode: Mode;
  readonly firstRunAnswered: boolean;
};

/** Everything the app keeps between visits. A plain object, so storage can save it as JSON. */
export type Progress = {
  readonly schemaVersion: 1;
  /** The highest unlocked stage id. */
  readonly unlockedStage: number;
  /** The latest saved results, oldest first, at most MAX_RESULTS. */
  readonly results: readonly SavedResult[];
  /** Long-term key stats, built with the coach's mergeResult. */
  readonly keyHistory: KeyHistory;
  readonly settings: Settings;
};

/** New default progress. Each call returns a new object. */
export function defaultProgress(): Progress {
  return {
    schemaVersion: 1,
    unlockedStage: 1,
    results: [],
    keyHistory: {},
    settings: { sound: true, mode: 'haunted', firstRunAnswered: false },
  };
}

/**
 * Records a finished lesson or drill. Appends the saved result (dropping the oldest beyond
 * MAX_RESULTS), merges its key stats into the key history for lessons and drills alike, and
 * applies the unlock rule. Returns new progress; the input is never changed.
 */
export function recordResult(progress: Progress, result: Result, meta: ResultMeta): Progress {
  const results = [...progress.results, toSavedResult(result, meta)].slice(-MAX_RESULTS);
  return {
    schemaVersion: 1,
    unlockedStage: nextUnlockedStage(progress.unlockedStage, results),
    results,
    keyHistory: mergeResult(progress.keyHistory, result),
    settings: { ...progress.settings },
  };
}

/** Clears results, unlocks and key history, and keeps the settings. The input is never changed. */
export function resetProgress(progress: Progress): Progress {
  return { ...defaultProgress(), settings: { ...progress.settings } };
}
