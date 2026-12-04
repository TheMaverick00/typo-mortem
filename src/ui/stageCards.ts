import { getStage, PASSES_TO_UNLOCK, STAGES, type Stage } from '../curriculum';

export type StageStatus = 'unlocked' | 'current' | 'locked';

/** One toe tag (stage card) on the Morgue (home). */
export type StageCard = {
  readonly stage: Stage;
  readonly status: StageStatus;
  /** The status in words, so it never depends on colour. */
  readonly statusLabel: 'Unlocked' | 'Current' | 'Locked';
  /** How a locked stage unlocks, in words. Null for unlocked and current stages. */
  readonly requirement: string | null;
  /** True for unlocked and current stages: they get a Start lesson button. */
  readonly canStart: boolean;
};

const LABELS: Readonly<Record<StageStatus, StageCard['statusLabel']>> = {
  unlocked: 'Unlocked',
  current: 'Current',
  locked: 'Locked',
};

/** The unlock rule for the stage after `previous`, in words. */
export function requirementText(previous: Stage): string {
  const all = PASSES_TO_UNLOCK === 2 ? 'both' : 'all';
  return (
    `Unlocks when your last ${PASSES_TO_UNLOCK} lessons or drills on stage ${previous.id}, ${previous.name}, ` +
    `${all} reach ${previous.minAccuracy}% accuracy and ${previous.minWpm} WPM.`
  );
}

/** One card per stage, in course order. The current stage is the highest unlocked one. */
export function stageCards(unlockedStage: number): StageCard[] {
  return STAGES.map((stage): StageCard => {
    const status: StageStatus =
      stage.id < unlockedStage ? 'unlocked' : stage.id === unlockedStage ? 'current' : 'locked';
    const previous = status === 'locked' ? getStage(stage.id - 1) : undefined;
    return {
      stage,
      status,
      statusLabel: LABELS[status],
      requirement: previous === undefined ? null : requirementText(previous),
      canStart: status !== 'locked',
    };
  });
}
