import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { generateLesson } from '../../../src/curriculum/lesson';
import { allowedKeys, getStage } from '../../../src/curriculum/stages';
import { createSession } from '../../../src/engine';
import { stageIdArb } from './arbitraries';

describe('P5: a lesson only uses the stage’s allowed characters', () => {
  it('every stage and seed gives engine-valid text of at most 120 allowed characters', () => {
    fc.assert(
      fc.property(stageIdArb, fc.integer(), (stageId, seed) => {
        const result = generateLesson(stageId, seed);
        expect(result.ok).toBe(true);
        if (!result.ok) return;
        const allowed = new Set(allowedKeys(getStage(stageId)!));
        for (const c of result.text) expect(allowed.has(c)).toBe(true);
        expect(result.text.length).toBeGreaterThan(0);
        expect(result.text.length).toBeLessThanOrEqual(120);
        expect(createSession(result.text).ok).toBe(true);
        expect(generateLesson(stageId, seed)).toEqual(result);
      }),
    );
  });
});
