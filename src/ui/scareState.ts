/**
 * The scare's life on one Autopsy visit: none, then (for a failed case) a dim, silent pause,
 * the scare itself, and done.
 */
export type ScarePhase = 'none' | 'pause' | 'showing' | 'done';

/** reveal: the pause is over. dismiss: Esc, Enter or click. timeout: the scare's 2.5s are up. */
export type ScareEvent = 'reveal' | 'dismiss' | 'timeout';

/** The pause before the scare lasts from this long... */
export const PAUSE_MIN_MS = 800;
/** ...to this long, picked from the screen's seed. */
export const PAUSE_MAX_MS = 1500;

/** The pause length for a seed: 800 to 1500 ms, the same for the same seed. */
export function pauseMs(seed: number): number {
  const s = Number.isFinite(seed) ? Math.abs(Math.floor(seed)) : 0;
  return PAUSE_MIN_MS + (s % (PAUSE_MAX_MS - PAUSE_MIN_MS + 1));
}

/**
 * When the pause or the scare ends, the dark lifts over this long, so the bright autopsy report
 * (summary) never appears in a single frame.
 */
export const SCARE_FADE_OUT_MS = 400;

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

/** A failed case (session) opens the Autopsy screen with the pause; anything else, none. */
export function initialScare(failed: boolean): ScarePhase {
  return failed ? 'pause' : 'none';
}

/**
 * The pause reveals the scare, or a dismissal skips both. The scare ends on dismissal or
 * timeout. Nothing restarts it, and events that do not apply change nothing.
 */
export function scareReducer(phase: ScarePhase, event: ScareEvent): ScarePhase {
  if (phase === 'pause') {
    if (event === 'reveal') return 'showing';
    if (event === 'dismiss') return 'done';
    return phase;
  }
  if (phase === 'showing' && event !== 'reveal') return 'done';
  return phase;
}

/** The keys that dismiss the scare. Auto-repeat is ignored, so a held key from the lesson cannot. */
export function isDismissKey(key: string, repeat: boolean): boolean {
  return !repeat && (key === 'Escape' || key === 'Enter');
}
