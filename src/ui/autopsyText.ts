// Text for the Autopsy screen. Every themed label carries its plain label (product.md), and the
// Coroner's lines follow coach-voice.md: short, dry, warm, never shaming.
import type { AutopsyReport, CauseOfDeath, Prognosis, TimeOfDeath, Trend } from '../coach';
import type { Stage } from '../curriculum';
import { formatDuration } from './format';
import { keyName } from './keyboardLayout';

export const AUTOPSY_LABELS = {
  heading: 'Autopsy report (summary)',
  vitals: 'Vital signs (case stats)',
  timeOfDeath: 'Time of death (worst 5 seconds)',
  causeOfDeath: 'Cause of death (weakest key)',
  prognosis: 'Prognosis (trend)',
  prescription: 'Prescription (next drill)',
  heatmap: 'Haunted keyboard (weakness heatmap)',
  released: 'Released (unlocked)',
  scaleStrong: '0 strong',
  scaleWeak: '100 weak',
  startDrill: 'Start prescribed drill',
  backHome: 'Back to the Morgue (home)',
} as const;

export const NO_DEATHS_TEXT = 'No deaths recorded';

const TREND_WORDS: Readonly<Record<Trend, string>> = {
  improving: 'Improving',
  steady: 'Holding steady',
  slipping: 'Slipping',
  mixed: 'Mixed',
};

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** A change with a sign and a fixed number of decimals. Zero shows as "+0" or "+0.0". */
export function signed(value: number, decimals: number): string {
  const fixed = (Number.isFinite(value) ? value : 0).toFixed(decimals);
  const isZero = Number(fixed) === 0;
  if (isZero) return `+${(0).toFixed(decimals)}`;
  return fixed.startsWith('-') ? fixed : `+${fixed}`;
}

export function timeOfDeathText(tod: TimeOfDeath | null): string {
  if (tod === null) return NO_DEATHS_TEXT;
  const errors = `${tod.errors} ${plural(tod.errors, 'error', 'errors')}`;
  return `${formatDuration(tod.startMs)} to ${formatDuration(tod.endMs)}, ${errors}`;
}

/** "420 ms per press against a typical 250 ms", or null when the key was not slower than typical. */
function slownessText(cause: CauseOfDeath): string | null {
  const { meanLatencyMs: own, typicalLatencyMs: typical } = cause;
  if (own === null || typical === null) return null;
  const ownMs = Math.round(own);
  const typicalMs = Math.round(typical);
  return ownMs > typicalMs ? `${ownMs} ms per press against a typical ${typicalMs} ms` : null;
}

/**
 * The weakest key and why: its misses, and its slowness when it was slower than the case's
 * typical key, because the weakness score counts both.
 */
export function causeOfDeathText(cause: CauseOfDeath | null): string {
  if (cause === null) return 'Nothing to report.';
  const name = keyName(cause.char);
  const slow = slownessText(cause);
  if (slow === null) return `${name}. ${cause.errors} missed out of ${cause.attempts}.`;
  if (cause.errors === 0) return `${name}. No misses, but slow: ${slow}.`;
  return `${name}. ${cause.errors} missed out of ${cause.attempts}, and slow: ${slow}.`;
}

export function prognosisText(p: Prognosis): string {
  if (p.status === 'not-enough-data') {
    return `Not enough data yet. Finish ${p.need} more ${plural(p.need, 'lesson', 'lessons')} to see a trend.`;
  }
  return (
    `${TREND_WORDS[p.trend]} over your last ${p.cases} lessons: ` +
    `WPM ${signed(p.wpmChange, 0)}, accuracy ${signed(p.accuracyChange, 1)} points.`
  );
}

export function unlockText(stage: Stage): string {
  return `Stage ${stage.id}, ${stage.name}, is now unlocked.`;
}

export const NO_PRESCRIPTION_TEXT = 'No prescription (next drill) this time: no keys to drill.';

/** The prescription's target keys in words, for example "Targets: F, D, Semicolon." */
export function prescriptionTargetsText(targetKeys: readonly string[]): string {
  return targetKeys.length === 0 ? 'Targets: a mix of your keys.' : `Targets: ${targetKeys.map(keyName).join(', ')}.`;
}

/** The Coroner's one-line verdict. */
export function coronerLine(report: AutopsyReport): string {
  if (report.vitals.errorCount === 0) return 'A clean case. Nothing to find.';
  if (report.causeOfDeath === null) return 'Nothing to report.';
  return `Cause of death (weakest key): ${keyName(report.causeOfDeath.char)}. Treatable.`;
}
