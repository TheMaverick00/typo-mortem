// Every tunable number for the curriculum and the progress model.

/** Target length of a generated lesson, in characters. */
export const LESSON_LENGTH = 120;

/** The last this many results (lessons and drills) of a stage must all meet its thresholds to unlock the next stage. */
export const PASSES_TO_UNLOCK = 2;

/** Saved results kept in progress. Older ones are dropped. */
export const MAX_RESULTS = 200;
