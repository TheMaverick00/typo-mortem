import { describe, expect, it } from 'vitest';
import { CoronerWaits } from '../../../src/ui/CoronerWaits';
import { render, text } from './render';

describe('CoronerWaits (render)', () => {
  it('says why the clock stopped while waiting, in a polite status region', () => {
    const html = render(CoronerWaits, { waiting: true });
    expect(html).toMatch(/^<p class="coroner-waits is-waiting" role="status">/);
    expect(text(html)).toBe(
      'The Coroner (coach) waits... The clock (timer) is paused. Come back to this window to carry on.',
    );
  });

  it('is an empty status region otherwise', () => {
    expect(render(CoronerWaits, { waiting: false })).toBe('<p class="coroner-waits" role="status"></p>');
  });
});
