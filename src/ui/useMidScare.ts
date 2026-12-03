import { useCallback, useEffect, useRef, useState, type Dispatch, type RefObject } from 'react';
import type { Mode } from '../curriculum';
import { getSnapshot, type Session } from '../engine';
import handUrl from './assets/hand.webp';
import drawerUrl from './assets/peek-drawer.webp';
import faceUrl from './assets/peek-face.webp';
import corpseUrl from './assets/pop-corpse.webp';
import crawlerUrl from './assets/pop-crawler.webp';
import glassUrl from './assets/pop-glass.webp';
import mannequinUrl from './assets/pop-mannequin.webp';
import spiderUrl from './assets/spider.webp';
import breathUrl from './audio/breathe.wav';
import shriekUrl from './audio/shriek.mp3';
import slamUrl from './audio/slam.wav';
import cracksUrl from './images/nightmare/10_cracked_glass_overlay.webp';
import type { LessonAction } from './lessonReducer';
import {
  keystrokeOutcome,
  MID_SCARE_SHOW_MS,
  PEEK_SHOW_MS,
  peekStart,
  peekStep,
  POP_START,
  popStep,
  spiderPaths,
  type MidScareKind,
  type Peek,
  type PeekState,
  type PopState,
  type Rect,
  type SpiderPath,
} from './midScareTrigger';
import { isDismissKey } from './scareState';
import type { ShriekHandle, SoundEngine } from './scareSound';

/** When the last scare of any kind began. App owns it, in memory only, so every kind shares it. */
export type ScareClock = {
  readonly lastScareAt: () => number | null;
  readonly markScare: (now: number) => void;
};

export type ShowingMidScare = { readonly kind: MidScareKind; readonly spiders: readonly SpiderPath[] };
export type ShowingPeek = Peek & { readonly id: number };

type Options = {
  readonly mode: Mode;
  readonly session: Session | null;
  /** The live snapshot's active typing time, or null before it exists. */
  readonly activeMs: number | null;
  readonly seed: number;
  readonly dispatch: Dispatch<LessonAction>;
  readonly engine: SoundEngine | null;
  readonly clock: ScareClock | undefined;
  /** Where focus goes back to when a pop-up ends. */
  readonly returnFocus: RefObject<HTMLElement | null>;
  /** The passage panel, which the spiders keep clear of. */
  readonly passage: () => Element | null;
};

/** The side margins only have room for a peek-in at this width and up (peek.css hides it below). */
const PEEK_ROOM_QUERY = '(min-width: 65.0625rem)';

const ART = [handUrl, spiderUrl, cracksUrl, corpseUrl, glassUrl, crawlerUrl, mannequinUrl, faceUrl, drawerUrl];

/**
 * Runs the mid-lesson scares (scare-safety.md):
 * - Pop-ups: on a seeded roll (popStep), pauses the clock (a blur event), shows the pop-up and
 *   plays the slam with the shriek. Esc, Enter, a click or 1.5 seconds end it; then the clock
 *   carries on (a focus event, if the window still has focus) and focus returns to the lesson.
 *   While it shows, the caller must stop sending keys to the engine.
 * - Peek-ins: on a seeded schedule or a new error (peekStep), an image slides into a side margin
 *   with a breath. No pause. A pop-up sends a showing peek-in away at once.
 */
export function useMidScare(options: Options): {
  readonly scare: ShowingMidScare | null;
  readonly peek: ShowingPeek | null;
  readonly dismiss: () => void;
} {
  const { mode, session, activeMs, seed, dispatch, engine, clock, returnFocus, passage } = options;
  const [scare, setScare] = useState<ShowingMidScare | null>(null);
  const [peek, setPeek] = useState<ShowingPeek | null>(null);
  const showing = useRef(false);
  const previous = useRef<Session | null>(session);
  const errorTimes = useRef<number[]>([]);
  const pops = useRef<PopState>(POP_START);
  const peeks = useRef<PeekState>(peekStart(seed));
  const lastPopEndMs = useRef<number | null>(null);
  const sounds = useRef<(ShriekHandle | null)[]>([]);

  // Load and decode the art up front, so each image is there for its fast burst.
  useEffect(() => {
    if (mode !== 'nightmare' || typeof Image !== 'function') return;
    for (const url of ART) {
      const img = new Image();
      img.src = url;
      void img.decode?.().catch(() => {});
    }
  }, [mode]);

  const showPeek = useCallback(
    (next: Peek) => {
      setPeek({ ...next, id: peeks.current.count });
      // The breath plays under reduced motion too: sound is not motion.
      if (engine !== null && typeof Audio === 'function') engine.playBreath(new Audio(breathUrl));
    },
    [engine],
  );

  const roomForPeek = () => typeof window.matchMedia === 'function' && window.matchMedia(PEEK_ROOM_QUERY).matches;

  // Each keystroke: note wrong keys (with their active time) and maybe peek in on one.
  useEffect(() => {
    const before = previous.current;
    previous.current = session;
    if (before === null || session === null || showing.current || session.status !== 'active') return;
    if (keystrokeOutcome(before, session) !== 'wrong') return;
    const at = getSnapshot(session, performance.now()).activeMs;
    const index = errorTimes.current.length;
    errorTimes.current.push(at);
    const step = peekStep(peeks.current, {
      mode,
      seed,
      activeMs: at,
      newError: index,
      popShowing: false,
      lastPopEndMs: lastPopEndMs.current,
      hasRoom: roomForPeek(),
    });
    peeks.current = step.state;
    if (step.peek !== null) showPeek(step.peek);
  }, [session, mode, seed, showPeek]);

  // Active typing time moves on: maybe a pop-up, otherwise maybe a scheduled peek-in.
  useEffect(() => {
    if (activeMs === null || showing.current || session === null || session.status !== 'active') return;
    const now = performance.now();
    const pop = popStep(pops.current, {
      mode,
      seed,
      activeMs,
      errorTimes: errorTimes.current,
      now,
      lastScareAt: clock?.lastScareAt() ?? null,
      remaining: session.target.length - session.cursor,
    });
    pops.current = pop.state;
    if (pop.pop !== null) {
      clock?.markScare(now);
      showing.current = true;
      setPeek(null); // a peek-in never overlaps a pop-up
      dispatch({ type: 'event', event: { type: 'blur', timestamp: now } });
      const spiders =
        pop.pop === 'spiders'
          ? spiderPaths(seed + pop.state.count, window.innerWidth, window.innerHeight, rectOf(passage()))
          : [];
      setScare({ kind: pop.pop, spiders });
      // The slam and the shriek play under reduced motion too: sound is not motion.
      if (engine !== null && typeof Audio === 'function') {
        sounds.current = [engine.playSlam(new Audio(slamUrl)), engine.playShriek(new Audio(shriekUrl))];
      }
      return;
    }
    const step = peekStep(peeks.current, {
      mode,
      seed,
      activeMs,
      newError: null,
      popShowing: false,
      lastPopEndMs: lastPopEndMs.current,
      hasRoom: roomForPeek(),
    });
    peeks.current = step.state;
    if (step.peek !== null) showPeek(step.peek);
  }, [activeMs, session, mode, seed, dispatch, engine, clock, passage, showPeek]);

  // A peek-in leaves after its slide in, stay and slide out.
  useEffect(() => {
    if (peek === null) return;
    const timer = window.setTimeout(() => setPeek(null), PEEK_SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [peek]);

  const stopSounds = () => {
    for (const s of sounds.current) s?.stop();
    sounds.current = [];
  };

  const dismiss = useCallback(() => {
    if (!showing.current) return;
    showing.current = false;
    setScare(null);
    stopSounds();
    if (previous.current !== null) lastPopEndMs.current = getSnapshot(previous.current, performance.now()).activeMs;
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

  useEffect(() => () => stopSounds(), []);

  return { scare, peek, dismiss };
}

function rectOf(el: Element | null): Rect | null {
  if (el === null) return null;
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
}
