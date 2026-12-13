import { createStore, type StoreApi } from 'zustand/vanilla';
import { readJson, removeKey, writeJson } from '@/data/kv';
import { isCell } from './cells';
import { emptyData, STEPS, type Session, type SessionCore } from './types';

export type NewSessionInit = Pick<
  SessionCore,
  'sessionId' | 'src' | 'cell' | 'group' | 'formOrder' | 'assignedBy' | 'isTest' | 'isMobile'
>;

export interface SessionState {
  session: Session | null;
  create(init: NewSessionInit, now?: Date): Session;
  update(patch: Partial<Session>): void;
  clear(): void;
}

export type SessionStore = StoreApi<SessionState>;

function isStoredSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.sessionId === 'string' &&
    isCell(v.cell) &&
    typeof v.step === 'string' &&
    (STEPS as readonly string[]).includes(v.step) &&
    typeof v.finished === 'boolean'
  );
}

/** Хранилище сессии. Состояние читается из localStorage при создании и пишется при каждом изменении. */
export function createSessionStore(storage: Storage, ns: string): SessionStore {
  const key = `${ns}:session`;
  const stored = readJson<unknown>(storage, key, null);
  return createStore<SessionState>((set, get) => ({
    session: isStoredSession(stored) ? { ...emptyData(), ...stored, nickname: stored.nickname ?? null } : null,
    create(init, now = new Date()) {
      const session: Session = {
        ...emptyData(),
        ...init,
        createdAt: now.toISOString(),
        step: STEPS[0],
        finished: false,
        nickname: null,
      };
      writeJson(storage, key, session);
      set({ session });
      return session;
    },
    update(patch) {
      const current = get().session;
      if (!current) return;
      const session = { ...current, ...patch };
      writeJson(storage, key, session);
      set({ session });
    },
    clear() {
      removeKey(storage, key);
      set({ session: null });
    },
  }));
}
