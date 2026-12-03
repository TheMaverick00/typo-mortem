import { describe, expect, it } from 'vitest';
import { defaultProgress, type Progress, type SavedResult } from '../../../src/curriculum';
import { decodeProgress, encodeProgress } from '../../../src/storage/codec';

const saved = (over: Partial<SavedResult> = {}): SavedResult => ({
  stageId: 1,
  kind: 'lesson',
  finishedAt: 1_700_000_000_000,
  wpm: 12.5,
  accuracy: 96.2,
  errorCount: 3,
  durationMs: 60_000,
  keyStats: [
    { char: 'f', attempts: 4, errors: 1, meanLatencyMs: 210.5 },
    { char: ';', attempts: 2, errors: 0, meanLatencyMs: null },
  ],
  errorTimeline: [1, 0, 2],
  ...over,
});

const full: Progress = {
  schemaVersion: 1,
  unlockedStage: 2,
  results: [saved(), saved({ kind: 'drill', stageId: 2 })],
  keyHistory: { f: { attempts: 9, errors: 2, latencySumMs: 1800, latencySamples: 9 } },
  settings: { sound: true, mode: 'nightmare', firstRunAnswered: true },
};

/** Encodes `full`, applies `edit` to the parsed JSON, and decodes the result. */
function decodeEdited(edit: (doc: Record<string, any>) => void) {
  const doc = JSON.parse(encodeProgress(full));
  edit(doc);
  return decodeProgress(JSON.stringify(doc));
}

describe('encodeProgress and decodeProgress', () => {
  it('round-trips default progress and full progress', () => {
    expect(decodeProgress(encodeProgress(defaultProgress()))).toEqual({ ok: true, progress: defaultProgress() });
    expect(decodeProgress(encodeProgress(full))).toEqual({ ok: true, progress: full });
  });

  it.each([
    ['invalid JSON', '{"schemaVersion":'],
    ['an empty string', ''],
    ['null', 'null'],
    ['an array', '[]'],
    ['a number', '42'],
  ])('rejects %s', (_name, text) => {
    expect(decodeProgress(text)).toEqual({ ok: false });
  });

  it.each<[string, (doc: Record<string, any>) => void]>([
    ['another schema version', (d) => (d.schemaVersion = 2)],
    ['a missing schema version', (d) => delete d.schemaVersion],
    ['unlockedStage 0', (d) => (d.unlockedStage = 0)],
    ['unlockedStage 4', (d) => (d.unlockedStage = 4)],
    ['a fractional unlockedStage', (d) => (d.unlockedStage = 1.5)],
    ['results that are not an array', (d) => (d.results = {})],
    ['an unknown stage id', (d) => (d.results[0].stageId = 9)],
    ['an unknown kind', (d) => (d.results[0].kind = 'test')],
    ['a negative wpm', (d) => (d.results[0].wpm = -1)],
    ['a string wpm', (d) => (d.results[0].wpm = '12')],
    ['accuracy above 100', (d) => (d.results[0].accuracy = 100.1)],
    ['a non-finite number (null after JSON)', (d) => (d.results[0].durationMs = null)],
    ['a missing finishedAt', (d) => delete d.results[0].finishedAt],
    ['errors above attempts', (d) => (d.results[0].keyStats[0].errors = 5)],
    ['a fractional attempts', (d) => (d.results[0].keyStats[0].attempts = 1.5)],
    ['a negative mean latency', (d) => (d.results[0].keyStats[0].meanLatencyMs = -1)],
    ['a non-string char', (d) => (d.results[0].keyStats[0].char = 1)],
    ['a fractional timeline count', (d) => (d.results[0].errorTimeline = [0.5])],
    ['a key history that is an array', (d) => (d.keyHistory = [])],
    ['a negative key history count', (d) => (d.keyHistory.f.attempts = -1)],
    ['a bad mode', (d) => (d.settings.mode = 'calm')],
    ['a missing setting', (d) => delete d.settings.firstRunAnswered],
    ['a non-boolean sound', (d) => (d.settings.sound = 'off')],
    ['missing settings', (d) => delete d.settings],
  ])('rejects %s', (_name, edit) => {
    expect(decodeEdited(edit)).toEqual({ ok: false });
  });

  it('drops unknown extra fields', () => {
    const result = decodeEdited((d) => {
      d.extra = 1;
      d.results[0].note = 'x';
      d.settings.volume = 9;
      d.keyHistory.f.colour = 'red';
    });
    expect(result).toEqual({ ok: true, progress: full });
  });

  it('keeps a __proto__ key in the key history as ordinary data', () => {
    const text = encodeProgress(full).replace(
      '"keyHistory":{',
      '"keyHistory":{"__proto__":{"attempts":1,"errors":0,"latencySumMs":0,"latencySamples":0},',
    );
    const result = decodeProgress(text);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Object.hasOwn(result.progress.keyHistory, '__proto__')).toBe(true);
    expect(Object.getPrototypeOf(result.progress.keyHistory)).toBe(Object.prototype);
  });

  it('keeps only the latest 200 stored results', () => {
    const many = Array.from({ length: 205 }, (_, i) => saved({ finishedAt: i }));
    const result = decodeProgress(encodeProgress({ ...full, results: many }));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.progress.results).toHaveLength(200);
    expect(result.progress.results[0]!.finishedAt).toBe(5);
  });
});
