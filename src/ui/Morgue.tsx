import { useState } from 'react';
import { moodFor, pickLine } from '../coach';
import type { SavedResult } from '../curriculum';
import { CoronerSays } from './CoronerSays';
import { homeSituation } from './coronerSituation';
import { Fog } from './Fog';
import { HeadingText } from './HeadingText';
import { MorgueWall } from './MorgueWall';
import { Notice } from './Notice';
import { LESSON_ERROR_TEXT, loadNoticeText, SAVE_FAILED_TEXT, type ShownLoadNotice } from './notices';
import { freshSeed } from './seed';
import { stageCards } from './stageCards';
import { ToeTag } from './ToeTag';
import { useFocusHeading } from './useFocusHeading';
import './morgue.css';

type Props = {
  readonly unlockedStage: number;
  /** Saved cases, so the Coroner knows whether this is a first visit or a new stage. */
  readonly results: readonly Pick<SavedResult, 'stageId' | 'kind'>[];
  readonly loadNotice: ShownLoadNotice | null;
  readonly lessonError: boolean;
  readonly saveFailed: boolean;
  readonly onStartLesson: (stageId: number) => void;
  readonly onDismissNotice: () => void;
  readonly onOpenSettings: () => void;
};

/** The Morgue (home): a drawer and toe tag (stage card) per stage, with the Coroner beside them. */
export function Morgue(props: Props) {
  const headingRef = useFocusHeading();
  // One seed per visit, so the Coroner's line stays put while you are on the screen.
  const [seed] = useState(freshSeed);
  const situation = homeSituation({ unlockedStage: props.unlockedStage, results: props.results });
  return (
    <main className="screen morgue">
      <Fog variant="home" />
      <header className="morgue-header">
        <h1 ref={headingRef} tabIndex={-1} className="wordmark">
          Typo Mortem
        </h1>
        <h2 className="screen-title">
          <HeadingText label="The Morgue (home)" />
        </h2>
        <p className="lede">Pick a stage. Each toe tag (stage card) shows where you stand.</p>
      </header>
      {props.loadNotice !== null && (
        <Notice onDismiss={props.onDismissNotice}>{loadNoticeText(props.loadNotice)}</Notice>
      )}
      {props.lessonError && <Notice>{LESSON_ERROR_TEXT}</Notice>}
      {props.saveFailed && <Notice>{SAVE_FAILED_TEXT}</Notice>}
      <div className="morgue-scene">
        <MorgueWall />
        <ul className="toe-tags">
          {stageCards(props.unlockedStage).map((card) => (
            <ToeTag key={card.stage.id} card={card} onStart={props.onStartLesson} />
          ))}
        </ul>
        <CoronerSays line={pickLine(situation, seed)} mood={moodFor(situation)} />
      </div>
      <div className="actions">
        <button type="button" className="button button-secondary" onClick={props.onOpenSettings}>
          Settings
        </button>
      </div>
    </main>
  );
}
