import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StampedEvent } from '../scenario/types';
import { createLocalSink, createMemorySink, SESSION_KEY_PREFIX } from './sink';
import type { Session } from './session';

const session: Session = {
  id: 'abcd2345',
  variant: 'A',
  startedAt: '2026-01-01T10:00:00.000Z',
  userAgent: 'test-agent',
};

const first: StampedEvent = { type: 'film_started', variant: 'A', at: 0 };
const second: StampedEvent = { type: 'node_entered', nodeId: 'N01', at: 120 };

/** In-memory Storage double that can be told to throw on writes. */
function fakeStorage(options: { throwOnSet?: boolean } = {}) {
  const data = new Map<string, string>();
  const storage = {
    get length() {
      return data.size;
    },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (options.throwOnSet) throw new DOMException('quota', 'QuotaExceededError');
      data.set(k, v);
    },
    removeItem: (k: string) => {
      data.delete(k);
    },
    clear: () => data.clear(),
  } as unknown as Storage;
  return { storage, data };
}

describe('createLocalSink', () => {
  let storage: Storage;
  let data: Map<string, string>;

  beforeEach(() => {
    ({ storage, data } = fakeStorage());
  });

  it('round-trips a session and its events through storage', () => {
    const sink = createLocalSink(storage);
    sink.open(session);
    sink.write(session.id, first);
    sink.write(session.id, second);

    expect(data.has(`${SESSION_KEY_PREFIX}${session.id}`)).toBe(true);

    // A new sink over the same storage sees the persisted data.
    const reloaded = createLocalSink(storage).list();
    expect(reloaded).toEqual([{ ...session, events: [first, second] }]);
  });

  it('rewrites the stored record on every write', () => {
    const sink = createLocalSink(storage);
    const spy = vi.spyOn(storage, 'setItem');
    sink.open(session);
    sink.write(session.id, first);
    expect(spy).toHaveBeenCalledTimes(2);
    const stored = JSON.parse(data.get(`${SESSION_KEY_PREFIX}${session.id}`)!);
    expect(stored.events).toEqual([first]);
  });

  it('does not throw when storage throws on setItem', () => {
    const failing = fakeStorage({ throwOnSet: true });
    const sink = createLocalSink(failing.storage);
    expect(() => {
      sink.open(session);
      sink.write(session.id, first);
    }).not.toThrow();
    expect(sink.list()).toEqual([]);
  });

  it('ignores corrupt and foreign keys when listing', () => {
    data.set(`${SESSION_KEY_PREFIX}broken`, '{not json');
    data.set(`${SESSION_KEY_PREFIX}shape`, JSON.stringify({ id: 'x' }));
    data.set('unrelated', JSON.stringify({ ...session, events: [] }));
    const sink = createLocalSink(storage);
    sink.open(session);
    expect(sink.list().map((s) => s.id)).toEqual([session.id]);
  });

  it('lists sessions sorted by startedAt', () => {
    const sink = createLocalSink(storage);
    const later = { ...session, id: 'zzzz2345', startedAt: '2026-02-01T00:00:00.000Z' };
    const earlier = { ...session, id: 'yyyy2345', startedAt: '2025-12-31T00:00:00.000Z' };
    sink.open(later);
    sink.open(earlier);
    expect(sink.list().map((s) => s.id)).toEqual([earlier.id, later.id]);
  });

  it('clear removes only session keys', () => {
    data.set('unrelated', 'keep me');
    const sink = createLocalSink(storage);
    sink.open(session);
    sink.clear();
    expect(sink.list()).toEqual([]);
    expect(data.get('unrelated')).toBe('keep me');
  });

  it('drops writes for sessions that were never opened', () => {
    const sink = createLocalSink(storage);
    sink.write('nope0000', first);
    expect(sink.list()).toEqual([]);
  });
});

describe('createMemorySink', () => {
  it('stores and lists sessions with their events', () => {
    const sink = createMemorySink();
    sink.open(session);
    sink.write(session.id, first);
    sink.write(session.id, second);
    expect(sink.list()).toEqual([{ ...session, events: [first, second] }]);
  });

  it('clear empties the sink', () => {
    const sink = createMemorySink();
    sink.open(session);
    sink.clear();
    expect(sink.list()).toEqual([]);
  });
});
