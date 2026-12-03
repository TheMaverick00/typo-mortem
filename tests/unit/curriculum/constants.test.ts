import { describe, expect, it } from 'vitest';
import { LESSON_LENGTH, MAX_RESULTS } from '../../../src/curriculum/constants';

describe('curriculum constants', () => {
  it('has the agreed values', () => {
    expect(LESSON_LENGTH).toBe(120);
    expect(MAX_RESULTS).toBe(200);
  });
});
