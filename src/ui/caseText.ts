import { allowedKeys, getStage } from '../curriculum';
import type { CaseSpec } from './appReducer';
import { keyName } from './keyboardLayout';

/** "Stage 1: Home row" for a lesson, "Prescription: F, J, Semicolon (next drill)" for a drill. */
export function caseHeading(spec: CaseSpec): string {
  if (spec.kind === 'drill') {
    const keys = spec.targetKeys.map(keyName).join(', ');
    return keys === '' ? 'Prescription (next drill)' : `Prescription: ${keys} (next drill)`;
  }
  const stage = getStage(spec.stageId);
  return stage === undefined ? 'Lesson' : `Stage ${stage.id}: ${stage.name}`;
}

/** Shown while the window is blurred mid-lesson, after "The Coroner (coach) waits...". */
export const WAITING_TEXT = 'The clock (timer) is paused. Come back to this window to carry on.';

/** Shown under a passage that has spaces, because spaces are drawn as "·". */
export const SPACE_HINT_TEXT = '\u00B7 marks a space. Press the space bar for it.';

/** The intro line: the keys the text uses, and how wrong keys count. */
export function caseIntro(spec: CaseSpec): string {
  const stage = getStage(spec.stageId);
  const keys = stage === undefined ? [] : allowedKeys(stage).filter((k) => k !== ' ');
  const using = keys.length === 0 ? 'Type the text' : `Type the text using ${keys.join(' ')} and space`;
  return `${using}. Wrong keys are counted but do not move you on.`;
}
