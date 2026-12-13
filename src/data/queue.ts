import { readJson, writeJson } from './kv';
import type { SessionEvent } from './events';

/** Очередь неотправленных событий и счётчик seq. Всё хранится в localStorage в пространстве ns. */
export interface EventQueue {
  /** Выдаёт следующий seq (1, 2, 3, ...) и сразу сохраняет счётчик. */
  nextSeq(): number;
  push(event: SessionEvent): void;
  pending(): SessionEvent[];
  size(): number;
  /** Удаляет подтверждённые события: все с seq <= upToSeq. */
  ack(upToSeq: number): void;
  clear(): void;
}

export function createEventQueue(storage: Storage, ns: string): EventQueue {
  const seqKey = `${ns}:seq`;
  const queueKey = `${ns}:queue`;
  let events = readJson<SessionEvent[]>(storage, queueKey, []);
  let seq = readJson<number>(storage, seqKey, 0);
  if (events.length > 0) seq = Math.max(seq, ...events.map((e) => e.seq));

  const save = () => writeJson(storage, queueKey, events);

  return {
    nextSeq() {
      seq += 1;
      writeJson(storage, seqKey, seq);
      return seq;
    },
    push(event) {
      // Повторно один и тот же seq в очередь не попадает.
      if (events.some((e) => e.seq === event.seq)) return;
      events = [...events, event];
      save();
    },
    pending: () => events,
    size: () => events.length,
    ack(upToSeq) {
      events = events.filter((e) => e.seq > upToSeq);
      save();
    },
    clear() {
      events = [];
      save();
    },
  };
}
