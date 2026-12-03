import type { ReactNode } from 'react';
import styles from './DialogueLine.module.css';

/** Превращает `фрагменты в обратных кавычках` в элементы <code>. */
export function renderInline(text: string): ReactNode[] {
  return text.split(/`([^`]+)`/g).map((part, i) =>
    i % 2 === 1 ? (
      <code key={i} className={styles.code}>
        {part}
      </code>
    ) : (
      part
    ),
  );
}
