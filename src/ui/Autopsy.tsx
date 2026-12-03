import { useEffect, useReducer, useRef, useState } from 'react';
import { moodFor, pickLine } from '../coach';
import type { Mode } from '../curriculum';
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
import { Blood } from './Blood';
import { BloodFilter } from './BloodFilter';
import { CoronerSays } from './CoronerSays';
import { autopsySituation } from './coronerSituation';
import { formatAccuracy, formatDuration, formatWpm } from './format';
import { HeadingText } from './HeadingText';
import { isFailedCase } from './nightmare';
import { NightmareScare, SCARE_HINT, SCARE_TEXT } from './NightmareScare';
import { initialScare, isDismissKey, pauseMs, SCARE_AUTO_DISMISS_MS, SCARE_FADE_OUT_MS, scareReducer } from './scareState';
import type { ShriekHandle } from './scareSound';
import { useSound } from './SoundContext';
import shriekUrl from './audio/shriek.mp3';
import { Heatmap } from './Heatmap';
import { Notice, NoticeArea } from './Notice';
import { SAVE_FAILED_TEXT } from './notices';
import { freshSeed } from './seed';
import './autopsy.css';

type Props = {
  readonly view: AutopsyView;
  readonly saveFailed: boolean;
  readonly mode: Mode;
  /** False while the 30-second scare cooldown runs. Blood still shows on a failed case. */
  readonly scareAllowed: boolean;
  readonly onStartDrill: () => void;
  readonly onHome: () => void;
};

/** The Autopsy screen: the autopsy report (summary) of the case that just ended. */
export function Autopsy({ view, saveFailed, mode, scareAllowed, onStartDrill, onHome }: Props) {
  // Null while sound is off: then the scare is silent.
  const engine = useSound();
  const { report, unlocked } = view;
  const { vitals, prescription } = report;
  const failed = isFailedCase(mode, vitals.accuracy);
  const [scare, dispatchScare] = useReducer(scareReducer, failed && scareAllowed, initialScare);
  const showing = scare === 'showing';
  // The pause and the scare both block the report.
  const blocking = scare === 'pause' || showing;
  // One seed per visit: it keeps the Coroner's line put and picks the pause length.
  const [seed] = useState(freshSeed);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pauseRef = useRef<HTMLDivElement>(null);
  const scareRef = useRef<HTMLDivElement>(null);
  const played = useRef(false);
  const shriek = useRef<ShriekHandle | null>(null);
  // After the pause or the scare, the dark lifts over SCARE_FADE_OUT_MS instead of in one frame.
  const [liftingDark, setLiftingDark] = useState(false);
  const wasBlocking = useRef(blocking);
  useEffect(() => {
    if (wasBlocking.current && !blocking) {
      setLiftingDark(true);
      const timer = window.setTimeout(() => setLiftingDark(false), SCARE_FADE_OUT_MS + 50);
      wasBlocking.current = blocking;
      return () => window.clearTimeout(timer);
    }
    wasBlocking.current = blocking;
  }, [blocking]);
  // Filled in after the first render, so screen readers announce it as a change.
  const [announce, setAnnounce] = useState(false);

  // Focus goes to the pause, then the scare, then the heading (scare-safety.md).
  useEffect(() => {
    if (scare === 'pause') pauseRef.current?.focus();
    else if (scare === 'showing') scareRef.current?.focus();
    else headingRef.current?.focus();
  }, [scare]);

  // The dim, silent pause: the scare appears after 800 to 1500 ms. Esc, Enter or a click skips
  // both the pause and the scare.
  useEffect(() => {
    if (scare !== 'pause') return;
    const timer = window.setTimeout(() => dispatchScare('reveal'), pauseMs(seed));
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isDismissKey(e.key, e.repeat)) return;
      e.preventDefault();
      dispatchScare('dismiss');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [scare, seed]);

  useEffect(() => {
    if (!showing) return;
    setAnnounce(true);
    const timer = window.setTimeout(() => dispatchScare('timeout'), SCARE_AUTO_DISMISS_MS);
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isDismissKey(e.key, e.repeat)) return;
      e.preventDefault();
      dispatchScare('dismiss');
    };
    window.addEventListener('keydown', onKeyDown);
    if (engine !== null && !played.current && !prefersReducedMotion()) {
      played.current = true;
      shriek.current = playScareSound(engine);
    }
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [showing, engine]);

  // Fade the shriek out when the scare closes. Not in the effect cleanup above, so React's
  // development double-run cannot cut it off.
  useEffect(() => {
    if (!showing) shriek.current?.stop();
  }, [showing]);
  const situation = autopsySituation(view);

  return (
    <>
      <main className={failed ? 'screen autopsy is-failed' : 'screen autopsy'} inert={blocking}>
        {failed && (
          <>
            <BloodFilter />
            <Blood kind="drips" className="autopsy-drips" />
          </>
        )}
        <h1 ref={headingRef} tabIndex={-1}>
          <HeadingText label={AUTOPSY_LABELS.heading} />
        </h1>
        <NoticeArea>{saveFailed && <Notice>{SAVE_FAILED_TEXT}</Notice>}</NoticeArea>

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
            {failed && (
              <>
                <Blood kind="arc" className="report-splatter" />
                <Blood kind="diagonal" className="report-margin-splatter" />
                <Blood kind="smear" className="report-smear" />
              </>
            )}
          </article>
          <CoronerSays line={pickLine(situation, seed, mode)} mood={moodFor(situation)} />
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
      {blocking && (
        <div
          ref={pauseRef}
          className="scare-pause"
          role="dialog"
          aria-label="The lights go down"
          tabIndex={-1}
          onClick={() => dispatchScare('dismiss')}
        />
      )}
      {showing && <NightmareScare ref={scareRef} onDismiss={() => dispatchScare('dismiss')} />}
      {liftingDark && <div className="scare-lift" aria-hidden="true" />}
      <p className="sr-only" role="status">
        {showing && announce ? `The Coroner (coach): ${SCARE_TEXT} ${SCARE_HINT}` : ''}
      </p>
    </>
  );
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Plays the shriek through the shared engine, which ducks the drone while it plays. */
function playScareSound(engine: NonNullable<ReturnType<typeof useSound>>): ShriekHandle | null {
  if (typeof Audio !== 'function') return null;
  try {
    return engine.playShriek(new Audio(shriekUrl));
  } catch {
    // No sound is fine: the scare is visual first.
    return null;
  }
}