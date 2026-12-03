import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultProgress, type Progress } from '../../../src/curriculum';
import { createMemoryAdapter, saveProgress, STORAGE_KEY } from '../../../src/storage';
import { App } from '../../../src/ui/App';
import { render, text } from './render';

/** A localStorage stand-in holding `stored` under the progress key. */
function stubStorage(stored: string | null) {
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => (key === STORAGE_KEY ? stored : null),
    setItem: () => {},
  });
}

function encoded(progress: Progress): string | null {
  const adapter = createMemoryAdapter();
  saveProgress(adapter, progress);
  const read = adapter.read(STORAGE_KEY);
  return read.ok ? read.value : null;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('App (render)', () => {
  it('asks the first-run question on a first visit, with no notice', () => {
    stubStorage(null);
    const html = render(App, {});
    expect(html).toContain('Choose your mode');
    expect(html).not.toContain('role="status"');
  });

  it('opens on the Morgue once the first-run question is answered', () => {
    const base = defaultProgress();
    stubStorage(encoded({ ...base, settings: { ...base.settings, firstRunAnswered: true } }));
    const html = render(App, {});
    expect(html).toContain('>Typo Mortem</h1>');
    expect(text(html)).toContain('The Morgue ( home )');
    expect(html).toContain('<div class="notice-area" role="status"></div>');
  });

  it('falls back to defaults, and so to the first-run question, for a corrupt save', () => {
    stubStorage('{not json');
    expect(render(App, {})).toContain('Choose your mode');
  });

  it('starts from defaults when storage is unavailable', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(text(render(App, {}))).toContain('Choose your mode');
  });
});
