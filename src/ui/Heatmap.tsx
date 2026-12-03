import type { WeaknessScores } from '../coach';
import { AUTOPSY_LABELS } from './autopsyText';
import { keyName } from './keyboardLayout';
import { VirtualKeyboard } from './VirtualKeyboard';
import { toWeaknessMap, weaknessLabel, weaknessLevel } from './weakness';

type Props = {
  /** Long-term weakness per character, from the coach. */
  readonly scores: WeaknessScores;
  /** Up to 3 characters, weakest first. */
  readonly weakest: readonly string[];
};

/** The haunted keyboard (weakness heatmap): glow and a number per key, plus a list for screen readers. */
export function Heatmap({ scores, weakest }: Props) {
  return (
    <section className="heatmap" aria-labelledby="heatmap-heading">
      <h2 id="heatmap-heading">{AUTOPSY_LABELS.heatmap}</h2>
      <p className="heatmap-help">
        A brighter glow and a higher number mean a weaker key, from 0 to 100. A dash means no data yet.
      </p>
      <VirtualKeyboard weakness={toWeaknessMap(scores)} />
      <div className="sr-only">
        <p id="weakest-keys">Weakest keys</p>
        <ul aria-labelledby="weakest-keys">
          {weakest.length === 0 ? (
            <li>None yet</li>
          ) : (
            weakest.map((char) => (
              <li key={char}>
                {keyName(char)}, weakness {weaknessLabel(weaknessLevel(scores, char))}
              </li>
            ))
          )}
        </ul>
      </div>
    </section>
  );
}
