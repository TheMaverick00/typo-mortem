import type { Mood } from '../coach';
import type { DecayStage } from './coronerDecay';
import './coroner.css';

type Props = {
  readonly mood: Mood;
  /**
   * Nightmare mode, during a lesson: how far he has decayed as live accuracy drops.
   * 0 is his normal face. 1: pale, with dark rings. 2: hollow eyes and a cracked lens.
   * 3: grey-green, a sagging mouth and blood dripping from his hem. Stylized, never wounds.
   */
  readonly decay?: DecayStage;
};

/**
 * The Coroner (coach): an original friendly ghost with small round glasses, drawn from simple
 * shapes. Calm: a soft smile. Alarmed: raised brows and a small "o" mouth, surprised, never
 * cross. Decorative, so hidden from screen readers; his words are always real text beside him.
 */
export function Coroner({ mood, decay = 0 }: Props) {
  const className = ['coroner-figure', `is-${mood}`, decay > 0 && `is-decay-${decay}`].filter(Boolean).join(' ');
  return (
    <svg className={className} viewBox="0 0 120 140" aria-hidden="true" focusable="false">
      <path
        className="coroner-body"
        d="M20 62 a40 40 0 0 1 80 0 V122 q-10 12 -20 0 q-10 -12 -20 0 q-10 12 -20 0 q-10 -12 -20 0 Z"
      />
      {decay >= 3 && (
        <g className="coroner-drips">
          <path d="M36 128 q2 0 2 6 q0 3 -2 3 q-2 0 -2 -3 q0 -6 2 -6 Z" />
          <path d="M70 124 q2 0 2 9 q0 3 -2 3 q-2 0 -2 -3 q0 -9 2 -9 Z" />
          <path d="M92 127 q1.5 0 1.5 4 q0 2 -1.5 2 q-1.5 0 -1.5 -2 q0 -4 1.5 -4 Z" />
        </g>
      )}
      <path className="coroner-arm" d="M22 92 q-12 4 -10 16" />
      <path className="coroner-arm" d="M98 92 q12 4 10 16" />
      {decay >= 1 && (
        <g className="coroner-rings">
          <ellipse cx="47" cy="70" rx="9" ry="4" />
          <ellipse cx="73" cy="70" rx="9" ry="4" />
        </g>
      )}
      {decay >= 2 ? (
        <>
          <ellipse className="coroner-hollow" cx="47" cy="63" rx="5.5" ry="6.5" />
          <ellipse className="coroner-hollow" cx="73" cy="63" rx="5.5" ry="6.5" />
        </>
      ) : (
        <>
          <circle className="coroner-eye" cx="47" cy="62" r="3.5" />
          <circle className="coroner-eye" cx="73" cy="62" r="3.5" />
        </>
      )}
      <circle className="coroner-lens" cx="47" cy="62" r="10" />
      <circle className="coroner-lens" cx="73" cy="62" r="10" />
      {decay >= 2 && <path className="coroner-crack" d="M40 54 L46 61 L43 64 L51 70 M46 61 L52 57" />}
      <path className="coroner-frame" d="M57 61 q3 -3 6 0" />
      {decay >= 3 ? (
        <>
          <path className="coroner-brow" d="M38 47 q9 2 18 4" />
          <path className="coroner-brow" d="M64 51 q9 -2 18 -4" />
          <path className="coroner-mouth" d="M49 93 q5 -7 11 -4 q6 3 11 5" />
        </>
      ) : mood === 'alarmed' ? (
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
