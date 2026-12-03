import type { Mode } from '../curriculum';
import { MODE_OPTIONS, type ModeOption } from './modeText';
import { useFocusHeading } from './useFocusHeading';

/** The first-run question, asked once: Haunted or Nightmare. Choosing Nightmare turns sound on. */
export function FirstRun({ onAnswer }: { readonly onAnswer: (mode: Mode) => void }) {
  const headingRef = useFocusHeading();
  return (
    <main className="screen first-run">
      <h1 ref={headingRef} tabIndex={-1}>
        Choose your mode
      </h1>
      <ul className="mode-choices">
        {MODE_OPTIONS.map((option) => (
          <li key={option.mode}>
            <button
              type="button"
              className="button mode-choice"
              aria-describedby={describedBy(option)}
              onClick={() => onAnswer(option.mode)}
            >
              {option.name}
            </button>
            <p id={`mode-${option.mode}-description`}>{option.description}</p>
            {option.warning !== undefined && (
              <p id={`mode-${option.mode}-warning`} className="mode-warning">
                {option.warning}
              </p>
            )}
          </li>
        ))}
      </ul>
      <p className="lede">You can change this later in Settings.</p>
    </main>
  );
}

/** The description, then the warning if there is one, so screen readers hear both with the button. */
function describedBy(option: ModeOption): string {
  const ids = [`mode-${option.mode}-description`];
  if (option.warning !== undefined) ids.push(`mode-${option.mode}-warning`);
  return ids.join(' ');
}
