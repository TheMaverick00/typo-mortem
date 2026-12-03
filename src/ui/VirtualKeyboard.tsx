import type { CSSProperties } from 'react';
import { highlightedKeys, QWERTY_ROWS, type KeyDef } from './keyboardLayout';
import { hasWeakness, weaknessLabel, weaknessLevel, type WeaknessMap } from './weakness';
import './keyboard.css';

type Props = {
  /** The next expected character. Its key glows; Shift glows too when needed. */
  readonly nextChar?: string | undefined;
  /** Weakness per key id, 0..1. When given, every character key shows its number, or a dash with no data. */
  readonly weakness?: WeaknessMap | undefined;
  /** Key id of the case's cause of death (weakest key). It gets a slow ring and says so. */
  readonly causeKey?: string | undefined;
  /**
   * Nightmare mode, during a lesson: ids of keys with an error this case (session). They crack
   * and bleed, and say so. Their label stays readable.
   */
  readonly possessed?: ReadonlySet<string> | undefined;
};

/** A US QWERTY keyboard. Display only: it never takes input or focus. */
export function VirtualKeyboard({ nextChar, weakness, causeKey, possessed }: Props) {
  const next = highlightedKeys(nextChar);
  return (
    <div className="vk" role="group" aria-label="Keyboard">
      {QWERTY_ROWS.map((row, r) => (
        <ul className="vk-row" key={r}>
          {row.map((key) => (
            <Key
              key={key.id}
              def={key}
              isNext={next.has(key.id)}
              isCause={key.id === causeKey}
              isPossessed={possessed?.has(key.id) ?? false}
              weakness={weakness}
            />
          ))}
        </ul>
      ))}
    </div>
  );
}

/** Shown instead of a number on a character key with no data. */
export const NO_DATA_MARK = '–';

type KeyProps = { def: KeyDef; isNext: boolean; isCause: boolean; isPossessed: boolean; weakness: WeaknessMap | undefined };

function Key({ def, isNext, isCause, isPossessed, weakness }: KeyProps) {
  const showsWeakness = weakness !== undefined && def.lower !== null;
  const known = showsWeakness && hasWeakness(weakness, def.id);
  const level = known ? weaknessLevel(weakness, def.id) : 0;
  const number = known ? weaknessLabel(level) : NO_DATA_MARK;

  let label = def.name;
  if (isNext) label += ', next key';
  if (known) label += `, weakness ${number} percent`;
  else if (showsWeakness) label += ', no data';
  if (isCause) label += ', cause of death (weakest key)';
  if (isPossessed) label += ', missed this case (session)';

  const className = ['vk-key', isNext && 'is-next', known && 'has-weakness', showsWeakness && !known && 'no-data', isCause && 'is-cause', isPossessed && 'is-possessed']
    .filter(Boolean)
    .join(' ');
  const style = { '--key-width': def.width, '--weakness': level } as CSSProperties;

  return (
    <li className={className} style={style} aria-label={label}>
      {isPossessed && <Cracks />}
      <span className="vk-label" aria-hidden="true">
        {def.shortLabel === undefined ? (
          def.label
        ) : (
          <>
            <span className="vk-label-full">{def.label}</span>
            <span className="vk-label-short">{def.shortLabel}</span>
          </>
        )}
      </span>
      {showsWeakness && (
        <span className="vk-number" aria-hidden="true">
          {number}
        </span>
      )}
    </li>
  );
}

/**
 * Cracks in the top corners and blood pooling along the bottom edge with one short drip. Kept
 * out of the middle band where the label sits (and the number's corner), and drawn under them.
 */
function Cracks() {
  return (
    <svg className="vk-cracks" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path className="vk-crack" d="M0 6 L12 14 L8 24 M12 14 L26 8 M100 18 L88 22 L92 26 M88 22 L80 10" />
      <path className="vk-blood" d="M0 86 Q25 82 50 86 T100 85 L100 100 L0 100 Z" />
      <path className="vk-drip" d="M58 98 Q62 98 62 104 Q62 109 59 109 Q56 109 56 104 Q56 98 58 98 Z" />
    </svg>
  );
}
