import { useState } from 'react';
import { moodFor, pickLine } from '../coach';
import type { Mode, SavedResult } from '../curriculum';
import { BloodFilter } from './BloodFilter';
import { CoronerSays } from './CoronerSays';
import { homeSituation } from './coronerSituation';
import { Fog } from './Fog';
import { HeadingText } from './HeadingText';
import { MorgueWall } from './MorgueWall';
import { lastFailedStage } from './nightmare';
import { Notice, NoticeArea } from './Notice';
import { LESSON_ERROR_TEXT, loadNoticeText, SAVE_FAILED_TEXT, type ShownLoadNotice } from './notices';
import { freshSeed } from './seed';
import { stageCards } from './stageCards';
import { ToeTag } from './ToeTag';
import { useFocusHeading } from './useFocusHeading';
import './morgue.css';

type Props = {
  readonly unlockedStage: number;
  /** Saved cases, so the Coroner knows whether this is a first visit or a new stage. */
  readonly results: readonly Pick<SavedResult, 'stageId' | 'kind' | 'accuracy'>[];
  /** Nightmare mode marks the stage of a failed latest case (session) with blood. */
  readonly mode: Mode;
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
  const bloodied = lastFailedStage(props.mode, props.results);
  return (
    <main className="screen morgue">
      <Fog variant="home" smoke={props.mode === 'nightmare'} />
      <header className="morgue-header">
        <h1 ref={headingRef} tabIndex={-1} className="wordmark">
          Typo Mortem
        </h1>
        <h2 className="screen-title">
          <HeadingText label="The Morgue (home)" />
        </h2>
        <p className="lede">Pick a stage. Each toe tag (stage card) shows where you stand.</p>
      </header>
      <NoticeArea>
        {props.loadNotice !== null && (
          <Notice
            onDismiss={() => {
              props.onDismissNotice();
              // The Dismiss button goes away with the notice, so focus would fall to the page.
              headingRef.current?.focus();
            }}
          >
            {loadNoticeText(props.loadNotice)}
          </Notice>
        )}
        {props.lessonError && <Notice>{LESSON_ERROR_TEXT}</Notice>}
        {props.saveFailed && <Notice>{SAVE_FAILED_TEXT}</Notice>}
      </NoticeArea>
      <div className="morgue-scene">
        {bloodied !== null && <BloodFilter />}
        <MorgueWall />
        <ul className="toe-tags">
          {stageCards(props.unlockedStage).map((card) => (
            <ToeTag
              key={card.stage.id}
              card={card}
              bloodied={card.stage.id === bloodied}
              onStart={props.onStartLesson}
            />
          ))}
        </ul>
        <CoronerSays line={pickLine(situation, seed, props.mode)} mood={moodFor(situation)} />
      </div>
      <div className="actions">
        <button type="button" className="button button-secondary" onClick={props.onOpenSettings}>
          Settings
        </button>
      </div>
    </main>
  );
}
