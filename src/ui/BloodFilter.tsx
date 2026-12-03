/** The id of the SVG filter that makes the blood images look illustrated rather than real. */
export const BLOOD_FILTER_ID = 'blood-stylize';

/**
 * Inline SVG filter for Nightmare mode blood. It reads the blood's shading, posterizes it to
 * 4 flat tones, hardens the edge, and tints it towards --blood (#6B0F1A). Static: no
 * animation. Render it once on a screen that shows blood.
 */
export function BloodFilter() {
  const tones = '0.35 0.55 0.75 1';
  return (
    <svg className="blood-filter" width="0" height="0" aria-hidden="true" focusable="false">
      <filter id={BLOOD_FILTER_ID} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="0.8 0.2 0 0 0  0.8 0.2 0 0 0  0.8 0.2 0 0 0  0 0 0 1 0" />
        <feComponentTransfer>
          <feFuncR type="discrete" tableValues={tones} />
          <feFuncG type="discrete" tableValues={tones} />
          <feFuncB type="discrete" tableValues={tones} />
          <feFuncA type="discrete" tableValues="0 0.92" />
        </feComponentTransfer>
        {/* --blood is rgb(107, 15, 26); the tones are scaled up so the brightest is a mid red. */}
        <feColorMatrix type="matrix" values="0.85 0 0 0 0  0 0.12 0 0 0  0 0 0.2 0 0  0 0 0 1 0" />
      </filter>
    </svg>
  );
}
