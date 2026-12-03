import './atmosphere.css';

type Props = {
  /** "home": faint and very slow, for mood. "paused": thicker, shown while the clock is paused. */
  readonly variant: 'home' | 'paused';
  /** Nightmare mode swaps the CSS fog for the smoke wisps artwork. */
  readonly smoke?: boolean;
};

/** A fog layer behind the page content. Decorative, so hidden from screen readers. */
export function Fog({ variant, smoke = false }: Props) {
  const className = smoke ? `fog fog-${variant} fog-smoke` : `fog fog-${variant}`;
  return <div className={className} aria-hidden="true" />;
}