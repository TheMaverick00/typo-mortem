import './blood.css';

export type BloodKind = 'drips' | 'impact' | 'arc' | 'diagonal' | 'tendrils' | 'smear';

type Props = {
  readonly kind: BloodKind;
  /** Placement class from the screen's CSS. Blood always sits in margins and edges, never under text. */
  readonly className: string;
};

/**
 * One piece of Nightmare mode blood: decoration only, hidden from screen readers, carrying no
 * text. It needs <BloodFilter /> on the same screen to look illustrated.
 */
export function Blood({ kind, className }: Props) {
  return <span className={`blood blood-${kind} ${className}`} aria-hidden="true" />;
}
