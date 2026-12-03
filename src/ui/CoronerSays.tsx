import type { Mood } from '../coach';
import { Coroner } from './Coroner';

type Props = {
  readonly line: string;
  readonly mood: Mood;
};

/** The Coroner (coach) beside his speech bubble. The bubble is real text on --surface. */
export function CoronerSays({ line, mood }: Props) {
  return (
    <figure className="coroner">
      <Coroner mood={mood} />
      <figcaption className="coroner-bubble">
        <span className="coroner-voice">The Coroner (coach):</span> {line}
      </figcaption>
    </figure>
  );
}
