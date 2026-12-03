import { splitThemed } from './headingParts';

/**
 * The inside of a heading: the themed name, then the plain term as a small caption below it.
 * Screen readers hear "Themed (plain)", because the brackets stay in the page as hidden text.
 */
export function HeadingText({ label }: { label: string }) {
  const { themed, plain } = splitThemed(label);
  if (plain === null) return <>{themed}</>;
  return (
    <>
      {themed}
      <span className="heading-plain">
        <span className="sr-only"> (</span>
        {plain}
        <span className="sr-only">)</span>
      </span>
    </>
  );
}
