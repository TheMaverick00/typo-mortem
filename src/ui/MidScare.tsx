import type { CSSProperties } from 'react';
import corpseUrl from './assets/pop-corpse.webp';
import crawlerUrl from './assets/pop-crawler.webp';
import glassUrl from './assets/pop-glass.webp';
import mannequinUrl from './assets/pop-mannequin.webp';
import handUrl from './assets/hand.webp';
import spiderUrl from './assets/spider.webp';
import type { MidScareKind, SpiderPath } from './midScareTrigger';
import './midScare.css';

/** Announced politely when the scare shows (Lesson's live region). */
export const MID_SCARE_TEXT = 'Something lunges at you. Slow down.';

type Props = {
  readonly kind: MidScareKind;
  /** The spiders' seeded paths (spiderPaths); unused for the hand. */
  readonly spiders: readonly SpiderPath[];
  readonly onDismiss: () => void;
};

/**
 * The mid-lesson scare (Nightmare mode). While it shows, the clock is paused and no keys reach
 * the engine. Decorative, so hidden from screen readers; the Lesson screen announces it. A click
 * anywhere dismisses it; Esc and Enter are handled by the Lesson screen.
 * - hand: a drawer opens at the bottom, a pale hand bursts out, slams against the screen and
 *   the screen shakes.
 * - spiders: spiders pour out of the drawers and skitter along the edges and across the
 *   keyboard, never over the passage. There is no backdrop, so the passage stays visible.
 * - corpse, glass, crawler, mannequin: the figure bursts at the screen out of the dark and the
 *   screen shakes; the glass one cracks the glass. Black backgrounds, blended away with
 *   mix-blend-mode: screen.
 * Under reduced motion, each shows its final still frame.
 */
export function MidScare({ kind, spiders, onDismiss }: Props) {
  return (
    <div className={`mid-scare is-${kind}`} aria-hidden="true" onClick={onDismiss}>
      {kind === 'hand' ? (
        <div className="mid-scare-shake">
          <span className="mid-scare-drawer" />
          <img className="mid-scare-hand" src={handUrl} alt="" draggable={false} />
          <span className="mid-scare-cracks" />
        </div>
      ) : kind !== 'spiders' ? (
        <div className="mid-scare-shake">
          <img className="mid-scare-figure" src={FIGURES[kind]} alt="" draggable={false} />
          {kind === 'glass' && <span className="mid-scare-cracks" />}
        </div>
      ) : (
        <>
          <span className="mid-scare-drawer is-left" />
          <span className="mid-scare-drawer is-right" />
          {spiders.map((spider, i) => (
            <img key={i} className="mid-scare-spider" src={spiderUrl} alt="" draggable={false} style={spiderStyle(spider)} />
          ))}
        </>
      )}
    </div>
  );
}

/** The image for each figure pop-up. Black backgrounds, shown with mix-blend-mode: screen. */
const FIGURES: Record<Exclude<MidScareKind, 'hand' | 'spiders'>, string> = {
  corpse: corpseUrl,
  glass: glassUrl,
  crawler: crawlerUrl,
  mannequin: mannequinUrl,
};

/** Each waypoint and the heading towards it, as CSS variables for the skitter keyframes. */
function spiderStyle(spider: SpiderPath): CSSProperties {
  const style: Record<string, string> = {
    '--size': `${spider.size}px`,
    '--delay': `${spider.delayMs}ms`,
  };
  spider.points.forEach(([x, y], i) => {
    style[`--x${i}`] = `${Math.round(x - spider.size / 2)}px`;
    style[`--y${i}`] = `${Math.round(y - spider.size / 2)}px`;
    const prev = spider.points[i - 1];
    // The image's head points up; face the direction of travel.
    const angle = prev === undefined ? 0 : (Math.atan2(y - prev[1], x - prev[0]) * 180) / Math.PI + 90;
    style[`--a${i}`] = `${Math.round(prev === undefined ? 0 : angle)}deg`;
  });
  // The first leg faces the first waypoint.
  style['--a0'] = style['--a1'] ?? '0deg';
  return style as CSSProperties;
}
