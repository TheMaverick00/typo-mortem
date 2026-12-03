import type { CSSProperties } from 'react';
import drawerUrl from './assets/peek-drawer.webp';
import faceUrl from './assets/peek-face.webp';
import { PEEK_SHOW_MS, type Peek } from './midScareTrigger';
import './peek.css';

const IMAGES: Record<Peek['kind'], string> = { face: faceUrl, drawer: drawerUrl };

/**
 * A peek-in (Nightmare mode, during a lesson): an image slides into a side margin, stays about
 * a second and slides back out. It sits behind the content, in the margin outside the content
 * column, so it never covers the passage, the next-key highlight or any text. It does not pause
 * the clock. Decorative, so hidden from screen readers. Hidden on narrow screens.
 */
export function PeekIn({ peek }: { readonly peek: Peek }) {
  const style = { '--y': peek.y, '--peek-ms': `${PEEK_SHOW_MS}ms` } as CSSProperties;
  return (
    <div className={`peek-in is-${peek.side} is-${peek.kind}`} style={style} aria-hidden="true">
      <img src={IMAGES[peek.kind]} alt="" draggable={false} />
    </div>
  );
}
