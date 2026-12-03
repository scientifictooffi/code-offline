import { describe, expect, it } from 'vitest';
import { createSession, SESSION_ID_ALPHABET } from './session';

describe('createSession', () => {
  it('produces an 8-character id from the unambiguous alphabet', () => {
    const session = createSession('A');
    expect(session.id).toHaveLength(8);
    for (const ch of session.id) {
      expect(SESSION_ID_ALPHABET).toContain(ch);
    }
  });

  it('excludes look-alike characters from the alphabet', () => {
    for (const ch of 'ilo01') {
      expect(SESSION_ID_ALPHABET).not.toContain(ch);
    }
  });

  it('is deterministic for an injected random source', () => {
    const deps = { random: () => 0, now: () => new Date('2026-01-02T03:04:05.000Z') };
    const a = createSession('B', deps);
    const b = createSession('B', deps);
    expect(a.id).toBe('aaaaaaaa');
    expect(b).toEqual(a);
  });

  it('maps random values to the expected alphabet positions', () => {
    // Index 0 is 'a', index 1 is 'b', ... the last index is '9'.
    const last = SESSION_ID_ALPHABET.length - 1;
    const values = [0, 1 / SESSION_ID_ALPHABET.length, last / SESSION_ID_ALPHABET.length];
    let i = 0;
    const session = createSession('A', {
      random: () => values[i++ % values.length],
    });
    expect(session.id).toBe(
      ['a', 'b', '9', 'a', 'b', '9', 'a', 'b'].join(''),
    );
  });

  it('clamps out-of-range random values into the alphabet', () => {
    expect(createSession('A', { random: () => 1 }).id).toBe('9'.repeat(8));
    expect(createSession('A', { random: () => -1 }).id).toBe('a'.repeat(8));
  });

  it('stamps startedAt as an ISO string from the injected clock and keeps the variant', () => {
    const session = createSession('A', {
      random: () => 0.5,
      now: () => new Date('2026-05-06T07:08:09.010Z'),
    });
    expect(session.startedAt).toBe('2026-05-06T07:08:09.010Z');
    expect(session.variant).toBe('A');
    expect(typeof session.userAgent).toBe('string');
  });
});
