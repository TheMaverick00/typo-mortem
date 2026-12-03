import { describe, expect, it } from 'vitest';
import { applyEvent, createSession, type EngineEvent, type Session } from '../../../src/engine';
import { Lesson } from '../../../src/ui/Lesson';
import { MID_SCARE_TEXT, MidScare } from '../../../src/ui/MidScare';
import {
  keystrokeOutcome,
  MID_SCARE_COOLDOWN_MS,
  MID_SCARE_MAX,
  MID_SCARE_SHOW_MS,
  MID_SCARE_START,
  MID_SCARE_MISSES,
  midScareCooldownOver,
  midScareKind,
  midScareStep,
  segmentHitsRect,
  SPIDER_COUNT,
  spiderPaths,
  type Keystroke,
  type MidScareState,
} from '../../../src/ui/midScareTrigger';
import { count, noop, render } from './render';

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

function start(target: string): Session {
  const created = createSession(target);
  if (!created.ok) throw new Error('bad target');
  return created.session;
}

/** Runs outcomes through the step, all at `now` with no earlier scare unless given. */
function run(outcomes: Keystroke[], mode: 'haunted' | 'nightmare' = 'nightmare', lastScareAt: number | null = null) {
  let state: MidScareState = MID_SCARE_START;
  const triggers: number[] = [];
  outcomes.forEach((outcome, i) => {
    const step = midScareStep(state, { mode, outcome, now: 100_000, lastScareAt });
    state = step.state;
    if (step.trigger) triggers.push(i);
  });
  return { state, triggers };
}

describe('keystrokeOutcome', () => {
  it('is correct when the cursor moves on, wrong when a key is counted but it stays, else ignored', () => {
    const s0 = start('asdf');
    const right = applyEvent(s0, key('a', 0));
    const wrong = applyEvent(right, key('x', 100));
    const blurred = applyEvent(wrong, { type: 'blur', timestamp: 200 });
    expect(keystrokeOutcome(s0, right)).toBe('correct');
    expect(keystrokeOutcome(right, wrong)).toBe('wrong');
    expect(keystrokeOutcome(wrong, blurred)).toBe('ignored');
    expect(keystrokeOutcome(s0, s0)).toBe('ignored');
  });
});

describe('midScareStep', () => {
  it('triggers on the 3rd wrong key, then resets the count', () => {
    expect(MID_SCARE_MISSES).toBe(3);
    const { state, triggers } = run(['wrong', 'wrong', 'wrong']);
    expect(triggers).toEqual([2]);
    expect(state).toEqual({ misses: 0, count: 1 });
  });

  it('counts wrong keys in total: correct and ignored keys in between never reset it', () => {
    expect(run(['wrong', 'correct', 'wrong', 'correct', 'correct', 'wrong']).triggers).toEqual([5]);
    expect(run(['wrong', 'wrong', 'correct', 'correct']).triggers).toEqual([]);
    expect(run(['wrong', 'ignored', 'wrong', 'ignored', 'wrong']).triggers).toEqual([4]);
  });

  it('never triggers in Haunted mode', () => {
    expect(run(Array(12).fill('wrong'), 'haunted').triggers).toEqual([]);
  });

  it('triggers at most twice per lesson', () => {
    expect(MID_SCARE_MAX).toBe(2);
    expect(run(Array(30).fill('wrong')).triggers).toEqual([2, 5]);
  });

  it('waits out the 15-second cooldown from the last scare of either kind', () => {
    expect(MID_SCARE_COOLDOWN_MS).toBe(15_000);
    expect(run(Array(5).fill('wrong'), 'nightmare', 100_000 - 14_999).triggers).toEqual([]);
    expect(run(Array(3).fill('wrong'), 'nightmare', 100_000 - 15_000).triggers).toEqual([2]);
  });

  it('treats unsafe times as inside the cooldown', () => {
    expect(midScareCooldownOver(null, 5)).toBe(true);
    expect(midScareCooldownOver(null, Number.NaN)).toBe(false);
    expect(midScareCooldownOver(1000, Number.NaN)).toBe(false);
    expect(midScareCooldownOver(50_000, 10_000)).toBe(false);
  });
});

describe('midScareKind', () => {
  it('shows the other kind for the second scare of a lesson', () => {
    for (let seed = 0; seed < 50; seed++) expect(midScareKind(seed, 1)).not.toBe(midScareKind(seed, 0));
  });

  it('is seeded, and both kinds come up', () => {
    expect(midScareKind(42, 0)).toBe(midScareKind(42, 0));
    const kinds = new Set(Array.from({ length: 40 }, (_, i) => midScareKind(i, 0)));
    expect(kinds).toEqual(new Set(['hand', 'spiders']));
  });
});

describe('spider paths', () => {
  const passage = { left: 300, top: 200, right: 1000, bottom: 400 };

  it('detects segments that touch a rectangle', () => {
    expect(segmentHitsRect([0, 300], [1200, 300], passage)).toBe(true);
    expect(segmentHitsRect([0, 100], [1200, 100], passage)).toBe(false);
    expect(segmentHitsRect([500, 300], [500, 300], passage)).toBe(true);
    expect(segmentHitsRect([0, 0], [250, 600], passage)).toBe(false);
  });

  it('starts every spider at a drawer and keeps every run clear of the passage', () => {
    const paths = spiderPaths(7, 1280, 800, passage);
    expect(paths).toHaveLength(SPIDER_COUNT);
    for (const p of paths) {
      expect(p.points[0]![1]).toBeGreaterThan(700);
      const keepOut = { left: passage.left - p.size / 2, top: passage.top - p.size / 2, right: passage.right + p.size / 2, bottom: passage.bottom + p.size / 2 };
      for (let i = 1; i < p.points.length; i++) expect(segmentHitsRect(p.points[i - 1]!, p.points[i]!, keepOut)).toBe(false);
    }
  });
});

describe('MidScare (render)', () => {
  it('shows the hand bursting from a drawer, hidden from screen readers', () => {
    const html = render(MidScare, { kind: 'hand', spiders: [], onDismiss: noop });
    expect(html).toContain('<div class="mid-scare is-hand" aria-hidden="true">');
    expect(html).toContain('class="mid-scare-hand"');
    expect(html).toContain('hand.webp');
    expect(html).toContain('class="mid-scare-drawer"');
  });

  it('shows one image per spider, with its path as CSS variables', () => {
    const spiders = spiderPaths(3, 1280, 800, null);
    const html = render(MidScare, { kind: 'spiders', spiders, onDismiss: noop });
    expect(count(html, 'class="mid-scare-spider"')).toBe(spiders.length);
    expect(html).toContain('--x3:');
    expect(html).not.toContain('mid-scare-hand');
  });

  it('announces a short line that is still true after the scare has closed', () => {
    expect(MID_SCARE_TEXT).toBe('Three wrong keys. Slow down.');
  });

  it('dismisses itself after about 1.5 seconds', () => {
    expect(MID_SCARE_SHOW_MS).toBe(1500);
  });
});

describe('Lesson mid-scare', () => {
  it('starts with no scare and an empty polite status region for it', () => {
    const spec = { kind: 'lesson' as const, stageId: 1, target: 'asdf', targetKeys: [] };
    const html = render(Lesson, { spec, mode: 'nightmare', onFinish: noop, onLeave: noop });
    expect(html).not.toContain('mid-scare');
    expect(html).toContain('<p class="sr-only" role="status"></p>');
  });
});