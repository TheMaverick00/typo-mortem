import { Fragment } from 'react';
import type { Session } from '../engine';
import { SPACE_HINT_TEXT } from './caseText';
import { charStates, type CharView } from './charStates';

/** The passage, one span per character, styled by state: done, current, missed or pending. */
export function TargetText({ session }: { session: Session }) {
  const views = charStates(session);
  return (
    <div className="target">
      <p className="sr-only">Passage: {session.target}</p>
      <p className="target-text" aria-hidden="true">
        {views.map((view, i) => (
          <Fragment key={i}>
            <span className={classFor(view)}>{view.char === ' ' ? '\u00B7' : view.char}</span>
            {view.char === ' ' && <wbr />}
          </Fragment>
        ))}
      </p>
      {session.target.includes(' ') && <p className="space-hint">{SPACE_HINT_TEXT}</p>}
    </div>
  );
}

function classFor(view: CharView): string {
  const classes = ['ch', `ch-${view.state}`];
  if (view.hasError) classes.push('ch-error');
  if (view.char === ' ') classes.push('ch-space');
  return classes.join(' ');
}
