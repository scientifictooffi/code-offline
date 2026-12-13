import styles from './form.module.css';

/** Индикатор «3 из 10». Полоска выставляется transform: scaleX. */
export function Progress({ current, total }: { current: number; total: number }) {
  const ratio = total > 0 ? Math.min(1, Math.max(0, current / total)) : 0;
  return (
    <div className={styles.progress} role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={current} aria-valuetext={`${current} из ${total}`}>
      <span className={styles.progressText}>
        {current} из {total}
      </span>
      <span className={styles.progressTrack} aria-hidden="true">
        <span className={styles.progressFill} style={{ transform: `scaleX(${ratio})` }} />
      </span>
    </div>
  );
}
