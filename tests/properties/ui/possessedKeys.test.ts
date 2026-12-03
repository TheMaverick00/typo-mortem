import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { applyEvent, createSession, type EngineEvent } from '../../../src/engine';
import { keyFor } from '../../../src/ui/keyboardLayout';
import { possessedKeys } from '../../../src/ui/possessedKeys';

const key = (k: string, timestamp: number): EngineEvent => ({
  type: 'key',
  key: k,
  timestamp,
  repeat: false,
  isComposing: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
});

const target = fc.stringMatching(/^[a-z;]{1,20}$/);
const presses = fc.array(fc.constantFrom(...'asdfjkl;x'), { maxLength: 40 });

describe('possessed keys (property)', () => {
  it('only ever grows as the case goes on, and only holds keys from the passage', () => {
    fc.assert(
      fc.property(target, presses, (t, keys) => {
        const created = createSession(t);
        if (!created.ok) return;
        let session = created.session;
        let before = possessedKeys(session);
        const allowed = new Set([...t].map((c) => keyFor(c)?.id));
        keys.forEach((k, i) => {
          session = applyEvent(session, key(k, i * 50));
          const after = possessedKeys(session);
          for (const id of before) expect(after.has(id)).toBe(true);
          for (const id of after) expect(allowed.has(id)).toBe(true);
          before = after;
        });
      }),
    );
  });
});