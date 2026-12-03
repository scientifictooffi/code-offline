import { describe, expect, it, vi } from 'vitest';
import { createEventBus } from './bus';

describe('event bus', () => {
  it('stamps events with integer ms since creation', () => {
    let t = 1000;
    const bus = createEventBus(() => t);
    const seen: number[] = [];
    bus.subscribe((e) => seen.push(e.at));
    t = 1012.6;
    bus.emit({ type: 'node_entered', nodeId: 'a' });
    expect(seen).toEqual([13]);
  });

  it('unsubscribes', () => {
    const bus = createEventBus(() => 0);
    const fn = vi.fn();
    const off = bus.subscribe(fn);
    bus.emit({ type: 'node_entered', nodeId: 'a' });
    off();
    bus.emit({ type: 'node_entered', nodeId: 'b' });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('survives throwing listeners', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const bus = createEventBus(() => 0);
    const ok = vi.fn();
    bus.subscribe(() => {
      throw new Error('boom');
    });
    bus.subscribe(ok);
    expect(() => bus.emit({ type: 'node_entered', nodeId: 'a' })).not.toThrow();
    expect(ok).toHaveBeenCalledTimes(1);
    err.mockRestore();
  });

  it('defaults to performance.now', () => {
    const bus = createEventBus();
    const fn = vi.fn();
    bus.subscribe(fn);
    bus.emit({ type: 'node_entered', nodeId: 'a' });
    expect(fn.mock.calls[0][0].at).toBeGreaterThanOrEqual(0);
  });
});
