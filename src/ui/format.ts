// Display formatting for lesson metrics.

/** Milliseconds as m:ss.s, rounded to tenths. Negative or non-finite input shows 0:00.0. */
export function formatDuration(ms: number): string {
  const tenths = Number.isFinite(ms) && ms > 0 ? Math.round(ms / 100) : 0;
  const minutes = Math.floor(tenths / 600);
  const seconds = ((tenths % 600) / 10).toFixed(1).padStart(4, '0');
  return `${minutes}:${seconds}`;
}

/** WPM as a whole number. Non-finite input shows 0. */
export function formatWpm(wpm: number): string {
  return Number.isFinite(wpm) ? String(Math.round(wpm)) : '0';
}

/** Accuracy (0 to 100) with one decimal place and a percent sign. Non-finite input shows 0.0%. */
export function formatAccuracy(accuracy: number): string {
  return `${(Number.isFinite(accuracy) ? accuracy : 0).toFixed(1)}%`;
}
