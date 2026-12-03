import type { Variant } from '../scenario/types';

export interface Session {
  id: string;
  variant: Variant;
  /** ISO 8601 timestamp. */
  startedAt: string;
  userAgent: string;
}

export interface SessionDeps {
  random?: () => number;
  now?: () => Date;
}

/** Lowercase letters and digits with look-alikes removed: no i, l, o and no 0, 1. */
export const SESSION_ID_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
export const SESSION_ID_LENGTH = 8;

function makeId(random: () => number): string {
  let id = '';
  for (let i = 0; i < SESSION_ID_LENGTH; i++) {
    const r = random();
    // Clamp so that an out-of-range injected value can never index past the alphabet.
    const index = Math.min(
      SESSION_ID_ALPHABET.length - 1,
      Math.max(0, Math.floor(r * SESSION_ID_ALPHABET.length)),
    );
    id += SESSION_ID_ALPHABET[index];
  }
  return id;
}

function currentUserAgent(): string {
  return typeof navigator !== 'undefined' ? navigator.userAgent : '';
}

export function createSession(variant: Variant, deps: SessionDeps = {}): Session {
  const random = deps.random ?? Math.random;
  const now = deps.now ?? (() => new Date());
  return {
    id: makeId(random),
    variant,
    startedAt: now().toISOString(),
    userAgent: currentUserAgent(),
  };
}
