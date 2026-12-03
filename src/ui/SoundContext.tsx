import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createSoundEngine, type SoundEngine } from './scareSound';

/** The app's sound engine, or null while sound is off or before the first user gesture. */
const SoundContext = createContext<SoundEngine | null>(null);

export const SoundProvider = SoundContext.Provider;

/** The sound engine for a screen. Null means: make no sound. */
export function useSound(): SoundEngine | null {
  return useContext(SoundContext);
}

function audioContextClass(): typeof AudioContext | undefined {
  return typeof AudioContext === 'function' ? AudioContext : undefined;
}

/**
 * Owns the sound engine for App. While `enabled`, the engine is created on the next user
 * gesture (a key press or a click), as browsers require. It suspends on window blur and resumes
 * on focus, and closes when sound is turned off.
 *
 * `prime` is for a click that itself turns sound on (choosing Nightmare on the first-run
 * screen). The gesture listeners only exist while sound is on, so they would miss that click.
 * Calling prime inside the click handler creates the audio context during the gesture, and the
 * engine is built on it as soon as sound is on.
 */
export function useSoundEngine(enabled: boolean): readonly [SoundEngine | null, () => void] {
  const [engine, setEngine] = useState<SoundEngine | null>(null);
  const primed = useRef<AudioContext | null>(null);

  const prime = useCallback(() => {
    const Ctx = audioContextClass();
    if (Ctx === undefined || primed.current !== null) return;
    try {
      primed.current = new Ctx();
      void primed.current.resume().catch(() => {});
    } catch {
      // No sound is fine.
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const Ctx = audioContextClass();
    if (Ctx === undefined) return;
    let created: SoundEngine | null = null;
    const onGesture = () => {
      if (created !== null) return;
      try {
        const ctx = primed.current ?? new Ctx();
        primed.current = null;
        created = createSoundEngine(ctx);
        setEngine(created);
      } catch {
        // No sound is fine.
      }
      window.removeEventListener('keydown', onGesture, true);
      window.removeEventListener('pointerdown', onGesture, true);
    };
    const onBlur = () => created?.suspend();
    const onFocus = () => created?.resume();
    window.addEventListener('keydown', onGesture, true);
    window.addEventListener('pointerdown', onGesture, true);
    // A context primed by the click that turned sound on: build the engine now.
    if (primed.current !== null) onGesture();
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('keydown', onGesture, true);
      window.removeEventListener('pointerdown', onGesture, true);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      created?.close();
      setEngine(null);
    };
  }, [enabled]);

  return [engine, prime];
}
