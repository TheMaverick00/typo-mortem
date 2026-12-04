import { describe, expect, it } from 'vitest';
import { STAGES } from '../../../src/curriculum';
import { requirementText, stageCards } from '../../../src/ui/stageCards';

describe('stageCards', () => {
  it('gives one card per stage in course order', () => {
    expect(stageCards(1).map((c) => c.stage.id)).toEqual(STAGES.map((s) => s.id));
  });

  it.each([
    [1, ['current', 'locked', 'locked']],
    [2, ['unlocked', 'current', 'locked']],
    [3, ['unlocked', 'unlocked', 'current']],
  ])('unlocked stage %i gives the statuses %j', (unlocked, statuses) => {
    const cards = stageCards(unlocked);
    expect(cards.map((c) => c.status)).toEqual(statuses);
    expect(cards.filter((c) => c.status === 'current')).toHaveLength(1);
    for (const c of cards) {
      expect(c.statusLabel).toBe({ unlocked: 'Unlocked', current: 'Current', locked: 'Locked' }[c.status]);
      expect(c.canStart).toBe(c.status !== 'locked');
      expect(c.requirement === null).toBe(c.status !== 'locked');
    }
  });

  it('builds locked requirements from the previous stage', () => {
    const [, reach, top] = stageCards(1);
    expect(reach!.requirement).toBe(
      'Unlocks when your last 2 lessons or drills on stage 1, Home row, both reach 95% accuracy and 8 WPM.',
    );
    expect(top!.requirement).toBe(requirementText(STAGES[1]!));
    expect(top!.requirement).toContain('stage 2, Reach');
    expect(top!.requirement).toContain('10 WPM');
  });
});
