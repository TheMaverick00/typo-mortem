import type { Snapshot } from '../engine';
import { liveStatValues } from './liveStatValues';

type Props = {
  /** False until the first keystroke; both stats show a dash until then. */
  readonly started: boolean;
  readonly snapshot: Snapshot | null;
};

/** Live WPM and accuracy. Not a live region: announcing it 4 times a second would be noise. */
export function LiveStats({ started, snapshot }: Props) {
  const values = liveStatValues(started, snapshot);
  return (
    <dl className="stats">
      <div className="stat">
        <dt>WPM</dt>
        <dd>
          <Value text={values.wpm} started={values.started} />
        </dd>
      </div>
      <div className="stat">
        <dt>Accuracy</dt>
        <dd>
          <Value text={values.accuracy} started={values.started} />
        </dd>
      </div>
    </dl>
  );
}

/** Before the start, the dash is hidden from screen readers and "not started yet" is read instead. */
function Value({ text, started }: { text: string; started: boolean }) {
  if (started) return <>{text}</>;
  return (
    <>
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">not started yet</span>
    </>
  );
}
