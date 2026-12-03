// Public API of the curriculum. Pure TypeScript: no React, no DOM, no clock reads, no Math.random.
export { HOME_ROW_CHARS, HOME_ROW_PASSAGE } from './homeRow';
export { LESSON_LENGTH, MAX_RESULTS, PASSES_TO_UNLOCK } from './constants';
export { STAGES, getStage, allowedKeys, lastStageId } from './stages';
export { toSavedResult } from './results';
export { meetsThresholds, nextUnlockedStage } from './unlock';
export { rotateTargets, generateLesson } from './lesson';
export { defaultProgress, recordResult, resetProgress } from './progress';
export type { Stage } from './stages';
export type { ResultKind, ResultMeta, SavedResult } from './results';
export type { LessonResult } from './lesson';
export type { Mode, Settings, Progress } from './progress';
