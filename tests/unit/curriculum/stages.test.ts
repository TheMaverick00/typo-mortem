import { describe, expect, it } from 'vitest';
import { allowedKeys, getStage, lastStageId, STAGES } from '../../../src/curriculum/stages';

describe('STAGES', () => {
  it('matches the course table', () => {
    expect(STAGES.map((s) => ({ ...s, ownKeys: [...s.ownKeys] }))).toEqual([
      { id: 1, name: 'Home row', ownKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'], minAccuracy: 95, minWpm: 8 },
      { id: 2, name: 'Reach', ownKeys: ['g', 'h'], minAccuracy: 95, minWpm: 10 },
      {
        id: 3,
        name: 'Top row',
        ownKeys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
        minAccuracy: 95,
        minWpm: 12,
      },
    ]);
  });

  it('has ids 1 to n in order', () => {
    expect(STAGES.map((s) => s.id)).toEqual(STAGES.map((_, i) => i + 1));
    expect(lastStageId()).toBe(STAGES.length);
  });

  it('never gives a key to two stages, and never uses space as an own key', () => {
    const all = STAGES.flatMap((s) => s.ownKeys);
    expect(new Set(all).size).toBe(all.length);
    expect(all).not.toContain(' ');
  });

  it('is frozen, including each stage and its keys', () => {
    expect(Object.isFrozen(STAGES)).toBe(true);
    for (const s of STAGES) {
      expect(Object.isFrozen(s)).toBe(true);
      expect(Object.isFrozen(s.ownKeys)).toBe(true);
    }
  });
});

describe('getStage', () => {
  it('finds each stage by id', () => {
    for (const s of STAGES) expect(getStage(s.id)).toBe(s);
  });

  it.each([0, 4, 1.5, -1, Number.NaN, Infinity])('returns undefined for %s', (id) => {
    expect(getStage(id)).toBeUndefined();
  });

  it('does not read names from the prototype', () => {
    expect(getStage('toString' as unknown as number)).toBeUndefined();
  });
});

describe('allowedKeys', () => {
  it('gives stage 1 the home row and space', () => {
    expect(allowedKeys(getStage(1)!)).toEqual(['a', 's', 'd', 'f', 'j', 'k', 'l', ';', ' ']);
  });

  it('adds each earlier stage’s keys, in course order, then space', () => {
    expect(allowedKeys(getStage(2)!)).toEqual(['a', 's', 'd', 'f', 'j', 'k', 'l', ';', 'g', 'h', ' ']);
    const three = allowedKeys(getStage(3)!);
    expect(three).toHaveLength(21);
    expect(three.slice(10, 20)).toEqual(['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p']);
    expect(three[20]).toBe(' ');
  });

  it('has no duplicates for any stage', () => {
    for (const s of STAGES) {
      const keys = allowedKeys(s);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('returns a new array each call', () => {
    const s = getStage(1)!;
    expect(allowedKeys(s)).not.toBe(allowedKeys(s));
  });
});
