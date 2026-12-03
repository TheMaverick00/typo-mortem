import { describe, expect, it, vi } from 'vitest';
import { buildAutopsy } from '../../../src/coach';
import { allowedKeys, defaultProgress, generateLesson, STAGES, type Progress } from '../../../src/curriculum';
import type { Result } from '../../../src/engine';
import {
  appReducer,
  initialState,
  runAction,
  type AppAction,
  type AppState,
  type CaseSpec,
} from '../../../src/ui/appReducer';

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

function progressWith(change: Partial<Progress> = {}, firstRunAnswered = true): Progress {
  const base = defaultProgress();
  return { ...base, ...change, settings: { ...base.settings, firstRunAnswered } };
}

const morgue = (progress = progressWith()): AppState => initialState({ progress, notice: null });

function passing(errors = 0): Result {
  return {
    durationMs: 12_000,
    wpm: 30,
    accuracy: errors === 0 ? 100 : 80,
    totalKeystrokes: 20 + errors,
    errorCount: errors,
    keyStats: [
      { char: 'a', attempts: 10, errors, meanLatencyMs: 200 },
      { char: 's', attempts: 10, errors: 0, meanLatencyMs: 250 },
    ],
    errorTimeline: [errors, 0, 0],
  };
}

const ended = (result = passing(), seed = 11, finishedAt = 1_700_000_000_000): AppAction => ({
  type: 'case-ended',
  result,
  finishedAt,
  seed,
});

function inCase(state: AppState): CaseSpec {
  if (state.screen.name !== 'case') throw new Error(`expected a case, got ${state.screen.name}`);
  return state.screen.spec;
}

const run = (state: AppState, ...actions: AppAction[]) => actions.reduce(appReducer, state);

describe('initialState', () => {
  it('shows a notice only for corrupt and unavailable', () => {
    const p = progressWith();
    expect(initialState({ progress: p, notice: 'corrupt' }).loadNotice).toBe('corrupt');
    expect(initialState({ progress: p, notice: 'unavailable' }).loadNotice).toBe('unavailable');
    expect(initialState({ progress: p, notice: 'missing' }).loadNotice).toBeNull();
    expect(initialState({ progress: p, notice: null }).loadNotice).toBeNull();
  });

  it('starts on the first-run question only when it has not been answered', () => {
    expect(initialState({ progress: progressWith({}, false), notice: 'missing' }).screen).toEqual({ name: 'first-run' });
    expect(morgue().screen).toEqual({ name: 'morgue' });
  });
});

describe('answer-first-run', () => {
  it('sets the mode and the answered flag, turns sound on for Nightmare, then shows the Morgue', () => {
    const s = initialState({ progress: progressWith({}, false), notice: null });
    const next = appReducer(s, { type: 'answer-first-run', mode: 'nightmare' });
    expect(next.progress.settings).toEqual({ sound: true, mode: 'nightmare', firstRunAnswered: true });
    expect(next.screen).toEqual({ name: 'morgue' });
  });

  it('keeps the sound setting for Haunted (on by default)', () => {
    const s = initialState({ progress: progressWith({}, false), notice: null });
    const next = appReducer(s, { type: 'answer-first-run', mode: 'haunted' });
    expect(next.progress.settings).toEqual({ sound: true, mode: 'haunted', firstRunAnswered: true });
  });

  it('is ignored once answered', () => {
    const s = morgue();
    expect(appReducer(s, { type: 'answer-first-run', mode: 'nightmare' })).toBe(s);
  });
});

describe('start-lesson', () => {
  it('starts a case on generateLesson for the stage and seed', () => {
    const next = appReducer(morgue(), { type: 'start-lesson', stageId: 1, seed: 5 });
    const lesson = generateLesson(1, 5);
    expect(lesson.ok).toBe(true);
    expect(inCase(next)).toEqual({ kind: 'lesson', stageId: 1, target: lesson.ok ? lesson.text : '', targetKeys: [] });
    expect(next.caseCount).toBe(1);
  });

  it('starts any unlocked stage, including one below the current stage', () => {
    const s = morgue(progressWith({ unlockedStage: 3 }));
    expect(inCase(appReducer(s, { type: 'start-lesson', stageId: 1, seed: 1 })).stageId).toBe(1);
    expect(inCase(appReducer(s, { type: 'start-lesson', stageId: 3, seed: 1 })).stageId).toBe(3);
  });

  it('ignores a locked or invalid stage', () => {
    const s = morgue();
    expect(appReducer(s, { type: 'start-lesson', stageId: 2, seed: 1 })).toBe(s);
    expect(appReducer(s, { type: 'start-lesson', stageId: 0, seed: 1 })).toBe(s);
    expect(appReducer(s, { type: 'start-lesson', stageId: 1.5, seed: 1 })).toBe(s);
  });

  it('sets lessonError and stays on the Morgue when the lesson cannot be built', () => {
    // unlockedStage above the last stage id makes stage 4 count as unlocked but unknown.
    const s = morgue(progressWith({ unlockedStage: 4 }));
    const next = appReducer(s, { type: 'start-lesson', stageId: 4, seed: 1 });
    expect(next.lessonError).toBe(true);
    expect(next.screen).toEqual({ name: 'morgue' });
    expect(appReducer(next, { type: 'open-settings' }).lessonError).toBe(false);
  });
});

describe('case-ended', () => {
  it('records the result once and builds the report from the new progress', () => {
    const started = appReducer(morgue(), { type: 'start-lesson', stageId: 1, seed: 5 });
    const next = appReducer(started, ended(passing(2), 11, 123));
    expect(next.progress.results).toHaveLength(1);
    expect(next.progress.results[0]).toMatchObject({ stageId: 1, kind: 'lesson', finishedAt: 123, errorCount: 2 });
    expect(next.screen.name).toBe('autopsy');
    if (next.screen.name !== 'autopsy') return;
    expect(next.screen.view).toMatchObject({ stageId: 1, kind: 'lesson', unlocked: null });
    expect(next.screen.view.report).toEqual(
      buildAutopsy({
        result: passing(2),
        history: next.progress.keyHistory,
        recent: next.progress.results,
        allowedKeys: allowedKeys(STAGES[0]!),
        seed: 11,
      }),
    );
    // A second end is ignored, so the case is recorded exactly once.
    expect(appReducer(next, ended())).toBe(next);
  });

  it('is ignored outside a case', () => {
    const s = morgue();
    expect(appReducer(s, ended())).toBe(s);
  });

  it('reports the stage this case unlocked', () => {
    const lesson: AppAction = { type: 'start-lesson', stageId: 1, seed: 1 };
    const once = run(morgue(), lesson, ended(), { type: 'go-morgue' });
    expect(once.progress.unlockedStage).toBe(1);
    const twice = run(once, lesson, ended());
    expect(twice.progress.unlockedStage).toBe(2);
    expect(twice.screen.name === 'autopsy' && twice.screen.view.unlocked?.id).toBe(2);
  });
});

describe('start-drill', () => {
  const autopsy = run(morgue(), { type: 'start-lesson', stageId: 1, seed: 5 }, ended(passing(3), 99));

  it('starts exactly the stored prescription and records it as a drill', () => {
    if (autopsy.screen.name !== 'autopsy') throw new Error('expected autopsy');
    const stored = autopsy.screen.view.report.prescription;
    if (!stored.ok) throw new Error('expected a prescription');
    const drill = appReducer(autopsy, { type: 'start-drill' });
    expect(inCase(drill)).toEqual({ kind: 'drill', stageId: 1, target: stored.text, targetKeys: stored.targetKeys });
    expect(drill.caseCount).toBe(autopsy.caseCount + 1);
    const after = appReducer(drill, ended(passing(), 7));
    expect(after.progress.results.at(-1)).toMatchObject({ kind: 'drill', stageId: 1 });
  });

  it('is ignored when the prescription is not ok, and outside the Autopsy screen', () => {
    if (autopsy.screen.name !== 'autopsy') throw new Error('expected autopsy');
    const broken: AppState = {
      ...autopsy,
      screen: {
        name: 'autopsy',
        view: { ...autopsy.screen.view, report: { ...autopsy.screen.view.report, prescription: { ok: false, error: 'no-allowed-keys' } } },
      },
    };
    expect(appReducer(broken, { type: 'start-drill' })).toBe(broken);
    const s = morgue();
    expect(appReducer(s, { type: 'start-drill' })).toBe(s);
  });
});

describe('leave-case', () => {
  it('returns to the Morgue with the same progress object', () => {
    const started = appReducer(morgue(), { type: 'start-lesson', stageId: 1, seed: 5 });
    const left = appReducer(started, { type: 'leave-case' });
    expect(left.screen).toEqual({ name: 'morgue' });
    expect(left.progress).toBe(started.progress);
    const save = vi.fn(() => true);
    runAction(started, { type: 'leave-case' }, save);
    expect(save).not.toHaveBeenCalled();
  });

  it('is ignored outside a case', () => {
    const s = morgue();
    expect(appReducer(s, { type: 'leave-case' })).toBe(s);
  });
});

describe('navigation and settings', () => {
  const settings = appReducer(morgue(), { type: 'open-settings' });

  it('opens Settings from the Morgue and goes back', () => {
    expect(settings.screen).toEqual({ name: 'settings' });
    expect(appReducer(settings, { type: 'go-morgue' }).screen).toEqual({ name: 'morgue' });
  });

  it('changes only the intended setting', () => {
    // Sound is on by default, so the sound change here turns it off.
    expect(appReducer(settings, { type: 'set-sound', sound: false }).progress.settings).toEqual({
      sound: false,
      mode: 'haunted',
      firstRunAnswered: true,
    });
    expect(appReducer(settings, { type: 'set-mode', mode: 'nightmare' }).progress.settings).toEqual({
      sound: true,
      mode: 'nightmare',
      firstRunAnswered: true,
    });
  });

  it('ignores settings changes outside Settings', () => {
    const s = morgue();
    expect(appReducer(s, { type: 'set-sound', sound: true })).toBe(s);
  });

  it('resets progress but keeps settings, and leaves no report behind', () => {
    const played = run(
      morgue(),
      { type: 'start-lesson', stageId: 1, seed: 1 },
      ended(),
      { type: 'go-morgue' },
      { type: 'open-settings' },
      { type: 'set-mode', mode: 'nightmare' },
    );
    const reset = appReducer(played, { type: 'reset' });
    expect(reset.progress.results).toEqual([]);
    expect(reset.progress.keyHistory).toEqual({});
    expect(reset.progress.unlockedStage).toBe(1);
    expect(reset.progress.settings.mode).toBe('nightmare');
    expect(reset.screen).toEqual({ name: 'settings' });
  });

  it('dismisses the load notice', () => {
    const s = initialState({ progress: progressWith(), notice: 'corrupt' });
    expect(appReducer(s, { type: 'dismiss-load-notice' }).loadNotice).toBeNull();
    const quiet = morgue();
    expect(appReducer(quiet, { type: 'dismiss-load-notice' })).toBe(quiet);
  });
});

describe('runAction', () => {
  it('saves exactly once when progress changes', () => {
    const save = vi.fn(() => true);
    const started = appReducer(morgue(), { type: 'start-lesson', stageId: 1, seed: 5 });
    const next = runAction(started, ended(), save);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(next.progress);
    expect(next.saveFailed).toBe(false);
  });

  it('never saves when progress is unchanged', () => {
    const save = vi.fn(() => true);
    runAction(morgue(), { type: 'open-settings' }, save);
    runAction(morgue(), { type: 'start-lesson', stageId: 1, seed: 5 }, save);
    expect(save).not.toHaveBeenCalled();
  });

  it('records a failed save, and clears it after the next good save', () => {
    const settings = appReducer(morgue(), { type: 'open-settings' });
    const failed = runAction(settings, { type: 'set-sound', sound: true }, () => false);
    expect(failed.saveFailed).toBe(true);
    expect(runAction(failed, { type: 'go-morgue' }, () => true).saveFailed).toBe(true);
    expect(runAction(failed, { type: 'set-sound', sound: false }, () => true).saveFailed).toBe(false);
  });
});

describe('purity', () => {
  it('never mutates the state', () => {
    const started = deepFreeze(appReducer(morgue(), { type: 'start-lesson', stageId: 1, seed: 5 }));
    const autopsy = deepFreeze(appReducer(started, ended(passing(1))));
    expect(() => appReducer(autopsy, { type: 'start-drill' })).not.toThrow();
    expect(() => appReducer(autopsy, { type: 'go-morgue' })).not.toThrow();
  });
});
