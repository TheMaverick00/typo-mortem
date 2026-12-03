/** A heading split into its themed name and its plain term, for example "Autopsy report" and "summary". */
export type HeadingParts = { readonly themed: string; readonly plain: string | null };

const THEMED_WITH_PLAIN = /^(.*\S)\s+\(([^()]*\S[^()]*)\)$/;

/**
 * Splits "Themed (plain)" into its two parts, so the plain term can show as a caption under
 * the heading. Only a final bracket pair splits. Anything else is all themed, with no plain term.
 */
export function splitThemed(label: string): HeadingParts {
  const match = THEMED_WITH_PLAIN.exec(label);
  if (match === null) return { themed: label, plain: null };
  return { themed: match[1]!, plain: match[2]!.trim() };
}
