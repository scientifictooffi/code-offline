import { describe, expect, it, vi } from 'vitest';
import type { EventListener, StampedEvent } from '../scenario/types';
import { attachAnalytics, type EventSource } from './attach';
import type { Session } from './session';
import type { AnalyticsSink } from './sink';


const session: Session = {
  id: 'abcd2345',
  variant: 'B',
  startedAt: '2026-01-01T10:00:00.000Z',
  userAgent: 'test-agent',
};

function fakeSource() {
  const listeners = new Set<EventListener>();
  const source: EventSource = {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  const emit = (event: StampedEvent) => {
    for (const l of [...listeners]) l(event);
  };
  return { source, emit, count: () => listeners.size };
}

function spySink() {
  const open = vi.fn<(s: Session) => void>();
  const write = vi.fn<(sessionId: string, event: StampedEvent) => void>();
  const sink: AnalyticsSink = { open, write };
  return { sink, open, write };
}

describe('attachAnalytics', () => {
  it('opens the session and forwards every event with the session id', () => {
    const { source, emit } = fakeSource();
    const { sink, open, write } = spySink();
    attachAnalytics(source, sink, session);

    expect(open).toHaveBeenCalledOnce();
    expect(open).toHaveBeenCalledWith(session);

    const e1: StampedEvent = { type: 'film_started', variant: 'B', at: 0 };
    const e2: StampedEvent = { type: 'film_completed', ending: 'A', at: 999 };
    emit(e1);
    emit(e2);
    expect(write.mock.calls).toEqual([
      [session.id, e1],
      [session.id, e2],
    ]);
  });

  it('returns an unsubscribe function that stops forwarding', () => {
    const { source, emit, count } = fakeSource();
    const { sink, write } = spySink();
    const unsubscribe = attachAnalytics(source, sink, session);
    expect(count()).toBe(1);

    unsubscribe();
    expect(count()).toBe(0);

    emit({ type: 'node_entered', nodeId: 'N01', at: 5 });
    expect(write).not.toHaveBeenCalled();
  });
});
