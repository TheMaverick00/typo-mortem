import { describe, expect, it } from 'vitest';
import { isFailedCase, lastFailedStage, NIGHTMARE_PASS_ACCURACY } from '../../../src/ui/nightmare';

describe('isFailedCase', () => {
  it('fails any Nightmare case under 100% accuracy', () => {
    expect(NIGHTMARE_PASS_ACCURACY).toBe(100);
    expect(isFailedCase('nightmare', 99.99)).toBe(true);
    expect(isFailedCase('nightmare', 0)).toBe(true);
    expect(isFailedCase('nightmare', 100)).toBe(false);
  });

  it('never fails a Haunted case', () => {
    expect(isFailedCase('haunted', 0)).toBe(false);
    expect(isFailedCase('haunted', 50)).toBe(false);
  });

  it('treats a non-finite accuracy as failed in Nightmare mode only', () => {
    expect(isFailedCase('nightmare', Number.NaN)).toBe(true);
    expect(isFailedCase('haunted', Number.NaN)).toBe(false);
  });
});

describe('lastFailedStage', () => {
  it('is the stage of the latest case when it failed', () => {
    expect(lastFailedStage('nightmare', [{ stageId: 1, accuracy: 100 }, { stageId: 2, accuracy: 97 }])).toBe(2);
  });

  it('is null when the latest case was perfect, even after older failures', () => {
    expect(lastFailedStage('nightmare', [{ stageId: 2, accuracy: 80 }, { stageId: 1, accuracy: 100 }])).toBeNull();
  });

  it('is null with no cases, and always in Haunted mode', () => {
    expect(lastFailedStage('nightmare', [])).toBeNull();
    expect(lastFailedStage('haunted', [{ stageId: 2, accuracy: 10 }])).toBeNull();
  });
});
