import type { CSSProperties } from 'react';
import { highlightedKeys, QWERTY_ROWS, type KeyDef } from './keyboardLayout';
import { hasWeakness, weaknessLabel, weaknessLevel, type WeaknessMap } from './weakness';
import './keyboard.css';

type Props = {
  /** The next expected character. Its key glows; Shift glows too when needed. */
  readonly nextChar?: string | undefined;
  /** Weakness per key id, 0..1. When given, every character key shows its number, or a dash with no data. */
  readonly weakness?: WeaknessMap | undefined;
};

/** A US QWERTY keyboard. Display only: it never takes input or focus. */
export function VirtualKeyboard({ nextChar, weakness }: Props) {
  const next = highlightedKeys(nextChar);
  return (
    <div className="vk" role="group" aria-label="Keyboard">
      {QWERTY_ROWS.map((row, r) => (
        <ul className="vk-row" key={r}>
          {row.map((key) => (
            <Key key={key.id} def={key} isNext={next.has(key.id)} weakness={weakness} />
          ))}
        </ul>
      ))}
    </div>
  );
}

/** Shown instead of a number on a character key with no data. */
export const NO_DATA_MARK = '–';

function Key({ def, isNext, weakness }: { def: KeyDef; isNext: boolean; weakness: WeaknessMap | undefined }) {
  const showsWeakness = weakness !== undefined && def.lower !== null;
  const known = showsWeakness && hasWeakness(weakness, def.id);
  const level = known ? weaknessLevel(weakness, def.id) : 0;
  const number = known ? weaknessLabel(level) : NO_DATA_MARK;

  let label = def.name;
  if (isNext) label += ', next key';
  if (known) label += `, weakness ${number} percent`;
  else if (showsWeakness) label += ', no data';

  const className = ['vk-key', isNext && 'is-next', known && 'has-weakness', showsWeakness && !known && 'no-data']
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
