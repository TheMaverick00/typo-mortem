import { useEffect, useRef, type RefObject } from 'react';

/** A ref for a screen's main heading. The heading takes focus when the screen mounts. */
export function useFocusHeading<T extends HTMLElement = HTMLHeadingElement>(): RefObject<T | null> {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}
