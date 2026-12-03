// Plain text for the app's notices. Short, calm and never blaming the learner.

/** The load notices the app shows. 'missing' is a normal first visit and gets no notice. */
export type ShownLoadNotice = 'corrupt' | 'unavailable';

const LOAD_NOTICES: Readonly<Record<ShownLoadNotice, string>> = {
  corrupt: 'Your saved progress could not be read, so you are starting fresh.',
  unavailable: 'This browser is not letting the app save. Progress lasts until you close the tab.',
};

export function loadNoticeText(notice: ShownLoadNotice): string {
  return LOAD_NOTICES[notice];
}

export const SAVE_FAILED_TEXT = 'This could not be saved. Progress lasts until you close the tab.';

export const LESSON_ERROR_TEXT = 'That lesson could not be built. Please try again.';
