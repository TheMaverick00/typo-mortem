import { generateDrill } from '../coach';
import { LESSON_LENGTH } from './constants';
import { allowedKeys, getStage } from './stages';

export type LessonResult =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly error: 'unknown-stage' | 'no-allowed-keys' | 'invalid-length' };

/**
 * The keys rotated left by seed mod n, so a different key comes last for each seed.
 * A negative seed uses the non-negative remainder, a fractional seed its whole part,
 * and a non-finite seed a rotation of 0. The input is never changed.
 */
export function rotateTargets(keys: readonly string[], seed: number): string[] {
  const n = keys.length;
  if (n === 0) return [];
  const k = Number.isFinite(seed) ? ((Math.trunc(seed) % n) + n) % n : 0;
  return [...keys.slice(k), ...keys.slice(0, k)];
}

/**
 * Lesson text for a stage: a coach drill of about 120 characters that targets the stage's
 * own keys, in an order rotated by the seed, and uses only the stage's allowed keys.
 * The same stage and seed always give the same text. Never throws.
 */
export function generateLesson(stageId: number, seed: number): LessonResult {
  const stage = getStage(stageId);
  if (stage === undefined) return { ok: false, error: 'unknown-stage' };
  return generateDrill({
    seed,
    allowedKeys: allowedKeys(stage),
    targetKeys: rotateTargets(stage.ownKeys, seed),
    length: LESSON_LENGTH,
  });
}
