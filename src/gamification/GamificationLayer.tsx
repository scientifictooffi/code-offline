import { useEffect, useState } from 'react';
import type { EventBus } from '@/engine/bus';
import type { SystemId } from '@/scenario/types';
import styles from './gamification.module.css';

/**
 * ЧЕРНОВИК: слой версии A до получения авторского сценария. Только слушает шину событий,
 * хранилище фильма не импортирует и не меняет.
 */

const CORES: { id: SystemId; label: string }[] = [
  { id: 'energy', label: 'Энергия' },
  { id: 'comms', label: 'Связь' },
  { id: 'light', label: 'Свет' },
];

const RESTORATION = [0, 33, 67, 100];

interface State {
  cores: Record<SystemId, boolean>;
  points: number;
}

const initial: State = { cores: { energy: false, comms: false, light: false }, points: 0 };

export default function GamificationLayer({ bus }: { bus: EventBus }) {
  const [state, setState] = useState<State>(initial);

  useEffect(
    () =>
      bus.subscribe((event) => {
        if (event.type === 'module_completed') {
          setState((s) => ({ ...s, cores: { ...s.cores, [event.system]: true } }));
        } else if (event.type === 'answer_submitted' && event.correct) {
          const gain = event.attempt === 1 ? 100 : event.attempt === 2 ? 50 : 0;
          setState((s) => ({ ...s, points: s.points + gain }));
        }
      }),
    [bus],
  );

  const filled = CORES.filter((c) => state.cores[c.id]).length;

  return (
    <div className={styles.strip} data-gamification>
      <div className={styles.inner}>
        <div className={styles.group}>
          <span className={styles.label}>Ядра</span>
          <ul className={styles.cores}>
            {CORES.map((core) => (
              <li key={core.id} className={styles.core} data-filled={state.cores[core.id]}>
                {core.label}
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.group}>
          <span className={styles.label}>Восстановление</span>
          <div className={styles.bar} aria-hidden="true">
            {CORES.map((core, i) => (
              <span key={core.id} className={styles.segment} data-filled={i < filled} />
            ))}
          </div>
          <span className={styles.value} data-restoration>
            {RESTORATION[filled]}%
          </span>
        </div>
        <div className={styles.group}>
          <span className={styles.label}>Баллы</span>
          <span className={styles.value} data-points>
            {state.points}
          </span>
        </div>
      </div>
    </div>
  );
}
