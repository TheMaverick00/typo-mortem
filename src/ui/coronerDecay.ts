/**
 * The Coroner's decay (Nightmare mode, during a lesson): his face gets more ghastly as live
 * accuracy drops, through four faces. 0 is his normal face; 1, 2 and 3 are the decayed stages.
 */
export type DecayStage = 0 | 1 | 2 | 3;

/** Below each accuracy (percent), the next stage: under 95 is 1, under 90 is 2, under 80 is 3. */
export const DECAY_BELOW: readonly [number, number, number] = [95, 90, 80];

/** The decay stage for a live accuracy. Before the first keystroke, or for unsafe input, 0. */
export function decayStage(accuracy: number, started: boolean): DecayStage {
  if (!started || !Number.isFinite(accuracy)) return 0;
  const [pale, hollow, rotten] = DECAY_BELOW;
  if (accuracy < rotten) return 3;
  if (accuracy < hollow) return 2;
  if (accuracy < pale) return 1;
  return 0;
}