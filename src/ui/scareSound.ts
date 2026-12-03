/**
 * The scare sting, synthesized with the Web Audio API: no audio file, no network. A low,
 * dissonant cluster that sinks, a wavering shriek that falls, and a breath of noise.
 * scare-safety.md: off by default, gain at most 0.25 with a fade-in, only after a user gesture.
 */

/** The master gain never goes above this. */
export const STING_MAX_GAIN = 0.25;
/** Fade-in time, so the sting never starts at full volume. */
export const STING_FADE_IN_S = 0.08;
/** Total length of the sting. */
export const STING_LENGTH_S = 1.3;

/** One voice of the sting. The voice levels add up to 1, so the output never passes STING_MAX_GAIN. */
export type StingVoice =
  | { readonly kind: 'tone'; readonly wave: OscillatorType; readonly from: number; readonly to: number; readonly level: number; readonly wobble: number }
  | { readonly kind: 'noise'; readonly centre: number; readonly level: number };

export const STING_VOICES: readonly StingVoice[] = [
  // A minor-second cluster around 98 Hz that sinks by a fifth.
  { kind: 'tone', wave: 'sawtooth', from: 92.5, to: 61.7, level: 0.18, wobble: 0 },
  { kind: 'tone', wave: 'sawtooth', from: 98, to: 65.4, level: 0.18, wobble: 0 },
  { kind: 'tone', wave: 'sawtooth', from: 103.8, to: 69.3, level: 0.18, wobble: 0 },
  // The shriek: falls an octave with a fast waver.
  { kind: 'tone', wave: 'triangle', from: 1480, to: 740, level: 0.2, wobble: 60 },
  // A breath of band-passed noise.
  { kind: 'noise', centre: 900, level: 0.26 },
];

/** The master gain's shape: [seconds from start, gain]. Starts silent, ramps up, then dies away. */
export function stingEnvelope(): readonly (readonly [number, number])[] {
  return [
    [0, 0],
    [STING_FADE_IN_S, STING_MAX_GAIN],
    [0.45, STING_MAX_GAIN * 0.6],
    [STING_LENGTH_S, 0.0001],
  ];
}

/**
 * Plays the sting once on the given context and returns true, or returns false without a
 * sound when the browser has not seen a user gesture yet. Never throws.
 */
export function playSting(ctx: BaseAudioContext, hasUserGesture: boolean): boolean {
  if (!hasUserGesture) return false;
  try {
    const t0 = ctx.currentTime;
    const master = ctx.createGain();
    const [first, ...rest] = stingEnvelope();
    master.gain.setValueAtTime(first![1], t0 + first![0]);
    for (const [at, value] of rest) master.gain.linearRampToValueAtTime(value, t0 + at);
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 2400;
    lowpass.connect(master);
    master.connect(ctx.destination);
    const end = t0 + STING_LENGTH_S;
    for (const voice of STING_VOICES) {
      const level = ctx.createGain();
      level.gain.value = voice.level;
      level.connect(lowpass);
      if (voice.kind === 'tone') {
        const osc = ctx.createOscillator();
        osc.type = voice.wave;
        osc.frequency.setValueAtTime(voice.from, t0);
        osc.frequency.exponentialRampToValueAtTime(voice.to, end);
        if (voice.wobble > 0) {
          const lfo = ctx.createOscillator();
          const depth = ctx.createGain();
          lfo.frequency.value = 14;
          depth.gain.value = voice.wobble;
          lfo.connect(depth);
          depth.connect(osc.frequency);
          lfo.start(t0);
          lfo.stop(end);
        }
        osc.connect(level);
        osc.start(t0);
        osc.stop(end);
      } else {
        const frames = Math.ceil(ctx.sampleRate * STING_LENGTH_S);
        const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        // A fixed pseudo-random sequence, so the sting sounds the same every time.
        let seed = 0x2545f491;
        for (let i = 0; i < frames; i++) {
          seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
          data[i] = seed / 0x80000000 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const band = ctx.createBiquadFilter();
        band.type = 'bandpass';
        band.frequency.value = voice.centre;
        band.Q.value = 0.8;
        noise.connect(band);
        band.connect(level);
        noise.start(t0);
        noise.stop(end);
      }
    }
    return true;
  } catch {
    return false;
  }
}
