import { useRef, useState } from 'react';
import type { Mode, Settings as SettingsValue } from '../curriculum';
import { MODE_OPTIONS } from './modeText';
import { Notice, NoticeArea } from './Notice';
import { SAVE_FAILED_TEXT } from './notices';
import { ResetDialog } from './ResetDialog';
import { useFocusHeading } from './useFocusHeading';

/** Where the data lives, said before the learner reaches Reset my data. */
export const DATA_NOTE_TEXT = 'Your records (data) stay in this browser. Reset my data erases them for good.';

type Props = {
  readonly settings: SettingsValue;
  readonly saveFailed: boolean;
  readonly onSetSound: (sound: boolean) => void;
  readonly onSetMode: (mode: Mode) => void;
  readonly onReset: () => void;
  readonly onHome: () => void;
};

/** Settings: sound, mode, and Reset my data behind a confirmation. */
export function Settings({ settings, saveFailed, onSetSound, onSetMode, onReset, onHome }: Props) {
  const headingRef = useFocusHeading();
  const resetRef = useRef<HTMLButtonElement>(null);
  const [confirming, setConfirming] = useState(false);

  const close = (confirmed: boolean) => {
    setConfirming(false);
    if (confirmed) onReset();
  };

  return (
    <main className="screen settings">
      <h1 ref={headingRef} tabIndex={-1}>
        Settings
      </h1>
      <p className="lede">
        <span className="coroner-voice">The Coroner (coach):</span> {DATA_NOTE_TEXT}
      </p>
      <NoticeArea>{saveFailed && <Notice>{SAVE_FAILED_TEXT}</Notice>}</NoticeArea>

      <div className="setting">
        <label>
          <input type="checkbox" checked={settings.sound} onChange={(e) => onSetSound(e.currentTarget.checked)} />{' '}
          Sound (off by default)
        </label>
        <p className="setting-help">
          A low drone on Home, in lessons and on the autopsy report (summary), in both modes. Nightmare mode adds a
          heartbeat during lessons and the scare's shriek.
        </p>
      </div>

      <fieldset className="setting">
        <legend>Mode</legend>
        {MODE_OPTIONS.map((option) => (
          <label key={option.mode} className="radio">
            <input
              type="radio"
              name="mode"
              value={option.mode}
              checked={settings.mode === option.mode}
              onChange={() => onSetMode(option.mode)}
            />{' '}
            <span>
              {option.name}: {option.description}{option.warning !== undefined && ` ${option.warning}`}
            </span>
          </label>
        ))}
      </fieldset>

      <div className="setting">
        <button ref={resetRef} type="button" className="button button-danger" onClick={() => setConfirming(true)}>
          Reset my data
        </button>
      </div>

      <div className="actions">
        <button type="button" className="button button-secondary" onClick={onHome}>
          Back to the Morgue (home)
        </button>
      </div>

      <ResetDialog
        open={confirming}
        onConfirm={() => close(true)}
        onCancel={() => close(false)}
        returnFocusRef={resetRef}
      />
    </main>
  );
}
