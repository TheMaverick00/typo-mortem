import type { Mode, SavedResult } from '../curriculum';

/** Accuracy (percent) a case (session) needs in Nightmare mode to escape the blood and the scare. */
export const NIGHTMARE_PASS_ACCURACY = 100;

/**
 * A failed case (session): in Nightmare mode, any lesson or drill under 100% accuracy.
 * Haunted mode never fails a case. A non-finite accuracy counts as failed in Nightmare mode.
 * This only drives the blood and the scare; unlocking keeps its own rule.
 */
export function isFailedCase(mode: Mode, accuracy: number): boolean {
  if (mode !== 'nightmare') return false;
  return !(accuracy >= NIGHTMARE_PASS_ACCURACY);
}

/** The stage of the latest case when that case failed, or null. Results are oldest first. */
export function lastFailedStage(mode: Mode, results: readonly Pick<SavedResult, 'stageId' | 'accuracy'>[]): number | null {
  const latest = results.at(-1);
  if (latest === undefined || !isFailedCase(mode, latest.accuracy)) return null;
  return latest.stageId;
}
