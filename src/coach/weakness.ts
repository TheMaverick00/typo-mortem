import {
  ERROR_PRIOR_ATTEMPTS,
  ERROR_PRIOR_ERRORS,
  ERROR_WEIGHT,
  MAD_FLOOR_MS,
  MAX_USABLE_LATENCY_MS,
  SLOW_SCALE,
  SLOW_WEIGHT,
} from './constants';
import { meanLatency, type KeyHistory } from './keyHistory';
import { mad, median } from './robustStats';

/** Weakness per key, 0 (strong) to 1 (weakest). Same shape as the UI's WeaknessMap. */
export type WeaknessScores = Readonly<Record<string, number>>;

type Scored = { readonly char: string; readonly attempts: number; readonly errors: number; readonly mean: number | null };

/**
 * A usable mean is finite and from 0 to MAX_USABLE_LATENCY_MS. mergeResult never stores a
 * mean above the cut, so this is only a guard for histories built some other way.
 */
function usableMean(mean: number | null): number | null {
  return mean !== null && Number.isFinite(mean) && mean >= 0 && mean <= MAX_USABLE_LATENCY_MS ? mean : null;
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

/**
 * Scores every key with at least one attempt. Other keys get no score.
 * weakness = 0.65 × errRate + 0.35 × slow, where errRate = (errors + 1) / (attempts + 4) and
 * slow = clamp((mean − median) / (2 × max(MAD, 1)), 0, 1) over the usable means of scored keys.
 */
export function weaknessScores(history: KeyHistory): WeaknessScores {
  const scored: Scored[] = [];
  for (const [char, record] of Object.entries(history)) {
    const attempts = record.attempts;
    if (!Number.isFinite(attempts) || attempts < 1) continue;
    const rawErrors = Number.isFinite(record.errors) && record.errors > 0 ? record.errors : 0;
    scored.push({ char, attempts, errors: Math.min(rawErrors, attempts), mean: usableMean(meanLatency(record)) });
  }

  const usable = scored.flatMap((s) => (s.mean === null ? [] : [s.mean]));
  const m = median(usable);
  const d = Math.max(mad(usable) ?? 0, MAD_FLOOR_MS);

  const out: [string, number][] = scored.map((s) => {
    const errRate = (s.errors + ERROR_PRIOR_ERRORS) / (s.attempts + ERROR_PRIOR_ATTEMPTS);
    const slow = s.mean === null || m === null ? 0 : clamp01((s.mean - m) / (SLOW_SCALE * d));
    return [s.char, ERROR_WEIGHT * errRate + SLOW_WEIGHT * slow];
  });
  // Object.fromEntries defines own properties, so a key such as "__proto__" stays ordinary data.
  return Object.fromEntries(out);
}
