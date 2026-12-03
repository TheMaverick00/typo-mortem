import { describe, expect, it } from 'vitest';
import shriekUrl from '../../../src/ui/audio/shriek.mp3';
import {
  playShriek,
  SHRIEK_FADE_IN_S,
  SHRIEK_FADE_OUT_S,
  SHRIEK_MAX_GAIN,
  type ShriekMedia,
} from '../../../src/ui/scareSound';

/** Stand-ins for an AudioContext and an audio element that record what the shriek does. */
function fakes(playResult: Promise<void> = Promise.resolve()) {
  const ramps: [string, number, number][] = [];
  const log: string[] = [];
  const gain = {
    value: 0,
    setValueAtTime: (v: number, t: number) => ramps.push(['set', v, t]),
    linearRampToValueAtTime: (v: number, t: number) => ramps.push(['ramp', v, t]),
    cancelScheduledValues: () => ramps.push(['cancel', 0, 0]),
  };
  const ctx = {
    currentTime: 10,
    destination: {},
    createMediaElementSource: () => ({ connect: () => log.push('source→gain') }),
    createGain: () => ({ gain, connect: () => log.push('gain→out') }),
    close: () => {
      log.push('close');
      return Promise.resolve();
    },
  } as unknown as AudioContext;
  const media: ShriekMedia = {
    play: () => {
      log.push('play');
      return playResult;
    },
    pause: () => log.push('pause'),
  };
  const timers: (() => void)[] = [];
  const later = (fn: () => void) => void timers.push(fn);
  return { ctx, media, ramps, log, timers, later, gain };
}

describe('shriek asset', () => {
  it('is bundled from the repo', () => {
    expect(shriekUrl).toMatch(/shriek\.mp3$/);
  });
});

describe('playShriek', () => {
  it('stays silent before a user gesture', () => {
    const f = fakes();
    expect(playShriek(f.ctx, f.media, false, f.later)).toBeNull();
    expect(f.log).toEqual([]);
  });

  it('starts at gain 0 and fades in to at most 0.25', () => {
    const f = fakes();
    expect(playShriek(f.ctx, f.media, true, f.later)).not.toBeNull();
    expect(SHRIEK_MAX_GAIN).toBe(0.25);
    expect(f.ramps[0]).toEqual(['set', 0, 10]);
    expect(f.ramps[1]).toEqual(['ramp', SHRIEK_MAX_GAIN, 10 + SHRIEK_FADE_IN_S]);
    expect(SHRIEK_FADE_IN_S).toBeGreaterThan(0);
    for (const [, v] of f.ramps) expect(v).toBeLessThanOrEqual(SHRIEK_MAX_GAIN);
    expect(f.log).toEqual(['source→gain', 'gain→out', 'play']);
  });

  it('fades out on stop, then pauses and closes, once', () => {
    const f = fakes();
    const handle = playShriek(f.ctx, f.media, true, f.later)!;
    f.gain.value = 0.25;
    handle.stop();
    handle.stop();
    expect(f.ramps.at(-1)).toEqual(['ramp', 0, 10 + SHRIEK_FADE_OUT_S]);
    expect(f.timers).toHaveLength(1);
    f.timers[0]!();
    expect(f.log.slice(-2)).toEqual(['pause', 'close']);
  });

  it('releases the audio when the browser blocks playback', async () => {
    const f = fakes(Promise.reject(new Error('NotAllowedError')));
    playShriek(f.ctx, f.media, true, f.later);
    await new Promise((r) => setTimeout(r, 0));
    expect(f.log).toContain('pause');
    expect(f.log).toContain('close');
  });

  it('returns null instead of throwing when Web Audio fails', () => {
    const broken = {
      currentTime: 0,
      createMediaElementSource: () => {
        throw new Error('no audio');
      },
    } as unknown as AudioContext;
    expect(playShriek(broken, fakes().media, true)).toBeNull();
  });
});
