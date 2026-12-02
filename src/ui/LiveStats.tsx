import type { Snapshot } from '../engine';
import { formatAccuracy, formatWpm } from './format';

/** Live WPM and accuracy. Not a live region: announcing it 4 times a second would be noise. */
export function LiveStats({ snapshot }: { snapshot: Snapshot | null }) {
  return (
    <dl className="stats">
      <div className="stat">
        <dt>WPM</dt>
        <dd>{formatWpm(snapshot?.wpm ?? 0)}</dd>
      </div>
      <div className="stat">
        <dt>Accuracy</dt>
        <dd>{formatAccuracy(snapshot?.accuracy ?? 0)}</dd>
      </div>
    </dl>
  );
}
