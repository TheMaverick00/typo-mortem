// Pure metric functions. Every division is guarded, so none returns NaN or Infinity.

/** Rounds to one decimal place. */
export function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

/** The cursor position, plus 1 if the position at the cursor already has an error. */
export function attempted(cursor: number, errorAtMs: readonly (number | null)[]): number {
  return cursor + ((errorAtMs[cursor] ?? null) !== null ? 1 : 0);
}

/** (attempted − errors) / attempted × 100, rounded to one decimal place. 0 when nothing is attempted. */
export function accuracy(attemptedPositions: number, errorCount: number): number {
  if (!(attemptedPositions > 0)) return 0;
  return round1(((attemptedPositions - errorCount) / attemptedPositions) * 100);
}

/**
 * correct characters / 5 / active minutes, written as chars × 12000 / ms so a tiny
 * duration cannot produce 0 / 0. 0 when active time is not positive. An overflow to
 * Infinity is capped at Number.MAX_VALUE, which keeps the result finite and keeps
 * more characters from ever lowering it.
 */
export function wpm(correctChars: number, activeMs: number): number {
  if (!(activeMs > 0)) return 0;
  return Math.min((correctChars * 12000) / activeMs, Number.MAX_VALUE);
}
