import type { Line } from '@/scenario/types';
import { renderInline } from './inline';
import styles from './DialogueLine.module.css';

interface Props {
  line: Line;
  dim?: boolean;
}

export function DialogueLine({ line, dim = false }: Props) {
  const cls = [styles.line, dim ? styles.dim : ''].filter(Boolean).join(' ');
  return (
    <p className={cls} data-speaker={line.speaker}>
      <span className={line.speaker === 'ATLAS' ? styles.atlas : styles.who}>
        {line.speaker}
        {line.mood ? <span className={styles.mood}>{` · ${line.mood}`}</span> : null}
      </span>
      <span className={styles.text}>{renderInline(line.text)}</span>
    </p>
  );
}
