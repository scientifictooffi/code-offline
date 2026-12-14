import { useEffect, useMemo } from 'react';
import { Button, CodeBlock, renderInline } from '@/ui';
import deskStyles from '@/desktop/desktop.module.css';
import type { BonusProps } from '@/story/extensions';
import { hash, mulberry32 } from '@/tests/logic';
import { BONUS, type BonusOption } from './bonusQuestions';
import styles from './game.module.css';

/** Порядок вариантов зависит от участника и узла, а не от случая: после перезагрузки тот же. */
export function shuffledOptions(options: BonusOption[], sessionId: string, node: string): BonusOption[] {
  const rnd = mulberry32(hash(`${sessionId}:bonus:${node}`));
  const arr = [...options];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Дополнительный вопрос после объяснения узла: одна попытка, без повтора. */
export function BonusCard({ node, session, answer, onAnswer, nextLabel, onNext }: BonusProps) {
  const q = node === 'N5' ? null : BONUS[node];
  const options = useMemo(() => (q ? shuffledOptions(q.options, session.sessionId, node) : []), [q, session.sessionId, node]);

  useEffect(() => {
    if (!q || answer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const i = Number(e.key) - 1;
      if (!Number.isInteger(i) || i < 0 || i >= options.length) return;
      e.preventDefault();
      onAnswer({ option: options[i].id, correct: options[i].id === q.correct });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, answer, options, onAnswer]);

  if (!q) return null;
  const right = q.options.find((o) => o.id === q.correct);

  return (
    <section className={deskStyles.action} data-pane="all" aria-label="Дополнительный вопрос" data-bonus={node}>
      <p className={styles.bonusTag}>Бонус · вернуть настроение Гульнар</p>
      <h2 className={deskStyles.question}>{q.prompt}</h2>
      <CodeBlock code={q.code} />
      <div className={deskStyles.options} role="group" aria-label={q.prompt}>
        {options.map((o, i) => {
          const state = !answer ? undefined : o.id === q.correct ? 'right' : o.id === answer.option ? 'wrong' : 'idle';
          return (
            <button
              key={o.id}
              type="button"
              className={`${deskStyles.option} ${styles.bonusOption}`}
              data-option={o.id}
              data-state={state}
              disabled={answer !== null}
              onClick={() => onAnswer({ option: o.id, correct: o.id === q.correct })}
            >
              <span className={deskStyles.key} aria-hidden="true">
                {i + 1}
              </span>
              <span>{renderInline(o.text)}</span>
            </button>
          );
        })}
      </div>
      {answer ? (
        <div className={styles.bonusResult} role="status" data-result={answer.correct ? 'right' : 'wrong'}>
          <p className={styles.bonusVerdict}>
            {answer.correct ? 'Верно! Настроение Гульнар поднялось.' : 'Не совсем. Настроение осталось прежним.'}
          </p>
          {answer.correct ? null : (
            <p className={styles.bonusWhy}>
              Верный ответ: {right ? renderInline(right.text) : null}. {q.why}
            </p>
          )}
          <div className={deskStyles.nextRow}>
            <Button tone="primary" onClick={onNext} autoFocus data-next>
              {nextLabel}
            </Button>
            <span className={deskStyles.keys}>или → / Enter</span>
          </div>
        </div>
      ) : null}
    </section>
  );
}
