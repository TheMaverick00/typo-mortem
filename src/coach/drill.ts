import {
  COVERAGE_WORD_MAX,
  MAX_DRILL_LENGTH,
  MIN_WORD_POOL,
  PSEUDO_WORD_MAX,
  PSEUDO_WORD_MIN,
  REAL_WORD_SHARE,
  TARGET_MIN_OCCURRENCES,
} from './constants';
import { pseudoWord } from './pseudoWords';
import { createRng, pick, randomInt, shuffle, type Rng } from './random';
import { WORDS } from './words';

export type DrillRequest = {
  readonly seed: number;
  readonly allowedKeys: readonly string[];
  readonly targetKeys: readonly string[];
  readonly length: number;
};

export type DrillResult =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly error: 'no-allowed-keys' | 'invalid-length' };

/** Coverage pseudo-words are 3 to 5 characters, so each still carries some context around the target. */
const COVERAGE_PSEUDO_MIN = 3;

/** A single printable ASCII character other than space (U+0021 to U+007E). */
function isDrillChar(key: string): boolean {
  if (key.length !== 1) return false;
  const code = key.charCodeAt(0);
  return code >= 0x21 && code <= 0x7e;
}

function occurrences(tokens: readonly string[], char: string): number {
  let n = 0;
  for (const token of tokens) for (const c of token) if (c === char) n++;
  return n;
}

/** Tokens joined by single spaces, tracking the joined length. */
class TokenList {
  readonly tokens: string[] = [];
  private used = 0;
  private readonly max: number;

  constructor(max: number) {
    this.max = max;
  }

  /** Characters left for the next token, after its separator. */
  room(): number {
    return this.max - this.used - (this.tokens.length > 0 ? 1 : 0);
  }

  /** Adds the token if it fits and reports whether it did. */
  tryAdd(token: string): boolean {
    if (token.length === 0 || token.length > this.room()) return false;
    this.used += token.length + (this.tokens.length > 0 ? 1 : 0);
    this.tokens.push(token);
    return true;
  }
}

/** A pseudo-word of PSEUDO_WORD_MIN to PSEUDO_WORD_MAX characters that fits `room`, or null. */
function fittingPseudoWord(rng: Rng, chars: readonly string[], room: number): string | null {
  const top = Math.min(PSEUDO_WORD_MAX, room);
  return top < PSEUDO_WORD_MIN ? null : pseudoWord(rng, chars, randomInt(rng, PSEUDO_WORD_MIN, top));
}

/** A real word that fits `room`, or null. */
function fittingWord(rng: Rng, words: readonly string[], room: number): string | null {
  const short = words.filter((w) => w.length <= room);
  return short.length === 0 ? null : pick(rng, short);
}

/**
 * Builds the prescription (next drill) text from a seed. The same request always gives the same text.
 * Uses real words when at least 20 fit the allowed keys, otherwise pseudo-words. Each target key
 * appears at least 3 times when min(length, 1000) is at least 27 × the number of targets.
 * Never throws: invalid input is reported as an error value.
 */
export function generateDrill(request: DrillRequest): DrillResult {
  const chars = [...new Set(request.allowedKeys)].filter(isDrillChar);
  if (chars.length === 0) return { ok: false, error: 'no-allowed-keys' };

  const max = Math.min(Math.floor(request.length), MAX_DRILL_LENGTH);
  if (!Number.isFinite(max) || max < 1) return { ok: false, error: 'invalid-length' };

  const charSet = new Set(chars);
  const targets = [...new Set(request.targetKeys)].filter((k) => charSet.has(k));
  const fitting = WORDS.filter((w) => [...w].every((c) => charSet.has(c)));
  const wordMode = fitting.length >= MIN_WORD_POOL;
  const rng = createRng(request.seed);
  const list = new TokenList(max);

  // Coverage: each target at least TARGET_MIN_OCCURRENCES times, as far as the length allows.
  for (const target of targets) {
    const withTarget = wordMode ? fitting.filter((w) => w.length <= COVERAGE_WORD_MAX && w.includes(target)) : [];
    while (occurrences(list.tokens, target) < TARGET_MIN_OCCURRENCES) {
      const token =
        withTarget.length > 0
          ? pick(rng, withTarget)
          : pseudoWord(rng, chars, randomInt(rng, COVERAGE_PSEUDO_MIN, PSEUDO_WORD_MAX), target);
      if (!list.tryAdd(token)) break;
    }
  }

  // Fill the rest of the length.
  while (list.room() >= 1) {
    const useWord = wordMode || (fitting.length > 0 && rng() < REAL_WORD_SHARE);
    const first = useWord ? pick(rng, fitting) : fittingPseudoWord(rng, chars, PSEUDO_WORD_MAX);
    if (first !== null && list.tryAdd(first)) continue;
    const retry = useWord ? fittingWord(rng, fitting, list.room()) : fittingPseudoWord(rng, chars, list.room());
    if (retry === null || !list.tryAdd(retry)) break;
  }

  // Never empty: a length of 1 still gets one character.
  if (list.tokens.length === 0) list.tryAdd(pseudoWord(rng, chars, Math.min(max, PSEUDO_WORD_MIN)));

  return { ok: true, text: shuffle(rng, list.tokens).join(' ') };
}
