import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import keyboardCss from '../../../src/ui/keyboard.css?raw';
import tokens from '../../../src/ui/tokens.css?raw';
import { contrastRatio, cssVar, luminance, over, parseHex, toFraction, type Rgb } from './contrast';

const MIN = 4.5;
const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

const color = (name: string) => parseHex(cssVar(tokens, name));
const strength = (name: string) => toFraction(cssVar(tokens, name));

describe('contrast helpers', () => {
  it('parses hex colours and rejects anything else', () => {
    expect(parseHex('#1B1530')).toEqual([27, 21, 48]);
    expect(parseHex(' #ffffff ')).toEqual(WHITE);
    expect(() => parseHex('#fff')).toThrow();
    expect(() => parseHex('red')).toThrow();
  });

  it('gives the WCAG end points', () => {
    expect(luminance(BLACK)).toBe(0);
    expect(luminance(WHITE)).toBeCloseTo(1, 10);
    expect(contrastRatio(BLACK, WHITE)).toBeCloseTo(21, 10);
    expect(contrastRatio(WHITE, WHITE)).toBe(1);
  });

  it('composites: alpha 0 keeps the base, alpha 1 gives the top', () => {
    expect(over(WHITE, 0, BLACK)).toEqual(BLACK);
    expect(over(WHITE, 1, BLACK)).toEqual(WHITE);
    expect(over(WHITE, 0.5, BLACK)).toEqual([127.5, 127.5, 127.5]);
  });

  it('reads CSS variables and fractions', () => {
    expect(cssVar('a { --x: 12%; }', 'x')).toBe('12%');
    expect(() => cssVar('a {}', 'x')).toThrow();
    expect(toFraction('12%')).toBeCloseTo(0.12, 10);
    expect(toFraction('0.035')).toBe(0.035);
    expect(() => toFraction('lots')).toThrow();
  });

  const rgb = fc.tuple(fc.integer({ min: 0, max: 255 }), fc.integer({ min: 0, max: 255 }), fc.integer({ min: 0, max: 255 }));

  it('contrast is symmetric and between 1 and 21', () => {
    fc.assert(
      fc.property(rgb, rgb, (a, b) => {
        const r = contrastRatio(a, b);
        expect(r).toBeGreaterThanOrEqual(1);
        expect(r).toBeLessThanOrEqual(21 + 1e-9);
        expect(contrastRatio(b, a)).toBe(r);
      }),
    );
  });

  it('a composite stays between its two colours, channel by channel', () => {
    fc.assert(
      fc.property(rgb, rgb, fc.double({ min: 0, max: 1, noNaN: true }), (top, base, a) => {
        over(top, a, base).forEach((v, i) => {
          expect(v).toBeGreaterThanOrEqual(Math.min(top[i]!, base[i]!) - 1e-9);
          expect(v).toBeLessThanOrEqual(Math.max(top[i]!, base[i]!) + 1e-9);
        });
      }),
    );
  });
});

describe('text contrast with the atmosphere layered in', () => {
  /**
   * The brightest point of the page background: --bg, the overhead cone at its peak, the
   * thicker of the two fogs twice (its two clouds can overlap), then the grain at a fully
   * white noise pixel. The vignette only darkens, so it is left out here. Every layer at its
   * peak at once is worse than any real pixel.
   */
  function brightestPageBackground(mode: 'haunted' | 'nightmare'): Rgb {
    let c = color('bg');
    c = over(color('cold-light'), strength('cone'), c);
    if (mode === 'haunted') {
      const fog = Math.max(strength('fog-home'), strength('fog-paused'));
      c = over(color('muted'), fog, c);
      c = over(color('muted'), fog, c);
    } else {
      // Nightmare smoke replaces the fog: one layer, modelled as white at full image alpha.
      c = over(WHITE, strength('smoke-opacity'), c);
    }
    return over(WHITE, strength('grain-opacity'), c);
  }

  /** The darkest point: a vignette corner with no light, fog or grain. */
  const darkestPageBackground = (): Rgb => over(color('shadow'), strength('vignette-edge'), color('bg'));
  it.each(['text', 'muted', 'accent', 'warn'])('--%s on the page background is at least 4.5:1', (name) => {
    for (const mode of ['haunted', 'nightmare'] as const) {
      expect(contrastRatio(color(name), brightestPageBackground(mode)), mode).toBeGreaterThanOrEqual(MIN);
    }
    expect(contrastRatio(color(name), darkestPageBackground())).toBeGreaterThanOrEqual(MIN);
  });

  it('--ink on the report paper, with its ruled lines and grain, is at least 4.5:1', () => {
    let paper = color('paper');
    paper = over(color('ink'), 0.06, paper); // ruled lines in autopsy.css
    paper = over(color('ink'), strength('paper-grain-opacity'), paper);
    expect(contrastRatio(color('ink'), paper)).toBeGreaterThanOrEqual(MIN);
  });

  // Surfaces are opaque, so the atmosphere never shows through them.
  it.each(['text', 'muted', 'accent', 'error'])('--%s on --surface is at least 4.5:1', (name) => {
    expect(contrastRatio(color(name), color('surface'))).toBeGreaterThanOrEqual(MIN);
  });

  // Rotting text (lesson.css): every rot level from fresh (--text) to fully rotten (--error with
  // --rot-blood of --blood) on the opaque passage panel.
  it('rotting typed text on --surface is at least 4.5:1 at every rot level', () => {
    const rotten = over(color('blood'), strength('rot-blood'), color('error'));
    for (let step = 0; step <= 100; step++) {
      const shade = over(rotten, step / 100, color('text'));
      expect(contrastRatio(shade, color('surface')), `rot ${step}%`).toBeGreaterThanOrEqual(MIN);
    }
  });

  // Possessed keys (keyboard.css): the label and number on the bloodied key, and on the blood itself.
  it.each(['text', 'muted'])('--%s on a possessed key and on its blood is at least 4.5:1', (name) => {
    const key = over(color('blood'), strength('key-blood'), color('surface'));
    expect(contrastRatio(color(name), key)).toBeGreaterThanOrEqual(MIN);
    expect(contrastRatio(color(name), color('blood'))).toBeGreaterThanOrEqual(MIN);
  });

  // Heatmap numbers (keyboard.css): a neighbouring key's --accent weakness glow paints over a
  // key, behind its --muted number. Measured worst case: #413a6b behind the number, 4.11:1. So
  // the number sits on an opaque --surface chip (an --accent one on the next key).
  it('a heatmap number keeps 4.5:1 however strong the neighbouring glow is', () => {
    const glowBehind = parseHex('#413a6b');
    expect(contrastRatio(color('muted'), glowBehind), 'without the chip').toBeLessThan(MIN);
    expect(keyboardCss).toMatch(/\.vk-number \{[^}]*background: var\(--surface\);/);
    expect(keyboardCss).toMatch(/\.vk-key\.is-next \.vk-number \{[^}]*background: var\(--accent\);/);
    expect(contrastRatio(color('muted'), color('surface'))).toBeGreaterThanOrEqual(MIN);
    expect(contrastRatio(color('bg'), color('accent'))).toBeGreaterThanOrEqual(MIN);
  });

  it('--bg on --accent is at least 4.5:1', () => {
    expect(contrastRatio(color('bg'), color('accent'))).toBeGreaterThanOrEqual(MIN);
  });

  // The metal plate (buttons.css) mixes --text into --muted; its brushed lines only lighten it.
  it.each(['plate-light', 'plate-dark'])('the primary button, --bg on the --%s stop, is at least 4.5:1', (stop) => {
    const plate = over(color('text'), strength(stop), color('muted'));
    expect(contrastRatio(color('bg'), plate)).toBeGreaterThanOrEqual(MIN);
  });
});
