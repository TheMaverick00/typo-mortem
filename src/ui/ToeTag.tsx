import { Blood } from './Blood';
import { keyName } from './keyboardLayout';
import type { StageCard } from './stageCards';

type Props = {
  readonly card: StageCard;
  /** Nightmare mode: this stage's latest case (session) failed, so its drawer and tag show blood. */
  readonly bloodied?: boolean;
  readonly onStart: (stageId: number) => void;
};

/** One toe tag (stage card). The status is always written out, never shown by colour alone. */
export function ToeTag({ card, bloodied = false, onStart }: Props) {
  const { stage, status, statusLabel, requirement, canStart } = card;
  const headingId = `stage-${stage.id}-heading`;
  return (
    <li className={`toe-tag is-${status}`}>
      <Drawer bloodied={bloodied} />
      <article aria-labelledby={headingId}>
        <span className="toe-tag-hole" aria-hidden="true" />
        <TagString />
        <h3 id={headingId}>
          Stage {stage.id}: {stage.name}
        </h3>
        <p className="toe-tag-status">
          {status === 'locked' && <Padlock />}
          {statusLabel}
        </p>
        <p className="toe-tag-keys">Keys: {stage.ownKeys.map(keyName).join(', ')}</p>
        {requirement !== null && <p className="toe-tag-requirement">{requirement}</p>}
        {canStart && (
          <button
            type="button"
            className="button"
            aria-label={`Start lesson, stage ${stage.id}, ${stage.name}`}
            onClick={() => onStart(stage.id)}
          >
            Start lesson
          </button>
        )}
        {bloodied && <Blood kind="impact" className="toe-tag-splatter" />}
      </article>
    </li>
  );
}

/**
 * The stage's drawer front, with the handle the tag hangs from. The current stage's drawer is
 * drawn slightly open with cold light spilling out (CSS, from the li's status class); the
 * others are shut. Decorative: the tag's written status carries the meaning.
 */
function Drawer({ bloodied }: { bloodied: boolean }) {
  return (
    <div className="drawer" aria-hidden="true">
      <span className="drawer-slot" />
      <span className="drawer-handle" />
      {bloodied && <Blood kind="smear" className="drawer-smear" />}
    </div>
  );
}

/** The string from the drawer handle down through the tag's hole. Decorative. */
function TagString() {
  return (
    <svg className="toe-tag-string" viewBox="0 0 40 56" aria-hidden="true" focusable="false">
      <path d="M20 53 C 8 40, 31 22, 20 0" />
    </svg>
  );
}

/** A padlock beside the written "Locked" status. Decorative: the word carries the meaning. */
function Padlock() {
  return (
    <svg className="toe-tag-lock" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M4.5 7V5a3.5 3.5 0 0 1 7 0v2" />
      <rect x="2.5" y="7" width="11" height="8" rx="1.5" />
    </svg>
  );
}
