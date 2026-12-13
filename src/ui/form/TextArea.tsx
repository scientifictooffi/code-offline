import { useId, type TextareaHTMLAttributes } from 'react';
import styles from './form.module.css';

interface Props extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value' | 'maxLength'> {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
}

/** Многострочное поле со счётчиком «длина / максимум». Лимит жёсткий (maxLength). */
export function TextArea({ label, hint, value, onChange, maxLength, id, ...rest }: Props) {
  const auto = useId();
  const inputId = id ?? auto;
  const hintId = `${inputId}-hint`;
  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={styles.legend}>
        {label}
      </label>
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      <textarea
        rows={5}
        {...rest}
        id={inputId}
        className={`${styles.input} ${styles.textarea}`}
        value={value}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={hint ? hintId : undefined}
      />
      <p className={styles.counter} aria-live="off">
        {value.length} / {maxLength}
      </p>
    </div>
  );
}
