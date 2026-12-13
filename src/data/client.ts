import { toColumns } from '@/session/columns';
import type { Session } from '@/session/types';
import type { DataConfig } from './config';
import type { EventPayload, SessionEvent } from './events';
import { createEventQueue } from './queue';
import { createJournal } from './journal';
import { readJson, removeKey, writeJson } from './kv';

export const BATCH_SIZE = 10;
export const MAX_EVENTS_PER_REQUEST = 200;
export const RETRY_DELAYS_MS = [1000, 2000, 5000, 10000, 30000];

export interface DataStatus {
  /** Неподтверждённых событий в очереди. */
  pending: number;
  /** Сессия изменилась с момента последнего подтверждённого ответа сервера. */
  dirty: boolean;
  /** Последняя попытка отправки не удалась, ждём повтора. */
  failed: boolean;
  /** Всё подтверждено (в локальном режиме всегда true). */
  synced: boolean;
  /** Режим без сервера. */
  local: boolean;
}

export interface DataClientDeps {
  config: DataConfig;
  storage: Storage;
  /** Пространство ключей localStorage для очереди и счётчика. */
  ns: string;
  getSession: () => Session | null;
  fetchFn?: typeof fetch;
  sendBeacon?: (url: string, data: Blob) => boolean;
  now?: () => number;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

export interface DataClient {
  log(step: SessionEvent['step'], event: EventPayload): SessionEvent;
  /** Сессия изменилась: её нужно отправить при ближайшей отправке. */
  touchSession(): void;
  /** Отправляет очередь и состояние сессии. Резолвится true, когда всё подтверждено. */
  flush(): Promise<boolean>;
  /** Уход со страницы: вся неподтверждённая очередь одним sendBeacon. */
  beacon(): boolean;
  getStatus(): DataStatus;
  subscribe(listener: () => void): () => void;
  /** Останавливает таймеры повтора. */
  dispose(): void;
  /** Удаляет очередь и счётчик (сброс тестовой сессии). */
  reset(): void;
}

export function createDataClient(deps: DataClientDeps): DataClient {
  const { config, storage, ns, getSession } = deps;
  const fetchFn = deps.fetchFn ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  const now = deps.now ?? Date.now;
  const setTimer = deps.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = deps.clearTimer ?? ((h) => clearTimeout(h as ReturnType<typeof setTimeout>));
  const sendBeacon =
    deps.sendBeacon ?? (typeof navigator !== 'undefined' && navigator.sendBeacon ? (u: string, d: Blob) => navigator.sendBeacon(u, d) : undefined);

  const url = config.url;
  const local = url === null;
  const queue = createEventQueue(storage, ns);
  const journal = createJournal(storage);
  const dirtyKey = `${ns}:dirty`;

  let dirty = readJson<boolean>(storage, dirtyKey, false);
  let version = 0;
  let failed = false;
  let attempt = 0;
  let timer: unknown = null;
  let inflight: Promise<boolean> | null = null;
  const listeners = new Set<() => void>();

  const notify = () => listeners.forEach((l) => l());
  const setDirty = (value: boolean) => {
    dirty = value;
    if (value) writeJson(storage, dirtyKey, true);
    else removeKey(storage, dirtyKey);
  };

  const body = (events: SessionEvent[]): string | null => {
    const session = getSession();
    if (!session) return null;
    return JSON.stringify({
      key: config.key,
      sessionId: session.sessionId,
      session: toColumns(session),
      events,
    });
  };

  const hasWork = () => queue.size() > 0 || dirty;

  async function sendOnce(): Promise<boolean> {
    const events = queue.pending().slice(0, MAX_EVENTS_PER_REQUEST);
    const sentVersion = version;
    const payload = body(events);
    if (payload === null || url === null) return false;
    try {
      const res = await fetchFn(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: payload,
      });
      const json: unknown = await res.json();
      if (!res.ok || (json as { ok?: unknown } | null)?.ok !== true) return false;
    } catch {
      return false;
    }
    if (events.length > 0) queue.ack(events[events.length - 1].seq);
    if (version === sentVersion) setDirty(false);
    return true;
  }

  const scheduleRetry = () => {
    if (timer !== null) return;
    const delay = RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)];
    attempt += 1;
    timer = setTimer(() => {
      timer = null;
      void flush();
    }, delay);
  };

  async function run(): Promise<boolean> {
    if (!getSession()) return true;
    while (hasWork()) {
      const ok = await sendOnce();
      if (!ok) {
        failed = true;
        notify();
        scheduleRetry();
        return false;
      }
      failed = false;
      attempt = 0;
      notify();
    }
    return true;
  }

  function flush(): Promise<boolean> {
    if (local) return Promise.resolve(true);
    if (timer !== null) {
      clearTimer(timer);
      timer = null;
    }
    if (inflight) return inflight;
    const current: Promise<boolean> = run().finally(() => {
      inflight = null;
      // События, залогированные в момент завершения цикла, не должны ждать следующего шага.
      if (getSession() && hasWork() && !failed) void flush();
    });
    inflight = current;
    return current;
  }

  return {
    log(step, event) {
      const full = { ...event, seq: queue.nextSeq(), ts: now(), step } as SessionEvent;
      const session = getSession();
      if (session) journal.append(session.sessionId, full);
      if (!local) {
        queue.push(full);
        notify();
        if (queue.size() >= BATCH_SIZE) void flush();
      }
      return full;
    },
    touchSession() {
      const session = getSession();
      if (session) journal.updateSession(session);
      if (local) return;
      version += 1;
      setDirty(true);
      notify();
    },
    flush,
    beacon() {
      if (local || url === null || !sendBeacon || !hasWork()) return false;
      const payload = body(queue.pending());
      if (payload === null) return false;
      try {
        return sendBeacon(url, new Blob([payload], { type: 'text/plain' }));
      } catch {
        return false;
      }
    },
    getStatus() {
      const pending = queue.size();
      return { pending, dirty, failed, synced: local || (pending === 0 && !dirty), local };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose() {
      if (timer !== null) clearTimer(timer);
      timer = null;
    },
    reset() {
      if (timer !== null) clearTimer(timer);
      timer = null;
      queue.clear();
      removeKey(storage, `${ns}:seq`);
      removeKey(storage, dirtyKey);
      dirty = false;
    },
  };
}
