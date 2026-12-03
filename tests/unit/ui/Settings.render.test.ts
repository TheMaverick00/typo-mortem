import { describe, expect, it } from 'vitest';
import type { Settings as SettingsValue } from '../../../src/curriculum';
import { ResetDialog } from '../../../src/ui/ResetDialog';
import { Settings } from '../../../src/ui/Settings';
import { noop, render, text } from './render';

function show(settings: SettingsValue) {
  return render(Settings, {
    settings,
    saveFailed: false,
    onSetSound: noop,
    onSetMode: noop,
    onReset: noop,
    onHome: noop,
  });
}

describe('Settings (render)', () => {
  it('has the Coroner say where the data lives, before Reset my data', () => {
    const t = text(show({ sound: false, mode: 'haunted', firstRunAnswered: true }));
    const note =
      'The Coroner (coach): Your records (data) stay in this browser. Reset my data erases them for good.';
    expect(t).toContain(note);
    expect(t.indexOf(note)).toBeLessThan(t.lastIndexOf('Reset my data'));
  });

  it('reflects the sound setting in the checkbox', () => {
    expect(show({ sound: false, mode: 'haunted', firstRunAnswered: true })).toMatch(/<input type="checkbox"\/>/);
    expect(show({ sound: true, mode: 'haunted', firstRunAnswered: true })).toMatch(
      /<input type="checkbox" checked=""\/>/,
    );
    expect(text(show({ sound: false, mode: 'haunted', firstRunAnswered: true }))).toContain(
      'Sound (off by default)',
    );
  });

  it('offers Haunted and Nightmare as radios with descriptions, checking the current mode', () => {
    const html = show({ sound: false, mode: 'nightmare', firstRunAnswered: true });
    expect(html).toContain('<legend>Mode</legend>');
    const radios = html.match(/<input type="radio"[^>]*>/g) ?? [];
    expect(radios).toHaveLength(2);
    expect(radios[0]).toContain('value="haunted"');
    expect(radios[0]).not.toContain('checked');
    expect(radios[1]).toContain('value="nightmare"');
    expect(radios[1]).toContain('checked=""');
    const t = text(html);
    expect(t).toContain('Haunted: The spooky look, no scares.');
    expect(t).toContain(
      "Nightmare: Genuinely scary. Adds blood, eerie sounds and jump scares, during a lesson after wrong keys and when a case (session) isn't perfect. Best with headphones. Contains sudden loud sounds, blood and spiders.",
    );
  });

  it('puts Reset my data behind the dialog, and has a way home', () => {
    const html = show({ sound: false, mode: 'haunted', firstRunAnswered: true });
    expect(html).toContain('>Reset my data</button>');
    expect(html).toMatch(/<dialog [^>]*aria-labelledby="reset-title"/);
    expect(html).not.toMatch(/<dialog[^>]* open/);
    expect(html).toContain('>Back to the Morgue (home)</button>');
  });
});

describe('ResetDialog (render)', () => {
  it('says what is deleted and what stays, with Cancel first', () => {
    const html = render(ResetDialog, {
      open: false,
      onConfirm: noop,
      onCancel: noop,
      returnFocusRef: { current: null },
    });
    expect(text(html)).toContain(
      'Reset my data? This deletes your cases (sessions), unlocked stages and key history. Your settings stay.',
    );
    const buttons = [...html.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((m) => m[1]);
    expect(buttons).toEqual(['Cancel', 'Reset my data']);
  });
});
