import { keysWithPrefix, readJson, removeKey, writeJson } from './kv';
import type { SessionEvent } from './events';
import type { Session } from '@/session/types';

export const JOURNAL_PREFIX = 'bot.log.';

export interface JournalEntry {
  session: Session;
  events: SessionEvent[];
}

/** Локальный журнал всех сеансов браузера (основных и тестовых): для /data и отладки. Не очищается из интерфейса. */
export interface Journal {
  open(session: Session): void;
  updateSession(session: Session): void;
  append(sessionId: string, event: SessionEvent): void;
  list(): JournalEntry[];
  remove(sessionId: string): void;
}

export function createJournal(storage: Storage): Journal {
  const key = (id: string) => `${JOURNAL_PREFIX}${id}`;
  return {
    open(session) {
      const existing = readJson<JournalEntry | null>(storage, key(session.sessionId), null);
      writeJson(storage, key(session.sessionId), { session, events: existing?.events ?? [] });
    },
    updateSession(session) {
      const entry = readJson<JournalEntry | null>(storage, key(session.sessionId), null);
      writeJson(storage, key(session.sessionId), { session, events: entry?.events ?? [] });
    },
    append(sessionId, event) {
      const entry = readJson<JournalEntry | null>(storage, key(sessionId), null);
      if (!entry) return;
      entry.events.push(event);
      writeJson(storage, key(sessionId), entry);
    },
    list() {
      return keysWithPrefix(storage, JOURNAL_PREFIX)
        .map((k) => readJson<JournalEntry | null>(storage, k, null))
        .filter((e): e is JournalEntry => e !== null && typeof e.session?.sessionId === 'string')
        .sort((a, b) => a.session.createdAt.localeCompare(b.session.createdAt));
    },
    remove(sessionId) {
      removeKey(storage, key(sessionId));
    },
  };
}
