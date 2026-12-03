import type { Mode } from '../curriculum';

/** Errors that bring the creeping darkness to full strength. */
export const CREEP_STEPS = 8;

/**
 * How far the Nightmare darkness has crept in from the side edges during a lesson, from 0 (none)
 * to 1 (full). One step per error, capped at CREEP_STEPS. Haunted mode is always 0. Negative,
 * fractional or non-finite counts are treated safely.
 */
export function creepLevel(mode: Mode, errorCount: number): number {
  if (mode !== 'nightmare' || !Number.isFinite(errorCount) || errorCount <= 0) return 0;
  return Math.min(Math.floor(errorCount), CREEP_STEPS) / CREEP_STEPS;
}
