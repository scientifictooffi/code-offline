import { describe, expect, it, vi } from 'vitest';
import { ASSIGN_TIMEOUT_MS, assignCell } from './assign';

const base = { sessionId: 'abc', src: 'course' as const, random: () => 0 };
const withUrl = { url: 'https://script.test/exec', key: 'k' };

describe('assignCell', () => {
  it('uses the cell issued by the server and sends the right query', async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true, cell: '2BA', group: 2, formOrder: 'BA' }) });
    const a = await assignCell({ ...base, config: withUrl, fetchFn });
    expect(a).toEqual({ cell: '2BA', group: 2, formOrder: 'BA', assignedBy: 'server' });
    const url = new URL(fetchFn.mock.calls[0][0]);
    expect(url.origin + url.pathname).toBe('https://script.test/exec');
    expect(Object.fromEntries(url.searchParams)).toEqual({ action: 'assign', sessionId: 'abc', src: 'course', key: 'k' });
  });

  it('falls back to a random client cell without VITE_DATA_URL', async () => {
    const fetchFn = vi.fn();
    const a = await assignCell({ ...base, config: { url: null, key: '' }, fetchFn });
    expect(a).toMatchObject({ cell: '1AB', assignedBy: 'client' });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('falls back on network errors, ok:false and unknown cells', async () => {
    for (const fetchFn of [
      vi.fn().mockRejectedValue(new Error('offline')),
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: false }) }),
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ ok: true, cell: '9ZZ' }) }),
      vi.fn().mockResolvedValue({ ok: true, json: async () => { throw new Error('html'); } }),
    ]) {
      expect((await assignCell({ ...base, config: withUrl, fetchFn })).assignedBy).toBe('client');
    }
  });

  it('gives up after 5 seconds (AbortController)', async () => {
    vi.useFakeTimers();
    try {
      const fetchFn = vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_res, rej) => init.signal!.addEventListener('abort', () => rej(new DOMException('aborted', 'AbortError')))),
      );
      const pending = assignCell({ ...base, config: withUrl, fetchFn: fetchFn as unknown as typeof fetch });
      await vi.advanceTimersByTimeAsync(ASSIGN_TIMEOUT_MS - 1);
      expect(fetchFn.mock.calls[0][1].signal!.aborted).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect((await pending).assignedBy).toBe('client');
      expect(ASSIGN_TIMEOUT_MS).toBe(5000);
    } finally {
      vi.useRealTimers();
    }
  });
});
