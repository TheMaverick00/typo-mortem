// Content checks for the course data and the Coroner's words, run by the
// .kiro/hooks/content-check-on-save.json hook whenever that data is saved. Each failure names
// the offending entries, so the report can say exactly what to fix.
import { describe, expect, it } from 'vitest';
import { LINES, NIGHTMARE_LINES, WORDS, type Situation } from '../../src/coach';
import { STAGES } from '../../src/curriculum';

/** Every value that appears more than once, once each. */
function duplicates(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const v of values) (seen.has(v) ? dupes : seen).add(v);
  return [...dupes];
}

const allLines = (set: Readonly<Record<Situation, readonly string[]>>) => Object.values(set).flat();

describe('words (src/coach/words.ts)', () => {
  it('has no duplicate words', () => {
    expect(duplicates(WORDS), 'duplicate words').toEqual([]);
  });

  it('has only lowercase letters a to z in every word', () => {
    expect(
      WORDS.filter((w) => !/^[a-z]+$/.test(w)),
      'words that are not lowercase letters only',
    ).toEqual([]);
  });
});

describe('Coroner lines (src/coach/lines.ts)', () => {
  it('has no duplicate lines in the Haunted set', () => {
    expect(duplicates(allLines(LINES)), 'duplicate Haunted lines').toEqual([]);
  });

  it('has no duplicate lines in the Nightmare set', () => {
    expect(duplicates(allLines(NIGHTMARE_LINES)), 'duplicate Nightmare lines').toEqual([]);
  });

  it('shares no lines between the two sets', () => {
    const haunted = new Set(allLines(LINES));
    expect(
      allLines(NIGHTMARE_LINES).filter((l) => haunted.has(l)),
      'lines in both the Haunted and Nightmare sets',
    ).toEqual([]);
  });
});

describe('stage thresholds (src/curriculum)', () => {
  const ordered = [...STAGES].sort((a, b) => a.id - b.id);
  const pairs = ordered.slice(1).map((s, i) => [ordered[i]!, s] as const);

  it('raises the WPM threshold at every stage', () => {
    expect(
      pairs
        .filter(([prev, next]) => !(next.minWpm > prev.minWpm))
        .map(([prev, next]) => `stage ${next.id} minWpm ${next.minWpm} is not above stage ${prev.id} minWpm ${prev.minWpm}`),
      'WPM thresholds that do not increase',
    ).toEqual([]);
  });

  it('never lowers the accuracy threshold', () => {
    expect(
      pairs
        .filter(([prev, next]) => next.minAccuracy < prev.minAccuracy)
        .map(
          ([prev, next]) =>
            `stage ${next.id} minAccuracy ${next.minAccuracy} is below stage ${prev.id} minAccuracy ${prev.minAccuracy}`,
        ),
      'accuracy thresholds that go down',
    ).toEqual([]);
  });
});
