import { createContext, useContext, useEffect, useState } from 'react';
import { createSoundEngine, type SoundEngine } from './scareSound';

/** The app's sound engine, or null while sound is off or before the first user gesture. */
const SoundContext = createContext<SoundEngine | null>(null);

export const SoundProvider = SoundContext.Provider;

/** The sound engine for a screen. Null means: make no sound. */
export function useSound(): SoundEngine | null {
  return useContext(SoundContext);
}

/**
 * Owns the sound engine for App. While `enabled`, the engine is created on the next user
 * gesture (a key press or a click), as browsers require. It suspends on window blur and resumes
 * on focus, and closes when sound is turned off.
 */
export function useSoundEngine(enabled: boolean): SoundEngine | null {
  const [engine, setEngine] = useState<SoundEngine | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const Ctx = typeof AudioContext === 'function' ? AudioContext : undefined;
    if (Ctx === undefined) return;
    let created: SoundEngine | null = null;
    const onGesture = () => {
      if (created !== null) return;
      try {
        created = createSoundEngine(new Ctx());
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

  return engine;
}
