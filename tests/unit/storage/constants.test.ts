import { describe, expect, it } from 'vitest';
import { STORAGE_KEY } from '../../../src/storage/constants';

describe('storage constants', () => {
  it('uses one namespaced key', () => {
    expect(STORAGE_KEY).toBe('typo-mortem:progress');
  });
});
