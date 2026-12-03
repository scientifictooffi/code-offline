import type { EventListener, FilmEvent } from '@/scenario/types';

export interface EventBus {
  emit(event: FilmEvent): void;
  subscribe(listener: EventListener): () => void;
}

export function createEventBus(now: () => number = () => performance.now()): EventBus {
  const origin = now();
  const listeners = new Set<EventListener>();

  return {
    emit(event) {
      const stamped = { ...event, at: Math.round(now() - origin) };
      for (const listener of [...listeners]) {
        try {
          listener(stamped);
        } catch (error) {
          console.error('[event bus] listener failed', error);
        }
      }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
