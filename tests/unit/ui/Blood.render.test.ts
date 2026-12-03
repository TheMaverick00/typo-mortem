import { describe, expect, it } from 'vitest';
import { Blood } from '../../../src/ui/Blood';
import { BLOOD_FILTER_ID, BloodFilter } from '../../../src/ui/BloodFilter';
import { render, text } from './render';

describe('Blood (render)', () => {
  it('is an empty, hidden decoration with its kind and placement classes', () => {
    const html = render(Blood, { kind: 'impact', className: 'report-splatter' });
    expect(html).toBe('<span class="blood blood-impact report-splatter" aria-hidden="true"></span>');
    expect(text(html)).toBe('');
  });
});

describe('BloodFilter (render)', () => {
  it('defines the hidden, static stylize filter', () => {
    const html = render(BloodFilter, {});
    expect(BLOOD_FILTER_ID).toBe('blood-stylize');
    expect(html).toMatch(/^<svg class="blood-filter" width="0" height="0" aria-hidden="true"/);
    expect(html).toContain('<filter id="blood-stylize"');
    expect(html).toContain('type="discrete"');
    expect(html).not.toMatch(/<animate/);
  });
});
