import { describe, expect, it } from 'vitest';
import { generateDrill } from '../../../src/coach';
import { generateLesson, rotateTargets } from '../../../src/curriculum/lesson';
import { allowedKeys, STAGES } from '../../../src/curriculum/stages';

const HOME = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];

describe('rotateTargets', () => {
  it('keeps the order for seed 0 and for seed n', () => {
    expect(rotateTargets(HOME, 0)).toEqual(HOME);
    expect(rotateTargets(HOME, 8)).toEqual(HOME);
  });

  it('rotates left by seed mod n', () => {
    expect(rotateTargets(HOME, 1)).toEqual(['s', 'd', 'f', 'j', 'k', 'l', ';', 'a']);
    expect(rotateTargets(HOME, 9)).toEqual(rotateTargets(HOME, 1));
  });

  it('uses the non-negative remainder for a negative seed', () => {
    expect(rotateTargets(HOME, -1)).toEqual([';', 'a', 's', 'd', 'f', 'j', 'k', 'l']);
  });

  it('uses the whole part of a fractional seed', () => {
    expect(rotateTargets(HOME, 1.9)).toEqual(rotateTargets(HOME, 1));
  });

  it.each([Number.NaN, Infinity, -Infinity])('does not rotate for %s', (seed) => {
    expect(rotateTargets(HOME, seed)).toEqual(HOME);
  });

  it('handles an empty list and never changes its input', () => {
    expect(rotateTargets([], 5)).toEqual([]);
    const keys = Object.freeze(['g', 'h']);
    expect(rotateTargets(keys, 1)).toEqual(['h', 'g']);
    expect(keys).toEqual(['g', 'h']);
  });

  it('puts a different own key last for each seed from 0 to n - 1', () => {
    for (const stage of STAGES) {
      const n = stage.ownKeys.length;
      const lasts = Array.from({ length: n }, (_, seed) => rotateTargets(stage.ownKeys, seed).at(-1));
      expect(new Set(lasts).size).toBe(n);
    }
  });
});

describe('generateLesson', () => {
  it('passes rotated own keys, allowed keys and a length of 120 to the coach', () => {
    for (const stage of STAGES) {
      for (const seed of [0, 1, 7, -3, 123456]) {
        const expected = generateDrill({
          seed,
          allowedKeys: allowedKeys(stage),
          targetKeys: rotateTargets(stage.ownKeys, seed),
          length: 120,
        });
        expect(generateLesson(stage.id, seed)).toEqual(expected);
      }
    }
  });

  it.each([0, 4, Number.NaN])('returns unknown-stage for stage %s', (id) => {
    expect(generateLesson(id, 1)).toEqual({ ok: false, error: 'unknown-stage' });
  });

  it('gives the same text for the same seed, and different text across seeds', () => {
    expect(generateLesson(1, 42)).toEqual(generateLesson(1, 42));
    const texts = new Set([1, 2, 3, 4, 5].map((seed) => JSON.stringify(generateLesson(1, seed))));
    expect(texts.size).toBeGreaterThan(1);
  });

  it('includes g and h at least 3 times each in stage 2', () => {
    for (const seed of [0, 1, 2, 99]) {
      const result = generateLesson(2, seed);
      if (!result.ok) throw new Error(result.error);
      for (const key of ['g', 'h']) expect([...result.text].filter((c) => c === key).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('stays within 120 characters', () => {
    for (const stage of STAGES) {
      const result = generateLesson(stage.id, 5);
      expect(result.ok && result.text.length <= 120 && result.text.length > 100).toBe(true);
    }
  });
});
