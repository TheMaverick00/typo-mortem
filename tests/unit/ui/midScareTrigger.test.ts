import { describe, expect, it } from 'vitest';
import { applyEvent, createSession, type EngineEvent, type Session } from '../../../src/engine';
import { Lesson } from '../../../src/ui/Lesson';
import { MID_SCARE_TEXT, MidScare } from '../../../src/ui/MidScare';
import {
  keystrokeOutcome,
  MID_SCARE_SHOW_MS,
  PEEK_AFTER_POP_MS,
  PEEK_GAP_MS,
  PEEK_SHOW_MS,
  peekStart,
  peekStep,
  POP_BASE_CHANCE,
  POP_CHECK_MS,
  POP_COOLDOWN_MS,
  POP_ERROR_CHANCE,
  POP_ERROR_WINDOW_MS,
  POP_GRACE_MS,
  POP_KINDS,
  POP_MAX,
  POP_MAX_CHANCE,
  POP_QUIET_CHARS,
  POP_START,
  popChance,
  popFirstAt,
  POP_FIRST_MAX_MS,
  POP_FIRST_MIN_MS,
  popCooldownOver,
  popKind,
  popStep,
  recentErrors,
  segmentHitsRect,
  SPIDER_COUNT,
  spiderPaths,
  type PeekInput,
  type PopInput,
} from '../../../src/ui/midScareTrigger';
import { PeekIn } from '../../../src/ui/PeekIn';
import { count, noop, render } from './render';
import peekCss from '../../../src/ui/peek.css?raw';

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

const popInput = (change: Partial<PopInput> = {}): PopInput => ({
  mode: 'nightmare',
  seed: 1,
  activeMs: 10_000,
  errorTimes: [],
  now: 1e9,
  lastScareAt: null,
  remaining: 100,
  ...change,
});

/** Runs a whole lesson of active time in 250 ms snapshots, with errors at the given times. */
function popsOver(seed: number, ms: number, errorTimes: number[] = []): number {
  let state = POP_START;
  let n = 0;
  for (let t = 250; t <= ms; t += 250) {
    const step = popStep(state, popInput({ seed, activeMs: t, errorTimes: errorTimes.filter((e) => e <= t), now: 1e9 + t * 100 }));
    state = step.state;
    if (step.pop !== null) n++;
  }
  return n;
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

describe('pop-up chance', () => {
  it('rolls every 2 seconds of active typing, with a small base chance raised by recent errors', () => {
    expect(POP_CHECK_MS).toBe(2000);
    expect(popChance(0)).toBe(POP_BASE_CHANCE);
    expect(popChance(2)).toBeCloseTo(POP_BASE_CHANCE + 2 * POP_ERROR_CHANCE, 10);
    expect(popChance(1000)).toBe(POP_MAX_CHANCE);
    expect(popChance(Number.NaN)).toBe(POP_BASE_CHANCE);
  });

  it('gives every clean Nightmare lesson its first pop-up at a seeded 6 to 14 seconds', () => {
    for (let s = 0; s < 200; s++) {
      const at = popFirstAt(s);
      expect(at).toBeGreaterThanOrEqual(POP_FIRST_MIN_MS);
      expect(at).toBeLessThanOrEqual(POP_FIRST_MAX_MS);
      expect(popsOver(s, POP_FIRST_MAX_MS + POP_CHECK_MS)).toBeGreaterThanOrEqual(1);
    }
    expect(new Set(Array.from({ length: 50 }, (_, s) => popFirstAt(s))).size).toBeGreaterThan(10);
  });

  it('counts only wrong keys in the last 10 seconds of active typing', () => {
    expect(POP_ERROR_WINDOW_MS).toBe(10_000);
    expect(recentErrors([1000, 6000, 14_000, 20_000], 15_000)).toBe(2);
    expect(recentErrors([5000], 15_000)).toBe(0);
    expect(recentErrors([1], Number.NaN)).toBe(0);
  });

  it('makes sloppy typing bring pop-ups more often than clean typing', () => {
    let clean = 0;
    let sloppy = 0;
    const errors = Array.from({ length: 60 }, (_, i) => i * 1000 + 500);
    for (let s = 0; s < 40; s++) {
      clean += popsOver(s, 60_000);
      sloppy += popsOver(s, 60_000, errors);
    }
    expect(sloppy).toBeGreaterThan(clean);
  });
});

describe('popStep', () => {
  it('rolls once per 2-second mark, so repeated snapshots change nothing', () => {
    const a = popStep(POP_START, popInput({ activeMs: 6100 }));
    expect(a.state.checks).toBe(3);
    const again = popStep(a.state, popInput({ activeMs: 6900 }));
    expect(again.state).toBe(a.state);
    expect(again.pop).toBeNull();
  });

  it('never pops up in Haunted mode, in the first 5 seconds, after 3, or within 20 seconds of a scare', () => {
    expect(POP_GRACE_MS).toBe(5000);
    expect(POP_MAX).toBe(3);
    expect(POP_COOLDOWN_MS).toBe(20_000);
    const sure = { errorTimes: Array(20).fill(9000) }; // chance at its cap
    for (let s = 0; s < 30; s++) {
      expect(popStep(POP_START, popInput({ ...sure, seed: s, mode: 'haunted' })).pop).toBeNull();
      expect(popStep(POP_START, popInput({ ...sure, seed: s, activeMs: 4999 })).pop).toBeNull();
      expect(popStep({ checks: 0, count: 3, last: null }, popInput({ ...sure, seed: s })).pop).toBeNull();
      expect(popStep(POP_START, popInput({ ...sure, seed: s, now: 50_000, lastScareAt: 30_001 })).pop).toBeNull();
    }
  });

  it('never pops up once fewer than 10 characters are left, so the lesson ends quietly', () => {
    expect(POP_QUIET_CHARS).toBe(10);
    const sure = { errorTimes: Array(20).fill(9000) };
    let atTen = 0;
    for (let s = 0; s < 200; s++) {
      expect(popStep(POP_START, popInput({ ...sure, seed: s, remaining: 9 })).pop).toBeNull();
      expect(popStep(POP_START, popInput({ ...sure, seed: s, remaining: Number.NaN })).pop).toBeNull();
      if (popStep(POP_START, popInput({ ...sure, seed: s, remaining: 10 })).pop !== null) atTen++;
    }
    expect(atTen).toBeGreaterThan(0);
  });

  it('counts pop-ups and remembers the last kind', () => {
    let found = false;
    for (let s = 0; s < 200 && !found; s++) {
      const step = popStep(POP_START, popInput({ seed: s, errorTimes: Array(20).fill(9000) }));
      if (step.pop !== null) {
        found = true;
        expect(step.state).toEqual({ checks: 5, count: 1, last: step.pop });
      }
    }
    expect(found).toBe(true);
  });

  it('treats unsafe times as inside the cooldown', () => {
    expect(popCooldownOver(null, 5)).toBe(true);
    expect(popCooldownOver(null, Number.NaN)).toBe(false);
    expect(popCooldownOver(1000, Number.NaN)).toBe(false);
    expect(popCooldownOver(50_000, 10_000)).toBe(false);
    expect(popCooldownOver(0, POP_COOLDOWN_MS)).toBe(true);
  });
});

describe('popKind', () => {
  it('picks from all six, seeded, never the last one again', () => {
    expect(POP_KINDS).toEqual(['hand', 'spiders', 'corpse', 'glass', 'crawler', 'mannequin']);
    expect(popKind(42, 0, null)).toBe(popKind(42, 0, null));
    const seen = new Set(Array.from({ length: 200 }, (_, s) => popKind(s, 0, null)));
    expect(seen).toEqual(new Set(POP_KINDS));
    for (let s = 0; s < 50; s++) expect(popKind(s, 1, 'glass')).not.toBe('glass');
  });
});

describe('peekStep', () => {
  const peekInput = (change: Partial<PeekInput> = {}): PeekInput => ({
    mode: 'nightmare',
    seed: 1,
    activeMs: 0,
    newError: null,
    popShowing: false,
    lastPopEndMs: null,
    hasRoom: true,
    ...change,
  });

  it('peeks in once the scheduled time is reached, then schedules the next', () => {
    const s0 = peekStart(7);
    expect(peekStep(s0, peekInput({ seed: 7, activeMs: s0.nextAtMs - 1 })).peek).toBeNull();
    const at = peekStep(s0, peekInput({ seed: 7, activeMs: s0.nextAtMs }));
    expect(at.peek).not.toBeNull();
    expect(['face', 'drawer']).toContain(at.peek!.kind);
    expect(['left', 'right']).toContain(at.peek!.side);
    expect(at.state.count).toBe(1);
    expect(at.state.nextAtMs).toBeGreaterThan(s0.nextAtMs);
  });

  it('sometimes peeks in on a single error', () => {
    let hits = 0;
    for (let i = 0; i < 400; i++) if (peekStep(peekStart(3), peekInput({ seed: 3, activeMs: 1000, newError: i })).peek !== null) hits++;
    expect(hits).toBeGreaterThan(20);
    expect(hits).toBeLessThan(120);
  });

  it('waits while a pop-up shows, just after one, or too soon after the last peek-in', () => {
    const due = peekStart(5);
    const t = due.nextAtMs;
    expect(peekStep(due, peekInput({ seed: 5, activeMs: t, popShowing: true })).peek).toBeNull();
    expect(peekStep(due, peekInput({ seed: 5, activeMs: t, lastPopEndMs: t - PEEK_AFTER_POP_MS + 1 })).peek).toBeNull();
    expect(peekStep({ ...due, lastAtMs: t - PEEK_GAP_MS + 1 }, peekInput({ seed: 5, activeMs: t })).peek).toBeNull();
    expect(peekStep(due, peekInput({ seed: 5, activeMs: t, mode: 'haunted' })).peek).toBeNull();
    expect(peekStep(due, peekInput({ seed: 5, activeMs: t, hasRoom: false })).peek).toBeNull();
    expect(peekStep(due, peekInput({ seed: 5, activeMs: t })).peek).not.toBeNull();
  });

  it('slides in, stays about a second and slides out', () => {
    expect(PEEK_SHOW_MS).toBe(2200);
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

  it('shows each figure pop-up with its own image, and cracks only for the glass', () => {
    for (const kind of ['corpse', 'glass', 'crawler', 'mannequin'] as const) {
      const html = render(MidScare, { kind, spiders: [], onDismiss: noop });
      expect(html).toContain(`<div class="mid-scare is-${kind}" aria-hidden="true">`);
      expect(html).toContain('class="mid-scare-figure"');
      expect(html).toContain(`pop-${kind}.webp`);
      expect(html.includes('mid-scare-cracks')).toBe(kind === 'glass');
    }
  });

  it('announces a short line that is still true after the pop-up has closed', () => {
    expect(MID_SCARE_TEXT).toBe('Something lunges at you. Slow down.');
  });

  it('dismisses itself after about 1.5 seconds', () => {
    expect(MID_SCARE_SHOW_MS).toBe(1500);
  });
});

describe('PeekIn (render and CSS)', () => {
  it('draws the image in a side margin, hidden from screen readers', () => {
    const html = render(PeekIn, { peek: { kind: 'face', side: 'left', y: 0.3 } });
    expect(html).toContain('class="peek-in is-left is-face"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('peek-face.webp');
    expect(render(PeekIn, { peek: { kind: 'drawer', side: 'right', y: 0.5 } })).toContain('peek-drawer.webp');
  });

  it('stays outside the content column, behind it, with no blending, and hides on narrow screens', () => {
    expect(peekCss).toContain('(100vw - 52rem) / 2');
    expect(peekCss).toMatch(/\.peek-in \{[^}]*z-index: -1;/);
    // The images are transparent cut-outs, so nothing is blended.
    expect(peekCss).not.toContain('mix-blend-mode');
    expect(peekCss).toMatch(/@media \(max-width: 65rem\) \{\s*\.peek-in \{\s*display: none;/);
  });
});

describe('Lesson mid-lesson scares', () => {
  it('starts with no pop-up or peek-in and an empty polite status region', () => {
    const spec = { kind: 'lesson' as const, stageId: 1, target: 'asdf', targetKeys: [] };
    const html = render(Lesson, { spec, mode: 'nightmare', onFinish: noop, onLeave: noop });
    expect(html).not.toContain('mid-scare');
    expect(html).not.toContain('peek-in');
    expect(html).toContain('<p class="sr-only" role="status"></p>');
  });
});
