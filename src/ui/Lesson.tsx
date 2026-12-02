import { useReducer, useState } from 'react';
import { HOME_ROW_PASSAGE } from '../curriculum';
import { getResult } from '../engine';
import { isTouchOnly } from './isTouchOnly';
import { INITIAL_LESSON, lessonReducer } from './lessonReducer';
import { LiveStats } from './LiveStats';
import { ResultsPanel } from './ResultsPanel';
import { TargetText } from './TargetText';
import { useLessonInput } from './useLessonInput';
import { useLiveSnapshot } from './useLiveSnapshot';
import { VirtualKeyboard } from './VirtualKeyboard';
import './tokens.css';
import './lesson.css';

function detectTouchOnly(): boolean {
  return isTouchOnly(typeof window.matchMedia === 'function' ? (q) => window.matchMedia(q) : undefined);
}

/** The Lesson screen: start, type the passage, see plain results. */
export function Lesson() {
  const [state, dispatch] = useReducer(lessonReducer, INITIAL_LESSON);
  const [touchOnly] = useState(detectTouchOnly);

  const active = state.phase === 'active';
  const session = state.phase === 'idle' ? null : state.session;
  useLessonInput(active, dispatch);
  const snapshot = useLiveSnapshot(session, active);

  const start = () => dispatch({ type: 'start', target: HOME_ROW_PASSAGE });
  const nextChar = state.phase === 'active' ? state.session.target.charAt(state.session.cursor) : undefined;
  // getResult is null for an active session; the reducer only reports 'ended' once the engine has ended.
  const result = state.phase === 'ended' ? getResult(state.session) : null;

  return (
    <main className="lesson">
      <h1>Home row</h1>
      {touchOnly && (
        <p className="notice" role="note">
          Best on a physical keyboard
        </p>
      )}

      {state.phase === 'idle' && (
        <div className="intro">
          <p>Type the passage using a s d f j k l ; and space. Wrong keys are counted but do not move you on.</p>
          <button type="button" className="button" onClick={start}>
            Start
          </button>
        </div>
      )}

      {session !== null && <TargetText session={session} />}
      {active && <LiveStats snapshot={snapshot} />}
      {state.phase !== 'ended' && <VirtualKeyboard nextChar={nextChar} />}
      {result !== null && <ResultsPanel result={result} onRestart={start} />}
    </main>
  );
}
