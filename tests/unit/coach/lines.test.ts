import { describe, expect, it } from 'vitest';
import {
  AUTOPSY_SITUATIONS,
  HOME_SITUATIONS,
  LINES,
  moodFor,
  NIGHTMARE_LINES,
  pickLine,
  type Situation,
} from '../../../src/coach/lines';

const ALL: readonly Situation[] = [...HOME_SITUATIONS, ...AUTOPSY_SITUATIONS];

/** Themed words and the plain words they must be paired with, in brackets right after. */
const THEMED: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bcase\b/gi, 'session'],
  [/\bautopsy report\b/gi, 'summary'],
  [/\bcause of death\b/gi, 'weakest key'],
  [/\bprognosis\b/gi, 'trend'],
  [/\bprescription\b/gi, 'next drill'],
  [/\bmorgue\b/gi, 'home'],
  [/\btoe tags?\b/gi, 'stage card'],
  [/\bdrawers?\b/gi, 'stage'],
  [/\bcoroner\b/gi, 'coach'],
];

describe.each([
  ['LINES', LINES],
  ['NIGHTMARE_LINES', NIGHTMARE_LINES],
] as const)('%s', (_name, set) => {
  const every = ALL.flatMap((s) => set[s]);

  it('has 10 situations with 6 lines each, 60 in all, none repeated', () => {
    expect(Object.keys(set).sort()).toEqual([...ALL].sort());
    for (const s of ALL) expect(set[s]).toHaveLength(6);
    expect(every).toHaveLength(60);
    expect(new Set(every).size).toBe(60);
  });

  it('keeps every line short: 70 characters or fewer, and at most 2 sentences', () => {
    for (const line of every) {
      expect(line.length, line).toBeLessThanOrEqual(70);
      expect(line.split(/[.!?](?:\s|$)/).filter((p) => p.trim() !== '').length, line).toBeLessThanOrEqual(2);
    }
  });

  it('pairs every themed word with its plain word in brackets', () => {
    for (const line of every) {
      for (const [pattern, plain] of THEMED) {
        for (const match of line.matchAll(pattern)) {
          const after = line.slice(match.index! + match[0].length);
          expect(after.startsWith(` (${plain}`), `"${match[0]}" in: ${line}`).toBe(true);
        }
      }
    }
  });

  it('has no gore and no shaming words', () => {
    const banned = /\b(blood|bloody|gore|guts|corpse|kill|stupid|lazy|terrible|awful|useless|bad)\b/i;
    for (const line of every) expect(line, line).not.toMatch(banned);
  });
});

describe('the two sets', () => {
  it('share no lines', () => {
    const haunted = new Set(ALL.flatMap((s) => LINES[s]));
    for (const line of ALL.flatMap((s) => NIGHTMARE_LINES[s])) expect(haunted.has(line), line).toBe(false);
  });
});

describe('moodFor', () => {
  it('is alarmed only for a case with many errors', () => {
    expect(moodFor('autopsy-heavy-errors')).toBe('alarmed');
    for (const s of ALL.filter((x) => x !== 'autopsy-heavy-errors')) expect(moodFor(s)).toBe('calm');
  });
});

describe('pickLine', () => {
  it('returns a line from the situation, the same for the same seed', () => {
    expect(LINES['autopsy-clean']).toContain(pickLine('autopsy-clean', 7));
    expect(pickLine('home-returning', 42)).toBe(pickLine('home-returning', 42));
  });

  it('reaches every line of a situation across seeds', () => {
    const seen = new Set(Array.from({ length: 200 }, (_, seed) => pickLine('home-first-visit', seed)));
    expect(seen.size).toBe(6);
  });

  it('speaks from the Nightmare set in the Nightmare voice, and Haunted by default', () => {
    for (let seed = 0; seed < 50; seed++) {
      expect(NIGHTMARE_LINES['autopsy-clean']).toContain(pickLine('autopsy-clean', seed, 'nightmare'));
      expect(pickLine('home-returning', seed)).toBe(pickLine('home-returning', seed, 'haunted'));
    }
  });

  it('treats a non-finite seed like 0', () => {
    expect(pickLine('autopsy-clean', Number.NaN)).toBe(pickLine('autopsy-clean', 0));
  });
});
