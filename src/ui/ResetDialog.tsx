import { useEffect, useRef, type RefObject } from 'react';

type Props = {
  readonly open: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
  /** Takes focus when the dialog closes: the Reset my data button. */
  readonly returnFocusRef: RefObject<HTMLElement | null>;
};

export const RESET_DIALOG_TEXT =
  'This deletes your cases (sessions), unlocked stages and key history. Your settings stay.';

/**
 * The Reset my data confirmation, as a native modal dialog: focus stays inside and Esc cancels.
 * Cancel comes first and takes focus when the dialog opens.
 */
export function ResetDialog({ open, onConfirm, onCancel, returnFocusRef }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return;
    if (open && !dialog.open) {
      dialog.showModal();
      cancelRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
      // Focus can only leave a modal dialog once it is closed.
      returnFocusRef.current?.focus();
    }
  }, [open, returnFocusRef]);

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="reset-title"
      aria-describedby="reset-text"
      onCancel={(e) => {
        // Esc: let React state close the dialog, so state and DOM agree.
        e.preventDefault();
        onCancel();
      }}
    >
      <h2 id="reset-title">Reset my data?</h2>
      <p id="reset-text">{RESET_DIALOG_TEXT}</p>
      <div className="actions">
        <button ref={cancelRef} type="button" className="button button-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="button button-danger" onClick={onConfirm}>
          Reset my data
        </button>
      </div>
    </dialog>
  );
}
