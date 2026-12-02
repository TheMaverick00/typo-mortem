import { TARGET_COUNT } from './constants';
import type { KeyHistory } from './keyHistory';
import type { WeaknessScores } from './weakness';

const SPACE = ' ';

function attemptsOf(history: KeyHistory, key: string): number {
  if (!Object.hasOwn(history, key)) return 0;
  const attempts = history[key]!.attempts;
  return Number.isFinite(attempts) && attempts > 0 ? attempts : 0;
}

/**
 * Picks up to 3 target keys for the prescription (next drill).
 * Scored allowed keys come first: highest weakness, then most attempts, then lowest character code.
 * Remaining places go to allowed keys with no attempts yet, in the order given. Space is never a target.
 * `scores` is expected to come from weaknessScores(history).
 */
export function pickTargets(
  scores: WeaknessScores,
  history: KeyHistory,
  allowedKeys: readonly string[],
): string[] {
  const allowed = [...new Set(allowedKeys)].filter((k) => k !== SPACE);

  const scored = allowed
    .filter((k) => Object.hasOwn(scores, k) && Number.isFinite(scores[k]))
    .sort(
      (a, b) =>
        scores[b]! - scores[a]! ||
        attemptsOf(history, b) - attemptsOf(history, a) ||
        (a < b ? -1 : a > b ? 1 : 0),
    );

  const targets = scored.slice(0, TARGET_COUNT);
  for (const key of allowed) {
    if (targets.length >= TARGET_COUNT) break;
    // An unscored key counts as unattempted when the history has no attempts for it either.
    if (!targets.includes(key) && attemptsOf(history, key) < 1) targets.push(key);
  }
  return targets;
}
