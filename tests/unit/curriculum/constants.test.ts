import { describe, expect, it } from 'vitest';
import { LESSON_LENGTH, MAX_RESULTS, PASSES_TO_UNLOCK } from '../../../src/curriculum/constants';

describe('curriculum constants', () => {
  it('has the agreed values', () => {
    expect(LESSON_LENGTH).toBe(120);
    expect(PASSES_TO_UNLOCK).toBe(2);
    expect(MAX_RESULTS).toBe(200);
  });
});
