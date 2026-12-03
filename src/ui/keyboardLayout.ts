// US QWERTY layout as data. Character keys use their unshifted character as id.

export type KeyDef = {
  /** Unshifted character for character keys (' ' for Space), or a name such as 'ShiftLeft'. */
  readonly id: string;
  /** Text shown on the key. */
  readonly label: string;
  /** Accessible name. */
  readonly name: string;
  /** Character typed without Shift, or null for a modifier or control key. */
  readonly lower: string | null;
  /** Character typed with Shift, or null. */
  readonly upper: string | null;
  /** Relative width; a letter key is 1. */
  readonly width: number;
  /** A shorter label for narrow screens, where the full one would not fit the key. */
  readonly shortLabel?: string;
};

const SYMBOL_NAMES: Readonly<Record<string, string>> = {
  '`': 'Backtick',
  '-': 'Minus',
  '=': 'Equals',
  '[': 'Left bracket',
  ']': 'Right bracket',
  '\\': 'Backslash',
  ';': 'Semicolon',
  "'": 'Quote',
  ',': 'Comma',
  '.': 'Period',
  '/': 'Slash',
};

function charKey(lower: string, upper: string): KeyDef {
  const isLetter = lower >= 'a' && lower <= 'z';
  const label = isLetter ? upper : lower;
  const name = isLetter || (lower >= '0' && lower <= '9') ? label : (SYMBOL_NAMES[lower] ?? lower);
  return { id: lower, label, name, lower, upper, width: 1 };
}

function controlKey(id: string, label: string, width: number, name = label): KeyDef {
  return { id, label, name, lower: null, upper: null, width };
}

function row(lowers: string, uppers: string): KeyDef[] {
  return [...lowers].map((ch, i) => charKey(ch, uppers.charAt(i)));
}

export const QWERTY_ROWS: readonly (readonly KeyDef[])[] = [
  [...row('`1234567890-=', '~!@#$%^&*()_+'), { ...controlKey('Backspace', 'Backspace', 2), shortLabel: '\u232B' }],
  [controlKey('Tab', 'Tab', 1.5), ...row('qwertyuiop[]\\', 'QWERTYUIOP{}|')],
  [controlKey('CapsLock', 'Caps', 1.75, 'Caps Lock'), ...row("asdfghjkl;'", 'ASDFGHJKL:"'), controlKey('Enter', 'Enter', 2.25)],
  [controlKey('ShiftLeft', 'Shift', 2.25, 'Left Shift'), ...row('zxcvbnm,./', 'ZXCVBNM<>?'), controlKey('ShiftRight', 'Shift', 2.75, 'Right Shift')],
  [{ id: ' ', label: 'Space', name: 'Space', lower: ' ', upper: null, width: 6.25 }],
];

export type KeyTarget = { readonly id: string; readonly shift: boolean };

const BY_CHAR: ReadonlyMap<string, KeyTarget> = new Map(
  QWERTY_ROWS.flat().flatMap((k): [string, KeyTarget][] => [
    ...(k.lower !== null ? [[k.lower, { id: k.id, shift: false }] as [string, KeyTarget]] : []),
    ...(k.upper !== null ? [[k.upper, { id: k.id, shift: true }] as [string, KeyTarget]] : []),
  ]),
);

/** The key that types `char`, and whether Shift is needed. Null for a character not on the layout. */
export function keyFor(char: string): KeyTarget | null {
  return BY_CHAR.get(char) ?? null;
}

const BY_ID: ReadonlyMap<string, KeyDef> = new Map(QWERTY_ROWS.flat().map((k) => [k.id, k]));

/**
 * A character's name in words, for text and screen readers: "F", "Semicolon", "Space".
 * A letter uses its key's name in either case. Other shifted characters and characters not on
 * the layout are named by themselves.
 */
export function keyName(char: string): string {
  const def = BY_ID.get(char);
  if (def !== undefined) return def.name;
  const target = keyFor(char);
  const letter = target !== null && /^[a-z]$/.test(target.id) ? BY_ID.get(target.id) : undefined;
  return letter?.name ?? char;
}

/** Ids of the keys to highlight for `char`: its key, plus both Shift keys if needed. */
export function highlightedKeys(char: string | undefined): ReadonlySet<string> {
  const target = char === undefined ? null : keyFor(char);
  if (target === null) return new Set();
  return new Set(target.shift ? [target.id, 'ShiftLeft', 'ShiftRight'] : [target.id]);
}
