// Public API of the typing engine. Pure TypeScript: no React, no DOM, no clock reads.
export { createSession, applyEvent } from './session';
export { getResult } from './result';
export { getSnapshot } from './snapshot';

export type {
  KeyInput,
  FocusInput,
  EngineEvent,
  Clock,
  Session,
  TargetError,
  CreateResult,
  KeyStat,
  Result,
  Snapshot,
} from './types';
