import { useEffect, useRef } from 'react';
import type { Line } from '@/scenario/types';
import { DialogueLine } from '@/ui';
import styles from './player.module.css';

interface Props {
  lines: Line[];
  /** Сколько реплик уже показано. */
  count: number;
}

/** Текущая реплика яркая, предыдущие приглушены и уходят вверх. Новые реплики озвучивает aria-live. */
export function LineStack({ lines, count }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);
  return (
    <div className={styles.stack} ref={ref} aria-live="polite" aria-relevant="additions">
      {lines.slice(0, count).map((line, i) => (
        <DialogueLine key={i} line={line} dim={i < count - 1} />
      ))}
    </div>
  );
}
