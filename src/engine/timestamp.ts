/** The largest absolute timestamp accepted, in milliseconds (about 115 days). */
export const MAX_ABS_TIMESTAMP_MS = 1e10;

/**
 * Prepares an incoming timestamp for use. Returns null for a timestamp that is not a finite
 * number (NaN, Infinity, -Infinity) or whose absolute value is greater than 1e10, which the
 * caller must then ignore. Otherwise rounds it to whole milliseconds with Math.round (halves
 * round up, toward +Infinity), turning -0 into 0.
 */
export function readTimestamp(t: number): number | null {
  if (!Number.isFinite(t) || Math.abs(t) > MAX_ABS_TIMESTAMP_MS) return null;
  const rounded = Math.round(t);
  return rounded === 0 ? 0 : rounded;
}
