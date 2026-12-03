import styles from './player.module.css';

export function ScreenText({ lines }: { lines: string[] }) {
  return (
    <div className={styles.terminal} role="group" aria-label="Экран станции">
      {lines.map((text, i) => (
        <p key={i} className={styles.terminalLine}>
          <span aria-hidden="true">&gt; </span>
          {text}
        </p>
      ))}
    </div>
  );
}
