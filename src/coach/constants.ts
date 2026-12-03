// Every tunable number for the coach: weakness scoring, targets and drills.

/** errRate = (errors + ERROR_PRIOR_ERRORS) / (attempts + ERROR_PRIOR_ATTEMPTS). */
export const ERROR_PRIOR_ERRORS = 1;
export const ERROR_PRIOR_ATTEMPTS = 4;

/** weakness = ERROR_WEIGHT × errRate + SLOW_WEIGHT × slow. The weights sum to 1. */
export const ERROR_WEIGHT = 0.65;
export const SLOW_WEIGHT = 0.35;

/** slow = clamp((latency − median) / (SLOW_SCALE × max(MAD, MAD_FLOOR_MS)), 0, 1). */
export const SLOW_SCALE = 2;
export const MAD_FLOOR_MS = 1;

/** A session's mean latency for a key above this is skipped at merge time. */
export const MAX_USABLE_LATENCY_MS = 2000;

/** Number of target keys per prescription (next drill). */
export const TARGET_COUNT = 3;

/** Minimum occurrences of each target key in a drill, when the length allows. */
export const TARGET_MIN_OCCURRENCES = 3;

/** Below this many fitting words, drills use pseudo-words. */
export const MIN_WORD_POOL = 20;

/** Longest drill, in characters. Equals the engine's target limit. */
export const MAX_DRILL_LENGTH = 1000;

/** Pseudo-word length range for fill tokens. */
export const PSEUDO_WORD_MIN = 2;
export const PSEUDO_WORD_MAX = 5;

/** Longest coverage token. Drives the rule that 27 characters per target always fit 3 occurrences. */
export const COVERAGE_WORD_MAX = 8;

/** Share of real words among fill tokens in pseudo-word mode, when any real word fits. */
export const REAL_WORD_SHARE = 0.3;
/** Width of one error-timeline slice for the time of death (worst 5 seconds). Equals the engine's bucket width. */
export const SLICE_MS = 5000;
/** Prognosis (trend) uses at most this many of the latest lesson results... */
export const PROGNOSIS_WINDOW = 5;
/** ...and needs at least this many. */
export const PROGNOSIS_MIN_RESULTS = 3;
/** Fitted change across the window that counts as movement: WPM, and accuracy points. */
export const PROGNOSIS_WPM_STEP = 1;
export const PROGNOSIS_ACCURACY_STEP = 2;
/** Prescription (next drill) length. At least 27 × TARGET_COUNT, so every target appears 3 times. */
export const PRESCRIPTION_LENGTH = 120;
