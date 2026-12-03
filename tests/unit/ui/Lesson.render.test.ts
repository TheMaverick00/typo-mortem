import { describe, expect, it } from 'vitest';
import { Lesson } from '../../../src/ui/Lesson';
import { captioned, noop, render, text } from './render';

describe('Lesson (render)', () => {
  it('names the stage and lists its allowed keys for a lesson', () => {
    const html = render(Lesson, {
      spec: { kind: 'lesson', stageId: 1, target: 'asdf jkl;', targetKeys: [] },
      onFinish: noop,
      onLeave: noop,
    });
    expect(html).toMatch(/<h1 tabindex="-1">Stage 1: Home row<\/h1>/);
    expect(text(html)).toContain('Type the text using a s d f j k l ; and space.');
    expect(html).toContain('Passage: asdf jkl;');
  });

  it('shows the prescription heading for a drill', () => {
    const html = render(Lesson, {
      spec: { kind: 'drill', stageId: 1, target: 'fj; fj;', targetKeys: ['f', 'j', ';'] },
      onFinish: noop,
      onLeave: noop,
    });
    expect(html).toContain(`<h1 tabindex="-1">${captioned('Prescription: F, J, Semicolon', 'next drill')}</h1>`);
  });

  it('explains the space glyph under a passage with spaces, and only then', () => {
    const spaced = render(Lesson, {
      spec: { kind: 'lesson', stageId: 1, target: 'asdf jkl;', targetKeys: [] },
      onFinish: noop,
      onLeave: noop,
    });
    expect(spaced).toContain('<p class="space-hint">· marks a space. Press the space bar for it.</p>');
    const solid = render(Lesson, {
      spec: { kind: 'lesson', stageId: 1, target: 'asdf', targetKeys: [] },
      onFinish: noop,
      onLeave: noop,
    });
    expect(solid).not.toContain('space-hint');
  });

  it('keeps an empty Coroner status region and shows no fog while the window has focus', () => {
    const html = render(Lesson, {
      spec: { kind: 'lesson', stageId: 1, target: 'asdf', targetKeys: [] },
      onFinish: noop,
      onLeave: noop,
    });
    expect(html).toContain('<p class="coroner-waits" role="status"></p>');
    expect(html).not.toContain('class="fog');
  });

  // Blood may appear on possessed keys once errors happen; a fresh Nightmare lesson has none.
  it('starts a Nightmare lesson with no blood, smoke, fog or scare', () => {
    const html = render(Lesson, {
      spec: { kind: 'lesson', stageId: 1, target: 'asdf jkl;', targetKeys: [] },
      mode: 'nightmare',
      onFinish: noop,
      onLeave: noop,
    });
    expect(html).not.toContain('blood');
    expect(html).not.toContain('class="fog');
    expect(html).not.toContain('scare');
  });

  it('has a Leave case button and no results panel', () => {
    const html = render(Lesson, {
      spec: { kind: 'lesson', stageId: 2, target: 'gh', targetKeys: [] },
      onFinish: noop,
      onLeave: noop,
    });
    expect(html).toMatch(/<button type="button"[^>]*>Leave case<\/button>/);
    expect(html).not.toContain('Results');
    expect(html).not.toContain('>Start<');
  });
});
