import type { Session } from '../engine';
import { keyFor } from './keyboardLayout';

/**
 * The possessed keys (Nightmare mode, during a lesson): the id of every key with an error in
 * this case (session), meaning the key for each passage position where a wrong key was pressed,
 * including the current one. Positions only gain errors, so a key stays possessed until the
 * case ends. Characters not on the layout are left out.
 */
export function possessedKeys(session: Session): ReadonlySet<string> {
  const ids = new Set<string>();
  const chars = [...session.target];
  session.errorAtMs.forEach((at, i) => {
    if (at === null || at === undefined) return;
    const target = keyFor(chars[i] ?? '');
    if (target !== null) ids.add(target.id);
  });
  return ids;
}