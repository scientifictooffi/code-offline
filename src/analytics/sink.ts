import type { StampedEvent } from '../scenario/types';
import type { Session } from './session';

export interface AnalyticsSink {
  open(session: Session): void;
  write(sessionId: string, event: StampedEvent): void;
}

export type StoredSession = Session & { events: StampedEvent[] };

export const SESSION_KEY_PREFIX = 'co.session.';

/** Backend that holds whole session records. Implementations must never throw. */
interface RecordStore {
  read(id: string): StoredSession | undefined;
  write(record: StoredSession): void;
  all(): StoredSession[];
  clear(): void;
}

function isStoredSession(value: unknown): value is StoredSession {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    (v.variant === 'A' || v.variant === 'B') &&
    typeof v.startedAt === 'string' &&
    typeof v.userAgent === 'string' &&
    Array.isArray(v.events)
  );
}

function byStartedAt(a: StoredSession, b: StoredSession): number {
  if (a.startedAt === b.startedAt) return 0;
  return a.startedAt < b.startedAt ? -1 : 1;
}

function createSinkOver(store: RecordStore): AnalyticsSink & {
  list(): StoredSession[];
  clear(): void;
} {
  return {
    open(session) {
      store.write({ ...session, events: [] });
    },
    write(sessionId, event) {
      const record = store.read(sessionId);
      // Unknown session: it was never opened (or its open failed). Drop the event silently.
      if (!record) return;
      record.events.push(event);
      store.write(record);
    },
    list() {
      return store.all().sort(byStartedAt);
    },
    clear() {
      store.clear();
    },
  };
}

function createStorageStore(storage: Storage): RecordStore {
  const keysWithPrefix = (): string[] => {
    const keys: string[] = [];
    try {
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key !== null && key.startsWith(SESSION_KEY_PREFIX)) keys.push(key);
      }
    } catch {
      // Storage unavailable: treat as empty.
    }
    return keys;
  };

  return {
    read(id) {
      try {
        const raw = storage.getItem(SESSION_KEY_PREFIX + id);
        if (raw === null) return undefined;
        const parsed: unknown = JSON.parse(raw);
        return isStoredSession(parsed) ? parsed : undefined;
      } catch {
        return undefined;
      }
    },
    write(record) {
      try {
        storage.setItem(SESSION_KEY_PREFIX + record.id, JSON.stringify(record));
      } catch {
        // Quota exceeded or storage disabled: analytics must not break the film.
      }
    },
    all() {
      const records: StoredSession[] = [];
      for (const key of keysWithPrefix()) {
        try {
          const raw = storage.getItem(key);
          if (raw === null) continue;
          const parsed: unknown = JSON.parse(raw);
          if (isStoredSession(parsed)) records.push(parsed);
        } catch {
          // Corrupt entry: ignore it.
        }
      }
      return records;
    },
    clear() {
      for (const key of keysWithPrefix()) {
        try {
          storage.removeItem(key);
        } catch {
          // Ignore storage failures.
        }
      }
    },
  };
}

function createMemoryStore(): RecordStore {
  const records = new Map<string, StoredSession>();
  return {
    read: (id) => records.get(id),
    write: (record) => {
      records.set(record.id, record);
    },
    all: () => [...records.values()],
    clear: () => records.clear(),
  };
}

/** Persists each session as JSON under `co.session.<id>`, rewritten on every write. */
export function createLocalSink(
  storage: Storage = window.localStorage,
): AnalyticsSink & { list(): StoredSession[]; clear(): void } {
  return createSinkOver(createStorageStore(storage));
}

/** In-memory sink with the same shape as the local one. Intended for tests. */
export function createMemorySink(): AnalyticsSink & { list(): StoredSession[]; clear(): void } {
  return createSinkOver(createMemoryStore());
}
