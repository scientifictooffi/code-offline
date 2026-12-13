import { useId } from 'react';
import styles from './form.module.css';

interface Props {
  legend: string;
  value: number | null;
  onChange: (value: number) => void;
  /** Подпись левого края (значение 1). */
  low: string;
  /** Подпись правого края (значение max). */
  high: string;
  min?: number;
  max?: number;
  name?: string;
}

/** Шкала от min до max (по умолчанию 1–5) с подписями только на краях. */
export function Scale({ legend, value, onChange, low, high, min = 1, max = 5, name }: Props) {
  const auto = useId();
  const groupName = name ?? auto;
  const points = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.scale}>
        {points.map((n) => (
          <label key={n} className={styles.scalePoint}>
            <input
              type="radio"
              name={groupName}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              className={styles.radio}
              aria-label={`${n}${n === min ? `, ${low}` : n === max ? `, ${high}` : ''}`}
            />
            <span className={styles.choiceFace}>{n}</span>
          </label>
        ))}
      </div>
      <div className={styles.scaleEnds} aria-hidden="true">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </fieldset>
  );
}
