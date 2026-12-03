/**
 * The scare sound: the bundled "Evil Shreik" clip (Pixabay, see CREDITS.md), played through
 * Web Audio so its volume is capped and shaped. scare-safety.md: off by default, gain at most
 * 0.25 with a fade-in, only after a user gesture. It fades out when the scare is dismissed.
 */

/** The gain never goes above this. */
export const SHRIEK_MAX_GAIN = 0.25;
/** Fade-in time, so the clip never starts at full volume. */
export const SHRIEK_FADE_IN_S = 0.08;
/** Fade-out time when the scare closes before the clip ends. */
export const SHRIEK_FADE_OUT_S = 0.3;

/** A playing shriek. stop() fades it out, then releases the audio. Safe to call more than once. */
export type ShriekHandle = { readonly stop: () => void };

/** The parts of an audio element the shriek needs, so tests can pass a stand-in. */
export type ShriekMedia = Pick<HTMLMediaElement, 'play' | 'pause'>;

/**
 * Starts the clip at gain 0, ramps to SHRIEK_MAX_GAIN, and returns a handle to stop it. Returns
 * null, without a sound, when the browser has not seen a user gesture, or if anything fails.
 * Never throws.
 */
export function playShriek(
  ctx: AudioContext,
  media: ShriekMedia,
  hasUserGesture: boolean,
  later: (fn: () => void, ms: number) => void = (fn, ms) => void setTimeout(fn, ms),
): ShriekHandle | null {
  if (!hasUserGesture) return null;
  try {
    const t0 = ctx.currentTime;
    const source = ctx.createMediaElementSource(media as HTMLMediaElement);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(SHRIEK_MAX_GAIN, t0 + SHRIEK_FADE_IN_S);
    source.connect(gain);
    gain.connect(ctx.destination);
    let stopped = false;
    const release = () => {
      media.pause();
      void ctx.close().catch(() => {});
    };
    // A blocked play() (autoplay policy) just means no sound.
    void media.play().catch(release);
    return {
      stop: () => {
        if (stopped) return;
        stopped = true;
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(Math.min(gain.gain.value, SHRIEK_MAX_GAIN), now);
        gain.gain.linearRampToValueAtTime(0, now + SHRIEK_FADE_OUT_S);
        later(release, SHRIEK_FADE_OUT_S * 1000 + 50);
      },
    };
  } catch {
    return null;
  }
}
