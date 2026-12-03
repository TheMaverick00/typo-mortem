import { WAITING_TEXT } from './caseText';

/**
 * Explains why the clock stopped while the window is blurred. The live region is always in
 * the page, so screen readers announce the text when it appears.
 */
export function CoronerWaits({ waiting }: { waiting: boolean }) {
  return (
    <p className={waiting ? 'coroner-waits is-waiting' : 'coroner-waits'} role="status">
      {waiting && (
        <>
          <span className="coroner-voice">The Coroner (coach) waits...</span> {WAITING_TEXT}
        </>
      )}
    </p>
  );
}
