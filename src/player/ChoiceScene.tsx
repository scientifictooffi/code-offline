import { useEffect } from 'react';
import type { ChoiceNode } from '@/scenario/types';
import { useFilmContext } from '@/app/filmContext';
import { DialogueLine } from '@/ui';
import styles from './player.module.css';

export function ChoiceScene({ node }: { node: ChoiceNode }) {
  const { film } = useFilmContext();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const option = node.options[Number(e.key) - 1];
      if (option) film.getState().choose(option.id);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [film, node]);

  return (
    <section className={styles.choice} data-node={node.id} data-scene="choice">
      <div aria-live="polite">
        {node.lines.map((line, i) => (
          <DialogueLine key={i} line={line} />
        ))}
      </div>
      <h2 className={styles.prompt}>{node.prompt}</h2>
      <ol className={styles.options}>
        {node.options.map((option, i) => (
          <li key={option.id}>
            <button type="button" className={styles.option} onClick={() => film.getState().choose(option.id)}>
              <span className={styles.optionNumber}>{i + 1}</span>
              <span>
                <span className={styles.optionLabel}>{option.label}</span>
                {option.detail ? <span className={styles.optionDetail}>{option.detail}</span> : null}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
