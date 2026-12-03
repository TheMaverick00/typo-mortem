// Public API of the coach. Pure TypeScript: no React, no DOM, no clock reads, no Math.random.
export { mergeResult, meanLatency } from './keyHistory';
export { weaknessScores } from './weakness';
export { pickTargets } from './targets';
export { generateDrill } from './drill';
export { buildAutopsy } from './autopsy';
export { WORDS } from './words';
export { createRng } from './random';
export type { Rng } from './random';
export { AUTOPSY_SITUATIONS, HOME_SITUATIONS, LINES, moodFor, NIGHTMARE_LINES, pickLine } from './lines';
export type { AutopsySituation, HomeSituation, Mood, Situation, Voice } from './lines';
export type { KeyRecord, KeyHistory } from './keyHistory';
export type { WeaknessScores } from './weakness';
export type { DrillRequest, DrillResult } from './drill';
export type {
  AutopsyInput,
  AutopsyReport,
  CauseOfDeath,
  Prescription,
  Prognosis,
  TimeOfDeath,
  Trend,
  TrendPoint,
  Vitals,
} from './autopsy';
