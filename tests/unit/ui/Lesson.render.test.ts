import { describe, expect, it } from 'vitest';
import { Lesson } from '../../../src/ui/Lesson';
import { noop, render, text } from './render';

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
    expect(html).toContain('Prescription (next drill): F, J, Semicolon');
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
