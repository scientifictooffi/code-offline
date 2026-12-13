import { createDataClient, type DataClient, type DataClientDeps } from '@/data/client';
import { readDataConfig, type DataConfig } from '@/data/config';
import { createJournal } from '@/data/journal';
import { removeKey } from '@/data/kv';
import { createSessionStore, type SessionStore } from '@/session/store';
import { createFlow, type Flow } from './flow';

/** Пространства ключей localStorage: основное прохождение и ручная проверка ячеек не пересекаются. */
export const NS_MAIN = 'bot';
export const NS_DEV = 'bot-dev';

export interface Runtime {
  ns: string;
  store: SessionStore;
  data: DataClient;
  flow: Flow;
  /** Удаляет сессию, очередь и журнал этого пространства (кнопка «Сбросить тестовую сессию»). */
  reset(): void;
  /** Подписывает отправку на уход со страницы и возвращение сети. Возвращает отписку. */
  attachLifecycle(target?: Window): () => void;
}

export interface RuntimeOptions {
  ns?: string;
  storage?: Storage;
  config?: DataConfig;
  data?: Partial<Pick<DataClientDeps, 'fetchFn' | 'sendBeacon' | 'now' | 'setTimer' | 'clearTimer'>>;
}

export function createRuntime(options: RuntimeOptions = {}): Runtime {
  const ns = options.ns ?? NS_MAIN;
  const storage = options.storage ?? window.localStorage;
  const config = options.config ?? readDataConfig();
  const store = createSessionStore(storage, ns);
  const data = createDataClient({
    config,
    storage,
    ns,
    getSession: () => store.getState().session,
    ...options.data,
  });
  const flow = createFlow({ store, data, storage, now: options.data?.now });

  return {
    ns,
    store,
    data,
    flow,
    reset() {
      const session = store.getState().session;
      if (session) createJournal(storage).remove(session.sessionId);
      data.reset();
      removeKey(storage, `${ns}:session`);
      store.getState().clear();
    },
    attachLifecycle(target = window) {
      const onHide = () => {
        data.beacon();
      };
      const onVisibility = () => {
        if (target.document.visibilityState === 'hidden') onHide();
      };
      const onOnline = () => {
        void data.flush();
      };
      target.addEventListener('pagehide', onHide);
      target.document.addEventListener('visibilitychange', onVisibility);
      target.addEventListener('online', onOnline);
      void data.flush(); // догоняем очередь, оставшуюся от прошлого визита
      return () => {
        target.removeEventListener('pagehide', onHide);
        target.document.removeEventListener('visibilitychange', onVisibility);
        target.removeEventListener('online', onOnline);
      };
    },
  };
}
