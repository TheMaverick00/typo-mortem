import type { KeyEventFields } from './toKeyInput';

/**
 * During an active lesson, every single-character key with no Ctrl, Alt or Meta held is
 * blocked, including wrong keys and Space. This stops page scrolling and quick-find.
 * Named keys such as Tab, Backspace and F5, and shortcuts with a modifier, pass through.
 */
export function shouldPreventDefault(event: Pick<KeyEventFields, 'key' | 'ctrlKey' | 'altKey' | 'metaKey'>): boolean {
  if (event.ctrlKey || event.altKey || event.metaKey) return false;
  return [...event.key].length === 1;
}
