import { describe, expect, it } from 'vitest';
import { HeadingText } from '../../../src/ui/HeadingText';
import { splitThemed } from '../../../src/ui/headingParts';
import { render, text } from './render';

describe('splitThemed', () => {
  it('splits a final bracket pair into the themed name and the plain term', () => {
    expect(splitThemed('Autopsy report (summary)')).toEqual({ themed: 'Autopsy report', plain: 'summary' });
    expect(splitThemed('Prescription: F, J (next drill)')).toEqual({ themed: 'Prescription: F, J', plain: 'next drill' });
  });

  it('leaves a heading with no final bracket pair whole', () => {
    expect(splitThemed('Settings')).toEqual({ themed: 'Settings', plain: null });
    expect(splitThemed('Stage 1: Home row')).toEqual({ themed: 'Stage 1: Home row', plain: null });
    expect(splitThemed('A (b) c')).toEqual({ themed: 'A (b) c', plain: null });
    expect(splitThemed('(only)')).toEqual({ themed: '(only)', plain: null });
    expect(splitThemed('Empty ( )')).toEqual({ themed: 'Empty ( )', plain: null });
  });
});

describe('HeadingText (render)', () => {
  it('shows the plain term as a caption, with hidden brackets for screen readers', () => {
    expect(render(HeadingText, { label: 'The Morgue (home)' })).toBe(
      'The Morgue<span class="heading-plain"><span class="sr-only"> (</span>home<span class="sr-only">)</span></span>',
    );
  });

  it('renders a heading with no plain term as plain text', () => {
    expect(render(HeadingText, { label: 'Settings' })).toBe('Settings');
    expect(text(render(HeadingText, { label: 'Settings' }))).toBe('Settings');
  });
});
