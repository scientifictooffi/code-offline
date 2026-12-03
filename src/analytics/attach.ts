import type { EventListener } from '../scenario/types';
import type { AnalyticsSink } from './sink';
import type { Session } from './session';

/** Structural shape of the engine's event bus. Declared here so analytics does not import the engine. */
export interface EventSource {
  subscribe(listener: EventListener): () => void;
}

/** Opens a session in the sink and forwards every event from the source to it. Returns the unsubscribe function. */
export function attachAnalytics(
  source: EventSource,
  sink: AnalyticsSink,
  session: Session,
): () => void {
  sink.open(session);
  return source.subscribe((event) => {
    sink.write(session.id, event);
  });
}
