import { keyFor } from './keyboardLayout';

/** Weakness per key id (the unshifted character, ' ' for Space), from 0 (strong) to 1 (weakest). */
export type WeaknessMap = Readonly<Record<string, number>>;

/** The weakness for a key, clamped to 0..1. A missing or non-finite value gives 0. */
export function weaknessLevel(map: WeaknessMap, id: string): number {
  const value = Object.hasOwn(map, id) ? map[id] : undefined;
  if (value === undefined || !Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** True when the map has a finite weakness for the key. False means the key has no data. */
export function hasWeakness(map: WeaknessMap, id: string): boolean {
  return Object.hasOwn(map, id) && Number.isFinite(map[id]);
}

/** The number label for a weakness level: a whole percentage, 0 to 100. */
export function weaknessLabel(level: number): string {
  return String(Math.round(level * 100));
}

/**
 * Coach weakness scores (keyed by character) as a map keyed by keyboard key id. An upper-case
 * character lands on its key; when two characters share a key, the higher score is kept.
 * Characters not on the layout and non-finite scores are dropped.
 */
export function toWeaknessMap(scores: Readonly<Record<string, number>>): WeaknessMap {
  const byKey = new Map<string, number>();
  for (const [char, score] of Object.entries(scores)) {
    const key = keyFor(char);
    if (key === null || !Number.isFinite(score)) continue;
    const prev = byKey.get(key.id);
    byKey.set(key.id, prev === undefined ? score : Math.max(prev, score));
  }
  // Object.fromEntries defines own properties, so no key collides with the prototype.
  return Object.fromEntries(byKey);
}
