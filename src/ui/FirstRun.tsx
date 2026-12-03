import type { Mode } from '../curriculum';
import { MODE_OPTIONS } from './modeText';
import { useFocusHeading } from './useFocusHeading';

/** The first-run question, asked once: Haunted or Nightmare. */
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
              aria-describedby={`mode-${option.mode}-description`}
              onClick={() => onAnswer(option.mode)}
            >
              {option.name}
            </button>
            <p id={`mode-${option.mode}-description`}>{option.description}</p>
          </li>
        ))}
      </ul>
      <p className="lede">You can change this later in Settings.</p>
    </main>
  );
}
