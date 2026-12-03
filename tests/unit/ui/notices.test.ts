import { describe, expect, it } from 'vitest';
import { LESSON_ERROR_TEXT, loadNoticeText, SAVE_FAILED_TEXT } from '../../../src/ui/notices';

describe('notices', () => {
  it('explain each load notice in plain words', () => {
    expect(loadNoticeText('corrupt')).toBe('Your saved progress could not be read, so you are starting fresh.');
    expect(loadNoticeText('unavailable')).toBe(
      'This browser is not letting the app save. Progress lasts until you close the tab.',
    );
  });

  it('explain a failed save and a failed lesson', () => {
    expect(SAVE_FAILED_TEXT).toBe('This could not be saved. Progress lasts until you close the tab.');
    expect(LESSON_ERROR_TEXT).toBe('That lesson could not be built. Please try again.');
  });
});
