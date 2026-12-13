import { useState } from 'react';
import { useStore } from 'zustand';
import { STEPS } from './steps';
import type { Runtime } from './runtime';
import styles from './DebugPanel.module.css';

/** Только для /dev: переход на любой шаг и сброс тестовой сессии. */
export function DebugPanel({ runtime, onReset }: { runtime: Runtime; onReset?: () => void }) {
  const session = useStore(runtime.store, (s) => s.session);
  const [open, setOpen] = useState(false);
  if (!session) return null;
  if (!open) {
    return (
      <button type="button" className={styles.toggle} onClick={() => setOpen(true)} aria-label="Открыть панель отладки" title="Панель отладки">
        ⚙
      </button>
    );
  }
  return (
    <aside className={styles.panel} aria-label="Панель отладки">
      <button type="button" className={styles.reset} onClick={() => setOpen(false)} aria-label="Свернуть панель отладки">
        Свернуть
      </button>
      <span className={styles.cell}>
        {session.cell} · gameLayer {session.group === 1 ? 'эп.2' : 'эп.1'} · {session.step}
      </span>
      <label className={styles.row}>
        Шаг
        <select
          value={session.step}
          onChange={(e) => runtime.flow.jump(e.target.value as (typeof STEPS)[number])}
        >
          {STEPS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className={styles.reset} onClick={onReset}>
        Сбросить тестовую сессию
      </button>
    </aside>
  );
}
