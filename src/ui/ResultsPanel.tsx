import { useEffect, useRef } from 'react';
import type { Result } from '../engine';
import { formatAccuracy, formatDuration, formatWpm } from './format';

type Props = { readonly result: Result; readonly onRestart: () => void };

/** Plain results for a finished lesson. Focus moves to the heading when it appears. */
export function ResultsPanel({ result, onRestart }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section className="results" aria-labelledby="results-heading">
      <h2 id="results-heading" ref={headingRef} tabIndex={-1}>
        Results
      </h2>
      <dl className="stats">
        <div className="stat">
          <dt>Duration</dt>
          <dd>{formatDuration(result.durationMs)}</dd>
        </div>
        <div className="stat">
          <dt>WPM</dt>
          <dd>{formatWpm(result.wpm)}</dd>
        </div>
        <div className="stat">
          <dt>Accuracy</dt>
          <dd>{formatAccuracy(result.accuracy)}</dd>
        </div>
        <div className="stat">
          <dt>Errors</dt>
          <dd>{result.errorCount}</dd>
        </div>
      </dl>
      <button type="button" className="button" onClick={onRestart}>
        Start again
      </button>
    </section>
  );
}
