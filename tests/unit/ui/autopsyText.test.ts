import { describe, expect, it } from 'vitest';
import type { AutopsyReport } from '../../../src/coach';
import { STAGES } from '../../../src/curriculum';
import {
  AUTOPSY_LABELS,
  causeOfDeathText,
  coronerLine,
  NO_DEATHS_TEXT,
  NO_PRESCRIPTION_TEXT,
  prescriptionTargetsText,
  prognosisText,
  signed,
  timeOfDeathText,
  unlockText,
} from '../../../src/ui/autopsyText';

function report(errorCount: number, cause: AutopsyReport['causeOfDeath']): AutopsyReport {
  return {
    timeOfDeath: null,
    causeOfDeath: cause,
    vitals: { wpm: 20, accuracy: 95, errorCount, durationMs: 30_000 },
    prognosis: { status: 'not-enough-data', have: 1, need: 2 },
    prescription: { ok: false, error: 'no-allowed-keys' },
    heatmap: {},
    weakestKeys: [],
  };
}

describe('AUTOPSY_LABELS', () => {
  it('pairs every themed label with its plain label', () => {
    expect(AUTOPSY_LABELS.heading).toBe('Autopsy report (summary)');
    expect(AUTOPSY_LABELS.vitals).toBe('Vital signs (case stats)');
    expect(AUTOPSY_LABELS.timeOfDeath).toBe('Time of death (worst 5 seconds)');
    expect(AUTOPSY_LABELS.causeOfDeath).toBe('Cause of death (weakest key)');
    expect(AUTOPSY_LABELS.prognosis).toBe('Prognosis (trend)');
    expect(AUTOPSY_LABELS.prescription).toBe('Prescription (next drill)');
    expect(AUTOPSY_LABELS.heatmap).toBe('Haunted keyboard (weakness heatmap)');
    expect(AUTOPSY_LABELS.backHome).toBe('Back to the Morgue (home)');
    expect(AUTOPSY_LABELS.released).toBe('Released (unlocked)');
    expect(AUTOPSY_LABELS.scaleStrong).toBe('0 strong');
    expect(AUTOPSY_LABELS.scaleWeak).toBe('100 weak');
  });
});

describe('signed', () => {
  it('always shows a sign', () => {
    expect(signed(3, 0)).toBe('+3');
    expect(signed(-2.26, 1)).toBe('-2.3');
    expect(signed(1.5, 1)).toBe('+1.5');
  });

  it('shows zero, rounded zero and -0 as +0', () => {
    expect(signed(0, 0)).toBe('+0');
    expect(signed(-0, 1)).toBe('+0.0');
    expect(signed(-0.04, 1)).toBe('+0.0');
    expect(signed(Number.NaN, 0)).toBe('+0');
  });
});

describe('timeOfDeathText', () => {
  it('shows the range and the error count', () => {
    expect(timeOfDeathText({ index: 1, startMs: 5000, endMs: 10_000, errors: 3 })).toBe('0:05.0 to 0:10.0, 3 errors');
    expect(timeOfDeathText({ index: 0, startMs: 0, endMs: 4200, errors: 1 })).toBe('0:00.0 to 0:04.2, 1 error');
  });

  it('says No deaths recorded when there are no errors', () => {
    expect(timeOfDeathText(null)).toBe('No deaths recorded');
    expect(NO_DEATHS_TEXT).toBe('No deaths recorded');
  });
});

describe('causeOfDeathText', () => {
  const cause = (char: string, errors: number, attempts: number, own: number | null = 200, typical: number | null = 200) => ({
    char,
    errors,
    attempts,
    meanLatencyMs: own,
    typicalLatencyMs: typical,
  });

  it('names the key and its misses when it was not slow', () => {
    expect(causeOfDeathText(cause('f', 3, 15))).toBe('F. 3 missed out of 15.');
    expect(causeOfDeathText(cause(' ', 1, 4, 180))).toBe('Space. 1 missed out of 4.');
    expect(causeOfDeathText(cause(';', 0, 2, null))).toBe('Semicolon. 0 missed out of 2.');
    expect(causeOfDeathText(cause('f', 1, 5, 200.4, 200))).toBe('F. 1 missed out of 5.');
  });

  it('mentions slowness when the key was slower than typical', () => {
    expect(causeOfDeathText(cause(';', 0, 6, 421.6, 250))).toBe(
      'Semicolon. No misses, but slow: 422 ms per press against a typical 250 ms.',
    );
    expect(causeOfDeathText(cause('f', 3, 15, 420, 250))).toBe(
      'F. 3 missed out of 15, and slow: 420 ms per press against a typical 250 ms.',
    );
  });
});

describe('prognosisText', () => {
  it('says how many more lessons are needed', () => {
    expect(prognosisText({ status: 'not-enough-data', have: 1, need: 2 })).toBe(
      'Not enough data yet. Finish 2 more lessons to see a trend.',
    );
    expect(prognosisText({ status: 'not-enough-data', have: 2, need: 1 })).toBe(
      'Not enough data yet. Finish 1 more lesson to see a trend.',
    );
  });

  it('describes a ready trend with signed changes', () => {
    expect(
      prognosisText({ status: 'ready', cases: 5, wpmChange: 3.2, accuracyChange: 1.5, trend: 'improving' }),
    ).toBe('Improving over your last 5 lessons: WPM +3, accuracy +1.5 points.');
    expect(prognosisText({ status: 'ready', cases: 3, wpmChange: 0, accuracyChange: 0, trend: 'steady' })).toBe(
      'Holding steady over your last 3 lessons: WPM +0, accuracy +0.0 points.',
    );
    expect(
      prognosisText({ status: 'ready', cases: 4, wpmChange: -2, accuracyChange: -3, trend: 'slipping' }),
    ).toMatch(/^Slipping .*WPM -2, accuracy -3\.0 points\.$/);
    expect(prognosisText({ status: 'ready', cases: 4, wpmChange: 2, accuracyChange: -3, trend: 'mixed' })).toMatch(
      /^Mixed /,
    );
  });
});

describe('other autopsy lines', () => {
  it('announce an unlock by number and name', () => {
    expect(unlockText(STAGES[1]!)).toBe('Stage 2, Reach, is now unlocked.');
  });

  it('explain a missing prescription and list targets in words', () => {
    expect(NO_PRESCRIPTION_TEXT).toBe('No prescription (next drill) this time: no keys to drill.');
    expect(prescriptionTargetsText(['f', 'd', ';'])).toBe('Targets: F, D, Semicolon.');
  });

  it('give the Coroner a short, kind verdict', () => {
    const f = { char: 'f', attempts: 5, meanLatencyMs: 200, typicalLatencyMs: 200 };
    expect(coronerLine(report(0, { ...f, errors: 0 }))).toBe('A clean case. Nothing to find.');
    expect(coronerLine(report(2, { ...f, errors: 2 }))).toBe(
      'Cause of death (weakest key): F. Treatable.',
    );
    expect(coronerLine(report(2, null))).toBe('Nothing to report.');
  });
});
