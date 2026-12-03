import styles from './TopBar.module.css';

export function TopBar({ title }: { title?: string }) {
  return (
    <header className={styles.bar}>
      <div className={styles.inner}>
        <span className={styles.station}>ORBIT-7</span>
        {title ? <h1 className={styles.title}>{title}</h1> : null}
      </div>
    </header>
  );
}
