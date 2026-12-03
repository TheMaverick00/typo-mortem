import { Fragment, type CSSProperties } from 'react';
import type { Session } from '../engine';
import { SPACE_HINT_TEXT } from './caseText';
import { charStates, type CharView } from './charStates';
import { rotLevel } from './rot';

/**
 * The passage, one span per character, styled by state: done, current, missed or pending.
 * With `rot` (Nightmare mode), typed characters behind the cursor decay towards a blood-red
 * tint. Only correctly typed letters rot: the current character, pending text, missed
 * characters and space marks keep their styles.
 */
export function TargetText({ session, rot = false }: { session: Session; rot?: boolean }) {
  const views = charStates(session);
  return (
    <div className="target">
      <p className="sr-only">Passage: {session.target}</p>
      <p className="target-text" aria-hidden="true">
        {views.map((view, i) => (
          <Fragment key={i}>
            <span className={classFor(view, rot ? rotOf(view, i, session.cursor) : 0)} style={rotStyle(rot, view, i, session.cursor)}>
              {view.char === ' ' ? '\u00B7' : view.char}
            </span>
            {view.char === ' ' && <wbr />}
          </Fragment>
        ))}
      </p>
      {session.target.includes(' ') && <p className="space-hint">{SPACE_HINT_TEXT}</p>}
    </div>
  );
}

/** Rot only reaches correctly typed letters. */
function rotOf(view: CharView, index: number, cursor: number): number {
  return view.state === 'done' && view.char !== ' ' ? rotLevel(index, cursor) : 0;
}

function rotStyle(rot: boolean, view: CharView, index: number, cursor: number): CSSProperties | undefined {
  const level = rot ? rotOf(view, index, cursor) : 0;
  return level > 0 ? ({ '--rot': level } as CSSProperties) : undefined;
}

function classFor(view: CharView, rot: number): string {
  const classes = ['ch', `ch-${view.state}`];
  if (rot > 0) classes.push('ch-rot');
  if (view.hasError) classes.push('ch-error');
  if (view.char === ' ') classes.push('ch-space');
  return classes.join(' ');
}
