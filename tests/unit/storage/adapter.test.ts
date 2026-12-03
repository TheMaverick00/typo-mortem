import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryAdapter } from '../../../src/storage/adapter';
import { createLocalStorageAdapter } from '../../../src/storage/localStorageAdapter';

describe('createMemoryAdapter', () => {
  it('reads null for a missing key and reads back what was written', () => {
    const adapter = createMemoryAdapter();
    expect(adapter.read('k')).toEqual({ ok: true, value: null });
    expect(adapter.write('k', 'v')).toEqual({ ok: true });
    expect(adapter.read('k')).toEqual({ ok: true, value: 'v' });
  });

  it('starts from initial values without sharing them', () => {
    const initial = { k: 'start' };
    const adapter = createMemoryAdapter(initial);
    adapter.write('k', 'changed');
    expect(adapter.read('k')).toEqual({ ok: true, value: 'changed' });
    expect(initial.k).toBe('start');
  });

  it('keeps separate stores per adapter', () => {
    const a = createMemoryAdapter();
    a.write('k', 'v');
    expect(createMemoryAdapter().read('k')).toEqual({ ok: true, value: null });
  });
});

/** A tiny Web Storage stand-in. */
function fakeStorage(overrides: Partial<{ getItem: (k: string) => string | null; setItem: (k: string, v: string) => void }> = {}) {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    ...overrides,
  };
}

describe('createLocalStorageAdapter', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

  afterEach(() => {
    vi.unstubAllGlobals();
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it('reads and writes through a working localStorage', () => {
    vi.stubGlobal('localStorage', fakeStorage());
    const adapter = createLocalStorageAdapter();
    expect(adapter.read('k')).toEqual({ ok: true, value: null });
    expect(adapter.write('k', 'v')).toEqual({ ok: true });
    expect(adapter.read('k')).toEqual({ ok: true, value: 'v' });
  });

  it('reports failure when localStorage is missing', () => {
    vi.stubGlobal('localStorage', undefined);
    const adapter = createLocalStorageAdapter();
    expect(adapter.read('k')).toEqual({ ok: false });
    expect(adapter.write('k', 'v')).toEqual({ ok: false });
  });

  it('reports failure when reading the localStorage property throws', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('SecurityError');
      },
    });
    const adapter = createLocalStorageAdapter();
    expect(() => adapter.read('k')).not.toThrow();
    expect(adapter.read('k')).toEqual({ ok: false });
    expect(adapter.write('k', 'v')).toEqual({ ok: false });
  });

  it('reports failure when getItem or setItem throws', () => {
    vi.stubGlobal(
      'localStorage',
      fakeStorage({
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      }),
    );
    const adapter = createLocalStorageAdapter();
    expect(adapter.read('k')).toEqual({ ok: false });
    expect(adapter.write('k', 'v')).toEqual({ ok: false });
  });

  it('reads the storage on each call, so later availability is picked up', () => {
    vi.stubGlobal('localStorage', undefined);
    const adapter = createLocalStorageAdapter();
    expect(adapter.read('k')).toEqual({ ok: false });
    vi.stubGlobal('localStorage', fakeStorage());
    expect(adapter.write('k', 'v')).toEqual({ ok: true });
  });
});
