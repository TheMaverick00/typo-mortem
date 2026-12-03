import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { getResult, type Result } from '../engine';
import type { Mode } from '../curriculum';
import type { CaseSpec } from './appReducer';
import { caseHeading, caseIntro } from './caseText';
import { Coroner } from './Coroner';
import { decayStage } from './coronerDecay';
import { CoronerWaits } from './CoronerWaits';
import { Creep } from './Creep';
import { creepLevel } from './creepLevel';
import { Eyes } from './Eyes';
import { eyeCount, eyeLayout } from './eyeLayout';
import { Fog } from './Fog';
import { HeadingText } from './HeadingText';
import { isTouchOnly } from './isTouchOnly';
import { INITIAL_LESSON, lessonReducer, type LessonState } from './lessonReducer';
import { isWaiting } from './lessonStatus';
import { LiveStats } from './LiveStats';
import { MID_SCARE_TEXT, MidScare } from './MidScare';
import { PeekIn } from './PeekIn';
import { hasStarted } from './liveStatValues';
import { TargetText } from './TargetText';
import { useFocusHeading } from './useFocusHeading';
import { useLessonInput } from './useLessonInput';
import { useLiveSnapshot } from './useLiveSnapshot';
import { useMidScare, type ScareClock } from './useMidScare';
import { possessedKeys } from './possessedKeys';
import { textSeed } from './seed';
import { errorSoundFor } from './scareSound';
import { useSound } from './SoundContext';
import { VirtualKeyboard } from './VirtualKeyboard';
import './tokens.css';
import './lesson.css';
import './buttons.css';

function detectTouchOnly(): boolean {
  if (typeof window === 'undefined') return false;
  return isTouchOnly(typeof window.matchMedia === 'function' ? (q) => window.matchMedia(q) : undefined);
}

function startState(target: string): LessonState {
  return lessonReducer(INITIAL_LESSON, { type: 'start', target });
}

type Props = {
  readonly spec: CaseSpec;
  /** Nightmare mode adds the lesson's atmosphere, sounds and the mid-lesson scare. */
  readonly mode?: Mode;
  /** Called once, with the engine result, when the case ends. */
  readonly onFinish: (result: Result) => void;
  /** Leave case: back to the Morgue (home) without recording. */
  readonly onLeave: () => void;
  /** When the last scare of either kind began, shared with the Autopsy screen's scare. */
  readonly scareClock?: ScareClock;
};

/** The case (session) screen. The session starts on mount; the clock starts at the first keystroke. */
export function Lesson({ spec, mode = 'haunted', onFinish, onLeave, scareClock }: Props) {
  const [state, dispatch] = useReducer(lessonReducer, spec.target, startState);
  const [touchOnly] = useState(detectTouchOnly);
  const headingRef = useFocusHeading();
  const finished = useRef(false);
  const active = state.phase === 'active';
  const waiting = isWaiting(state);
  const session = state.phase === 'idle' ? null : state.session;
  const engine = useSound();
  const seed = useMemo(() => textSeed(spec.target), [spec.target]);
  const mainRef = useRef<HTMLElement>(null);
  const passage = useCallback(() => mainRef.current?.querySelector('.target-text') ?? null, []);
  const snapshot = useLiveSnapshot(session, active);
  // Nightmare mode: random pop-ups (more likely after recent errors) and peek-ins. The clock is
  // paused and no keys reach the engine while a pop-up shows; peek-ins pause nothing.
  const { scare, peek, dismiss } = useMidScare({
    mode,
    session,
    activeMs: snapshot?.activeMs ?? null,
    seed,
    dispatch,
    engine,
    clock: scareClock,
    returnFocus: headingRef,
    passage,
  });
  useLessonInput(active && scare === null, dispatch);
  const started = hasStarted(session);
  const errorCount = snapshot?.errorCount ?? 0;
  const eyes = useMemo(() => eyeLayout(seed), [seed]);
  // Nightmare: keys with an error this case crack and bleed until it ends.
  const possessed = useMemo(() => (mode === 'nightmare' && session !== null ? possessedKeys(session) : undefined), [mode, session]);

  // Nightmare mode: a heartbeat during the lesson that races as live accuracy falls. It stops
  // when the case ends. The engine suspends everything on window blur.
  const heartbeat = engine !== null && mode === 'nightmare' && active;
  useEffect(() => {
    if (!heartbeat || engine === null) return;
    engine.setHeartbeat(true);
    return () => engine.setHeartbeat(false);
  }, [engine, heartbeat]);
  useEffect(() => {
    if (heartbeat) engine?.setAccuracy(snapshot?.accuracy ?? 100, started);
  }, [engine, heartbeat, snapshot, started]);
  // Nightmare mode: a whisper or a creak on each new error, alternating. Sound is not motion, so
  // it plays under reduced motion too.
  const heardErrors = useRef(0);
  useEffect(() => {
    if (errorCount > heardErrors.current && heartbeat) engine?.playErrorSound(errorSoundFor(errorCount - 1));
    heardErrors.current = errorCount;
  }, [engine, heartbeat, errorCount]);

  useEffect(() => {
    if (state.phase !== 'ended' || finished.current) return;
    const result = getResult(state.session);
    if (result === null) return;
    finished.current = true;
    onFinish(result);
  }, [state, onFinish]);

  const nextChar = state.phase === 'active' ? state.session.target.charAt(state.session.cursor) : undefined;

  return (
    <main className="lesson" ref={mainRef}>
      <h1 ref={headingRef} tabIndex={-1}>
        <HeadingText label={caseHeading(spec)} />
      </h1>
      {touchOnly && (
        <p className="notice" role="note">
          Best on a physical keyboard
        </p>
      )}
      <p className="intro">{caseIntro(spec)}</p>
      {mode === 'nightmare' && <Creep level={creepLevel(mode, errorCount)} />}
      {mode === 'nightmare' && <Eyes layout={eyes} count={eyeCount(mode, errorCount)} />}
      {waiting && scare === null && <Fog variant="paused" smoke={mode === 'nightmare'} />}
      {session !== null && <TargetText session={session} rot={mode === 'nightmare'} />}
      <CoronerWaits waiting={waiting && scare === null} />
      <p className="sr-only" role="status">
        {scare !== null && MID_SCARE_TEXT}
      </p>
      {mode === 'nightmare' ? (
        <div className="lesson-vitals">
          <LiveStats started={started} snapshot={snapshot} />
          <Coroner mood="calm" decay={decayStage(snapshot?.accuracy ?? 100, started)} />
        </div>
      ) : (
        <LiveStats started={started} snapshot={snapshot} />
      )}
      <VirtualKeyboard nextChar={nextChar} possessed={possessed} />
      <div className="actions">
        <button type="button" className="button button-secondary" onClick={onLeave}>
          Leave case
        </button>
        <span className="hint">Not recorded. Press Tab, then Enter.</span>
      </div>
      {peek !== null && scare === null && <PeekIn key={peek.id} peek={peek} />}
      {scare !== null && <MidScare kind={scare.kind} spiders={scare.spiders} onDismiss={dismiss} />}
    </main>
  );
}
