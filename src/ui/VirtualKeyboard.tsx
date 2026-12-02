import type { CSSProperties } from 'react';
import { highlightedKeys, QWERTY_ROWS, type KeyDef } from './keyboardLayout';
import { weaknessLabel, weaknessLevel, type WeaknessMap } from './weakness';
import './keyboard.css';

type Props = {
  /** The next expected character. Its key glows; Shift glows too when needed. */
  readonly nextChar?: string | undefined;
  /** Weakness per key id, 0..1. When given, every character key shows its number. */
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

function Key({ def, isNext, weakness }: { def: KeyDef; isNext: boolean; weakness: WeaknessMap | undefined }) {
  const hasWeakness = weakness !== undefined && def.lower !== null;
  const level = hasWeakness ? weaknessLevel(weakness, def.id) : 0;
  const number = weaknessLabel(level);

  let label = def.name;
  if (isNext) label += ', next key';
  if (hasWeakness) label += `, weakness ${number} percent`;

  const className = ['vk-key', isNext && 'is-next', hasWeakness && 'has-weakness'].filter(Boolean).join(' ');
  const style = { '--key-width': def.width, '--weakness': level } as CSSProperties;

  return (
    <li className={className} style={style} aria-label={label}>
      <span className="vk-label" aria-hidden="true">{def.label}</span>
      {hasWeakness && (
        <span className="vk-number" aria-hidden="true">
          {number}
        </span>
      )}
    </li>
  );
}
