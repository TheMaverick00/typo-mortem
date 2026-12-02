# Requirements: coach-engine

## Introduction

Pure TypeScript coaching logic in `src/coach`. It keeps long-term per-key statistics, scores each key's weakness, picks the keys to practise and generates seeded drill text. The UI uses it for the autopsy report (summary), the heatmap and the prescription (next drill). It follows the same purity rules as `src/engine`: no React, no DOM, no clock and no `Math.random`.

## Glossary

- **Result:** the engine's `Result` for an ended session, including its `keyStats`.
- **Key:** one character as the engine reports it in `KeyStat.char`, for example `f`, `F`, `;` or `" "`.
- **Key history:** long-term statistics per key, merged from many results.
- **Allowed keys:** the characters a stage lets the learner type. Space is always allowed as a word separator and is never a target.
- **Target keys:** the keys a drill must practise.
- **Weakness:** a score from 0 (strong) to 1 (weakest) for one key.
- **Word list:** the built-in list of common English words in `src/coach/words.ts`.
- **Pseudo-word:** a short generated string made only of allowed keys.
- **Seed:** a number that fully determines a drill's random choices.

## Requirements

### R1 Word list
**User story:** As a learner, I want drills made of real, friendly words, so that practice feels like reading.

1. THE coach SHALL export from `src/coach/words.ts` a list of about 600 (550 to 650) distinct words.
2. THE coach SHALL include only words of 3 to 8 lowercase letters a to z.
3. THE coach SHALL NOT include proper nouns, brand names, profanity or insults.
4. THE word list SHALL be written for this project and SHALL NOT be copied from a third-party list.

### R2 Long-term key stats
**User story:** As a learner, I want the coach to remember my keys across sessions, so that advice reflects more than one attempt.

1. WHEN a result is recorded, THE coach SHALL merge its per-key stats into the key history and return a new key history. The old one SHALL stay unchanged.
2. THE coach SHALL add a result's attempts and errors to each key's totals.
3. THE coach SHALL keep a mean latency per key. IF a key has no latency samples, THEN its mean latency SHALL be null.
4. THE merged attempts and errors SHALL be the same whatever order results are merged in.
5. THE coach SHALL weight an incoming mean latency by the key's attempts in that result, because the engine does not report a sample count. This approximation is accepted.
6. IF a result's mean latency for a key is above 2000 ms, THEN THE coach SHALL skip that latency contribution and SHALL still merge the key's attempts and errors.

### R3 Weakness score
**User story:** As a learner, I want my weakest keys found fairly, so that I practise what actually needs work.

1. THE coach SHALL compute a weakness score in [0, 1] for every key in the history with at least one attempt, and no score for other keys.
2. THE coach SHALL compute `errRate = (errors + 1) / (attempts + 4)`.
3. THE coach SHALL compute `slow = clamp((latency − median) / (2 × max(MAD, 1)), 0, 1)`, where median and MAD are taken over the usable mean latencies of all scored keys.
4. Latencies above 2000 ms SHALL be excluded at merge time (R2.6). A null mean latency SHALL count as 0 slowness and SHALL be left out of the median and MAD. As a guard against a stored history that was not built by `mergeResult`, a mean above 2000 ms SHALL be treated the same way as null.
5. IF no key has a usable latency, THEN every key's slowness SHALL be 0.
6. THE coach SHALL compute `weakness = 0.65 × errRate + 0.35 × slow`.
7. WHEN a key's errors increase while its attempts and all latencies stay the same, its weakness SHALL NOT decrease.
8. THE coach SHALL keep every constant in R3, R4, R5 and R6 in one file, `src/coach/constants.ts`.

### R4 Target keys
**User story:** As a learner, I want the prescription (next drill) to focus on a few keys, so that I can see progress.

1. THE coach SHALL pick as targets the 3 allowed keys with the highest weakness, never including space.
2. THE coach SHALL break ties by more attempts first, then by lower character code.
3. IF fewer than 3 allowed keys have a weakness score, THEN THE coach SHALL fill the remaining places with allowed keys that have no attempts yet, in the order the allowed keys are given, never including space.
4. THE coach SHALL return fewer than 3 targets only when there are fewer than 3 allowed keys other than space.

### R5 Drill generation
**User story:** As a learner, I want a drill that drills my weak keys and that I can repeat, so that practice is focused and fair.

1. `generateDrill({ seed, allowedKeys, targetKeys, length })` SHALL return text that passes the engine's `validateTarget`.
2. THE drill SHALL contain only allowed keys and spaces, with single spaces between words and no leading or trailing space.
3. THE drill SHALL never be empty and SHALL have at most min(length, 1000) characters.
4. WHEN min(length, 1000) is at least 27 × the number of target keys, THE drill SHALL contain each target key at least 3 times. Below that, it SHALL include as many as fit.
5. THE generator SHALL use a seeded random generator and SHALL NOT use `Math.random`.
6. WHEN called twice with the same inputs, THE generator SHALL return the same text.
7. THE generator SHALL return `{ ok: true, text }` on success and `{ ok: false, error }` on failure, and SHALL NOT throw.
8. IF no allowed key other than space is a printable ASCII character, THEN THE generator SHALL return the error `'no-allowed-keys'`.
9. IF min(length, 1000) is not a finite number of at least 1, THEN THE generator SHALL return the error `'invalid-length'`.
10. THE generator SHALL ignore target keys that are not allowed keys.

### R6 Pseudo-words
**User story:** As a learner on an early stage, I want drills even when few real words fit my keys, so that every stage has practice.

1. IF fewer than 20 words from the word list use only allowed keys, THEN THE generator SHALL build pseudo-words from the allowed keys.
2. THE generator SHALL also use a pseudo-word for a target key that appears in no fitting word, such as `;`.

### R7 Purity and determinism
**User story:** As a developer, I want the coach to be as testable as the engine, so that its advice is reproducible.

1. Code in `src/coach` SHALL NOT import React or React DOM and SHALL NOT use DOM APIs, `Date.now`, `new Date`, `performance.now` or `Math.random`.
2. The source-scan purity test SHALL cover `src/coach` as well as `src/engine`.
3. The no-DOM typecheck SHALL cover `src/coach` as well as `src/engine`.
4. Code in `src/coach` SHALL import from the engine only through `src/engine/index.ts`.
