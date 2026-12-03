import { describe, expect, it } from 'vitest';
import { Fog } from '../../../src/ui/Fog';
import { render } from './render';

describe('Fog (render)', () => {
  it('is a hidden layer, with smoke only when asked', () => {
    expect(render(Fog, { variant: 'home' })).toBe('<div class="fog fog-home" aria-hidden="true"></div>');
    expect(render(Fog, { variant: 'paused', smoke: true })).toBe('<div class="fog fog-paused fog-smoke" aria-hidden="true"></div>');
  });
});