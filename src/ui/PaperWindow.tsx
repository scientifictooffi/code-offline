import type { ReactNode } from 'react';
import styles from './PaperWindow.module.css';

interface Props {
  title?: string;
  children: ReactNode;
  /** Нижняя строка окна: кнопки, индикатор шага. */
  footer?: ReactNode;
  /** Атрибут для тестов и отладки: имя шага. */
  'data-step'?: string;
}

/** Центральное светлое окно шириной 720 px для согласия, анкет, тестов и финала. Без дока и строки меню. */
export function PaperWindow({ title, children, footer, 'data-step': step }: Props) {
  return (
    <main className={styles.screen}>
      <section className={styles.window} data-step={step}>
        {title ? <h1 className={styles.title}>{title}</h1> : null}
        <div className={styles.body}>{children}</div>
        {footer ? <div className={styles.footer}>{footer}</div> : null}
      </section>
    </main>
  );
}
