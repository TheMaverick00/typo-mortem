import { describe, expect, it } from 'vitest';
import { Creep } from '../../../src/ui/Creep';
import { CREEP_STEPS, creepLevel, LIGHT_MIN_OPACITY, LIGHT_MIN_WIDTH, lightOut } from '../../../src/ui/creepLevel';
import { Lesson } from '../../../src/ui/Lesson';
import { noop, render } from './render';

describe('creepLevel', () => {
  it('climbs one step per error and is full at 8 errors', () => {
    expect(CREEP_STEPS).toBe(8);
    expect(creepLevel('nightmare', 0)).toBe(0);
    expect(creepLevel('nightmare', 1)).toBe(1 / 8);
    expect(creepLevel('nightmare', 4)).toBe(0.5);
    expect(creepLevel('nightmare', 8)).toBe(1);
    expect(creepLevel('nightmare', 50)).toBe(1);
  });

  it('is always 0 in Haunted mode', () => {
    expect(creepLevel('haunted', 8)).toBe(0);
  });

  it('treats odd counts safely', () => {
    expect(creepLevel('nightmare', -3)).toBe(0);
    expect(creepLevel('nightmare', Number.NaN)).toBe(0);
    expect(creepLevel('nightmare', 2.9)).toBe(2 / 8);
  });
});

describe('lightOut', () => {
  it('leaves the light alone at level 0 and nearly puts it out at full darkness', () => {
    expect(lightOut(0)).toEqual({ opacity: 1, width: 1 });
    expect(lightOut(1).opacity).toBeCloseTo(LIGHT_MIN_OPACITY, 10);
    expect(lightOut(1).width).toBeCloseTo(LIGHT_MIN_WIDTH, 10);
    expect(LIGHT_MIN_OPACITY).toBe(0.15);
    expect(LIGHT_MIN_WIDTH).toBe(0.4);
  });

  it('clamps odd levels', () => {
    expect(lightOut(-1)).toEqual(lightOut(0));
    expect(lightOut(5)).toEqual(lightOut(1));
    expect(lightOut(Number.NaN)).toEqual(lightOut(0));
  });
});

describe('Creep (render)', () => {
  it('is a hidden layer carrying its level', () => {
    expect(render(Creep, { level: 0.25 })).toBe('<div class="creep" style="--creep:0.25" aria-hidden="true"></div>');
  });

  it('starts empty in a Nightmare lesson and never appears in Haunted mode', () => {
    const spec = { kind: 'lesson' as const, stageId: 1, target: 'asdf', targetKeys: [] };
    expect(render(Lesson, { spec, mode: 'nightmare', onFinish: noop, onLeave: noop })).toContain(
      '<div class="creep" style="--creep:0" aria-hidden="true"></div>',
    );
    expect(render(Lesson, { spec, mode: 'haunted', onFinish: noop, onLeave: noop })).not.toContain('creep');
  });
});
