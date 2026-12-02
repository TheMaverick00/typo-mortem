import { describe, expect, it } from 'vitest';
import type { KeyHistory, KeyRecord } from '../../../src/coach/keyHistory';
import { pickTargets } from '../../../src/coach/targets';

const rec = (attempts: number): KeyRecord => ({ attempts, errors: 0, latencySumMs: 0, latencySamples: 0 });

describe('pickTargets', () => {
  it('takes the 3 weakest keys, highest first', () => {
    const scores = { a: 0.1, s: 0.9, d: 0.5, f: 0.7, j: 0.2 };
    const history: KeyHistory = { a: rec(5), s: rec(5), d: rec(5), f: rec(5), j: rec(5) };
    expect(pickTargets(scores, history, ['a', 's', 'd', 'f', 'j'])).toEqual(['s', 'f', 'd']);
  });

  it('breaks ties by more attempts, then by lower character code', () => {
    const scores = { a: 0.5, s: 0.5, d: 0.5, f: 0.5 };
    const history: KeyHistory = { a: rec(3), s: rec(9), d: rec(3), f: rec(3) };
    // s has the most attempts; a, d and f tie on attempts, so a (97) and d (100) beat f (102).
    expect(pickTargets(scores, history, ['f', 'd', 's', 'a'])).toEqual(['s', 'a', 'd']);
  });

  it('never picks space, and skips keys that are not allowed', () => {
    const scores = { ' ': 1, q: 0.99, a: 0.3, s: 0.2, d: 0.1, f: 0.05 };
    const history: KeyHistory = { ' ': rec(9), q: rec(9), a: rec(9), s: rec(9), d: rec(9), f: rec(9) };
    expect(pickTargets(scores, history, [' ', 'a', 's', 'd', 'f'])).toEqual(['a', 's', 'd']);
  });

  it('fills with unattempted allowed keys in the given order, skipping duplicates', () => {
    const scores = { k: 0.4 };
    const history: KeyHistory = { k: rec(2), l: rec(0) };
    expect(pickTargets(scores, history, [' ', 'j', 'j', 'k', 'l', 'm'])).toEqual(['k', 'j', 'l']);
  });

  it('fills every place when nothing has been scored yet', () => {
    expect(pickTargets({}, {}, ['f', 'j', 'd', 'k'])).toEqual(['f', 'j', 'd']);
  });

  it('returns only the allowed keys other than space when there are fewer than 3', () => {
    expect(pickTargets({ f: 0.3 }, { f: rec(4) }, ['f', ' ', 'j', 'f'])).toEqual(['f', 'j']);
    expect(pickTargets({}, {}, [' '])).toEqual([]);
    expect(pickTargets({}, {}, [])).toEqual([]);
  });

  it('does not read keys from the prototype', () => {
    expect(pickTargets({}, {}, ['toString', 'a'])).toEqual(['toString', 'a']);
  });

  it('does not change its inputs', () => {
    const allowed = Object.freeze(['d', 's', 'a']);
    const scores = Object.freeze({ a: 0.1, s: 0.2, d: 0.3 });
    pickTargets(scores, {}, allowed);
    expect(allowed).toEqual(['d', 's', 'a']);
  });
});
