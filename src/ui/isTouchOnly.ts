export type MatchMedia = (query: string) => { readonly matches: boolean };

/**
 * True when the device has a coarse (touch) pointer and no fine pointer such as a mouse
 * or trackpad. Without matchMedia, assumes a physical keyboard is present.
 */
export function isTouchOnly(matchMedia: MatchMedia | undefined): boolean {
  if (matchMedia === undefined) return false;
  return matchMedia('(any-pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
}
