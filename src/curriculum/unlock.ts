import { PASSES_TO_UNLOCK } from './constants';
import type { SavedResult } from './results';
import { getStage, lastStageId, type Stage } from './stages';

/** True when accuracy and WPM both reach the stage's minimums. NaN never meets them. */
export function meetsThresholds(stage: Stage, r: { readonly accuracy: number; readonly wpm: number }): boolean {
  return r.accuracy >= stage.minAccuracy && r.wpm >= stage.minWpm;
}

function clampStage(unlockedStage: number): number {
  if (!Number.isFinite(unlockedStage)) return 1;
  return Math.min(lastStageId(), Math.max(1, Math.floor(unlockedStage)));
}

/**
 * The unlocked stage after applying the unlock rule to the saved results.
 * Stage N+1 unlocks when the last two lesson results of stage N both meet N's thresholds,
 * and only when N is already unlocked. Drills are ignored. The stage never goes down.
 */
export function nextUnlockedStage(unlockedStage: number, results: readonly SavedResult[]): number {
  let u = clampStage(unlockedStage);
  const lessons = results.filter((r) => r.kind === 'lesson');
  for (let n = 1; n < lastStageId(); n++) {
    const stage = getStage(n);
    if (stage === undefined || n > u) continue;
    const last = lessons.filter((r) => r.stageId === n).slice(-PASSES_TO_UNLOCK);
    if (last.length === PASSES_TO_UNLOCK && last.every((r) => meetsThresholds(stage, r))) u = Math.max(u, n + 1);
  }
  return u;
}
