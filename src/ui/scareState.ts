/** The scare's life on one Autopsy visit: not shown, showing, or dismissed. */
export type ScarePhase = 'none' | 'showing' | 'done';

export type ScareEvent = 'dismiss' | 'timeout';

/** The scare auto-dismisses after this long (scare-safety.md). */
export const SCARE_AUTO_DISMISS_MS = 2500;

/** The scare's entrance lasts this long, the most scare-safety.md allows. */
export const SCARE_ANIMATION_MS = 1200;

/** At least this long must pass between two scares (scare-safety.md). */
export const SCARE_COOLDOWN_MS = 30_000;

/**
 * True when a new scare may show at `now`: no scare yet, or the last one began at least
 * SCARE_COOLDOWN_MS ago. Both times come from the same clock (performance.now()). A clock
 * that seems to run backwards, or a non-finite time, never allows a scare early.
 */
export function cooldownOver(lastScareAt: number | null, now: number): boolean {
  if (lastScareAt === null) return true;
  return now - lastScareAt >= SCARE_COOLDOWN_MS;
}

/** A failed case (session) opens the Autopsy screen with the scare showing; anything else, none. */
export function initialScare(failed: boolean): ScarePhase {
  return failed ? 'showing' : 'none';
}

/** Dismissal (Esc, Enter, click) and the timeout both end a showing scare. Nothing restarts it. */
export function scareReducer(phase: ScarePhase, _event: ScareEvent): ScarePhase {
  return phase === 'showing' ? 'done' : phase;
}

/** The keys that dismiss the scare. Auto-repeat is ignored, so a held key from the lesson cannot. */
export function isDismissKey(key: string, repeat: boolean): boolean {
  return !repeat && (key === 'Escape' || key === 'Enter');
}
