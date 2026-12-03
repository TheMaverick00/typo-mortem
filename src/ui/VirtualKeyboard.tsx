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
};

/** A US QWERTY keyboard. Display only: it never takes input or focus. */
export function VirtualKeyboard({ nextChar, weakness, causeKey }: Props) {
  const next = highlightedKeys(nextChar);
  return (
    <div className="vk" role="group" aria-label="Keyboard">
      {QWERTY_ROWS.map((row, r) => (
        <ul className="vk-row" key={r}>
          {row.map((key) => (
            <Key key={key.id} def={key} isNext={next.has(key.id)} isCause={key.id === causeKey} weakness={weakness} />
          ))}
        </ul>
      ))}
    </div>
  );
}

/** Shown instead of a number on a character key with no data. */
export const NO_DATA_MARK = '–';

type KeyProps = { def: KeyDef; isNext: boolean; isCause: boolean; weakness: WeaknessMap | undefined };

function Key({ def, isNext, isCause, weakness }: KeyProps) {
  const showsWeakness = weakness !== undefined && def.lower !== null;
  const known = showsWeakness && hasWeakness(weakness, def.id);
  const level = known ? weaknessLevel(weakness, def.id) : 0;
  const number = known ? weaknessLabel(level) : NO_DATA_MARK;

  let label = def.name;
  if (isNext) label += ', next key';
  if (known) label += `, weakness ${number} percent`;
  else if (showsWeakness) label += ', no data';
  if (isCause) label += ', cause of death (weakest key)';

  const className = ['vk-key', isNext && 'is-next', known && 'has-weakness', showsWeakness && !known && 'no-data', isCause && 'is-cause']
    .filter(Boolean)
    .join(' ');
  const style = { '--key-width': def.width, '--weakness': level } as CSSProperties;

  return (
    <li className={className} style={style} aria-label={label}>
      <span className="vk-label" aria-hidden="true">{def.label}</span>
      {showsWeakness && (
        <span className="vk-number" aria-hidden="true">
          {number}
        </span>
      )}
    </li>
  );
}
