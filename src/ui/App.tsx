import { useCallback, useRef, useState } from 'react';
import type { Mode } from '../curriculum';
import type { Result } from '../engine';
import { createLocalStorageAdapter, loadProgress, saveProgress } from '../storage';
import { initialState, runAction, type AppAction } from './appReducer';
import { Autopsy } from './Autopsy';
import { FirstRun } from './FirstRun';
import { Lesson } from './Lesson';
import { Morgue } from './Morgue';
import { freshSeed } from './seed';
import { Settings } from './Settings';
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

  const act = useCallback(
    (action: AppAction) => {
      const next = runAction(stateRef.current, action, (progress) => saveProgress(adapter, progress).ok);
      stateRef.current = next;
      setState(next);
    },
    [adapter],
  );

  const onFinish = useCallback(
    (result: Result) => act({ type: 'case-ended', result, finishedAt: Date.now(), seed: freshSeed() }),
    [act],
  );
  const onLeave = useCallback(() => act({ type: 'leave-case' }), [act]);
  const goHome = () => act({ type: 'go-morgue' });

  const { screen, progress } = state;
  switch (screen.name) {
    case 'first-run':
      return <FirstRun onAnswer={(mode: Mode) => act({ type: 'answer-first-run', mode })} />;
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
        />;
    case 'autopsy':
      return (
        <Autopsy
          view={screen.view}
          saveFailed={state.saveFailed}
          mode={progress.settings.mode}
          sound={progress.settings.sound}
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
