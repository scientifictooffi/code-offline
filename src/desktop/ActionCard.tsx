import { Button } from '@/ui';
import type { ChoiceBeat } from '@/story/types';
import styles from './desktop.module.css';

export interface NextAction {
  label: string;
  disabled: boolean;
  /** Пояснение, почему кнопка недоступна. */
  note?: string;
}

interface Props {
  choice: ChoiceBeat | null;
  hintUsed: boolean;
  onPick: (optionId: string) => void;
  onHint: () => void;
  next: NextAction | null;
  onNext: () => void;
}

/** Карточка под редактором: вопрос узла с вариантами и «Спросить Данияра», либо кнопка «Далее». */
export function ActionCard({ choice, hintUsed, onPick, onHint, next, onNext }: Props) {
  if (choice) {
    return (
      <section className={styles.action} data-pane="all" aria-label="Выбор" data-node={choice.node}>
        <h2 className={styles.question}>{choice.question}</h2>
        <div className={styles.options} role="group" aria-label={choice.question}>
          {choice.options.map((o, i) => (
            <button
              key={o.id}
              type="button"
              className={styles.option}
              data-mono={o.mono ? '' : undefined}
              data-option={o.id}
              onClick={() => onPick(o.id)}
            >
              <span className={styles.key} aria-hidden="true">
                {i + 1}
              </span>
              <span>{o.label}</span>
            </button>
          ))}
        </div>
        {choice.kind === 'choice' ? (
          <button type="button" className={styles.hint} onClick={onHint} disabled={hintUsed} data-hint>
            <span aria-hidden="true">✦</span>
            {hintUsed ? 'Подсказка Данияра — в чате' : 'Спросить Данияра'}
          </button>
        ) : null}
      </section>
    );
  }
  if (!next) return null;
  return (
    <section className={styles.action} data-pane="all" aria-label="Продолжить">
      <div className={styles.nextRow}>
        <Button tone="primary" onClick={onNext} disabled={next.disabled} data-next>
          {next.label}
        </Button>
        <span className={styles.keys}>{next.note ?? 'или → / Enter'}</span>
      </div>
    </section>
  );
}
