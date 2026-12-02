import { describe, expect, it } from 'vitest';
import { HOME_ROW_CHARS, HOME_ROW_PASSAGE } from '../../../src/curriculum';
import { createSession } from '../../../src/engine';

describe('HOME_ROW_PASSAGE', () => {
  it('uses only a s d f j k l ; and space', () => {
    const allowed = new Set(['a', 's', 'd', 'f', 'j', 'k', 'l', ';', ' ']);
    const outside = [...HOME_ROW_PASSAGE].filter((ch) => !allowed.has(ch));
    expect(outside).toEqual([]);
  });

  it('matches HOME_ROW_CHARS exactly', () => {
    expect([...HOME_ROW_CHARS].sort()).toEqual(['a', 's', 'd', 'f', 'j', 'k', 'l', ';', ' '].sort());
  });

  it('uses every home-row character at least once', () => {
    for (const ch of HOME_ROW_CHARS) expect(HOME_ROW_PASSAGE).toContain(ch);
  });

  it('is accepted by the engine', () => {
    expect(createSession(HOME_ROW_PASSAGE).ok).toBe(true);
  });
});
