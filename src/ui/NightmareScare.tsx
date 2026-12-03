import { forwardRef } from 'react';
import { Blood } from './Blood';
import './scare.css';

/** What the Coroner says during the scare. Announced through the Autopsy screen's live region. */
export const SCARE_TEXT = 'Not every key made it. The autopsy report (summary) follows.';
export const SCARE_HINT = 'Press Esc or Enter, or click, to continue.';

type Props = {
  readonly onDismiss: () => void;
};

/**
 * The Nightmare mode scare, shown over the Autopsy screen after a failed case (session). The
 * art is hidden from screen readers; the words sit on a solid panel, and the Autopsy screen
 * announces them. The report behind is inert, so no aria-modal: that would hide the announcement
 * from some screen readers. Click anywhere to dismiss; Esc and Enter are handled by the Autopsy screen.
 */
export const NightmareScare = forwardRef<HTMLDivElement, Props>(function NightmareScare({ onDismiss }, ref) {
  return (
    <div
      ref={ref}
      className="scare"
      role="dialog"
      aria-label="The Coroner (coach) appears"
      tabIndex={-1}
      onClick={onDismiss}
    >
      <div className="scare-art" aria-hidden="true">
        <Blood kind="tendrils" className="scare-blood" />
        <span className="scare-face" />
        <span className="scare-cracks" />
      </div>
      <div className="scare-panel" aria-hidden="true">
        <p>
          <span className="coroner-voice">The Coroner (coach):</span> {SCARE_TEXT}
        </p>
        <p className="scare-hint">{SCARE_HINT}</p>
      </div>
    </div>
  );
});
