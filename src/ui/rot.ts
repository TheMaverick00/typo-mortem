/**
 * Rotting text (Nightmare mode, during a lesson): characters already typed slowly decay towards
 * a blood-red tint behind the cursor. The few characters just behind the cursor stay fresh;
 * after that each one rots a little more, fully rotten ROT_DELAY + ROT_SPAN characters back.
 * The current character and the pending text never rot.
 */

/** Characters just behind the cursor that stay fresh. */
export const ROT_DELAY = 2;
/** Characters over which the rot grows from none to full. */
export const ROT_SPAN = 18;
/** Rot levels are rounded to this step, so a character's colour changes in a few slow steps. */
export const ROT_STEP = 0.05;

/**
 * How rotten the character at `index` is, from 0 (fresh) to 1 (fully rotten), with the cursor
 * at `cursor`. Characters at or after the cursor are always 0. Unsafe input gives 0.
 */
export function rotLevel(index: number, cursor: number): number {
  if (!Number.isFinite(index) || !Number.isFinite(cursor)) return 0;
  const behind = Math.floor(cursor) - Math.floor(index);
  if (behind <= ROT_DELAY) return 0;
  const raw = Math.min(1, (behind - ROT_DELAY) / ROT_SPAN);
  return Math.round(raw / ROT_STEP) * ROT_STEP;
}