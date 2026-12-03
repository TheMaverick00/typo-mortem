/**
 * The app's sound, all through one Web Audio graph with one master gain capped at 0.25
 * (scare-safety.md). Off by default, and only created after a user gesture.
 *
 * - Ambient drone (both modes): three low, slightly detuned oscillators plus low-passed noise,
 *   with a slow swell every 8 seconds. Fades in over 2 seconds. Ducks while the shriek plays.
 * - Heartbeat (Nightmare mode, during a lesson): a "lub-dub" of two low thumps, from 60 bpm
 *   towards 120 bpm as live accuracy falls, easing tempo beat by beat.
 * - Shriek (Nightmare scare): the bundled "Evil Shreik" clip (Pixabay, see CREDITS.md).
 *
 * The chain: every sound -> DynamicsCompressor -> hard limiter (clips at +-1) -> master gain
 * 0.25 -> output. The hard limiter guarantees the cap, so the shriek may be boosted before the
 * compressor: the compressor squashes its peaks and its quieter parts come up, so it sounds
 * louder while the output still never passes 0.25. Every other bus level is a share of the
 * master, and the loudest everyday mix (drone plus heartbeat) adds up to at most 1.
 * Synthesized sounds need no audio files and make no network requests.
 */

/** The master gain. Nothing is ever louder than this. */
export const MASTER_MAX_GAIN = 0.25;

/** Drone bus level, as a share of the master. */
export const DRONE_LEVEL = 0.4;
/** Drone bus level while the shriek plays. */
export const DRONE_DUCK_LEVEL = 0.1;
export const DRONE_FADE_IN_S = 2;
export const DRONE_FADE_OUT_S = 1;
/** One slow swell (up and back down) takes this long. */
export const DRONE_SWELL_PERIOD_S = 8;
/** The swell moves the drone between 1 - 2 * depth and 1 of its level. */
export const DRONE_SWELL_DEPTH = 0.15;

/** Heartbeat bus level, as a share of the master. */
/** 0.5 raised by 15%. With the drone (0.4) the lesson mix is 0.975, under the cap. */
export const HEARTBEAT_LEVEL = 0.575;
export const HEARTBEAT_FADE_IN_S = 1;
export const HEARTBEAT_MIN_BPM = 60;
export const HEARTBEAT_MAX_BPM = 120;
/** At or below this live accuracy (percent) the heart races at its fastest. */
export const HEARTBEAT_PANIC_ACCURACY = 80;
/** The "dub" follows the "lub" after this long. */
export const HEARTBEAT_DUB_DELAY_S = 0.16;

/** Shriek level, as a share of the master. */
export const SHRIEK_LEVEL = 0.85;
/**
 * The shriek's boost before the compressor (about +9.5 dB). Allowed because the hard limiter
 * after the compressor clips anything above full scale.
 */
export const SHRIEK_BOOST = 3;
/** The shriek's gain into the compressor. */
export const SHRIEK_PEAK = SHRIEK_LEVEL * SHRIEK_BOOST;
/**
 * The master-bus compressor. The threshold sits above the drone (0.4, about -8 dB) with a soft
 * knee, so the everyday sounds pass almost untouched; the boosted shriek is squashed hard.
 */
export const COMPRESSOR = { threshold: -3, knee: 6, ratio: 8, attack: 0.003, release: 0.25 } as const;
/** Points in the hard limiter's curve. */
export const LIMITER_POINTS = 1025;
/** The shriek's fade-in, so it never starts at full volume. */
export const SHRIEK_FADE_IN_S = 0.08;
/** The shriek's fade-out when the scare closes before the clip ends. */
export const SHRIEK_FADE_OUT_S = 0.3;

/**
 * The drone's voices: [type, frequency in Hz, share of the drone]. The noise takes the rest.
 * The fundamentals sit at 40 to 80 Hz, below what laptop speakers and earbuds can play, so the
 * voices are sawtooth and triangle waves: their overtones (87, 131, 175 Hz and up) carry the
 * pitch on small speakers. A low-pass keeps the tone dark.
 */
export const DRONE_VOICES: readonly (readonly [OscillatorType, number, number])[] = [
  ['sawtooth', 43.65, 0.3],
  ['sawtooth', 44.2, 0.3],
  ['triangle', 65.4, 0.2],
];
export const DRONE_NOISE_LEVEL = 0.2;
/** The drone's tone low-pass: high enough for small speakers, low enough to stay a drone. */
export const DRONE_TONE_LOWPASS_HZ = 380;
export const DRONE_NOISE_LOWPASS_HZ = 450;

/**
 * Each heartbeat thump is a sine that starts high enough for small speakers to play, drops fast
 * to its 50 to 60 Hz body, then sinks. A short soft knock gives it an edge you can hear on a
 * laptop. Levels: thump plus knock stay at or under 1 for the louder lub.
 */
export const THUMP_ATTACK_HZ = 145;
export const LUB_HZ = 58;
export const DUB_HZ = 52;
export const LUB_LEVEL = 0.8;
export const DUB_LEVEL = 0.56;
export const KNOCK_SHARE = 0.25;
export const HEART_LOWPASS_HZ = 300;

/**
 * The loudest the two busy mixes can get, as a share of the master, before the shriek's boost.
 * Both stay at or under 1; the boost on top is the hard limiter's job.
 */
export function peakMixes(): { readonly lesson: number; readonly scare: number } {
  return { lesson: DRONE_LEVEL + HEARTBEAT_LEVEL, scare: DRONE_DUCK_LEVEL + SHRIEK_LEVEL };
}
/** The hard limiter: a sample clipped to -1..1. Non-finite samples become silence. */
export function hardLimit(sample: number): number {
  if (!Number.isFinite(sample)) return 0;
  return Math.min(1, Math.max(-1, sample));
}
/**
 * The hard limiter as a WaveShaper curve: the identity from -1 to 1. A WaveShaper clamps its
 * input to -1..1 before reading the curve, so every output sample stays within -1..1.
 */
export function limiterCurve(points: number = LIMITER_POINTS): Float32Array<ArrayBuffer> {
  const n = Math.max(2, Math.floor(points));
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) curve[i] = hardLimit((i / (n - 1)) * 2 - 1);
  return curve;
}

/**
 * The heartbeat tempo for a live accuracy: 60 bpm at 100%, rising evenly to 120 bpm at 80% or
 * below. Before the first keystroke, or with a non-finite accuracy, it rests at 60.
 */
export function heartbeatBpm(accuracy: number, started: boolean): number {
  if (!started || !Number.isFinite(accuracy)) return HEARTBEAT_MIN_BPM;
  const span = 100 - HEARTBEAT_PANIC_ACCURACY;
  const fear = Math.min(1, Math.max(0, (100 - accuracy) / span));
  return HEARTBEAT_MIN_BPM + fear * (HEARTBEAT_MAX_BPM - HEARTBEAT_MIN_BPM);
}

/** One beat's step towards the target tempo, so the tempo changes smoothly. Stays in 60..120. */
export function easeBpm(current: number, target: number): number {
  const next = current + (target - current) * 0.25;
  return Math.min(HEARTBEAT_MAX_BPM, Math.max(HEARTBEAT_MIN_BPM, next));
}

/** A playing shriek. stop() fades it out, then releases it. Safe to call more than once. */
export type ShriekHandle = { readonly stop: () => void };

/** The parts of an audio element the shriek needs, so tests can pass a stand-in. */
export type ShriekMedia = Pick<HTMLMediaElement, 'play' | 'pause'>;

export type SoundEngine = {
  /** Drone on or off: fades in over 2 seconds, out over 1. */
  readonly setDrone: (on: boolean) => void;
  /** Heartbeat on or off (Nightmare lessons only; the caller decides). */
  readonly setHeartbeat: (on: boolean) => void;
  /** Live accuracy for the heartbeat tempo. */
  readonly setAccuracy: (accuracy: number, started: boolean) => void;
  /** Plays the shriek, ducking the drone until it stops. Null if it cannot play. */
  readonly playShriek: (media: ShriekMedia) => ShriekHandle | null;
  /** Window blur: everything stops. */
  readonly suspend: () => void;
  /** Window focus: everything carries on. */
  readonly resume: () => void;
  /** Sound turned off: everything stops for good. */
  readonly close: () => void;
};

export type Timers = {
  readonly setInterval: (fn: () => void, ms: number) => number;
  readonly clearInterval: (id: number) => void;
  readonly setTimeout: (fn: () => void, ms: number) => void;
};

const browserTimers: Timers = {
  setInterval: (fn, ms) => window.setInterval(fn, ms),
  clearInterval: (id) => window.clearInterval(id),
  setTimeout: (fn, ms) => void window.setTimeout(fn, ms),
};

/** How often the heartbeat scheduler wakes, and how far ahead it schedules beats. */
const TICK_MS = 100;
const LOOKAHEAD_S = 0.3;

/**
 * Builds the sound graph on `ctx`. Call it from a user gesture. It never throws: if Web Audio
 * misbehaves, the sounds just stay quiet.
 */
export function createSoundEngine(ctx: AudioContext, timers: Timers = browserTimers): SoundEngine {
  const master = ctx.createGain();
  master.gain.value = MASTER_MAX_GAIN;
  master.connect(ctx.destination);
  // Every sound -> compressor -> hard limiter -> master. `input` is where sounds connect.
  const limiter = ctx.createWaveShaper();
  limiter.curve = limiterCurve();
  limiter.oversample = 'none'; // oversampling filters could overshoot +-1
  limiter.connect(master);
  const input = ctx.createDynamicsCompressor();
  input.threshold.value = COMPRESSOR.threshold;
  input.knee.value = COMPRESSOR.knee;
  input.ratio.value = COMPRESSOR.ratio;
  input.attack.value = COMPRESSOR.attack;
  input.release.value = COMPRESSOR.release;
  input.connect(limiter);

  // Drone: voices and noise into a swell gain, then the drone bus.
  const droneBus = ctx.createGain();
  droneBus.gain.value = 0;
  droneBus.connect(input);
  const swell = ctx.createGain();
  swell.gain.value = 1 - DRONE_SWELL_DEPTH;
  swell.connect(droneBus);
  let droneOn = false;
  let ducked = false;
  let droneStarted = false;

  function startDroneSources(): void {
    if (droneStarted) return;
    droneStarted = true;
    const t = ctx.currentTime;
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = DRONE_TONE_LOWPASS_HZ;
    tone.Q.value = 0.7;
    tone.connect(swell);
    for (const [type, freq, level] of DRONE_VOICES) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g);
      g.connect(tone);
      osc.start(t);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer(ctx, 2);
    noise.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = DRONE_NOISE_LOWPASS_HZ;
    const ng = ctx.createGain();
    ng.gain.value = DRONE_NOISE_LEVEL;
    noise.connect(low);
    low.connect(ng);
    ng.connect(swell);
    noise.start(t);
    // The swell: a very slow sine nudging the drone level up and down.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 1 / DRONE_SWELL_PERIOD_S;
    const depth = ctx.createGain();
    depth.gain.value = DRONE_SWELL_DEPTH;
    lfo.connect(depth);
    depth.connect(swell.gain);
    lfo.start(t);
  }

  function rampDrone(to: number, seconds: number): void {
    const t = ctx.currentTime;
    droneBus.gain.cancelScheduledValues(t);
    droneBus.gain.setValueAtTime(droneBus.gain.value, t);
    droneBus.gain.linearRampToValueAtTime(to, t + seconds);
  }

  // Heartbeat: thumps into a low-pass, then the heartbeat bus.
  const heartBus = ctx.createGain();
  heartBus.gain.value = 0;
  const heartLow = ctx.createBiquadFilter();
  heartLow.type = 'lowpass';
  heartLow.frequency.value = HEART_LOWPASS_HZ;
  heartLow.connect(heartBus);
  heartBus.connect(input);
  let heartTimer: number | null = null;
  let bpm = HEARTBEAT_MIN_BPM;
  let targetBpm = HEARTBEAT_MIN_BPM;
  let nextBeat = 0;

  let knockBuffer: AudioBuffer | null = null;

  function thump(at: number, body: number, level: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(THUMP_ATTACK_HZ, at);
    osc.frequency.exponentialRampToValueAtTime(body, at + 0.03);
    osc.frequency.exponentialRampToValueAtTime(32, at + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
    osc.connect(g);
    g.connect(heartLow);
    osc.start(at);
    osc.stop(at + 0.2);
    // The knock: 25 ms of soft noise through the same low-pass.
    knockBuffer ??= noiseBuffer(ctx, 0.03);
    const knock = ctx.createBufferSource();
    knock.buffer = knockBuffer;
    const kg = ctx.createGain();
    kg.gain.setValueAtTime(level * KNOCK_SHARE, at);
    kg.gain.exponentialRampToValueAtTime(0.001, at + 0.025);
    knock.connect(kg);
    kg.connect(heartLow);
    knock.start(at);
  }

  function scheduleBeats(): void {
    while (nextBeat < ctx.currentTime + LOOKAHEAD_S) {
      thump(nextBeat, LUB_HZ, LUB_LEVEL);
      thump(nextBeat + HEARTBEAT_DUB_DELAY_S, DUB_HZ, DUB_LEVEL);
      bpm = easeBpm(bpm, targetBpm);
      nextBeat += 60 / bpm;
    }
  }

  const safe = (fn: () => void) => {
    try {
      fn();
    } catch {
      // Sound is optional: a Web Audio failure never breaks the app.
    }
  };

  return {
    setDrone: (on) =>
      safe(() => {
        if (on === droneOn) return;
        droneOn = on;
        if (on) startDroneSources();
        rampDrone(on ? (ducked ? DRONE_DUCK_LEVEL : DRONE_LEVEL) : 0, on ? DRONE_FADE_IN_S : DRONE_FADE_OUT_S);
      }),
    setHeartbeat: (on) =>
      safe(() => {
        if (on === (heartTimer !== null)) return;
        const t = ctx.currentTime;
        heartBus.gain.cancelScheduledValues(t);
        heartBus.gain.setValueAtTime(heartBus.gain.value, t);
        if (on) {
          bpm = HEARTBEAT_MIN_BPM;
          targetBpm = HEARTBEAT_MIN_BPM;
          nextBeat = t + 0.1;
          heartBus.gain.linearRampToValueAtTime(HEARTBEAT_LEVEL, t + HEARTBEAT_FADE_IN_S);
          scheduleBeats();
          heartTimer = timers.setInterval(() => safe(scheduleBeats), TICK_MS);
        } else {
          heartBus.gain.linearRampToValueAtTime(0, t + 0.2);
          if (heartTimer !== null) timers.clearInterval(heartTimer);
          heartTimer = null;
        }
      }),
    setAccuracy: (accuracy, started) => {
      targetBpm = heartbeatBpm(accuracy, started);
    },
    playShriek: (media) => {
      try {
        const t0 = ctx.currentTime;
        const source = ctx.createMediaElementSource(media as HTMLMediaElement);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, t0);
        gain.gain.linearRampToValueAtTime(SHRIEK_PEAK, t0 + SHRIEK_FADE_IN_S);
        source.connect(gain);
        gain.connect(input);
        ducked = true;
        if (droneOn) rampDrone(DRONE_DUCK_LEVEL, 0.3);
        let stopped = false;
        const release = () => {
          media.pause();
          source.disconnect();
          ducked = false;
          if (droneOn) rampDrone(DRONE_LEVEL, 1.5);
        };
        // A blocked play() (autoplay policy) just means no shriek.
        void media.play().catch(() => {
          stopped = true;
          release();
        });
        return {
          stop: () => {
            if (stopped) return;
            stopped = true;
            const now = ctx.currentTime;
            gain.gain.cancelScheduledValues(now);
            gain.gain.setValueAtTime(Math.min(gain.gain.value, SHRIEK_PEAK), now);
            gain.gain.linearRampToValueAtTime(0, now + SHRIEK_FADE_OUT_S);
            timers.setTimeout(() => safe(release), SHRIEK_FADE_OUT_S * 1000 + 50);
          },
        };
      } catch {
        return null;
      }
    },
    suspend: () => safe(() => void ctx.suspend().catch(() => {})),
    resume: () => safe(() => void ctx.resume().catch(() => {})),
    close: () =>
      safe(() => {
        if (heartTimer !== null) timers.clearInterval(heartTimer);
        heartTimer = null;
        void ctx.close().catch(() => {});
      }),
  };
}

/** A buffer of white noise from a fixed sequence, so it sounds the same every time. */
function noiseBuffer(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const frames = Math.ceil(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 0x2545f491;
  for (let i = 0; i < frames; i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    data[i] = seed / 0x80000000 - 1;
  }
  return buffer;
}
