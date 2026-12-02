import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { generateDrill } from '../../../src/coach/drill';
import { drillRequestArb } from './arbitraries';

/** Targets the drill must cover: distinct, and never space (space is only a separator). */
const targetsOf = (targetKeys: readonly string[]) => [...new Set(targetKeys)].filter((k) => k !== ' ');

describe('P3: each target appears at least 3 times when the length allows', () => {
  it('holds whenever min(length, 1000) is at least 27 × targets', () => {
    fc.assert(
      fc.property(
        drillRequestArb.filter((r) => Math.min(r.length, 1000) >= 27 * targetsOf(r.targetKeys).length),
        (request) => {
          const result = generateDrill(request);
          if (!result.ok) return;
          for (const target of targetsOf(request.targetKeys)) {
            expect([...result.text].filter((c) => c === target).length).toBeGreaterThanOrEqual(3);
          }
        },
      ),
    );
  });
});
