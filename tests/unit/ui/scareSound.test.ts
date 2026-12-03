import { describe, expect, it } from 'vitest';
import {
  playSting,
  STING_FADE_IN_S,
  STING_LENGTH_S,
  STING_MAX_GAIN,
  STING_VOICES,
  stingEnvelope,
} from '../../../src/ui/scareSound';

/** A minimal stand-in for an AudioContext that records what the sting schedules. */
function fakeContext() {
  const log: string[] = [];
  const masterGains: number[] = [];
  let gains = 0;
  const param = (onSet?: (v: number) => void) => ({
    value: 0,
    setValueAtTime: (v: number) => onSet?.(v),
    linearRampToValueAtTime: (v: number) => onSet?.(v),
    exponentialRampToValueAtTime: () => {},
  });
  const node = () => ({ connect: () => {} });
  const ctx = {
    currentTime: 0,
    sampleRate: 8000,
    destination: {},
    createGain: () => {
      const isMaster = gains++ === 0;
      return { ...node(), gain: param(isMaster ? (v) => masterGains.push(v) : undefined) };
    },
    createBiquadFilter: () => ({ ...node(), type: '', frequency: param(), Q: param() }),
    createOscillator: () => ({ ...node(), type: '', frequency: param(), start: () => log.push('osc'), stop: () => {} }),
    createBuffer: (_c: number, frames: number) => ({ getChannelData: () => new Float32Array(frames) }),
    createBufferSource: () => ({ ...node(), buffer: null, start: () => log.push('noise'), stop: () => {} }),
  };
  return { ctx: ctx as unknown as BaseAudioContext, log, masterGains };
}

describe('stingEnvelope', () => {
  it('starts silent, fades in, never passes the 0.25 cap, and dies away', () => {
    const env = stingEnvelope();
    expect(STING_MAX_GAIN).toBe(0.25);
    expect(env[0]).toEqual([0, 0]);
    expect(env[1]).toEqual([STING_FADE_IN_S, STING_MAX_GAIN]);
    expect(STING_FADE_IN_S).toBeGreaterThan(0);
    for (const [, g] of env) expect(g).toBeLessThanOrEqual(STING_MAX_GAIN);
    expect(env.at(-1)![0]).toBe(STING_LENGTH_S);
    expect(env.at(-1)![1]).toBeLessThan(0.001);
  });

  it('has voice levels that add up to at most 1, so the mix stays under the cap', () => {
    const total = STING_VOICES.reduce((sum, v) => sum + v.level, 0);
    expect(total).toBeLessThanOrEqual(1 + 1e-9);
  });
});

describe('playSting', () => {
  it('plays nothing before a user gesture', () => {
    const { ctx, log } = fakeContext();
    expect(playSting(ctx, false)).toBe(false);
    expect(log).toEqual([]);
  });

  it('schedules every voice and only master gains within the cap after a gesture', () => {
    const { ctx, log, masterGains } = fakeContext();
    expect(playSting(ctx, true)).toBe(true);
    expect(log.filter((l) => l === 'noise')).toHaveLength(1);
    expect(log.filter((l) => l === 'osc').length).toBeGreaterThanOrEqual(4);
    expect(masterGains[0]).toBe(0);
    for (const g of masterGains) expect(g).toBeLessThanOrEqual(STING_MAX_GAIN);
  });

  it('returns false instead of throwing when the context fails', () => {
    const broken = { currentTime: 0, createGain: () => { throw new Error('no audio'); } } as unknown as BaseAudioContext;
    expect(playSting(broken, true)).toBe(false);
  });
});
