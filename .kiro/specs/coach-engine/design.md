# Design: coach-engine

## Overview

The coach is a set of pure functions in `src/coach`. Every input is a plain value and every output is a new value. Nothing is mutated, nothing reads the clock and all randomness comes from a seed. The coach imports only types from `src/engine/index.ts`.

Data flow:

1. `mergeResult(history, result)` folds an engine `Result` into the key history (R2).
2. `weaknessScores(history)` scores every key that has attempts (R3).
3. `pickTargets(scores, history, allowedKeys)` picks up to 3 target keys (R4).
4. `generateDrill({ seed, allowedKeys, targetKeys, length })` builds the prescription (next drill) text (R5, R6).

Storage of the key history is out of scope here. It belongs to `src/storage`, which will save the plain-object history as JSON.

## Decisions from review

1. **Merging mean latency (R2.5).** The engine's `KeyStat` has `meanLatencyMs` but no sample count. The coach treats a non-null incoming mean as `attempts` samples. This overcounts by at most 1 sample per key per session, because the first character of a target has no sample. The approximation is accepted, and the engine does not change.
2. **The 2000 ms cut (R2.6, R3.4).** It applies at merge time. If a result's mean latency for a key is above 2000 ms, that latency contribution is skipped, but the key's attempts and errors are still merged. One long pause therefore never raises a key's long-term mean. Scoring keeps the same cut only as a guard for histories not built by `mergeResult`.
3. **Fewer than 3 scored keys (R4.3).** The remaining places are filled with allowed keys that have no attempts yet, in the order the allowed keys are given.
4. **Drill result (R5.7).** `generateDrill` returns `{ ok: true, text }` or `{ ok: false, error }`, as `createSession` does, and never throws.

## Modules

There is one module per responsibility, as structure.md requires.

| File | Responsibility | Requirements |
| --- | --- | --- |
| `constants.ts` | Every tunable number for scoring, targets and drills | R3.8 |
| `words.ts` | The word list | R1 |
| `random.ts` | Seeded random generator (mulberry32) and helpers | R5.5, R5.6 |
| `keyHistory.ts` | Key history type, `mergeResult`, `meanLatency` | R2 |
| `robustStats.ts` | `median` and `mad` | R3.3 |
| `weakness.ts` | `weaknessScores` | R3 |
| `targets.ts` | `pickTargets` | R4 |
| `pseudoWords.ts` | `pseudoWord` | R6 |
| `drill.ts` | `generateDrill` | R5, R6 |
| `index.ts` | Public exports | None |

## Constants (`constants.ts`)

```ts
export const ERROR_PRIOR_ERRORS = 1;       // errRate = (errors + 1) / (attempts + 4)
export const ERROR_PRIOR_ATTEMPTS = 4;
export const ERROR_WEIGHT = 0.65;
export const SLOW_WEIGHT = 0.35;
export const SLOW_SCALE = 2;               // slow = (latency − median) / (2 × max(MAD, 1))
export const MAD_FLOOR_MS = 1;
export const MAX_USABLE_LATENCY_MS = 2000;
export const TARGET_COUNT = 3;
export const TARGET_MIN_OCCURRENCES = 3;
export const MIN_WORD_POOL = 20;
export const MAX_DRILL_LENGTH = 1000;      // equals the engine's target limit
export const PSEUDO_WORD_MIN = 2;
export const PSEUDO_WORD_MAX = 5;
export const COVERAGE_WORD_MAX = 8;        // longest coverage token; drives the 27-per-target rule
export const REAL_WORD_SHARE = 0.3;        // share of real words in pseudo-word mode, when any fit
```

`ERROR_WEIGHT + SLOW_WEIGHT` is 1, and both parts are in [0, 1], so weakness stays in [0, 1].

## Types

```ts
import type { Result } from '../engine';

type KeyRecord = {
  readonly attempts: number;
  readonly errors: number;
  readonly latencySumMs: number;     // sum of (mean × weight) over merged sessions
  readonly latencySamples: number;   // weight; 0 means no latency yet
};

/** Keyed by the engine's KeyStat.char. A plain object, so storage can save it as JSON. */
type KeyHistory = Readonly<Record<string, KeyRecord>>;

/** Weakness per key, 0..1. Same shape as the UI's WeaknessMap. */
type WeaknessScores = Readonly<Record<string, number>>;

type DrillRequest = {
  readonly seed: number;
  readonly allowedKeys: readonly string[];
  readonly targetKeys: readonly string[];
  readonly length: number;
};

type DrillResult =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly error: 'no-allowed-keys' | 'invalid-length' };
```

All lookups use `Object.hasOwn`, so names such as `toString` are never read from the prototype.

## Behavior

### Word list (`words.ts`)
- `WORDS: readonly string[]`, about 600 entries, sorted alphabetically to make review and duplicate checks easy.
- Common everyday words only, written for this project. No proper nouns, brands, profanity or insults (R1.3, R1.4, branding-and-ip.md). Unit tests check the count, the `^[a-z]{3,8}$` shape, uniqueness and sorting. The content rule is checked by a hand review in the task.

### Random generator (`random.ts`)
- `createRng(seed): () => number` returns values in [0, 1) using mulberry32. The seed is normalized with `Number.isFinite(seed) ? seed >>> 0 : 0`.
- `randomInt(rng, min, max)` gives an integer in [min, max]. `pick(rng, items)` gives one item. `shuffle(rng, items)` is a Fisher-Yates shuffle on a copy.
- The generator keeps state in a closure, but each `generateDrill` call creates its own from the seed, so the call is deterministic (R5.6).

### mergeResult(history, result) (`keyHistory.ts`)
For each `KeyStat` in `result.keyStats`:
- `attempts += stat.attempts`, `errors += stat.errors` (R2.2).
- If `stat.meanLatencyMs` is a finite number from 0 to 2000 ms and `stat.attempts > 0`: `latencySumMs += mean × attempts` and `latencySamples += attempts` (R2.5, decision 1).
- A mean above 2000 ms, a negative or non-finite mean, or null adds no latency. The attempts and errors are still added (R2.6, decision 2).
- Non-finite or negative attempts and errors count as 0, and errors are clamped to attempts, so a bad result cannot corrupt the history.
- Keys not in the result are copied unchanged. A new object is returned, and the input is never mutated (R2.1).

Addition of whole counts is commutative, so attempts and errors do not depend on merge order (R2.4). Latency sums may differ in the last floating-point bits between orders, so properties compare them approximately.

`meanLatency(record)` returns `latencySumMs / latencySamples`, or `null` when `latencySamples` is 0 (R2.3).

### median and mad (`robustStats.ts`)
- `median(values)`: the middle value of the sorted values, or the mean of the two middle values for an even count. `null` for an empty list.
- `mad(values)`: `median(|x − median(values)|)`, or `null` for an empty list.

### weaknessScores(history) (`weakness.ts`)
1. Scored keys are those with `attempts ≥ 1` (R3.1). If a stored `errors` exceeds `attempts`, it is clamped to `attempts`, so errRate stays below 1.
2. Usable latencies are the non-null means of scored keys. `mergeResult` never produces a mean above 2000 ms, but a mean above 2000 ms is still treated as null, as a guard (R3.4, decision 2).
3. If there are none, every slowness is 0 (R3.5). Otherwise `m = median(usable)` and `d = max(mad(usable), 1)`.
4. Per key: `errRate = (errors + 1) / (attempts + 4)`. `slow` is 0 for a null or unusable mean, else `clamp((mean − m) / (2 × d), 0, 1)`. `weakness = 0.65 × errRate + 0.35 × slow` (R3.2, R3.3, R3.6).

More errors with the same attempts raise only errRate. Slowness and the median are unchanged because latencies are unchanged, so weakness never decreases (R3.7).

### pickTargets(scores, history, allowedKeys) (`targets.ts`)
- Candidates are the distinct allowed keys, except space, that have a score.
- They are sorted by weakness (highest first), then attempts (most first), then character code (lowest first), and up to 3 are taken (R4.1, R4.2).
- If fewer than 3 were taken, the rest are filled with allowed keys, except space, that have no attempts yet (missing from the history or with 0 attempts). They are taken in the order of `allowedKeys`, skipping duplicates (R4.3, decision 3).
- So the result has fewer than 3 keys only when there are fewer than 3 distinct allowed keys other than space (R4.4).

### pseudoWord(rng, chars, length, mustInclude?) (`pseudoWords.ts`)
- `length` characters, each picked from `chars`. If `mustInclude` is given, it is placed at a random position.

### generateDrill(request) (`drill.ts`)
1. **Validate.**
   - Allowed characters are the distinct entries of `allowedKeys` that are a single printable ASCII character (U+0021 to U+007E). Space is dropped because it is always the separator. If none remain, return `{ ok: false, error: 'no-allowed-keys' }` (R5.7, R5.8).
   - `max = min(floor(length), 1000)`. If `max` is not finite or below 1, return `{ ok: false, error: 'invalid-length' }` (R5.9).
   - Targets are the distinct `targetKeys` that are allowed characters, in their given order (R5.10).
2. **Pool.** Fitting words are the entries of `WORDS` whose letters are all allowed characters. With 20 or more, the drill uses **word mode**. Otherwise it uses **pseudo-word mode** (R6.1).
3. **Coverage tokens (R5.4).** For each target in order, while it occurs fewer than 3 times across the coverage tokens so far:
   - In word mode, pick a random fitting word that contains the target, if any.
   - Otherwise build a pseudo-word of 3 to 5 characters that includes the target (R6.2).
   - Add the token only if it fits in `max` with its separator. If it does not, stop covering this target.

   Each token is at most 8 characters and adds at least one occurrence, so each target needs at most 3 tokens of at most 9 characters with separators. That is at most `27 × targets − 1` characters, so with `max ≥ 27 × targets` all coverage tokens fit.
4. **Fill tokens.** While there is room for a separator and at least one more character:
   - In word mode, pick a random fitting word.
   - In pseudo-word mode, pick a random fitting real word with probability 0.3 if any exist, else build a pseudo-word of 2 to 5 characters.
   - If the pick does not fit, pick once more from the tokens of that kind that fit the remaining room. If none fit, stop.
5. **Never empty (R5.3).** If no tokens were added, use one pseudo-word of length `min(max, 2)`.
6. **Shuffle and join.** Shuffle all tokens with the seeded generator so targets are spread out, then join them with single spaces. Shuffling does not change the length.

The result has only allowed characters and single spaces, no leading or trailing space, length 1 to `max ≤ 1000`, and only printable ASCII, so it passes `validateTarget` (R5.1 to R5.3).

## Error handling
- `generateDrill` returns its two input errors as values and never throws.
- `mergeResult`, `weaknessScores` and `pickTargets` never throw. They skip non-finite numbers in their inputs, and every division has a non-zero denominator (`attempts + 4 ≥ 4`, `max(MAD, 1) ≥ 1`, `latencySamples > 0`).

## Purity and determinism

The engine's checks are extended to `src/coach` (R7):

- **No DOM types:** `tsconfig.engine.json` gets `"include": ["src/engine", "src/coach"]`. It already has `lib: ["ES2022"]` and `types: []`, and the `typecheck` script already runs it, so a `window` reference in `src/coach` fails typecheck.
- **Source scan:** `tests/unit/engine/purity.test.ts` moves to `tests/unit/purity.test.ts`. It globs `/src/engine/**/*.ts` and `/src/coach/**/*.ts`, and runs the same forbidden-pattern check on every file. A new rule fails any `src/coach` import from `../engine/` other than the index (R7.4). The existing fixtures stay, and one more checks that a coach file importing `../engine/session` is flagged.
- **Determinism:** tests pass fixed seeds or fast-check seeds. No test reads the clock.

## Testing strategy

Unit tests go in `tests/unit/coach/` and property tests in `tests/properties/coach/`, one file per property. Coach generators live in `tests/properties/coach/arbitraries.ts`:

- **Key stat:** a printable ASCII char, `attempts` 1 to 50, `errors` 0 to `attempts`, and a mean latency that is null, 0 to 2000, or above 2000 ms (to exercise the merge-time cut).
- **Result:** a list of key stats with distinct chars, wrapped in a `Result` with other fields fixed.
- **History:** the result of merging 0 to 5 generated results.
- **Drill request:** a seed (any integer), 1 to 12 allowed characters from printable ASCII, 0 to 3 targets drawn from them, and a length from 1 to 1200. A share of requests uses the home-row keys and a share uses many letters, so both word mode and pseudo-word mode are covered.

### Correctness properties

All are fast-check property tests. P1 to P7 were specified in review and are required.

| # | Property | How it is checked | Requirements | Status |
| --- | --- | --- | --- | --- |
| P1 | A drill always passes `validateTarget` | Every ok result from generated requests | R5.1, R5.3 | **Required** |
| P2 | A drill uses only allowed characters and single spaces, with no leading or trailing space, and has at most min(length, 1000) characters | Every ok result | R5.2, R5.3 | **Required** |
| P3 | Each target appears at least 3 times when min(length, 1000) ≥ 27 × targets | Requests filtered to that condition | R5.4, R6.2 | **Required** |
| P4 | The same request gives the same drill | Call twice and compare | R5.5, R5.6 | **Required** |
| P5 | Weakness is always in [0, 1] | Every score of generated histories | R3.1, R3.6 | **Required** |
| P6 | More errors with the same attempts never lowers weakness | Raise one key's errors (up to its attempts) and compare its score | R3.7 | **Required** |
| P7 | Merging results in any order gives the same attempts and errors | Merge a generated list and a shuffle of it, compare counts exactly and mean latency approximately | R2.4 | **Required** |
| P8 | `pickTargets` returns min(3, distinct allowed keys other than space) distinct allowed keys, never space; scored keys come first, sorted by weakness | Generated histories and allowed sets | R4 | Optional |
