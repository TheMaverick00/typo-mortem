import { useState } from 'react';
import { moodFor, pickLine } from '../coach';
import type { AutopsyView } from './appReducer';
import {
  AUTOPSY_LABELS,
  causeOfDeathText,
  NO_PRESCRIPTION_TEXT,
  prescriptionTargetsText,
  prognosisText,
  timeOfDeathText,
  unlockText,
} from './autopsyText';
import { CoronerSays } from './CoronerSays';
import { autopsySituation } from './coronerSituation';
import { formatAccuracy, formatDuration, formatWpm } from './format';
import { HeadingText } from './HeadingText';
import { Heatmap } from './Heatmap';
import { Notice } from './Notice';
import { SAVE_FAILED_TEXT } from './notices';
import { freshSeed } from './seed';
import { useFocusHeading } from './useFocusHeading';
import './autopsy.css';

type Props = {
  readonly view: AutopsyView;
  readonly saveFailed: boolean;
  readonly onStartDrill: () => void;
  readonly onHome: () => void;
};

/** The Autopsy screen: the autopsy report (summary) of the case that just ended. */
export function Autopsy({ view, saveFailed, onStartDrill, onHome }: Props) {
  const headingRef = useFocusHeading();
  const { report, unlocked } = view;
  const { vitals, prescription } = report;
  // One seed per visit, so the Coroner's line stays put while you are on the screen.
  const [seed] = useState(freshSeed);
  const situation = autopsySituation(view);

  return (
    <main className="screen autopsy">
      <h1 ref={headingRef} tabIndex={-1}>
        <HeadingText label={AUTOPSY_LABELS.heading} />
      </h1>
      {saveFailed && <Notice>{SAVE_FAILED_TEXT}</Notice>}

      <div className="autopsy-body">
        <article className="report" aria-label={AUTOPSY_LABELS.heading}>
          {unlocked !== null && (
            <p className="report-unlock">
              <span className="report-stamp">{AUTOPSY_LABELS.released}</span> {unlockText(unlocked)}
            </p>
          )}

          <section className="report-section">
            <h2>
              <HeadingText label={AUTOPSY_LABELS.vitals} />
            </h2>
            <dl className="vitals">
              <div>
                <dt>WPM</dt>
                <dd>{formatWpm(vitals.wpm)}</dd>
              </div>
              <div>
                <dt>Accuracy</dt>
                <dd>{formatAccuracy(vitals.accuracy)}</dd>
              </div>
              <div>
                <dt>Errors</dt>
                <dd>{vitals.errorCount}</dd>
              </div>
              <div>
                <dt>Duration</dt>
                <dd>{formatDuration(vitals.durationMs)}</dd>
              </div>
            </dl>
          </section>

          <section className="report-section">
            <h2>
              <HeadingText label={AUTOPSY_LABELS.timeOfDeath} />
            </h2>
            <p>{timeOfDeathText(report.timeOfDeath)}</p>
          </section>

          <section className="report-section">
            <h2>
              <HeadingText label={AUTOPSY_LABELS.causeOfDeath} />
            </h2>
            <p>{causeOfDeathText(report.causeOfDeath)}</p>
          </section>

          <section className="report-section">
            <h2>
              <HeadingText label={AUTOPSY_LABELS.prognosis} />
            </h2>
            <p>{prognosisText(report.prognosis)}</p>
          </section>

          <section className="report-section">
            <h2>
              <HeadingText label={AUTOPSY_LABELS.prescription} />
            </h2>
            <p>{prescription.ok ? prescriptionTargetsText(prescription.targetKeys) : NO_PRESCRIPTION_TEXT}</p>
          </section>
        </article>
        <CoronerSays line={pickLine(situation, seed)} mood={moodFor(situation)} />
      </div>

      <Heatmap scores={report.heatmap} weakest={report.weakestKeys} cause={report.causeOfDeath?.char ?? null} />

      <div className="actions">
        {prescription.ok && (
          <button type="button" className="button" onClick={onStartDrill}>
            {AUTOPSY_LABELS.startDrill}
          </button>
        )}
        <button type="button" className="button button-secondary" onClick={onHome}>
          {AUTOPSY_LABELS.backHome}
        </button>
      </div>
    </main>
  );
}
