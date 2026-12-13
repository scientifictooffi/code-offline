import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeFetch, makeRuntime } from '@/test/helpers';
import { INIT } from '@/test/helpers';
import { BATCH_SIZE, RETRY_DELAYS_MS } from './client';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

const log = (rt: ReturnType<typeof makeRuntime>, n: number) => {
  for (let i = 0; i < n; i++) rt.flow.log({ type: 'hint_used', data: { node: 'N1' } });
};

describe('data client', () => {
  it('sends text/plain POST with key, session columns and events; removes events only after ok', async () => {
    const fetchFn = makeFetch();
    const rt = makeRuntime({ server: true, fetchFn });
    rt.flow.start(INIT);
    await vi.advanceTimersByTimeAsync(0);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://script.test/exec');
    expect(init!.method).toBe('POST');
    expect(init!.headers).toEqual({ 'Content-Type': 'text/plain' });
    expect(fetchFn.bodies[0]).toMatchObject({ key: 'k', sessionId: INIT.sessionId, session: { session_id: INIT.sessionId, step: 'consent', is_test: false } });
    expect(fetchFn.bodies[0].events.map((e) => e.seq)).toEqual([1]);
    expect(rt.data.getStatus()).toMatchObject({ pending: 0, dirty: false, synced: true });
  });

  it('flushes after every 10 events', async () => {
    const fetchFn = makeFetch();
    const rt = makeRuntime({ server: true, fetchFn });
    rt.flow.start(INIT);
    await vi.advanceTimersByTimeAsync(0);
    fetchFn.mockClear();
    log(rt, BATCH_SIZE - 1);
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchFn).not.toHaveBeenCalled();
    log(rt, 1);
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(fetchFn.bodies.at(-1)!.events).toHaveLength(BATCH_SIZE);
  });

  it('keeps events on failure, retries with growing pauses and sends no duplicates of seq', async () => {
    const fetchFn = makeFetch({ fail: true });
    const rt = makeRuntime({ server: true, fetchFn });
    rt.flow.start(INIT);
    await vi.advanceTimersByTimeAsync(0);
    expect(rt.data.getStatus()).toMatchObject({ pending: 1, failed: true, synced: false });
    expect(JSON.parse(localStorage.getItem('bot:queue')!)).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[0] - 1);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(RETRY_DELAYS_MS[1] - 1);
    expect(fetchFn).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(fetchFn).toHaveBeenCalledTimes(3);

    log(rt, 2);
    fetchFn.behaviour.fail = false;
    await rt.data.flush();
    const sent = fetchFn.bodies.flatMap((b) => b.events.map((e) => e.seq));
    expect(sent).toEqual([1, 2, 3]);
    expect(rt.data.getStatus()).toMatchObject({ pending: 0, synced: true, failed: false });
    expect(localStorage.getItem('bot:queue')).toBe('[]');
  });

  it('does not treat {ok:false} as success', async () => {
    const fetchFn = makeFetch();
    fetchFn.mockImplementation(async () => ({ ok: true, json: async () => ({ ok: false }) }) as Response);
    const rt = makeRuntime({ server: true, fetchFn });
    rt.flow.start(INIT);
    await vi.advanceTimersByTimeAsync(0);
    expect(rt.data.getStatus().pending).toBe(1);
  });

  it('keeps seq monotonic across a reload and persists the queue', async () => {
    const fetchFn = makeFetch({ fail: true });
    const rt = makeRuntime({ server: true, fetchFn });
    rt.flow.start(INIT);
    log(rt, 2);
    rt.data.dispose();
    const rt2 = makeRuntime({ server: true, fetchFn });
    expect(rt2.data.getStatus().pending).toBe(3);
    rt2.flow.log({ type: 'hint_used', data: { node: 'N2' } });
    expect(JSON.parse(localStorage.getItem('bot:queue')!).map((e: { seq: number }) => e.seq)).toEqual([1, 2, 3, 4]);
    rt2.data.dispose();
  });

  it('sendBeacon sends the whole unconfirmed queue with the session', async () => {
    const fetchFn = makeFetch({ fail: true });
    const sendBeacon = vi.fn().mockReturnValue(true);
    const rt = makeRuntime({ server: true, fetchFn, sendBeacon });
    rt.flow.start(INIT);
    log(rt, 4);
    expect(rt.data.beacon()).toBe(true);
    const [url, blob] = sendBeacon.mock.calls[0] as [string, Blob];
    expect(url).toBe('https://script.test/exec');
    expect(blob.type).toBe('text/plain');
    const body = JSON.parse(await blob.text());
    expect(body.events.map((e: { seq: number }) => e.seq)).toEqual([1, 2, 3, 4, 5]);
    expect(body.session.session_id).toBe(INIT.sessionId);
    rt.data.dispose();
  });

  it('pagehide triggers the beacon; nothing to send means no beacon', async () => {
    const fetchFn = makeFetch();
    const sendBeacon = vi.fn().mockReturnValue(true);
    const rt = makeRuntime({ server: true, fetchFn, sendBeacon });
    const detach = rt.attachLifecycle();
    rt.flow.start(INIT);
    await vi.advanceTimersByTimeAsync(0); // всё подтверждено
    window.dispatchEvent(new Event('pagehide'));
    expect(sendBeacon).not.toHaveBeenCalled();
    fetchFn.behaviour.fail = true;
    log(rt, 1);
    rt.flow.complete();
    await vi.advanceTimersByTimeAsync(0);
    window.dispatchEvent(new Event('pagehide'));
    expect(sendBeacon).toHaveBeenCalledTimes(1);
    detach();
    rt.data.dispose();
  });

  it('local mode: no requests, no queue, journal still written', () => {
    const fetchFn = makeFetch();
    const rt = makeRuntime({ fetchFn });
    rt.flow.start(INIT);
    rt.flow.complete();
    expect(fetchFn).not.toHaveBeenCalled();
    expect(rt.data.getStatus()).toMatchObject({ local: true, synced: true });
    expect(localStorage.getItem('bot:queue')).toBeNull();
    const journal = JSON.parse(localStorage.getItem(`bot.log.${INIT.sessionId}`)!);
    expect(journal.events.map((e: { type: string }) => e.type)).toEqual(['step_start', 'step_end', 'step_start']);
  });
});
