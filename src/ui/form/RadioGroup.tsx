import type { ReactNode } from 'react';
import { useId } from 'react';
import styles from './form.module.css';

export interface RadioOption<T extends string> {
  value: T;
  label: ReactNode;
}

interface Props<T extends string> {
  legend: string;
  options: ReadonlyArray<RadioOption<T>>;
  value: T | null;
  onChange: (value: T) => void;
  name?: string;
}

/** Группа кнопок-вариантов («Нет / Немного / Да»). Нативные radio: стрелки и Tab работают из коробки. */
export function RadioGroup<T extends string>({ legend, options, value, onChange, name }: Props<T>) {
  const auto = useId();
  const groupName = name ?? auto;
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.choices}>
        {options.map((o) => (
          <label key={o.value} className={styles.choice}>
            <input
              type="radio"
              name={groupName}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className={styles.radio}
            />
            <span className={styles.choiceFace}>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
