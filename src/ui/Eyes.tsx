import type { CSSProperties } from 'react';
import type { EyePair } from './eyeLayout';
import './eyes.css';

type Props = {
  /** Every pair this case (session) can open, in opening order (eyeLayout). */
  readonly layout: readonly EyePair[];
  /** How many of them are open now (eyeCount). */
  readonly count: number;
};

/**
 * Eyes in the dark (Nightmare mode, during a lesson): pairs of eyes in the side margins that
 * open slowly as errors build up, blink slowly and stay. They sit behind the content, outside
 * the content column, so they never come near the passage or the keyboard. Decorative, so
 * hidden from screen readers.
 */
export function Eyes({ layout, count }: Props) {
  const open = layout.slice(0, Math.max(0, count));
  return (
    <div className="eyes" aria-hidden="true">
      {open.map((pair, i) => (
        <EyesPair key={i} pair={pair} />
      ))}
    </div>
  );
}

function EyesPair({ pair }: { pair: EyePair }) {
  const style = {
    '--x': pair.x,
    '--y': pair.y,
    '--scale': pair.scale,
    '--blink': `${pair.blinkS.toFixed(2)}s`,
    '--blink-offset': `${pair.blinkOffsetS.toFixed(2)}s`,
  } as CSSProperties;
  return (
    <svg className={`eye-pair is-${pair.side}`} style={style} viewBox="0 0 100 32" focusable="false">
      <g className="eye-lids">
        {[25, 75].map((cx) => (
          <g key={cx}>
            <path className="eye-white" d={`M${cx - 20} 16 Q${cx} 3 ${cx + 20} 16 Q${cx} 29 ${cx - 20} 16 Z`} />
            <circle className="eye-iris" cx={cx} cy="16" r="6.5" />
            <ellipse className="eye-pupil" cx={cx} cy="16" rx="1.6" ry="5.5" />
          </g>
        ))}
      </g>
    </svg>
  );
}