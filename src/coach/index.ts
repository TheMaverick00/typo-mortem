// Public API of the coach. Pure TypeScript: no React, no DOM, no clock reads, no Math.random.
export { mergeResult, meanLatency } from './keyHistory';
export { weaknessScores } from './weakness';
export { pickTargets } from './targets';
export { generateDrill } from './drill';
export { WORDS } from './words';
export type { KeyRecord, KeyHistory } from './keyHistory';
export type { WeaknessScores } from './weakness';
export type { DrillRequest, DrillResult } from './drill';
