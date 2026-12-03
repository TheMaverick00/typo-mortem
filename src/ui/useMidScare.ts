import { useCallback, useEffect, useRef, useState, type Dispatch, type RefObject } from 'react';
import type { Mode } from '../curriculum';
import type { Session } from '../engine';
import handUrl from './assets/hand.webp';
import spiderUrl from './assets/spider.webp';
import shriekUrl from './audio/shriek.mp3';
import cracksUrl from './images/nightmare/10_cracked_glass_overlay.webp';
import type { LessonAction } from './lessonReducer';
import {
  keystrokeOutcome,
  MID_SCARE_SHOW_MS,
  MID_SCARE_START,
  midScareKind,
  midScareStep,
  spiderPaths,
  type MidScareKind,
  type MidScareState,
  type Rect,
  type SpiderPath,
} from './midScareTrigger';
import { isDismissKey } from './scareState';
import type { ShriekHandle, SoundEngine } from './scareSound';

/** When the last scare of either kind began. App owns it, in memory only, so both kinds share it. */
export type ScareClock = {
  readonly lastScareAt: () => number | null;
  readonly markScare: (now: number) => void;
};

export type ShowingMidScare = { readonly kind: MidScareKind; readonly spiders: readonly SpiderPath[] };

type Options = {
  readonly mode: Mode;
  readonly session: Session | null;
  readonly seed: number;
  readonly dispatch: Dispatch<LessonAction>;
  readonly engine: SoundEngine | null;
  readonly clock: ScareClock | undefined;
  /** Where focus goes back to when it ends. */
  readonly returnFocus: RefObject<HTMLElement | null>;
  /** The passage panel, which the spiders keep clear of. */
  readonly passage: () => Element | null;
};

/**
 * Runs the mid-lesson scare: watches each keystroke, and on a trigger pauses the clock (a blur
 * event), shows the scare and plays the shriek. Esc, Enter, a click or 1.5 seconds end it; then
 * the clock carries on (a focus event, if the window still has focus) and focus returns to the
 * lesson. While it shows, the caller must stop sending keys to the engine.
 */
export function useMidScare(options: Options): { readonly scare: ShowingMidScare | null; readonly dismiss: () => void } {
  const { mode, session, seed, dispatch, engine, clock, returnFocus, passage } = options;
  const [scare, setScare] = useState<ShowingMidScare | null>(null);
  const showing = useRef(false);
  const previous = useRef<Session | null>(session);
  const misses = useRef<MidScareState>(MID_SCARE_START);
  const shriek = useRef<ShriekHandle | null>(null);

  // Load and decode the art up front, so the hand is there for its 170 ms burst.
  useEffect(() => {
    if (mode !== 'nightmare' || typeof Image !== 'function') return;
    for (const url of [handUrl, spiderUrl, cracksUrl]) {
      const img = new Image();
      img.src = url;
      void img.decode?.().catch(() => {});
    }
  }, [mode]);

  useEffect(() => {
    const before = previous.current;
    previous.current = session;
    if (before === null || session === null || showing.current || session.status !== 'active') return;
    const now = performance.now();
    const step = midScareStep(misses.current, {
      mode,
      outcome: keystrokeOutcome(before, session),
      now,
      lastScareAt: clock?.lastScareAt() ?? null,
    });
    misses.current = step.state;
    if (!step.trigger) return;
    clock?.markScare(now);
    showing.current = true;
    dispatch({ type: 'event', event: { type: 'blur', timestamp: now } });
    const kind = midScareKind(seed, step.state.count - 1);
    const spiders =
      kind === 'spiders' ? spiderPaths(seed + step.state.count, window.innerWidth, window.innerHeight, rectOf(passage())) : [];
    setScare({ kind, spiders });
    // The shriek plays under reduced motion too: sound is not motion.
    shriek.current = engine !== null && typeof Audio === 'function' ? engine.playShriek(new Audio(shriekUrl)) : null;
  }, [session, mode, seed, dispatch, engine, clock, passage]);

  const dismiss = useCallback(() => {
    if (!showing.current) return;
    showing.current = false;
    setScare(null);
    shriek.current?.stop();
    shriek.current = null;
    // Carry on only if the window still has focus; otherwise the next real focus restarts it.
    if (typeof document === 'undefined' || document.hasFocus()) {
      dispatch({ type: 'event', event: { type: 'focus', timestamp: performance.now() } });
    }
    returnFocus.current?.focus();
  }, [dispatch, returnFocus]);

  useEffect(() => {
    if (scare === null) return;
    const timer = window.setTimeout(dismiss, MID_SCARE_SHOW_MS);
    const onKeyDown = (e: KeyboardEvent) => {
      // Every key is swallowed while it shows; only Esc and Enter end it. Stopping it here also
      // keeps the dismissing key from reaching the lesson's listener once it is back.
      e.preventDefault();
      e.stopPropagation();
      if (isDismissKey(e.key, e.repeat)) dismiss();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [scare, dismiss]);

  useEffect(() => () => shriek.current?.stop(), []);

  return { scare, dismiss };
}

function rectOf(el: Element | null): Rect | null {
  if (el === null) return null;
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
}
