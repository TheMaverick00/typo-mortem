import type { Clock } from './types';

// Pure clock transitions. All times are milliseconds taken from event timestamps.
// A transition that does not apply returns the same clock unchanged.

export const UNSTARTED: Clock = { status: 'unstarted' };

/** Starts an unstarted clock at timestamp `t`. */
export function start(clock: Clock, t: number): Clock {
  if (clock.status !== 'unstarted') return clock;
  return { status: 'running', accumulatedMs: 0, runningSince: t, highWaterMs: 0 };
}

/**
 * Active time at timestamp `t`. It is 0 before the start and frozen while paused or stopped.
 * While running it never drops below the highest value recorded by `mark`, so an earlier
 * timestamp cannot lower it.
 */
export function activeAt(clock: Clock, t: number): number {
  switch (clock.status) {
    case 'unstarted':
      return 0;
    case 'paused':
    case 'stopped':
      return clock.accumulatedMs;
    case 'running':
      return Math.max(clock.highWaterMs, clock.accumulatedMs + Math.max(0, t - clock.runningSince));
  }
}

/**
 * The active time as of the last processed event, without reading any new timestamp:
 * 0 while unstarted, the high-water mark while running, the accumulated time otherwise.
 */
export function lastReading(clock: Clock): number {
  switch (clock.status) {
    case 'unstarted':
      return 0;
    case 'running':
      return clock.highWaterMs;
    case 'paused':
    case 'stopped':
      return clock.accumulatedMs;
  }
}

/** Records the active time at `t` as the new minimum for a running clock. */
export function mark(clock: Clock, t: number): Clock {
  if (clock.status !== 'running') return clock;
  return { ...clock, highWaterMs: activeAt(clock, t) };
}

/** Pauses a running clock at `t`. */
export function pause(clock: Clock, t: number): Clock {
  if (clock.status !== 'running') return clock;
  return { status: 'paused', accumulatedMs: activeAt(clock, t) };
}

/** Resumes a paused clock at `t`, continuing from its accumulated time. */
export function resume(clock: Clock, t: number): Clock {
  if (clock.status !== 'paused') return clock;
  return { status: 'running', accumulatedMs: clock.accumulatedMs, runningSince: t, highWaterMs: clock.accumulatedMs };
}

/** Stops the clock at `t`. A stopped clock never changes again. */
export function stop(clock: Clock, t: number): Clock {
  switch (clock.status) {
    case 'stopped':
      return clock;
    case 'unstarted':
      return { status: 'stopped', accumulatedMs: 0 };
    case 'running':
    case 'paused':
      return { status: 'stopped', accumulatedMs: activeAt(clock, t) };
  }
}
