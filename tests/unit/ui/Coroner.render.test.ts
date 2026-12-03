import { describe, expect, it } from 'vitest';
import { Coroner } from '../../../src/ui/Coroner';
import { CoronerSays } from '../../../src/ui/CoronerSays';
import { count, render, text } from './render';

describe('Coroner (render)', () => {
  it('is a hidden SVG with round glasses, in both moods', () => {
    for (const mood of ['calm', 'alarmed'] as const) {
      const html = render(Coroner, { mood });
      expect(html).toMatch(new RegExp(`^<svg class="coroner-figure is-${mood}"[^>]*aria-hidden="true"`));
      expect(count(html, 'class="coroner-lens"')).toBe(2);
      expect(count(html, 'class="coroner-eye"')).toBe(2);
      expect(text(html)).toBe('');
    }
  });

  it('smiles when calm and makes a small "o" when alarmed', () => {
    const calm = render(Coroner, { mood: 'calm' });
    const alarmed = render(Coroner, { mood: 'alarmed' });
    expect(calm).toContain('class="coroner-mouth"');
    expect(calm).not.toContain('coroner-mouth-o');
    expect(alarmed).toContain('class="coroner-mouth-o"');
    expect(alarmed).not.toContain('class="coroner-mouth"');
  });
});

describe('CoronerSays (render)', () => {
  it('shows the Coroner beside his line, named with the plain term', () => {
    const html = render(CoronerSays, { line: 'A clean case (session). Nothing to find.', mood: 'calm' });
    expect(html).toMatch(/^<figure class="coroner"><svg class="coroner-figure is-calm"/);
    expect(html).toContain('<figcaption class="coroner-bubble">');
    expect(text(html)).toBe('The Coroner (coach): A clean case (session). Nothing to find.');
  });
});
