import { vi } from 'vitest';
import { createRuntime, type Runtime } from '@/flow/runtime';
import type { NewSessionInit } from '@/session/store';

export const INIT: NewSessionInit = {
  sessionId: '11111111-1111-4111-8111-111111111111',
  src: 'open',
  cell: '1AB',
  group: 1,
  formOrder: 'AB',
  assignedBy: 'client',
  isTest: false,
  isMobile: false,
};

export const SERVER = { url: 'https://script.test/exec', key: 'k' };

export type FetchMock = ReturnType<typeof makeFetch>;

/** fetch, который отвечает {ok:true} или падает; запоминает тела запросов. */
export function makeFetch(behaviour: { fail: boolean } = { fail: false }) {
  const bodies: Array<{ sessionId: string; session: Record<string, unknown>; events: Array<{ seq: number }>; key: string }> = [];
  const fn = vi.fn(async (_url: string, init?: RequestInit) => {
    if (behaviour.fail) throw new Error('offline');
    bodies.push(JSON.parse(init!.body as string));
    return { ok: true, json: async () => ({ ok: true }) } as Response;
  });
  return Object.assign(fn, { bodies, behaviour });
}

export function makeRuntime(opts: { server?: boolean; fetchFn?: FetchMock; ns?: string; sendBeacon?: (u: string, d: Blob) => boolean } = {}): Runtime {
  return createRuntime({
    ns: opts.ns ?? 'bot',
    storage: window.localStorage,
    config: opts.server ? SERVER : { url: null, key: '' },
    data: { fetchFn: opts.fetchFn as unknown as typeof fetch, sendBeacon: opts.sendBeacon },
  });
}
