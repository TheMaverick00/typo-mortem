import { keyName } from './keyboardLayout';
import type { StageCard } from './stageCards';

type Props = {
  readonly card: StageCard;
  readonly onStart: (stageId: number) => void;
};

/** One toe tag (stage card). The status is always written out, never shown by colour alone. */
export function ToeTag({ card, onStart }: Props) {
  const { stage, status, statusLabel, requirement, canStart } = card;
  const headingId = `stage-${stage.id}-heading`;
  return (
    <li className={`toe-tag is-${status}`}>
      <article aria-labelledby={headingId}>
        <span className="toe-tag-hole" aria-hidden="true" />
        <TagString />
        <h2 id={headingId}>
          Stage {stage.id}: {stage.name}
        </h2>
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
      </article>
    </li>
  );
}

/** The string looped through the tag's hole, so the card reads as a toe tag. Decorative. */
function TagString() {
  return (
    <svg className="toe-tag-string" viewBox="0 0 40 42" aria-hidden="true" focusable="false">
      <path d="M20 39 C 6 30, 32 18, 17 0" />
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
