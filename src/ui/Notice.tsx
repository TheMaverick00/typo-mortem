import type { ReactNode } from 'react';

type Props = {
  readonly children: ReactNode;
  /** When given, the notice has a Dismiss button. */
  readonly onDismiss?: (() => void) | undefined;
};

/** A plain notice, announced politely to screen readers. */
export function Notice({ children, onDismiss }: Props) {
  return (
    <div className="notice" role="status">
      <p>{children}</p>
      {onDismiss !== undefined && (
        <button type="button" className="button button-secondary button-small" onClick={onDismiss}>
          Dismiss
        </button>
      )}
    </div>
  );
}
