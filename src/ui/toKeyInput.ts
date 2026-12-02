import type { KeyInput } from '../engine';

/** The KeyboardEvent fields the engine needs. A real KeyboardEvent satisfies this type. */
export type KeyEventFields = Pick<
  KeyboardEvent,
  'key' | 'repeat' | 'isComposing' | 'ctrlKey' | 'metaKey' | 'altKey'
>;

/** Copies a keydown event into the engine's KeyInput, with a timestamp from performance.now(). */
export function toKeyInput(event: KeyEventFields, timestamp: number): KeyInput {
  return {
    type: 'key',
    key: event.key,
    timestamp,
    repeat: event.repeat,
    isComposing: event.isComposing,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    altKey: event.altKey,
  };
}
