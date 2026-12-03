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
        <h2 id={headingId}>
          Stage {stage.id}: {stage.name}
        </h2>
        <p className="toe-tag-status">{statusLabel}</p>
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
