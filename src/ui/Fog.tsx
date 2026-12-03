import './atmosphere.css';

type Props = {
  /** "home": faint and very slow, for mood. "paused": thicker, shown while the clock is paused. */
  readonly variant: 'home' | 'paused';
};

/** A fog layer behind the page content. Decorative, so hidden from screen readers. */
export function Fog({ variant }: Props) {
  return <div className={`fog fog-${variant}`} aria-hidden="true" />;
}
