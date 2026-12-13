import styles from './Backdrop.module.css';

/** Фон рабочего стола: четыре неподвижных размытых пятна (на телефоне два). Не анимируется. */
export function Backdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <span className={`${styles.blob} ${styles.magenta}`} />
      <span className={`${styles.blob} ${styles.cyan}`} />
      <span className={`${styles.blob} ${styles.violet}`} />
      <span className={`${styles.blob} ${styles.orange}`} />
    </div>
  );
}
