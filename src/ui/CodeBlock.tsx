import { tokenizeLine } from './tokenize';
import styles from './CodeBlock.module.css';

export interface CodeSlot {
  /** Что стоит на месте «[ ? ]»; null — слот пуст. */
  value: string | null;
  status?: 'ok';
}

interface Props {
  code: string;
  slot?: CodeSlot;
  label?: string;
}

export function CodeBlock({ code, slot, label = 'Код Python' }: Props) {
  const lines = code.split('\n');
  return (
    <pre className={styles.block} aria-label={label} data-code>
      <code>
        {lines.map((line, i) => (
          <span key={i} className={styles.line} data-line>
            <span className={styles.number} aria-hidden="true">
              {i + 1}
            </span>
            <span className={styles.source}>
              {tokenizeLine(line).map((token, j) => {
                if (token.kind === 'slot' && slot) {
                  return slot.value === null ? (
                    <span key={j} className={styles.slotEmpty} data-slot="empty" role="img" aria-label="пустое место для оператора">
                      {'  '}
                    </span>
                  ) : (
                    <span key={j} className={styles.slotFilled} data-slot={slot.status ?? 'filled'}>
                      {slot.value}
                    </span>
                  );
                }
                return token.kind === 'text' ? (
                  token.text
                ) : (
                  <span key={j} className={styles[token.kind === 'number' ? 'numtok' : token.kind]}>
                    {token.text}
                  </span>
                );
              })}
            </span>
          </span>
        ))}
      </code>
    </pre>
  );
}
