import type { CSSProperties } from 'react';
import './creep.css';

/**
 * Nightmare mode's creeping darkness: two --shadow bands that close in from the side edges as
 * errors build up. Decorative, so hidden from screen readers. It lives only in the side margins
 * outside the content column, so it never reaches the passage.
 */
export function Creep({ level }: { level: number }) {
  const style = { '--creep': level } as CSSProperties;
  return <div className="creep" style={style} aria-hidden="true" />;
}
