import { describe, expect, it } from 'vitest';
import { FirstRun } from '../../../src/ui/FirstRun';
import { LINES, NIGHTMARE_LINES } from '../../../src/coach';
import { Morgue } from '../../../src/ui/Morgue';
import type { ShownLoadNotice } from '../../../src/ui/notices';
import { captioned, count, noop, render, text } from './render';

type Results = readonly { stageId: number; kind: 'lesson' | 'drill'; accuracy: number }[];

function show(
  unlockedStage: number,
  loadNotice: ShownLoadNotice | null = null,
  lessonError = false,
  results: Results = [],
  mode: 'haunted' | 'nightmare' = 'haunted',
) {
  return render(Morgue, {
    unlockedStage,
    results,
    mode,
    loadNotice,
    lessonError,
    saveFailed: false,
    onStartLesson: noop,
    onDismissNotice: noop,
    onOpenSettings: noop,
  });
}

describe('Morgue (render)', () => {
  it('shows one toe tag per stage with its status in words', () => {
    const html = show(2);
    expect(html).toContain('<h1 tabindex="-1" class="wordmark">Typo Mortem</h1>');
    expect(html).toContain(`<h2 class="screen-title">${captioned('The Morgue', 'home')}</h2>`);
    expect(html.indexOf('</h1>')).toBeLessThan(html.indexOf('<h2 class="screen-title">'));
    expect(count(html, 'class="toe-tag ')).toBe(3);
    const t = text(html);
    expect(t).toMatch(/Stage 1: Home row Unlocked Keys: A, S, D, F, J, K, L, Semicolon/);
    expect(t).toMatch(/Stage 2: Reach Current Keys: G, H/);
    expect(t).toMatch(/Stage 3: Top row Locked/);
  });

  it('puts Start lesson on every unlocked and current card, and none on locked cards', () => {
    expect(count(show(1), '>Start lesson</button>')).toBe(1);
    const two = show(2);
    expect(count(two, '>Start lesson</button>')).toBe(2);
    expect(two).toContain('aria-label="Start lesson, stage 1, Home row"');
    expect(two).toContain('aria-label="Start lesson, stage 2, Reach"');
    expect(two).not.toContain('Start lesson, stage 3');
    expect(count(show(3), '>Start lesson</button>')).toBe(3);
  });

  it('states the requirement on locked cards', () => {
    expect(text(show(1))).toContain(
      'Unlocks when your last 2 lessons or drills on stage 2, Reach, both reach 95% accuracy and 10 WPM.',
    );
    expect(text(show(3))).not.toContain('Unlocks when');
  });

  it('shows a dismissible notice for corrupt or unavailable data, and none otherwise', () => {
    const corrupt = show(1, 'corrupt');
    expect(text(corrupt)).toContain('Your saved progress could not be read, so you are starting fresh.');
    expect(corrupt).toContain('>Dismiss</button>');
    expect(text(show(1, 'unavailable'))).toContain('This browser is not letting the app save.');
    // The live region is always there, empty, so a notice that appears in it is announced.
    expect(show(1)).toContain('<div class="notice-area" role="status"></div>');
    expect(corrupt).toMatch(/<div class="notice-area" role="status"><div class="notice">/);
  });

  it('has a hidden drawer wall, and one hidden drawer with a handle per stage', () => {
    const html = show(2);
    expect(count(html, '<svg class="morgue-wall" aria-hidden="true"')).toBe(1);
    expect(count(html, '<div class="drawer" aria-hidden="true"><span class="drawer-slot"></span><span class="drawer-handle"></span></div>')).toBe(3);
    expect(html).toMatch(/<li class="toe-tag is-current"><div class="drawer"/);
  });

  it('shows the Coroner beside the drawers, with a line for the situation', () => {
    const first = show(1);
    expect(first).toMatch(/<div class="morgue-scene">.*<ul class="toe-tags">.*<\/ul><figure class="coroner">/s);
    expect(first).toContain('<svg class="coroner-figure is-calm"');
    const line = (html: string) => /<span class="coroner-voice">The Coroner \(coach\):<\/span> ([^<]*)<\/figcaption>/.exec(html)![1]!;
    expect(LINES['home-first-visit']).toContain(line(first).replace(/&#x27;/g, "'"));
    expect(LINES['home-returning']).toContain(line(show(1, null, false, [{ stageId: 1, kind: 'lesson', accuracy: 100 }])).replace(/&#x27;/g, "'"));
  });

  it('in Nightmare mode, bloodies only the drawer and tag of the stage whose latest case failed', () => {
    const html = show(2, null, false, [{ stageId: 1, kind: 'lesson', accuracy: 100 }, { stageId: 2, kind: 'lesson', accuracy: 96 }], 'nightmare');
    expect(html).toContain('<svg class="blood-filter"');
    expect(count(html, 'blood-smear drawer-smear')).toBe(1);
    expect(count(html, 'blood-impact toe-tag-splatter')).toBe(1);
    const stage2 = /<li class="toe-tag is-current">[\s\S]*?<\/li>/.exec(html)![0];
    expect(stage2).toContain('<span class="blood blood-smear drawer-smear" aria-hidden="true"></span>');
    expect(stage2).toContain('<span class="blood blood-impact toe-tag-splatter" aria-hidden="true"></span>');
  });

  it('shows no blood in Haunted mode, or when the latest Nightmare case was perfect', () => {
    const failed = [{ stageId: 2, kind: 'lesson' as const, accuracy: 50 }];
    expect(show(2, null, false, failed, 'haunted')).not.toContain('blood');
    expect(show(2, null, false, [...failed, { stageId: 1, kind: 'lesson', accuracy: 100 }], 'nightmare')).not.toContain('blood');
  });

  it('gives the Coroner a Nightmare line in Nightmare mode', () => {
    const html = show(1, null, false, [], 'nightmare');
    const line = /<span class="coroner-voice">The Coroner \(coach\):<\/span> ([^<]*)<\/figcaption>/.exec(html)![1]!;
    expect(NIGHTMARE_LINES['home-first-visit']).toContain(line.replace(/&#x27;/g, "'"));
  });

  it('swaps the fog for hidden smoke in Nightmare mode', () => {
    expect(show(1, null, false, [], 'nightmare')).toContain('<div class="fog fog-home fog-smoke" aria-hidden="true"></div>');
    expect(show(1)).not.toContain('fog-smoke');
  });

  it('has a hidden ambient fog layer', () => {
    expect(count(show(1), '<div class="fog fog-home" aria-hidden="true"></div>')).toBe(1);
  });

  it('gives every tag a hidden string, and a hidden padlock only beside "Locked"', () => {
    const html = show(2);
    expect(count(html, '<svg class="toe-tag-string" viewBox="0 0 40 56" aria-hidden="true"')).toBe(3);
    expect(count(html, 'class="toe-tag-lock"')).toBe(1);
    expect(html).toMatch(/<p class="toe-tag-status"><svg class="toe-tag-lock"[^>]*aria-hidden="true"[\s\S]*?<\/svg>Locked<\/p>/);
    expect(show(3)).not.toContain('toe-tag-lock');
  });

  it('shows the lesson error and a Settings button', () => {
    expect(text(show(1, null, true))).toContain('That lesson could not be built. Please try again.');
    expect(show(1)).toContain('>Settings</button>');
  });
});

describe('FirstRun (render)', () => {
  it('asks Haunted or Nightmare with plain descriptions', () => {
    const html = render(FirstRun, { onAnswer: noop });
    expect(html).toMatch(/<h1 tabindex="-1">Choose your mode<\/h1>/);
    expect(html).toMatch(/aria-describedby="mode-haunted-description"[^>]*>Haunted<\/button>/);
    expect(html).toMatch(/aria-describedby="mode-nightmare-description mode-nightmare-warning"[^>]*>Nightmare<\/button>/);
    expect(html).toMatch(/<p id="mode-nightmare-warning" class="mode-warning">Best with headphones\. Contains sudden loud sounds, blood and spiders\.<\/p>/);
    expect(html).not.toContain('mode-haunted-warning');
    const t = text(html);
    expect(t).toContain('The spooky look, no scares.');
    expect(t).toContain("Genuinely scary. Adds blood, eerie sounds and jump scares, during a lesson after wrong keys and when a case (session) isn't perfect.");
    expect(t).toContain('You can change this later in Settings.');
  });
});
