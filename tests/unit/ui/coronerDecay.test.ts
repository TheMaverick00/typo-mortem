import { describe, expect, it } from 'vitest';
import { Coroner } from '../../../src/ui/Coroner';
import { DECAY_BELOW, decayStage } from '../../../src/ui/coronerDecay';
import { Lesson } from '../../../src/ui/Lesson';
import { count, noop, render, text } from './render';

describe('decayStage', () => {
  it('shows his normal face at 95% and up, then three decayed stages', () => {
    expect(DECAY_BELOW).toEqual([95, 90, 80]);
    expect([100, 95, 94.9, 90, 89.9, 80, 79.9, 0].map((a) => decayStage(a, true))).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });

  it('is his normal face before the first keystroke, and for unsafe input', () => {
    expect(decayStage(0, false)).toBe(0);
    expect(decayStage(Number.NaN, true)).toBe(0);
  });
});

describe('Coroner decay (render)', () => {
  it('has four distinct faces', () => {
    const faces = ([0, 1, 2, 3] as const).map((decay) => render(Coroner, { mood: 'calm', decay }));
    expect(new Set(faces).size).toBe(4);
    for (const html of faces) expect(text(html)).toBe('');
  });

  it('adds dark rings, then hollow eyes and a cracked lens, then a sagging mouth and blood', () => {
    const face = (decay: 0 | 1 | 2 | 3) => render(Coroner, { mood: 'calm', decay });
    const [normal, pale, hollow, rotten] = [face(0), face(1), face(2), face(3)];
    expect(normal).toMatch(/^<svg class="coroner-figure is-calm"/);
    expect(normal).not.toMatch(/coroner-rings|coroner-hollow|coroner-crack|coroner-drips/);
    expect(pale).toContain('is-decay-1');
    expect(pale).toContain('coroner-rings');
    expect(pale).not.toContain('coroner-hollow');
    expect(hollow).toContain('is-decay-2');
    expect(count(hollow, 'class="coroner-hollow"')).toBe(2);
    expect(hollow).not.toContain('class="coroner-eye"');
    expect(hollow).toContain('coroner-crack');
    expect(hollow).not.toContain('coroner-drips');
    expect(rotten).toContain('is-decay-3');
    expect(rotten).toContain('coroner-drips');
    expect(rotten).not.toContain('M51 85 q9 8 18 0'); // his smile is gone
  });

  it('keeps his normal moods unchanged without decay', () => {
    expect(render(Coroner, { mood: 'calm' })).toBe(render(Coroner, { mood: 'calm', decay: 0 }));
  });
});

describe('Lesson Coroner', () => {
  const spec = { kind: 'lesson' as const, stageId: 1, target: 'asdf', targetKeys: [] };
  it('watches from beside the live stats in Nightmare mode, with his normal face at the start', () => {
    const html = render(Lesson, { spec, mode: 'nightmare', onFinish: noop, onLeave: noop });
    expect(html).toMatch(/<div class="lesson-vitals"><dl class="stats">.*?<\/dl><svg class="coroner-figure is-calm"/);
    expect(html).not.toContain('is-decay');
  });

  it('is not on the Haunted lesson screen', () => {
    const html = render(Lesson, { spec, mode: 'haunted', onFinish: noop, onLeave: noop });
    expect(html).not.toContain('coroner-figure');
    expect(html).not.toContain('lesson-vitals');
  });
});