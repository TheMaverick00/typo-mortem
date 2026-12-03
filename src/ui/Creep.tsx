import { useEffect, type CSSProperties } from 'react';
import { lightOut } from './creepLevel';
import './creep.css';

/**
 * Nightmare mode's creeping darkness, as errors build up during a lesson:
 * - the overhead light dims and narrows, step by step (it goes out), and
 * - two --shadow bands close in from the side edges.
 * Decorative, so hidden from screen readers. The light sits behind the content, including the
 * passage's solid panel, so the passage itself never changes. The light comes back when the
 * lesson ends.
 */
export function Creep({ level }: { level: number }) {
  const { opacity, width } = lightOut(level);
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--light-opacity', String(opacity));
    root.setProperty('--light-width', String(width));
  }, [opacity, width]);
  useEffect(
    () => () => {
      const root = document.documentElement.style;
      root.removeProperty('--light-opacity');
      root.removeProperty('--light-width');
    },
    [],
  );
  const style = { '--creep': level } as CSSProperties;
  return <div className="creep" style={style} aria-hidden="true" />;
}