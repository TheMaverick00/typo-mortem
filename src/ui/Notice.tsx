import type { ReactNode } from 'react';

type Props = {
  readonly children: ReactNode;
  /** When given, the notice has a Dismiss button. */
  readonly onDismiss?: (() => void) | undefined;
};

/** A plain notice. Put it inside a NoticeArea, which announces it. */
export function Notice({ children, onDismiss }: Props) {
  return (
    <div className="notice">
      <p>{children}</p>
      {onDismiss !== undefined && (
        <button type="button" className="button button-secondary button-small" onClick={onDismiss}>
          Dismiss
        </button>
      )}
    </div>
  );
}

/**
 * The polite live region for a screen's notices. It is always in the page, even when empty, so
 * screen readers announce a notice when it appears inside it. A region added together with its
 * text is often not announced.
 */
export function NoticeArea({ children }: { readonly children?: ReactNode }) {
  return (
    <div className="notice-area" role="status">
      {children}
    </div>
  );
}
