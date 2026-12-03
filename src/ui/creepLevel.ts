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

/** At full darkness the overhead light keeps this much of its brightness... */
export const LIGHT_MIN_OPACITY = 0.15;
/** ...and this much of its width. */
export const LIGHT_MIN_WIDTH = 0.4;

/**
 * The overhead light as the darkness creeps in: 1 and 1 at level 0, falling evenly to
 * LIGHT_MIN_OPACITY and LIGHT_MIN_WIDTH at level 1. The light only ever gets dimmer and
 * narrower, so page text only gains contrast.
 */
export function lightOut(level: number): { readonly opacity: number; readonly width: number } {
  const l = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0;
  return { opacity: 1 - l * (1 - LIGHT_MIN_OPACITY), width: 1 - l * (1 - LIGHT_MIN_WIDTH) };
}