import { describe, expect, it } from 'vitest';
import shriekUrl from '../../../src/ui/audio/shriek.mp3';
import {
  createSoundEngine,
  DRONE_DUCK_LEVEL,
  DRONE_FADE_IN_S,
  DRONE_LEVEL,
  DRONE_NOISE_LEVEL,
  DRONE_NOISE_LOWPASS_HZ,
  DRONE_TONE_LOWPASS_HZ,
  DUB_HZ,
  DUB_LEVEL,
  HEART_LOWPASS_HZ,
  KNOCK_SHARE,
  LUB_HZ,
  LUB_LEVEL,
  THUMP_ATTACK_HZ,
  DRONE_SWELL_DEPTH,
  DRONE_SWELL_PERIOD_S,
  DRONE_VOICES,
  easeBpm,
  HEARTBEAT_MAX_BPM,
  HEARTBEAT_MIN_BPM,
  heartbeatBpm,
  MASTER_MAX_GAIN,
  peakMixes,
  SHRIEK_FADE_IN_S,
  SHRIEK_FADE_OUT_S,
  SHRIEK_LEVEL,
  SLAM_PEAK,
  HEARTBEAT_LEVEL,
  DRONE_HEART_LEVEL,
  BREATH_S,
  CREAK_S,
  ERROR_SOUND_CUT_S,
  ERROR_SOUND_FADE_IN_S,
  ERROR_SOUND_LEVEL,
  errorSoundFor,
  WHISPER_S,
  SHRIEK_BOOST,
  SHRIEK_PEAK,
  COMPRESSOR,
  hardLimit,
  limiterCurve,
  type ShriekMedia,
  type Timers,
} from '../../../src/ui/scareSound';

type Ramp = [kind: string, value: number, at: number];

/** A stand-in AudioContext. Each gain records its ramps under the order it was created. */
function fakeContext() {
  const gains: { value: number; ramps: Ramp[] }[] = [];
  const log: string[] = [];
  const param = (rec?: { value: number; ramps: Ramp[] }) => ({
    get value() {
      return rec?.value ?? 0;
    },
    set value(v: number) {
      if (rec) rec.value = v;
    },
    setValueAtTime: (v: number, t: number) => rec?.ramps.push(['set', v, t]),
    linearRampToValueAtTime: (v: number, t: number) => rec?.ramps.push(['ramp', v, t]),
    exponentialRampToValueAtTime: () => {},
    cancelScheduledValues: () => {},
  });
  // Every connection, as [from tag, to tag]. Gains are tagged gain0, gain1, ... in creation order.
  const edges: [string, string][] = [];
  const node = (tag = 'node') => ({
    tag,
    connect: (to: { tag?: string }) => void edges.push([tag, to.tag ?? 'param']),
    disconnect: () => {},
  });
  const stored = () => param({ value: 0, ramps: [] });
  const compressor = { ...node('compressor'), threshold: stored(), knee: stored(), ratio: stored(), attack: stored(), release: stored() };
  const shaper = { ...node('limiter'), curve: null as Float32Array | null, oversample: '' };
  const ctx = {
    currentTime: 0,
    sampleRate: 100,
    destination: { tag: 'out' },
    createGain: () => {
      const rec = { value: 1, ramps: [] as Ramp[] };
      gains.push(rec);
      return { ...node(`gain${gains.length - 1}`), gain: param(rec) };
    },
    createDynamicsCompressor: () => compressor,
    createWaveShaper: () => shaper,
    createOscillator: () => ({ ...node(), type: '', frequency: param(), start: () => log.push('osc'), stop: () => {} }),
    createBiquadFilter: () => ({ ...node(), type: '', frequency: param(), Q: param() }),
    createBuffer: (_c: number, frames: number) => ({ getChannelData: () => new Float32Array(frames) }),
    createBufferSource: () => ({ ...node(), buffer: null, loop: false, start: () => log.push('noise'), stop: () => {} }),
    createMediaElementSource: () => node('media'),
    suspend: () => (log.push('suspend'), Promise.resolve()),
    resume: () => (log.push('resume'), Promise.resolve()),
    close: () => (log.push('close'), Promise.resolve()),
  };
  const intervals = new Map<number, () => void>();
  const timeouts: (() => void)[] = [];
  let id = 0;
  const timers: Timers = {
    setInterval: (fn) => (intervals.set(++id, fn), id),
    clearInterval: (i) => void intervals.delete(i),
    setTimeout: (fn) => void timeouts.push(fn),
  };
  const engine = createSoundEngine(ctx as unknown as AudioContext, timers);
  // Created in this order: master, drone bus, swell, heartbeat bus.
  const [master, droneBus, , heartBus] = gains;
  return { engine, ctx, gains, master: master!, droneBus: droneBus!, heartBus: heartBus!, log, intervals, timeouts, edges, compressor, shaper };
}

const media = (log: string[], play: Promise<void> = Promise.resolve()): ShriekMedia => ({
  play: () => (log.push('play'), play),
  pause: () => void log.push('pause'),
});

describe('levels', () => {
  it('caps the master at 0.25, and the busiest mixes never pass it', () => {
    expect(MASTER_MAX_GAIN).toBe(0.25);
    const { lesson, scare } = peakMixes();
    expect(lesson).toBeLessThanOrEqual(1);
    expect(scare).toBeLessThanOrEqual(1);
    expect(DRONE_DUCK_LEVEL).toBeLessThan(DRONE_LEVEL);
  });

  it('builds the drone from low, slightly detuned voices plus noise that add up to 1', () => {
    const freqs = DRONE_VOICES.map(([, f]) => f);
    expect(DRONE_VOICES.length).toBeGreaterThanOrEqual(2);
    expect(DRONE_VOICES.length).toBeLessThanOrEqual(3);
    for (const f of freqs) {
      expect(f).toBeGreaterThanOrEqual(40);
      expect(f).toBeLessThanOrEqual(80);
    }
    expect(Math.abs(freqs[0]! - freqs[1]!)).toBeLessThan(2);
    const shares = DRONE_VOICES.reduce((s, [, , l]) => s + l, 0) + DRONE_NOISE_LEVEL;
    expect(shares).toBeCloseTo(1, 10);
    expect(DRONE_SWELL_PERIOD_S).toBe(8);
    expect(1 - 2 * DRONE_SWELL_DEPTH).toBeGreaterThan(0);
  });
});

describe('audible on small speakers', () => {
  // Laptop speakers and earbuds barely play below about 150 Hz. A pure 44 Hz sine has nothing
  // above that, so the drone needs voices with overtones and filters that let them through.
  it('gives the drone voices overtones, and lets them through', () => {
    for (const [type] of DRONE_VOICES) expect(type).not.toBe('sine');
    expect(DRONE_TONE_LOWPASS_HZ).toBeGreaterThanOrEqual(300);
    expect(DRONE_NOISE_LOWPASS_HZ).toBeGreaterThanOrEqual(300);
  });

  it('starts each heartbeat thump high, drops fast to a 50 to 60 Hz body, and adds a knock', () => {
    expect(THUMP_ATTACK_HZ).toBeGreaterThanOrEqual(120);
    for (const hz of [LUB_HZ, DUB_HZ]) {
      expect(hz).toBeGreaterThanOrEqual(50);
      expect(hz).toBeLessThanOrEqual(60);
    }
    expect(HEART_LOWPASS_HZ).toBeGreaterThanOrEqual(THUMP_ATTACK_HZ);
    expect(DUB_LEVEL).toBeLessThan(LUB_LEVEL);
    expect(LUB_LEVEL * (1 + KNOCK_SHARE)).toBeLessThanOrEqual(1);
  });
});

describe('heartbeatBpm and easeBpm', () => {
  it('rests at 60 bpm and races to 120 as accuracy falls to 80%', () => {
    expect(heartbeatBpm(100, true)).toBe(60);
    expect(heartbeatBpm(90, true)).toBe(90);
    expect(heartbeatBpm(80, true)).toBe(120);
    expect(heartbeatBpm(10, true)).toBe(120);
    expect(heartbeatBpm(0, false)).toBe(60);
    expect(heartbeatBpm(Number.NaN, true)).toBe(60);
  });

  it('eases a quarter of the way per beat, within 60..120', () => {
    expect(easeBpm(60, 120)).toBe(75);
    expect(easeBpm(120, 60)).toBe(105);
    expect(easeBpm(200, 200)).toBe(HEARTBEAT_MAX_BPM);
    expect(easeBpm(10, 10)).toBe(HEARTBEAT_MIN_BPM);
  });
});

describe('createSoundEngine', () => {
  it('sets the master to the cap and makes no sound until asked', () => {
    const f = fakeContext();
    expect(f.master.value).toBe(MASTER_MAX_GAIN);
    expect(f.log).toEqual([]);
  });

  it('fades the drone in over 2 seconds, and starts its sources once', () => {
    const f = fakeContext();
    f.engine.setDrone(true);
    f.engine.setDrone(true);
    expect(f.droneBus.ramps.at(-1)).toEqual(['ramp', DRONE_LEVEL, DRONE_FADE_IN_S]);
    expect(f.log.filter((l) => l === 'noise')).toHaveLength(1);
    f.engine.setDrone(false);
    expect(f.droneBus.ramps.at(-1)![1]).toBe(0);
  });

  it('ducks the drone while the shriek plays, and brings it back after', () => {
    const f = fakeContext();
    f.engine.setDrone(true);
    const handle = f.engine.playShriek(media(f.log))!;
    expect(f.droneBus.ramps.at(-1)![1]).toBe(DRONE_DUCK_LEVEL);
    const shriek = f.gains.at(-1)!;
    expect(shriek.ramps[0]).toEqual(['set', 0, 0]);
    expect(shriek.ramps[1]).toEqual(['ramp', SHRIEK_PEAK, SHRIEK_FADE_IN_S]);
    handle.stop();
    handle.stop();
    expect(shriek.ramps.at(-1)).toEqual(['ramp', 0, SHRIEK_FADE_OUT_S]);
    expect(f.timeouts).toHaveLength(1);
    f.timeouts[0]!();
    expect(f.log).toContain('pause');
    expect(f.droneBus.ramps.at(-1)![1]).toBe(DRONE_LEVEL);
  });

  it('releases the shriek when the browser blocks playback', async () => {
    const f = fakeContext();
    f.engine.playShriek(media(f.log, Promise.reject(new Error('NotAllowedError'))));
    await new Promise((r) => setTimeout(r, 0));
    expect(f.log).toContain('pause');
  });

  it('runs the heartbeat on a timer that stops when it is turned off', () => {
    const f = fakeContext();
    f.engine.setHeartbeat(true);
    expect(f.intervals.size).toBe(1);
    expect(f.log.filter((l) => l === 'osc').length).toBeGreaterThanOrEqual(2);
    f.engine.setAccuracy(85, true);
    f.engine.setHeartbeat(false);
    expect(f.intervals.size).toBe(0);
    expect(f.heartBus.ramps.at(-1)![1]).toBe(0);
  });

  it('suspends on blur, resumes on focus, and closes for good', () => {
    const f = fakeContext();
    f.engine.setHeartbeat(true);
    f.engine.suspend();
    f.engine.resume();
    f.engine.close();
    expect(f.log).toEqual(expect.arrayContaining(['suspend', 'resume', 'close']));
    expect(f.intervals.size).toBe(0);
  });
});

describe('loudness chain', () => {
  it('boosts the shriek above full scale, which only the hard limiter makes safe', () => {
    expect(SHRIEK_BOOST).toBeGreaterThan(1);
    expect(SHRIEK_PEAK).toBeCloseTo(SHRIEK_LEVEL * SHRIEK_BOOST, 10);
    expect(SHRIEK_PEAK).toBeGreaterThan(1);
  });

  it('clips samples to -1..1, and silences non-finite ones', () => {
    expect(hardLimit(0.5)).toBe(0.5);
    expect(hardLimit(-0.5)).toBe(-0.5);
    expect(hardLimit(3)).toBe(1);
    expect(hardLimit(-3)).toBe(-1);
    expect(hardLimit(Number.NaN)).toBe(0);
    expect(hardLimit(Number.POSITIVE_INFINITY)).toBe(0);
  });

  it('builds the limiter curve as the identity from -1 to 1', () => {
    const curve = limiterCurve(5);
    expect([...curve]).toEqual([-1, -0.5, 0, 0.5, 1]);
    expect(limiterCurve(1)).toHaveLength(2);
  });

  it('compresses with a threshold above the drone, so everyday sounds pass almost untouched', () => {
    const droneDb = 20 * Math.log10(DRONE_LEVEL);
    expect(COMPRESSOR.threshold - COMPRESSOR.knee / 2).toBeGreaterThan(droneDb);
    expect(COMPRESSOR.ratio).toBeGreaterThan(1);
  });

  it('routes every sound through compressor, then limiter, then the 0.25 master, then the output', () => {
    const f = fakeContext();
    f.engine.playShriek(media(f.log));
    // gain0 is the master, gain1 the drone bus, gain3 the heartbeat bus, the last gain the shriek.
    expect(f.edges).toEqual(expect.arrayContaining([
      ['compressor', 'limiter'],
      ['limiter', 'gain0'],
      ['gain0', 'out'],
      ['gain1', 'compressor'],
      ['gain3', 'compressor'],
      [`gain${f.gains.length - 1}`, 'compressor'],
    ]));
    expect(f.edges.filter(([, to]) => to === 'gain0')).toEqual([['limiter', 'gain0']]);
    expect(f.edges.filter(([, to]) => to === 'out')).toEqual([['gain0', 'out']]);
    expect(f.shaper.oversample).toBe('none');
    expect([...f.shaper.curve!].every((v) => Math.abs(v) <= 1)).toBe(true);
    const c = f.compressor;
    expect([c.threshold.value, c.knee.value, c.ratio.value, c.attack.value, c.release.value]).toEqual([
      COMPRESSOR.threshold,
      COMPRESSOR.knee,
      COMPRESSOR.ratio,
      COMPRESSOR.attack,
      COMPRESSOR.release,
    ]);
  });
});

describe('error sounds', () => {
  it('alternates whisper and creak, starting with a whisper', () => {
    expect([0, 1, 2, 3].map(errorSoundFor)).toEqual(['whisper', 'creak', 'whisper', 'creak']);
    expect(errorSoundFor(Number.NaN)).toBe('whisper');
  });

  it('keeps the busiest lesson mix (ducked drone, heartbeat, error sound) at or under 1', () => {
    expect(peakMixes().error).toBeLessThanOrEqual(1);
    // A cut-off sound fades out no slower than the next fades in, so the two never add past the level.
    expect(ERROR_SOUND_CUT_S).toBeLessThanOrEqual(ERROR_SOUND_FADE_IN_S);
    expect(ERROR_SOUND_FADE_IN_S).toBeGreaterThan(0);
  });

  it('fades each one in to its level, into the compressor, and ducks the drone until it ends', () => {
    const f = fakeContext();
    f.engine.setDrone(true);
    const before = f.gains.length;
    f.engine.playErrorSound('whisper');
    const out = f.gains[before]!;
    expect(out.ramps[0]).toEqual(['set', 0, 0]);
    expect(out.ramps[1]).toEqual(['ramp', ERROR_SOUND_LEVEL, ERROR_SOUND_FADE_IN_S]);
    expect(Math.max(...out.ramps.map((r) => r[1]))).toBe(ERROR_SOUND_LEVEL);
    expect(f.edges).toContainEqual([`gain${before}`, 'compressor']);
    expect(f.log).toContain('noise');
    expect(f.droneBus.ramps.at(-1)![1]).toBe(DRONE_DUCK_LEVEL);
    expect(f.timeouts).toHaveLength(1);
    f.timeouts[0]!();
    expect(f.droneBus.ramps.at(-1)![1]).toBe(DRONE_LEVEL);
  });

  it('cuts the last one off when a new error comes, and only the newest brings the drone back', () => {
    const f = fakeContext();
    f.engine.setDrone(true);
    const first = f.gains.length;
    f.engine.playErrorSound('whisper');
    const oscBefore = f.log.filter((l) => l === 'osc').length;
    f.engine.playErrorSound('creak');
    expect(f.gains[first]!.ramps.at(-1)).toEqual(['ramp', 0, ERROR_SOUND_CUT_S]);
    expect(f.log.filter((l) => l === 'osc').length).toBe(oscBefore + 1);
    f.timeouts[0]!(); // the whisper's timer: stale, so the drone stays ducked
    expect(f.droneBus.ramps.at(-1)![1]).toBe(DRONE_DUCK_LEVEL);
    f.timeouts[1]!();
    expect(f.droneBus.ramps.at(-1)![1]).toBe(DRONE_LEVEL);
  });

  it('lasts about a second each', () => {
    for (const s of [WHISPER_S, CREAK_S]) {
      expect(s).toBeGreaterThanOrEqual(0.6);
      expect(s).toBeLessThanOrEqual(1.5);
    }
  });
});

describe('heartbeat level', () => {
  it('is 0.5 raised by 15% then 20%, and lowers the drone under it so the lesson mix stays at or under 1', () => {
    expect(HEARTBEAT_LEVEL).toBeCloseTo(0.5 * 1.15 * 1.2, 10);
    expect(DRONE_HEART_LEVEL).toBeLessThan(DRONE_LEVEL);
    expect(peakMixes().lesson).toBeLessThanOrEqual(1);
    expect(peakMixes().error).toBeLessThanOrEqual(1 + 1e-9);
  });

  it('moves the drone down while the heartbeat plays and back up when it stops', () => {
    const f = fakeContext();
    f.engine.setDrone(true);
    f.engine.setHeartbeat(true);
    expect(f.droneBus.ramps.at(-1)![1]).toBe(DRONE_HEART_LEVEL);
    expect(f.heartBus.ramps.at(-1)![1]).toBe(HEARTBEAT_LEVEL);
    f.engine.setHeartbeat(false);
    expect(f.droneBus.ramps.at(-1)![1]).toBe(DRONE_LEVEL);
  });
});

describe('slam and breath', () => {
  it('plays the slam and the shriek together into the compressor, ducking the drone until both stop', () => {
    const f = fakeContext();
    f.engine.setDrone(true);
    const slam = f.engine.playSlam(media(f.log))!;
    const slamGain = f.gains.at(-1)!;
    const shriek = f.engine.playShriek(media(f.log))!;
    expect(slamGain.ramps[1]).toEqual(['ramp', SLAM_PEAK, SHRIEK_FADE_IN_S]);
    expect(f.edges).toContainEqual([`gain${f.gains.indexOf(slamGain)}`, 'compressor']);
    expect(f.droneBus.ramps.at(-1)![1]).toBe(DRONE_DUCK_LEVEL);
    slam.stop();
    f.timeouts.at(-1)!();
    expect(f.droneBus.ramps.at(-1)![1]).toBe(DRONE_DUCK_LEVEL); // the shriek still plays
    shriek.stop();
    f.timeouts.at(-1)!();
    expect(f.droneBus.ramps.at(-1)![1]).toBe(DRONE_LEVEL);
  });

  it('plays the breath in the error-sound slot, at the error level, cutting the last error sound off', () => {
    const f = fakeContext();
    f.engine.playErrorSound('whisper');
    const whisper = f.gains.findIndex((g) => g.ramps.some((r) => r[1] === ERROR_SOUND_LEVEL));
    const before = f.gains.length;
    f.engine.playBreath(media(f.log));
    expect(f.gains[whisper]!.ramps.at(-1)).toEqual(['ramp', 0, ERROR_SOUND_CUT_S]);
    const breath = f.gains[before]!;
    expect(Math.max(...breath.ramps.map((r) => r[1]))).toBe(ERROR_SOUND_LEVEL);
    expect(breath.ramps.at(-1)).toEqual(['ramp', 0, BREATH_S]);
    expect(f.log).toContain('play');
  });
});

describe('shriek asset', () => {
  it('is bundled from the repo', () => {
    expect(shriekUrl).toMatch(/shriek\.mp3$/);
  });
});
