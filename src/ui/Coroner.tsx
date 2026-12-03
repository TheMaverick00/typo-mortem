import type { Mood } from '../coach';
import './coroner.css';

/**
 * The Coroner (coach): an original friendly ghost with small round glasses, drawn from simple
 * shapes. Calm: a soft smile. Alarmed: raised brows and a small "o" mouth, surprised, never
 * cross. Decorative, so hidden from screen readers; his words are always real text beside him.
 */
export function Coroner({ mood }: { mood: Mood }) {
  return (
    <svg
      className={`coroner-figure is-${mood}`}
      viewBox="0 0 120 140"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className="coroner-body"
        d="M20 62 a40 40 0 0 1 80 0 V122 q-10 12 -20 0 q-10 -12 -20 0 q-10 12 -20 0 q-10 -12 -20 0 Z"
      />
      <path className="coroner-arm" d="M22 92 q-12 4 -10 16" />
      <path className="coroner-arm" d="M98 92 q12 4 10 16" />
      <circle className="coroner-eye" cx="47" cy="62" r="3.5" />
      <circle className="coroner-eye" cx="73" cy="62" r="3.5" />
      <circle className="coroner-lens" cx="47" cy="62" r="10" />
      <circle className="coroner-lens" cx="73" cy="62" r="10" />
      <path className="coroner-frame" d="M57 61 q3 -3 6 0" />
      {mood === 'alarmed' ? (
        <>
          <path className="coroner-brow" d="M38 44 q9 -6 18 -1" />
          <path className="coroner-brow" d="M64 43 q9 -5 18 1" />
          <ellipse className="coroner-mouth-o" cx="60" cy="89" rx="4" ry="5.5" />
        </>
      ) : (
        <>
          <path className="coroner-brow" d="M39 48 q8 -3 16 0" />
          <path className="coroner-brow" d="M65 48 q8 -3 16 0" />
          <path className="coroner-mouth" d="M51 85 q9 8 18 0" />
        </>
      )}
    </svg>
  );
}
