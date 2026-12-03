/**
 * The app's sound, all through one Web Audio graph with one master gain capped at 0.25
 * (scare-safety.md). On by default, and only created after a user gesture.
 *
 * - Ambient drone (both modes): three low, slightly detuned oscillators plus low-passed noise,
 *   with a slow swell every 8 seconds. Fades in over 2 seconds. Ducks while the shriek plays.
 * - Heartbeat (Nightmare mode, during a lesson): a "lub-dub" of two low thumps, from 60 bpm
 *   towards 120 bpm as live accuracy falls, easing tempo beat by beat.
 * - Whisper and creak (Nightmare mode, during a lesson): one on each new error, alternating.
 * - Shriek (Nightmare scares): the bundled "Horror Scream" recording (Freesound, CC0, see CREDITS.md).
 * - Breath (peek-ins) and slam (mid-lesson pop-ups): bundled CC0 recordings from Freesound.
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
export const DRONE_DUCK_LEVEL = 0.01;
export const DRONE_FADE_IN_S = 2;
export const DRONE_FADE_OUT_S = 1;
/** One slow swell (up and back down) takes this long. */
export const DRONE_SWELL_PERIOD_S = 8;
/** The swell moves the drone between 1 - 2 * depth and 1 of its level. */
export const DRONE_SWELL_DEPTH = 0.15;

/** Heartbeat bus level, as a share of the master. */
/** 0.5 raised by 15%, then by another 20%. */
export const HEARTBEAT_LEVEL = 0.69;
/**
 * While the heartbeat plays, the drone sits lower, so drone plus heartbeat stays at or under 1
 * (0.3 + 0.69 = 0.99). The heart is what you hear in a Nightmare lesson.
 */
export const DRONE_HEART_LEVEL = 0.3;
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
/** The slam plays with the shriek in a mid-lesson pop-up, boosted the same way; the hard limiter caps the sum. */
export const SLAM_LEVEL = 0.8;
export const SLAM_PEAK = SLAM_LEVEL * SHRIEK_BOOST;
/**
 * The breath (peek-ins) plays at the error sounds' level in their slot, so the lesson mix
 * (ducked drone, heartbeat, one error sound or breath) stays at or under 1.
 */
export const BREATH_S = 2.4;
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
 * Error sounds (Nightmare lessons): a whisper or a creak on each new error, alternating. Each
 * plays at this share of the master, and the drone ducks to DRONE_DUCK_LEVEL while it plays, so
 * the lesson mix with the heartbeat stays at or under 1.
 */
export const ERROR_SOUND_LEVEL = 0.3;
export const ERROR_SOUND_FADE_IN_S = 0.12;
/** A new error cuts the previous error sound off over this long. */
export const ERROR_SOUND_CUT_S = 0.06;
export const WHISPER_S = 0.9;
export const CREAK_S = 1.1;
/** The whisper's two breathy formant bands, each swept from its first to its second frequency. */
export const WHISPER_BANDS: readonly (readonly [number, number])[] = [
  [700, 1300],
  [2600, 1900],
];
/** The whisper's syllable flutter, in Hz. */
export const WHISPER_FLUTTER_HZ = 6;
/** The creak's stick-slip pulse rate: it starts, slows, then catches again (Hz at 0, 0.5, 1 of its length). */
export const CREAK_PULSE_HZ: readonly [number, number, number] = [34, 14, 26];
/** The creak's wood resonance, swept across its length. */
export const CREAK_RESONANCE_HZ: readonly [number, number] = [620, 880];

export type ErrorSound = 'whisper' | 'creak';

/** The error sound for the nth new error of a case (0 first): whisper, creak, whisper, ... */
export function errorSoundFor(index: number): ErrorSound {
  return Number.isFinite(index) && Math.abs(Math.floor(index)) % 2 === 1 ? 'creak' : 'whisper';
}

/**
 * The loudest the busy mixes can get, as a share of the master, before the shriek's boost. All
 * stay at or under 1; the boost on top is the hard limiter's job.
 */
export function peakMixes(): { readonly lesson: number; readonly error: number; readonly scare: number } {
  return {
    lesson: DRONE_HEART_LEVEL + HEARTBEAT_LEVEL,
    error: DRONE_DUCK_LEVEL + HEARTBEAT_LEVEL + ERROR_SOUND_LEVEL,
    scare: DRONE_DUCK_LEVEL + SHRIEK_LEVEL,
  };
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
  /** Plays the slam (mid-lesson pop-ups, with the shriek), ducking the drone until it stops. */
  readonly playSlam: (media: ShriekMedia) => ShriekHandle | null;
  /** The breath for a peek-in. It takes the whisper and creak's slot: it cuts the last one off. */
  readonly playBreath: (media: ShriekMedia) => void;
  /** A whisper or a creak for a new error (Nightmare lessons only; the caller decides). Cuts off the last one. */
  readonly playErrorSound: (kind: ErrorSound) => void;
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
  /** Loud clips (shriek, slam) playing: the drone stays ducked while any plays... */
  let loud = 0;
  /** ...or for an error sound. */
  let errorDucked = false;
  const droneLevel = () =>
    loud > 0 || errorDucked ? DRONE_DUCK_LEVEL : heartTimer !== null ? DRONE_HEART_LEVEL : DRONE_LEVEL;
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

  // Error sounds: each has its own envelope gain at ERROR_SOUND_LEVEL, straight into the
  // compressor. Every source before the envelope stays within -1..1, so the envelope sets the
  // loudest it can be.
  let errorVoice: { readonly out: GainNode; readonly stopAt: (at: number) => void } | null = null;
  let errorSerial = 0;
  let whisperBuffer: AudioBuffer | null = null;

  function envelope(t: number, length: number): GainNode {
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(ERROR_SOUND_LEVEL, t + ERROR_SOUND_FADE_IN_S);
    out.gain.setValueAtTime(ERROR_SOUND_LEVEL, t + length * 0.55);
    out.gain.linearRampToValueAtTime(0, t + length);
    out.connect(input);
    return out;
  }

  /** Breathy noise through two sweeping formant bands, with a syllable flutter. */
  function whisper(t: number, out: GainNode): (at: number) => void {
    const flutter = ctx.createGain();
    flutter.gain.value = 0.7;
    flutter.connect(out);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = WHISPER_FLUTTER_HZ;
    const depth = ctx.createGain();
    depth.gain.value = 0.3; // flutter swings 0.4..1
    lfo.connect(depth);
    depth.connect(flutter.gain);
    whisperBuffer ??= noiseBuffer(ctx, WHISPER_S);
    const noise = ctx.createBufferSource();
    noise.buffer = whisperBuffer;
    const air = ctx.createBiquadFilter();
    air.type = 'highpass';
    air.frequency.value = 400;
    noise.connect(air);
    for (const [from, to] of WHISPER_BANDS) {
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.Q.value = 6;
      band.frequency.setValueAtTime(from, t);
      band.frequency.exponentialRampToValueAtTime(to, t + WHISPER_S);
      const share = ctx.createGain();
      share.gain.value = 1 / WHISPER_BANDS.length;
      air.connect(band);
      band.connect(share);
      share.connect(flutter);
    }
    noise.start(t);
    lfo.start(t);
    const stopAt = (at: number) => {
      noise.stop(at);
      lfo.stop(at);
    };
    stopAt(t + WHISPER_S + 0.05);
    return stopAt;
  }

  /** A slow stick-slip pulse train through a sweeping wood resonance. */
  function creak(t: number, out: GainNode): (at: number) => void {
    const pulse = ctx.createOscillator();
    pulse.type = 'sawtooth';
    const [start, slow, catchUp] = CREAK_PULSE_HZ;
    pulse.frequency.setValueAtTime(start, t);
    pulse.frequency.linearRampToValueAtTime(slow, t + CREAK_S / 2);
    pulse.frequency.linearRampToValueAtTime(catchUp, t + CREAK_S);
    const [from, to] = CREAK_RESONANCE_HZ;
    for (const [mult, share, q] of [
      [1, 0.6, 14],
      [2.1, 0.4, 10],
    ] as const) {
      const body = ctx.createBiquadFilter();
      body.type = 'bandpass';
      body.Q.value = q;
      body.frequency.setValueAtTime(from * mult, t);
      body.frequency.linearRampToValueAtTime(to * mult, t + CREAK_S);
      const g = ctx.createGain();
      g.gain.value = share;
      pulse.connect(body);
      body.connect(g);
      g.connect(out);
    }
    pulse.start(t);
    const stopAt = (at: number) => pulse.stop(at);
    stopAt(t + CREAK_S + 0.05);
    return stopAt;
  }

  /** Fades the playing error sound out fast. Its fade and the next one's fade-in never add past the level. */
  function cutErrorSound(): void {
    if (errorVoice === null) return;
    const t = ctx.currentTime;
    const g = errorVoice.out.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(Math.min(g.value, ERROR_SOUND_LEVEL), t);
    g.linearRampToValueAtTime(0, t + ERROR_SOUND_CUT_S);
    errorVoice.stopAt(t + ERROR_SOUND_CUT_S + 0.02);
    errorVoice = null;
  }

  const safe = (fn: () => void) => {
    try {
      fn();
    } catch {
      // Sound is optional: a Web Audio failure never breaks the app.
    }
  };

  /**
   * The error-sound slot (whispers, creaks, breaths): one sound at a time, at most
   * ERROR_SOUND_LEVEL, ducking the drone while it plays, so drone + heartbeat + this sound stays
   * at or under 1. A newer sound cuts the last one off and owns the duck.
   */
  function holdErrorSlot(out: GainNode, stopAt: (at: number) => void, length: number): void {
    errorVoice = { out, stopAt };
    const serial = ++errorSerial;
    errorDucked = true;
    if (droneOn) rampDrone(DRONE_DUCK_LEVEL, 0.1);
    timers.setTimeout(
      () =>
        safe(() => {
          if (serial !== errorSerial) return; // a newer error sound owns the duck
          errorVoice = null;
          errorDucked = false;
          if (droneOn) rampDrone(droneLevel(), 1);
        }),
      length * 1000 + 50,
    );
  }

  /** A breath from a media element, in the error-sound slot, faded over BREATH_S. */
  function playBreath(media: ShriekMedia): void {
    cutErrorSound();
    const t = ctx.currentTime;
    const source = ctx.createMediaElementSource(media as HTMLMediaElement);
    const out = envelope(t, BREATH_S);
    source.connect(out);
    const stopAt = (at: number) =>
      timers.setTimeout(
        () =>
          safe(() => {
            media.pause();
            source.disconnect();
          }),
        Math.max(0, (at - ctx.currentTime) * 1000) + 30,
      );
    holdErrorSlot(out, stopAt, BREATH_S);
    stopAt(t + BREATH_S + 0.05);
    // A blocked play() just means no breath.
    void media.play().catch(() => {});
  }

  /**
   * A loud clip (the shriek or the slam): faded in to `peak` (boosted past full scale; the hard
   * limiter keeps the output under the cap), ducking the drone until every loud clip has stopped.
   */
  function playLoud(media: ShriekMedia, peak: number): ShriekHandle | null {
    try {
      const t0 = ctx.currentTime;
      const source = ctx.createMediaElementSource(media as HTMLMediaElement);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + SHRIEK_FADE_IN_S);
      source.connect(gain);
      gain.connect(input);
      loud++;
      if (droneOn) rampDrone(DRONE_DUCK_LEVEL, 0.3);
      let stopped = false;
      let released = false;
      const release = () => {
        if (released) return;
        released = true;
        media.pause();
        source.disconnect();
        loud = Math.max(0, loud - 1);
        if (droneOn) rampDrone(droneLevel(), 1.5);
      };
      // A blocked play() (autoplay policy) just means no sound.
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
          gain.gain.setValueAtTime(Math.min(gain.gain.value, peak), now);
          gain.gain.linearRampToValueAtTime(0, now + SHRIEK_FADE_OUT_S);
          timers.setTimeout(() => safe(release), SHRIEK_FADE_OUT_S * 1000 + 50);
        },
      };
    } catch {
      return null;
    }
  }
  return {
    setDrone: (on) =>
      safe(() => {
        if (on === droneOn) return;
        droneOn = on;
        if (on) startDroneSources();
        rampDrone(on ? droneLevel() : 0, on ? DRONE_FADE_IN_S : DRONE_FADE_OUT_S);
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
          if (droneOn) rampDrone(droneLevel(), 1);
        } else {
          heartBus.gain.linearRampToValueAtTime(0, t + 0.2);
          if (heartTimer !== null) timers.clearInterval(heartTimer);
          heartTimer = null;
          if (droneOn) rampDrone(droneLevel(), 1);
        }
      }),
    setAccuracy: (accuracy, started) => {
      targetBpm = heartbeatBpm(accuracy, started);
    },
    playShriek: (media) => playLoud(media, SHRIEK_PEAK),
    playSlam: (media) => playLoud(media, SLAM_PEAK),
    playBreath: (media) => safe(() => playBreath(media)),
    playErrorSound: (kind) =>
      safe(() => {
        cutErrorSound();
        const t = ctx.currentTime;
        const length = kind === 'whisper' ? WHISPER_S : CREAK_S;
        const out = envelope(t, length);
        const stopAt = kind === 'whisper' ? whisper(t, out) : creak(t, out);
        holdErrorSlot(out, stopAt, length);
      }),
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
