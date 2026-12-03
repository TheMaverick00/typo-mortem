import { describe, expect, it } from 'vitest';
import { buildAutopsy, LINES, type AutopsyReport, type KeyHistory, type TrendPoint } from '../../../src/coach';
import { allowedKeys, STAGES } from '../../../src/curriculum';
import type { Result } from '../../../src/engine';
import type { AutopsyView } from '../../../src/ui/appReducer';
import { Autopsy } from '../../../src/ui/Autopsy';
import { Heatmap } from '../../../src/ui/Heatmap';
import { NightmareScare } from '../../../src/ui/NightmareScare';
import { QWERTY_ROWS } from '../../../src/ui/keyboardLayout';
import { captioned, count, noop, render, text } from './render';

function result(errors: number): Result {
  return {
    durationMs: 12_000,
    wpm: 24,
    accuracy: errors === 0 ? 100 : 90,
    totalKeystrokes: 20 + errors,
    errorCount: errors,
    keyStats: [
      { char: 'f', attempts: 10, errors, meanLatencyMs: 220 },
      { char: 'j', attempts: 10, errors: 0, meanLatencyMs: 200 },
    ],
    errorTimeline: [0, errors, 0],
  };
}

const history: KeyHistory = {
  f: { attempts: 20, errors: 6, latencySumMs: 4000, latencySamples: 20 },
  j: { attempts: 20, errors: 1, latencySumMs: 4000, latencySamples: 20 },
  ';': { attempts: 10, errors: 2, latencySumMs: 2000, latencySamples: 10 },
};

const lessons = (n: number): TrendPoint[] => Array.from({ length: n }, (_, i) => ({ kind: 'lesson', wpm: 10 + i, accuracy: 90 }));

function view(errors: number, recent: TrendPoint[], change: Partial<AutopsyView> = {}): AutopsyView {
  const report = buildAutopsy({
    result: result(errors),
    history,
    recent,
    allowedKeys: allowedKeys(STAGES[0]!),
    seed: 4,
  });
  return { report, stageId: 1, kind: 'lesson', unlocked: null, ...change };
}

const show = (v: AutopsyView, saveFailed = false, mode: 'haunted' | 'nightmare' = 'haunted', scareAllowed = true) =>
  render(Autopsy, { view: v, saveFailed, mode, sound: false, scareAllowed, onStartDrill: noop, onHome: noop });

describe('Autopsy (render)', () => {
  it('pairs every section heading with its plain label', () => {
    const html = show(view(2, lessons(1)));
    expect(html).toContain(`<h1 tabindex="-1">${captioned('Autopsy report', 'summary')}</h1>`);
    for (const h of [
      'Vital signs (case stats)',
      'Time of death (worst 5 seconds)',
      'Cause of death (weakest key)',
      'Prognosis (trend)',
      'Prescription (next drill)',
      'Haunted keyboard (weakness heatmap)',
    ]) {
      const [, themed, plain] = /^(.*) \((.*)\)$/.exec(h)!;
      const heading = `>${captioned(themed!, plain!)}</h2>`;
      expect(html).toContain(h.startsWith('Haunted') ? `<h2 id="heatmap-heading"${heading}` : `<h2${heading}`);
    }
    const t = text(html);
    expect(t).toContain('0:05.0 to 0:10.0, 2 errors');
    expect(t).toContain('F. 2 missed out of 10, and slow: 220 ms per press against a typical 210 ms.');
    expect(t).toMatch(/WPM 24 Accuracy 90\.0% Errors 2 Duration 0:12\.0/);
  });

  it('has the Coroner speak only in his bubble beside the report, not inside it', () => {
    const html = show(view(2, lessons(1)));
    const report = /<article class="report"[\s\S]*?<\/article>/.exec(html)![0];
    expect(report).not.toContain('Coroner');
    expect(html).toMatch(/<\/article><figure class="coroner"><svg class="coroner-figure is-calm"/);
    const line = /<span class="coroner-voice">The Coroner \(coach\):<\/span> ([^<]*)<\/figcaption>/.exec(html)![1]!;
    expect(LINES['autopsy-light-errors']).toContain(line.replace(/&#x27;/g, "'"));
  });
  it('looks alarmed, kindly, after a case with many errors', () => {
    const v = view(5, lessons(1));
    const heavy = { ...v, report: { ...v.report, vitals: { ...v.report.vitals, accuracy: 70 } } };
    const html = show(heavy);
    expect(html).toContain('<svg class="coroner-figure is-alarmed"');
    const line = /<span class="coroner-voice">The Coroner \(coach\):<\/span> ([^<]*)<\/figcaption>/.exec(html)![1]!;
    expect(LINES['autopsy-heavy-errors']).toContain(line.replace(/&#x27;/g, "'"));
  });
  it('says No deaths recorded for a case with no errors', () => {
    expect(text(show(view(0, lessons(1))))).toContain('No deaths recorded');
  });

  it('shows not enough data with 2 lessons, and a trend with 3', () => {
    expect(text(show(view(1, lessons(2))))).toContain('Not enough data yet. Finish 1 more lesson to see a trend.');
    expect(text(show(view(1, lessons(3))))).toContain('Improving over your last 3 lessons: WPM +2, accuracy +0.0 points.');
  });

  it('announces an unlock only when one happened', () => {
    expect(text(show(view(0, lessons(1))))).not.toContain('is now unlocked');
    expect(text(show(view(0, lessons(1), { unlocked: STAGES[1]! })))).toContain('Stage 2, Reach, is now unlocked.');
  });
  it('stamps an unlock as Released (unlocked)', () => {
    const html = show(view(0, lessons(1), { unlocked: STAGES[1]! }));
    expect(html).toContain('<span class="report-stamp">Released (unlocked)</span> Stage 2, Reach, is now unlocked.');
    expect(show(view(0, lessons(1)))).not.toContain('report-stamp');
  });
  it("marks this case's cause of death on the heatmap, and only that key", () => {
    const html = show(view(2, lessons(1)));
    expect(count(html, 'is-cause')).toBe(1);
    expect(html).toMatch(/class="vk-key[^"]* is-cause"[^>]*aria-label="F, weakness \d+ percent, cause of death \(weakest key\)"/);
    const v = view(2, lessons(1));
    expect(show({ ...v, report: { ...v.report, causeOfDeath: null } })).not.toContain('is-cause');
  });

  it('offers the prescribed drill only when there is one', () => {
    const ok = show(view(1, lessons(1)));
    expect(ok).toContain('>Start prescribed drill</button>');
    expect(text(ok)).toMatch(/Targets: F, Semicolon, J\./);
    const v = view(1, lessons(1));
    const broken: AutopsyReport = { ...v.report, prescription: { ok: false, error: 'no-allowed-keys' } };
    const html = show({ ...v, report: broken });
    expect(html).not.toContain('Start prescribed drill');
    expect(text(html)).toContain('No prescription (next drill) this time: no keys to drill.');
    expect(html).toContain('>Back to the Morgue (home)</button>');
  });

  it('shows the save notice only when the save failed', () => {
    expect(show(view(1, lessons(1)), true)).toContain('This could not be saved.');
    expect(show(view(1, lessons(1)), false)).not.toContain('This could not be saved.');
  });
});

describe('Autopsy (render): Nightmare scare', () => {
  const perfect = () => view(0, lessons(1));
  const failedCase = () => {
    const v = view(1, lessons(1));
    return { ...v, report: { ...v.report, vitals: { ...v.report.vitals, accuracy: 99.5 } } };
  };

  it('opens with a dim, empty pause over an inert report after a failed Nightmare case', () => {
    const html = show(failedCase(), false, 'nightmare');
    expect(html).toMatch(/^<main class="screen autopsy is-failed" inert="">/);
    expect(html).toContain('<div class="scare-pause" role="dialog" aria-label="The lights go down" tabindex="-1"></div>');
    // The scare itself waits for the pause to end.
    expect(html).not.toContain('class="scare"');
    expect(html).toMatch(/<\/main>.*<p class="sr-only" role="status">/s);
  });

  it('renders the scare art hidden and its words on a panel', () => {
    const html = render(NightmareScare, { onDismiss: noop });
    expect(html).toContain('<div class="scare" role="dialog" aria-label="The Coroner (coach) appears" tabindex="-1">');
    expect(html).toContain('<div class="scare-art" aria-hidden="true">');
    expect(html).toContain('<div class="scare-panel" aria-hidden="true">');
    expect(text(html)).toContain('Not every key made it. The autopsy report (summary) follows.');
  });

  it('marks a failed Nightmare case with hidden blood on edges and margins', () => {
    const html = show(failedCase(), false, 'nightmare');
    expect(html).toContain('<svg class="blood-filter"');
    expect(html).toContain('<span class="blood blood-drips autopsy-drips" aria-hidden="true"></span>');
    const report = /<article class="report"[\s\S]*?<\/article>/.exec(html)![0];
    for (const c of ['blood-arc report-splatter', 'blood-diagonal report-margin-splatter', 'blood-smear report-smear']) {
      expect(report).toContain(`<span class="blood ${c}" aria-hidden="true"></span>`);
    }
  });

  it('skips the scare during the cooldown, but keeps the blood', () => {
    const html = show(failedCase(), false, 'nightmare', false);
    expect(html).not.toContain('class="scare"');
    expect(html).not.toContain('inert');
    expect(html).toContain('blood-drips autopsy-drips');
  });

  it('shows no blood after a perfect Nightmare case, or in Haunted mode', () => {
    for (const html of [show(perfect(), false, 'nightmare'), show(failedCase(), false, 'haunted')]) {
      expect(html).not.toContain('blood');
    }
  });

  it('never scares after a perfect Nightmare case, or in Haunted mode', () => {
    for (const html of [show(perfect(), false, 'nightmare'), show(failedCase(), false, 'haunted')]) {
      expect(html).not.toContain('class="scare"');
      expect(html).not.toContain('inert');
    }
    expect(show(perfect(), false, 'nightmare')).toMatch(/^<main class="screen autopsy">/);
  });
});

describe('Heatmap (render)', () => {
  const scores = { f: 0.42, j: 0.31, ';': 0.2, ' ': 0 };
  const html = render(Heatmap, { scores, weakest: ['f', 'j', ';'] });
  const charKeys = QWERTY_ROWS.flat().filter((k) => k.lower !== null);

  it('labels every character key with a number or no data', () => {
    expect(html).toContain('aria-label="F, weakness 42 percent"');
    expect(html).toContain('aria-label="Semicolon, weakness 20 percent"');
    expect(html).toContain('aria-label="Space, weakness 0 percent"');
    expect(html).toContain('aria-label="A, no data"');
    expect(count(html, 'class="vk-number"')).toBe(charKeys.length);
    expect(count(html, ', no data"')).toBe(charKeys.length - 4);
    expect(count(html, '>–</span>')).toBe(charKeys.length - 4);
    expect(count(html, 'has-weakness')).toBe(4);
  });

  it('lists the 3 weakest keys for screen readers', () => {
    expect(html).toMatch(/<div class="sr-only">.*Weakest keys.*<\/div>/);
    expect(text(html)).toContain('F, weakness 42 J, weakness 31 Semicolon, weakness 20');
  });

  it('shows a hidden 0 strong to 100 weak scale bar', () => {
    expect(html).toContain(
      '<div class="heatmap-scale" aria-hidden="true"><span>0 strong</span><span class="heatmap-scale-bar"></span><span>100 weak</span></div>',
    );
  });
  it('marks no key as the cause when none is given', () => {
    expect(html).not.toContain('is-cause');
    expect(render(Heatmap, { scores, weakest: [], cause: 'j' })).toContain(
      'aria-label="J, weakness 31 percent, cause of death (weakest key)"',
    );
  });
  it('says none yet when no key is weak', () => {
    expect(text(render(Heatmap, { scores: {}, weakest: [] }))).toContain('None yet');
  });
});
