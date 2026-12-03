import { describe, expect, it } from 'vitest';
import { caseHeading, caseIntro } from '../../../src/ui/caseText';

describe('caseHeading', () => {
  it('names the stage for a lesson', () => {
    expect(caseHeading({ kind: 'lesson', stageId: 1, target: 'asdf', targetKeys: [] })).toBe('Stage 1: Home row');
    expect(caseHeading({ kind: 'lesson', stageId: 9, target: 'asdf', targetKeys: [] })).toBe('Lesson');
  });

  it('names the targets for a drill, with the plain label', () => {
    expect(caseHeading({ kind: 'drill', stageId: 1, target: 'fj;', targetKeys: ['f', 'j', ';'] })).toBe(
      'Prescription: F, J, Semicolon (next drill)',
    );
    expect(caseHeading({ kind: 'drill', stageId: 1, target: 'fj', targetKeys: [] })).toBe('Prescription (next drill)');
  });
});

describe('caseIntro', () => {
  it("lists the stage's allowed keys", () => {
    expect(caseIntro({ kind: 'lesson', stageId: 2, target: 'gh', targetKeys: [] })).toBe(
      'Type the text using a s d f j k l ; g h and space. Wrong keys are counted but do not move you on.',
    );
  });
});
