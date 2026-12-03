// The app's screen flow as a pure reducer. Side effects (clock, seeds, saving) stay in App.tsx and
// arrive here as action data, so every step can be tested without a browser.
import { buildAutopsy, type AutopsyReport } from '../coach';
import {
  allowedKeys,
  generateLesson,
  getStage,
  recordResult,
  resetProgress,
  type Mode,
  type Progress,
  type ResultKind,
  type Stage,
} from '../curriculum';
import type { Result } from '../engine';
import type { LoadOutcome } from '../storage';
import type { ShownLoadNotice } from './notices';

/** What a case (session) types, and how it is recorded. */
export type CaseSpec = {
  readonly kind: ResultKind;
  readonly stageId: number;
  readonly target: string;
  /** The prescription's target keys for a drill; empty for a lesson. */
  readonly targetKeys: readonly string[];
};

export type AutopsyView = {
  readonly report: AutopsyReport;
  readonly stageId: number;
  readonly kind: ResultKind;
  /** The stage this case unlocked, if any. */
  readonly unlocked: Stage | null;
};

export type Screen =
  | { readonly name: 'first-run' }
  | { readonly name: 'morgue' }
  | { readonly name: 'settings' }
  | { readonly name: 'case'; readonly spec: CaseSpec }
  | { readonly name: 'autopsy'; readonly view: AutopsyView };

export type AppState = {
  readonly progress: Progress;
  readonly screen: Screen;
  readonly loadNotice: ShownLoadNotice | null;
  readonly lessonError: boolean;
  readonly saveFailed: boolean;
  /** Increases with every case. Used as the React key, so each case mounts a fresh Lesson. */
  readonly caseCount: number;
};

export type AppAction =
  | { readonly type: 'answer-first-run'; readonly mode: Mode }
  | { readonly type: 'go-morgue' }
  | { readonly type: 'open-settings' }
  | { readonly type: 'start-lesson'; readonly stageId: number; readonly seed: number }
  | { readonly type: 'case-ended'; readonly result: Result; readonly finishedAt: number; readonly seed: number }
  | { readonly type: 'start-drill' }
  | { readonly type: 'leave-case' }
  | { readonly type: 'set-sound'; readonly sound: boolean }
  | { readonly type: 'set-mode'; readonly mode: Mode }
  | { readonly type: 'reset' }
  | { readonly type: 'dismiss-load-notice' };

/** The first state after loading. Only 'corrupt' and 'unavailable' become a notice. */
export function initialState(outcome: LoadOutcome): AppState {
  const notice = outcome.notice === 'corrupt' || outcome.notice === 'unavailable' ? outcome.notice : null;
  return {
    progress: outcome.progress,
    screen: outcome.progress.settings.firstRunAnswered ? { name: 'morgue' } : { name: 'first-run' },
    loadNotice: notice,
    lessonError: false,
    saveFailed: false,
    caseCount: 0,
  };
}

function withSettings(progress: Progress, change: Partial<Progress['settings']>): Progress {
  return { ...progress, settings: { ...progress.settings, ...change } };
}

function isUnlocked(progress: Progress, stageId: number): boolean {
  return Number.isInteger(stageId) && stageId >= 1 && stageId <= progress.unlockedStage;
}

function startCase(state: AppState, spec: CaseSpec): AppState {
  return { ...state, screen: { name: 'case', spec }, lessonError: false, caseCount: state.caseCount + 1 };
}

function endCase(state: AppState, spec: CaseSpec, action: Extract<AppAction, { type: 'case-ended' }>): AppState {
  const progress = recordResult(state.progress, action.result, {
    stageId: spec.stageId,
    kind: spec.kind,
    finishedAt: action.finishedAt,
  });
  const stage = getStage(spec.stageId);
  const report = buildAutopsy({
    result: action.result,
    history: progress.keyHistory,
    recent: progress.results,
    allowedKeys: stage === undefined ? [] : allowedKeys(stage),
    seed: action.seed,
  });
  const rose = progress.unlockedStage > state.progress.unlockedStage;
  const unlocked = rose ? (getStage(progress.unlockedStage) ?? null) : null;
  return {
    ...state,
    progress,
    screen: { name: 'autopsy', view: { report, stageId: spec.stageId, kind: spec.kind, unlocked } },
  };
}

/**
 * The next state. Pure: it never saves, reads the clock or draws a seed. An action that does not
 * fit the current screen is ignored and returns the same state. Progress keeps its identity
 * whenever it does not change, so runAction can tell when to save.
 */
export function appReducer(state: AppState, action: AppAction): AppState {
  const screen = state.screen;
  switch (action.type) {
    case 'answer-first-run':
      if (screen.name !== 'first-run') return state;
      return {
        ...state,
        // Nightmare turns sound on (best with headphones); Haunted keeps the current setting, off by default.
        progress: withSettings(state.progress, {
          mode: action.mode,
          firstRunAnswered: true,
          sound: action.mode === 'nightmare' ? true : state.progress.settings.sound,
        }),
        screen: { name: 'morgue' },
      };
    case 'go-morgue':
      if (screen.name !== 'settings' && screen.name !== 'autopsy') return state;
      return { ...state, screen: { name: 'morgue' }, lessonError: false };
    case 'open-settings':
      if (screen.name !== 'morgue') return state;
      return { ...state, screen: { name: 'settings' }, lessonError: false };
    case 'start-lesson': {
      if (screen.name !== 'morgue' || !isUnlocked(state.progress, action.stageId)) return state;
      const lesson = generateLesson(action.stageId, action.seed);
      if (!lesson.ok) return { ...state, lessonError: true };
      return startCase(state, { kind: 'lesson', stageId: action.stageId, target: lesson.text, targetKeys: [] });
    }
    case 'case-ended':
      if (screen.name !== 'case') return state;
      return endCase(state, screen.spec, action);
    case 'start-drill': {
      if (screen.name !== 'autopsy') return state;
      const { prescription } = screen.view.report;
      if (!prescription.ok) return state;
      return startCase(state, {
        kind: 'drill',
        stageId: screen.view.stageId,
        target: prescription.text,
        targetKeys: prescription.targetKeys,
      });
    }
    case 'leave-case':
      if (screen.name !== 'case') return state;
      return { ...state, screen: { name: 'morgue' } };
    case 'set-sound':
      if (screen.name !== 'settings') return state;
      return { ...state, progress: withSettings(state.progress, { sound: action.sound }) };
    case 'set-mode':
      if (screen.name !== 'settings') return state;
      return { ...state, progress: withSettings(state.progress, { mode: action.mode }) };
    case 'reset':
      if (screen.name !== 'settings') return state;
      return { ...state, progress: resetProgress(state.progress), lessonError: false };
    case 'dismiss-load-notice':
      return state.loadNotice === null ? state : { ...state, loadNotice: null };
  }
}

/**
 * Applies an action and, only when progress changed, saves it once with `save`, which reports
 * success. `saveFailed` reflects the last save.
 */
export function runAction(state: AppState, action: AppAction, save: (progress: Progress) => boolean): AppState {
  const next = appReducer(state, action);
  if (next.progress === state.progress) return next;
  const failed = !save(next.progress);
  return next.saveFailed === failed ? next : { ...next, saveFailed: failed };
}
