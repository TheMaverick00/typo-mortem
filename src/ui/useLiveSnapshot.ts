import { useEffect, useRef, useState } from 'react';
import { getSnapshot, type Session, type Snapshot } from '../engine';

const TICK_MS = 250;

/**
 * While `active`, reads getSnapshot about 4 times per second with a performance.now()
 * timestamp. The session is read through a ref, so keystrokes do not restart the timer.
 * The timer stops when `active` turns false.
 */
export function useLiveSnapshot(session: Session | null, active: boolean): Snapshot | null {
  const sessionRef = useRef(session);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    if (!active) return;
    const tick = () => {
      const current = sessionRef.current;
      if (current !== null) setSnapshot(getSnapshot(current, performance.now()));
    };
    tick();
    const id = window.setInterval(tick, TICK_MS);
    return () => window.clearInterval(id);
  }, [active]);

  return snapshot;
}
