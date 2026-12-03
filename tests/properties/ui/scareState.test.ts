import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { initialScare, scareReducer, type ScareEvent } from '../../../src/ui/scareState';

const eventsArb = fc.array(fc.constantFrom<ScareEvent>('dismiss', 'timeout'), { maxLength: 10 });

describe('scareReducer (property)', () => {
  it('shows at most once: after any events, a failed case is done or still showing only with no events', () => {
    fc.assert(
      fc.property(fc.boolean(), eventsArb, (failed, events) => {
        const end = events.reduce(scareReducer, initialScare(failed));
        if (!failed) expect(end).toBe('none');
        else expect(end).toBe(events.length === 0 ? 'showing' : 'done');
      }),
    );
  });
});
