// The course, as data. Adding, removing or editing a stage changes this file only.

export type Stage = {
  /** Whole numbers 1 to the number of stages, in course order. */
  readonly id: number;
  readonly name: string;
  /** The keys this stage introduces. */
  readonly ownKeys: readonly string[];
  /** Minimum accuracy in percent (0 to 100), compared with the engine's Result.accuracy. */
  readonly minAccuracy: number;
  readonly minWpm: number;
};

const SPACE = ' ';

function stage(id: number, name: string, ownKeys: string, minAccuracy: number, minWpm: number): Stage {
  return Object.freeze({ id, name, ownKeys: Object.freeze(ownKeys.split(' ')), minAccuracy, minWpm });
}

export const STAGES: readonly Stage[] = Object.freeze([
  stage(1, 'Home row', 'a s d f j k l ;', 95, 8),
  stage(2, 'Reach', 'g h', 95, 10),
  stage(3, 'Top row', 'q w e r t y u i o p', 95, 12),
]);

/** The stage with this id, or undefined. */
export function getStage(id: number): Stage | undefined {
  return STAGES.find((s) => s.id === id);
}

/** The highest stage id. */
export function lastStageId(): number {
  return STAGES.reduce((max, s) => Math.max(max, s.id), 0);
}

/** The stage's own keys, the own keys of every earlier stage, and space, in course order without duplicates. */
export function allowedKeys(target: Stage): string[] {
  const keys = STAGES.filter((s) => s.id <= target.id).flatMap((s) => s.ownKeys);
  return [...new Set([...keys, SPACE])];
}
