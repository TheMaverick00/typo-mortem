/** Weakness per key id (the unshifted character, ' ' for Space), from 0 (strong) to 1 (weakest). */
export type WeaknessMap = Readonly<Record<string, number>>;

/** The weakness for a key, clamped to 0..1. A missing or non-finite value gives 0. */
export function weaknessLevel(map: WeaknessMap, id: string): number {
  const value = Object.hasOwn(map, id) ? map[id] : undefined;
  if (value === undefined || !Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** The number label for a weakness level: a whole percentage, 0 to 100. */
export function weaknessLabel(level: number): string {
  return String(Math.round(level * 100));
}
