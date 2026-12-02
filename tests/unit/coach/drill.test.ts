import { describe, expect, it } from 'vitest';
import { generateDrill, type DrillRequest, type DrillResult } from '../../../src/coach/drill';
import { WORDS } from '../../../src/coach/words';
import { validateTarget } from '../../../src/engine/validateTarget';

const HOME = [...'asdfjkl; '];
const MANY = [...'asdfjklghetiruon '];

const req = (over: Partial<DrillRequest> = {}): DrillRequest => ({
  seed: 1,
  allowedKeys: HOME,
  targetKeys: [],
  length: 100,
  ...over,
});

function textOf(result: DrillResult): string {
  if (!result.ok) throw new Error(`expected ok, got ${result.error}`);
  return result.text;
}

const count = (text: string, char: string) => [...text].filter((c) => c === char).length;
const words = new Set(WORDS);

describe('generateDrill errors', () => {
  it.each([
    ['an empty list', []],
    ['only spaces', [' ', ' ']],
    ['only non-ASCII characters', ['é', 'ß', '→']],
    ['only control or multi-character keys', ['\t', '\n', 'ab']],
  ])('returns no-allowed-keys for %s', (_name, allowedKeys) => {
    expect(generateDrill(req({ allowedKeys }))).toEqual({ ok: false, error: 'no-allowed-keys' });
  });

  it.each([
    ['0', 0],
    ['a negative length', -5],
    ['NaN', Number.NaN],
    ['a fraction below 1', 0.9],
  ])('returns invalid-length for %s', (_name, length) => {
    expect(generateDrill(req({ length }))).toEqual({ ok: false, error: 'invalid-length' });
  });

  it('caps a length above 1000', () => {
    const text = textOf(generateDrill(req({ allowedKeys: MANY, length: 5000 })));
    expect(text.length).toBeLessThanOrEqual(1000);
    expect(text.length).toBeGreaterThan(990);
  });
});

describe('generateDrill modes', () => {
  it('uses pseudo-words for the home-row keys', () => {
    const tokens = textOf(generateDrill(req({ length: 300 }))).split(' ');
    expect(tokens.some((t) => !words.has(t))).toBe(true);
  });

  it('uses only real words when many letters are allowed', () => {
    const tokens = textOf(generateDrill(req({ allowedKeys: MANY, length: 300 }))).split(' ');
    for (const t of tokens) expect(words.has(t)).toBe(true);
  });

  it('puts ; in 3 times through pseudo-words, even in word mode', () => {
    const allowedKeys = [...MANY, ';'];
    for (const seed of [1, 2, 3, 4, 5]) {
      const text = textOf(generateDrill(req({ seed, allowedKeys, targetKeys: [';'], length: 27 })));
      expect(count(text, ';')).toBeGreaterThanOrEqual(3);
    }
  });

  it('covers each target at least 3 times when the length allows', () => {
    const text = textOf(generateDrill(req({ targetKeys: ['k', ';', 'a'], length: 81 })));
    for (const t of ['k', ';', 'a']) expect(count(text, t)).toBeGreaterThanOrEqual(3);
  });

  it('ignores target keys that are not allowed', () => {
    const text = textOf(generateDrill(req({ targetKeys: ['q', 'z'], length: 200 })));
    expect(text).not.toMatch(/[qz]/);
  });
});

describe('generateDrill output', () => {
  it('gives a one-character drill for a length of 1', () => {
    const text = textOf(generateDrill(req({ length: 1, targetKeys: [';'] })));
    expect(text).toHaveLength(1);
    expect(HOME).toContain(text);
    expect(text).not.toBe(' ');
  });

  it('floors a fractional length', () => {
    expect(textOf(generateDrill(req({ length: 2.9 }))).length).toBeLessThanOrEqual(2);
  });

  it('passes validateTarget for a range of requests', () => {
    for (const allowedKeys of [HOME, MANY, ['f'], ['!', '~', ' ']]) {
      for (const length of [1, 2, 3, 10, 27, 100, 1000]) {
        const text = textOf(generateDrill(req({ seed: length, allowedKeys, targetKeys: allowedKeys.slice(0, 2), length })));
        expect(validateTarget(text)).toEqual({ ok: true });
        expect(text).not.toMatch(/^ | $| {2}/);
      }
    }
  });

  it('gives the same text for the same request', () => {
    const r = req({ seed: 123, targetKeys: ['j', ';'], length: 200 });
    expect(generateDrill(r)).toEqual(generateDrill(r));
  });

  it('matches known output for fixed seeds', () => {
    expect(generateDrill({ seed: 42, allowedKeys: HOME, targetKeys: [';', 'k'], length: 60 })).toEqual({
      ok: true,
      text: 'faa add fl;s k;a; jl sksd kds;k ask fka jsdda aslf saadf ;lf',
    });
    expect(generateDrill({ seed: 7, allowedKeys: MANY, targetKeys: ['e', 'k'], length: 60 })).toEqual({
      ok: true,
      text: 'ladder knee angle sand far look free tree dress kettle list',
    });
  });
});
