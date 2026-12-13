import type { DataClient } from '@/data/client';
import type { LogEvent } from '@/data/events';
import { createJournal } from '@/data/journal';
import { DATA_COLUMNS, type Session, type SessionPatch, type Step } from '@/session/types';
import type { NewSessionInit, SessionStore } from '@/session/store';
import { nextStep } from './steps';

export interface Flow {
  /** Создаёт сессию и открывает первый шаг. */
  start(init: NewSessionInit): Session;
  /** Закрывает текущий шаг: сохраняет patch, пишет step_end/step_start, переходит дальше и отправляет данные. */
  complete(patch?: SessionPatch): void;
  /** Логирует событие в текущем шаге. */
  log: LogEvent;
  /** Только для /dev: перейти на произвольный шаг. */
  jump(step: Step): void;
}

const ALLOWED_PATCH_KEYS: ReadonlySet<string> = new Set<string>([...DATA_COLUMNS, 'nickname']);

function cleanPatch(patch: SessionPatch): SessionPatch {
  return Object.fromEntries(Object.entries(patch).filter(([k]) => ALLOWED_PATCH_KEYS.has(k))) as SessionPatch;
}

export function createFlow(deps: {
  store: SessionStore;
  data: DataClient;
  storage: Storage;
  now?: () => number;
}): Flow {
  const { store, data } = deps;
  const now = deps.now ?? Date.now;
  const journal = createJournal(deps.storage);

  const current = () => store.getState().session;

  const goTo = (step: Step, patch: SessionPatch) => {
    const session = current();
    if (!session) return;
    data.log(session.step, { type: 'step_end', data: { step: session.step } });
    const finished = step === 'done';
    const total = finished ? (patch.total_ms ?? session.total_ms ?? now() - Date.parse(session.createdAt)) : null;
    store.getState().update({
      ...patch,
      step,
      finished,
      ...(finished ? { total_ms: total } : {}),
    });
    data.log(step, { type: 'step_start', data: { step } });
    data.touchSession();
    void data.flush();
  };

  return {
    start(init) {
      const session = store.getState().create(init);
      journal.open(session);
      data.log(session.step, { type: 'step_start', data: { step: session.step } });
      data.touchSession();
      void data.flush();
      return session;
    },
    complete(patch = {}) {
      const session = current();
      if (!session) return;
      const next = nextStep(session.step);
      if (next === null) return;
      goTo(next, cleanPatch(patch));
    },
    log(event) {
      const session = current();
      if (session) data.log(session.step, event);
    },
    jump(step) {
      goTo(step, {});
    },
  };
}
