import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Mode } from '../curriculum';
import type { Result } from '../engine';
import { createLocalStorageAdapter, loadProgress, saveProgress } from '../storage';
import { initialState, runAction, type AppAction, type AutopsyView } from './appReducer';
import { Autopsy } from './Autopsy';
import { FirstRun } from './FirstRun';
import { Lesson } from './Lesson';
import { Morgue } from './Morgue';
import { isFailedCase } from './nightmare';
import { cooldownOver } from './scareState';
import { freshSeed } from './seed';
import { Settings } from './Settings';
import { SoundProvider, useSoundEngine } from './SoundContext';
import type { ScareClock } from './useMidScare';
import './tokens.css';
import './lesson.css';
import './app.css';
import './buttons.css';
import './atmosphere.css';

/**
 * Owns the app state and performs every side effect: loading, saving, reading the clock and
 * drawing seeds. The flow itself lives in the pure appReducer.
 */
export function App() {
  const [adapter] = useState(createLocalStorageAdapter);
  const [state, setState] = useState(() => initialState(loadProgress(adapter)));
  // The latest state, so handlers never act on a stale copy between renders.
  const stateRef = useRef(state);
  // When the last scare of any kind began (performance.now()), when the last end-of-case scare
  // began, and the Autopsy visit allowed to scare. Memory only: a reload starts fresh.
  // Pop-ups wait after any scare; the end-of-case scare only waits after the last end-of-case
  // scare, so pop-ups during the lesson never hold it back.
  const lastScareAt = useRef<number | null>(null);
  const lastEndScareAt = useRef<number | null>(null);
  const [scareView, setScareView] = useState<AutopsyView | null>(null);
  // The mid-lesson pop-ups read and mark the "any kind" memory.
  const scareClock = useMemo<ScareClock>(
    () => ({ lastScareAt: () => lastScareAt.current, markScare: (now) => void (lastScareAt.current = now) }),
    [],
  );

  const act = useCallback(
    (action: AppAction) => {
      const next = runAction(stateRef.current, action, (progress) => saveProgress(adapter, progress).ok);
      stateRef.current = next;
      setState(next);
    },
    [adapter],
  );

  const onFinish = useCallback(
    (result: Result) => {
      act({ type: 'case-ended', result, finishedAt: Date.now(), seed: freshSeed() });
      const { screen: next, progress: saved } = stateRef.current;
      if (next.name !== 'autopsy' || !isFailedCase(saved.settings.mode, next.view.report.vitals.accuracy)) return;
      const now = performance.now();
      if (!cooldownOver(lastEndScareAt.current, now)) return;
      lastEndScareAt.current = now;
      lastScareAt.current = now;
      setScareView(next.view);
    },
    [act],
  );
  const onLeave = useCallback(() => act({ type: 'leave-case' }), [act]);
  const goHome = () => act({ type: 'go-morgue' });

  const { screen, progress } = state;
  // Sound is on by default. The engine exists only while it is on, after a user gesture.
  const [engine, primeSound] = useSoundEngine(progress.settings.sound);
  // The drone plays on Home, during a case and on the Autopsy screen, in both modes.
  const droneScreen = screen.name === 'morgue' || screen.name === 'case' || screen.name === 'autopsy';
  useEffect(() => {
    engine?.setDrone(droneScreen);
  }, [engine, droneScreen]);
  return <SoundProvider value={engine}>{renderScreen()}</SoundProvider>;

  function renderScreen(): ReactNode {
    switch (screen.name) {
      case 'first-run':
        return (
          <FirstRun
            onAnswer={(mode: Mode) => {
              // Sound is on by default, and Nightmare always turns it on. This click is the user
              // gesture, so the drone can start on the Morgue (home) right away.
              if (mode === 'nightmare' || progress.settings.sound) primeSound();
              act({ type: 'answer-first-run', mode });
            }}
          />
        );
      case 'morgue':
        return (
          <Morgue
            unlockedStage={progress.unlockedStage}
            results={progress.results}
            mode={progress.settings.mode}
            loadNotice={state.loadNotice}
            lessonError={state.lessonError}
            saveFailed={state.saveFailed}
            onStartLesson={(stageId) => act({ type: 'start-lesson', stageId, seed: freshSeed() })}
            onDismissNotice={() => act({ type: 'dismiss-load-notice' })}
            onOpenSettings={() => act({ type: 'open-settings' })}
          />
        );
      case 'case':
        return <Lesson
            key={state.caseCount}
            spec={screen.spec}
            mode={progress.settings.mode}
            onFinish={onFinish}
            onLeave={onLeave}
            scareClock={scareClock}
          />;
      case 'autopsy':
        return (
          <Autopsy
            view={screen.view}
            saveFailed={state.saveFailed}
            mode={progress.settings.mode}
            scareAllowed={scareView === screen.view}
            onStartDrill={() => act({ type: 'start-drill' })}
            onHome={goHome}
          />
        );
      case 'settings':
        return (
          <Settings
            settings={progress.settings}
            saveFailed={state.saveFailed}
            onSetSound={(sound) => act({ type: 'set-sound', sound })}
            onSetMode={(mode) => act({ type: 'set-mode', mode })}
            onReset={() => act({ type: 'reset' })}
            onHome={goHome}
          />
        );
    }
  }
}
