// Static rendering for component tests, using react-dom/server (no extra test dependency).
import { createElement, type FunctionComponent } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

export function render<P extends object>(component: FunctionComponent<P>, props: P): string {
  return renderToStaticMarkup(createElement(component, props));
}

/** Number of times `needle` occurs in `haystack`. */
export function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

/** Text with tags removed and entities for quotes and ampersands decoded. */
export function text(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export const noop = () => {};

/** The markup HeadingText renders for a themed name with its plain caption. */
export function captioned(themed: string, plain: string): string {
  return `${themed}<span class="heading-plain"><span class="sr-only"> (</span>${plain}<span class="sr-only">)</span></span>`;
}
