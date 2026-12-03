import { describe, expect, it } from 'vitest';
import * as coach from '../../../src/coach';
import type { DrillRequest, DrillResult, KeyHistory, KeyRecord, WeaknessScores } from '../../../src/coach';

describe('coach public API', () => {
  it('exports exactly the public names', () => {
    expect(Object.keys(coach).sort()).toEqual(
      [
        'AUTOPSY_SITUATIONS',
        'HOME_SITUATIONS',
        'LINES',
        'WORDS',
        'buildAutopsy',
        'createRng',
        'generateDrill',
        'meanLatency',
        'mergeResult',
        'moodFor',
        'NIGHTMARE_LINES',
        'pickLine',
        'pickTargets',
        'weaknessScores',
      ].sort(),
    );
  });

  it('exports the public types', () => {
    const record: KeyRecord = { attempts: 1, errors: 0, latencySumMs: 100, latencySamples: 1 };
    const history: KeyHistory = { f: record };
    const scores: WeaknessScores = coach.weaknessScores(history);
    const request: DrillRequest = {
      seed: 1,
      allowedKeys: ['f', 'j', ' '],
      targetKeys: coach.pickTargets(scores, history, ['f', 'j', ' ']),
      length: 30,
    };
    const result: DrillResult = coach.generateDrill(request);
    expect(result.ok).toBe(true);
  });
});
