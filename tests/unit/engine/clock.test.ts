import { describe, expect, it } from 'vitest';
import { UNSTARTED, activeAt, lastReading, mark, pause, resume, start, stop } from '../../../src/engine/clock';

describe('clock', () => {
  it('reads 0 while unstarted, at any timestamp', () => {
    expect(activeAt(UNSTARTED, 0)).toBe(0);
    expect(activeAt(UNSTARTED, 1_000_000)).toBe(0);
  });

  it('accumulates time while running', () => {
    const c = start(UNSTARTED, 1000);
    expect(activeAt(c, 1000)).toBe(0);
    expect(activeAt(c, 1250)).toBe(250);
    expect(activeAt(c, 61_000)).toBe(60_000);
  });

  it('freezes time while paused', () => {
    const c = pause(start(UNSTARTED, 1000), 1400);
    expect(c).toEqual({ status: 'paused', accumulatedMs: 400 });
    expect(activeAt(c, 1400)).toBe(400);
    expect(activeAt(c, 99_999)).toBe(400);
  });

  it('continues from the accumulated time on resume, excluding the paused stretch', () => {
    const c = resume(pause(start(UNSTARTED, 1000), 1400), 5000);
    expect(activeAt(c, 5000)).toBe(400);
    expect(activeAt(c, 5100)).toBe(500);
  });

  it('freezes time once stopped', () => {
    const c = stop(start(UNSTARTED, 0), 750);
    expect(c).toEqual({ status: 'stopped', accumulatedMs: 750 });
    expect(activeAt(c, 10_000)).toBe(750);
    expect(stop(c, 20_000)).toBe(c);
  });

  it('stops a paused clock at its accumulated time and an unstarted clock at 0', () => {
    expect(stop(pause(start(UNSTARTED, 0), 300), 9000)).toEqual({ status: 'stopped', accumulatedMs: 300 });
    expect(stop(UNSTARTED, 500)).toEqual({ status: 'stopped', accumulatedMs: 0 });
  });

  it('never lowers active time for an earlier timestamp after a mark', () => {
    const c = mark(start(UNSTARTED, 0), 200);
    expect(activeAt(c, 150)).toBe(200);
    expect(activeAt(c, -500)).toBe(200);
    expect(activeAt(c, 300)).toBe(300);
  });

  it('never reads below the accumulated time for a timestamp before the running stretch began', () => {
    const c = resume(pause(start(UNSTARTED, 0), 400), 1000);
    expect(activeAt(c, 900)).toBe(400);
  });

  it('pauses at the high-water time when the pause timestamp is earlier', () => {
    const c = pause(mark(start(UNSTARTED, 0), 200), 100);
    expect(c).toEqual({ status: 'paused', accumulatedMs: 200 });
  });

  it('returns the same clock for transitions that do not apply', () => {
    const running = start(UNSTARTED, 0);
    const paused = pause(running, 10);
    expect(start(running, 50)).toBe(running);
    expect(resume(running, 50)).toBe(running);
    expect(pause(paused, 50)).toBe(paused);
    expect(pause(UNSTARTED, 50)).toBe(UNSTARTED);
    expect(resume(UNSTARTED, 50)).toBe(UNSTARTED);
    expect(mark(paused, 50)).toBe(paused);
    expect(mark(UNSTARTED, 50)).toBe(UNSTARTED);
  });
});

describe('lastReading', () => {
  it('is 0 while unstarted', () => {
    expect(lastReading(UNSTARTED)).toBe(0);
  });

  it('is 0 right after start', () => {
    expect(lastReading(start(UNSTARTED, 1000))).toBe(0);
  });

  it('is the last marked reading while running, not the time since', () => {
    const c = mark(start(UNSTARTED, 0), 800);
    expect(lastReading(c)).toBe(800);
  });

  it('is the accumulated time after resume, before any new mark', () => {
    const c = resume(pause(start(UNSTARTED, 0), 300), 9000);
    expect(lastReading(c)).toBe(300);
  });

  it('is the accumulated time while paused or stopped', () => {
    expect(lastReading(pause(start(UNSTARTED, 0), 450))).toBe(450);
    expect(lastReading(stop(start(UNSTARTED, 0), 700))).toBe(700);
  });
});
