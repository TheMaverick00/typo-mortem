import type { AutopsySituation, HomeSituation } from '../coach';
import { lastStageId, type ResultKind, type SavedResult } from '../curriculum';

/** Below this accuracy (percent), a case counts as heavy errors and the Coroner looks alarmed. */
export const HEAVY_ERROR_ACCURACY = 90;

type HomeFacts = {
  readonly unlockedStage: number;
  readonly results: readonly Pick<SavedResult, 'stageId' | 'kind'>[];
};

/**
 * What the Coroner talks about on Home. First visit: no cases yet. New stage: the newest
 * unlocked stage has no lesson yet. All open: every stage is unlocked. Otherwise, returning.
 */
export function homeSituation({ unlockedStage, results }: HomeFacts): HomeSituation {
  if (results.length === 0) return 'home-first-visit';
  const triedNewest = results.some((r) => r.kind === 'lesson' && r.stageId === unlockedStage);
  if (unlockedStage > 1 && !triedNewest) return 'home-new-stage';
  if (unlockedStage >= lastStageId()) return 'home-all-open';
  return 'home-returning';
}

type AutopsyFacts = {
  readonly kind: ResultKind;
  readonly unlocked: unknown;
  readonly report: {
    readonly vitals: { readonly errorCount: number; readonly accuracy: number };
    readonly causeOfDeath: unknown;
  };
};

/**
 * What the Coroner talks about on the Autopsy screen, in this order: a finished drill, a
 * stage unlock, a clean case, a slow key with no misses, then heavy or light errors.
 */
export function autopsySituation({ kind, unlocked, report }: AutopsyFacts): AutopsySituation {
  if (kind === 'drill') return 'autopsy-drill-done';
  if (unlocked !== null && unlocked !== undefined) return 'autopsy-unlocked';
  if (report.vitals.errorCount === 0) return report.causeOfDeath == null ? 'autopsy-clean' : 'autopsy-slow-key';
  return report.vitals.accuracy < HEAVY_ERROR_ACCURACY ? 'autopsy-heavy-errors' : 'autopsy-light-errors';
}
