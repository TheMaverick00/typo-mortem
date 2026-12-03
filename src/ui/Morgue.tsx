import { Fog } from './Fog';
import { HeadingText } from './HeadingText';
import { Notice } from './Notice';
import { LESSON_ERROR_TEXT, loadNoticeText, SAVE_FAILED_TEXT, type ShownLoadNotice } from './notices';
import { stageCards } from './stageCards';
import { ToeTag } from './ToeTag';
import { useFocusHeading } from './useFocusHeading';

type Props = {
  readonly unlockedStage: number;
  readonly loadNotice: ShownLoadNotice | null;
  readonly lessonError: boolean;
  readonly saveFailed: boolean;
  readonly onStartLesson: (stageId: number) => void;
  readonly onDismissNotice: () => void;
  readonly onOpenSettings: () => void;
};

/** The Morgue (home): one toe tag (stage card) per stage. */
export function Morgue(props: Props) {
  const headingRef = useFocusHeading();
  return (
    <main className="screen morgue">
      <Fog variant="home" />
      <h1 ref={headingRef} tabIndex={-1} className="wordmark">
        Typo Mortem
      </h1>
      <h2 className="screen-title">
        <HeadingText label="The Morgue (home)" />
      </h2>
      <p className="lede">Pick a stage. Each toe tag (stage card) shows where you stand.</p>
      {props.loadNotice !== null && (
        <Notice onDismiss={props.onDismissNotice}>{loadNoticeText(props.loadNotice)}</Notice>
      )}
      {props.lessonError && <Notice>{LESSON_ERROR_TEXT}</Notice>}
      {props.saveFailed && <Notice>{SAVE_FAILED_TEXT}</Notice>}
      <ul className="toe-tags">
        {stageCards(props.unlockedStage).map((card) => (
          <ToeTag key={card.stage.id} card={card} onStart={props.onStartLesson} />
        ))}
      </ul>
      <div className="actions">
        <button type="button" className="button button-secondary" onClick={props.onOpenSettings}>
          Settings
        </button>
      </div>
    </main>
  );
}
