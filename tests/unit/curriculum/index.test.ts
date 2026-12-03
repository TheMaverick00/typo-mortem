import { describe, expect, it } from 'vitest';
import * as curriculum from '../../../src/curriculum';
import type {
  LessonResult,
  Mode,
  Progress,
  ResultKind,
  ResultMeta,
  SavedResult,
  Settings,
  Stage,
} from '../../../src/curriculum';

describe('curriculum public API', () => {
  it('exports exactly the public names', () => {
    expect(Object.keys(curriculum).sort()).toEqual(
      [
        'HOME_ROW_CHARS',
        'HOME_ROW_PASSAGE',
        'LESSON_LENGTH',
        'MAX_RESULTS',
        'PASSES_TO_UNLOCK',
        'STAGES',
        'allowedKeys',
        'defaultProgress',
        'generateLesson',
        'getStage',
        'lastStageId',
        'meetsThresholds',
        'nextUnlockedStage',
        'recordResult',
        'resetProgress',
        'rotateTargets',
        'toSavedResult',
      ].sort(),
    );
  });

  it('exports the public types', () => {
    const stage: Stage = curriculum.STAGES[0]!;
    const kind: ResultKind = 'lesson';
    const meta: ResultMeta = { stageId: stage.id, kind, finishedAt: 0 };
    const mode: Mode = 'haunted';
    const settings: Settings = { sound: false, mode, firstRunAnswered: false };
    const progress: Progress = { ...curriculum.defaultProgress(), settings };
    const lesson: LessonResult = curriculum.generateLesson(stage.id, 1);
    const saved: readonly SavedResult[] = progress.results;
    expect(lesson.ok).toBe(true);
    expect(saved).toEqual([]);
    expect(meta.kind).toBe('lesson');
  });
});
