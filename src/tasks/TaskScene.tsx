import { useState } from 'react';
import type { Question, TaskNode } from '@/scenario/types';
import { isTaskComplete } from '@/engine';
import { useFilm, useFilmContext } from '@/app/filmContext';
import { Button, CodeBlock, DialogueLine, renderInline } from '@/ui';
import styles from './tasks.module.css';

/** Метка для выбора тестового значения: первая строка кода вопроса, например «battery = 30». */
export function questionLabel(question: Question): string {
  return question.code.split('\n').find((l) => l.trim() !== '') ?? question.id;
}

export function TaskScene({ node }: { node: TaskNode }) {
  const { film } = useFilmContext();
  const { task } = node;
  const progress = useFilm((s) => s.tasks[task.id].questions);
  const complete = useFilm((s) => isTaskComplete(s, task));
  const multi = task.questions.length > 1;
  const fix = task.kind === 'fix-operator';

  const [activeId, setActiveId] = useState(task.questions[0].id);
  const [wrongIds, setWrongIds] = useState<Record<string, string[]>>({});
  const [picked, setPicked] = useState<string | null>(null);

  const question = task.questions.find((q) => q.id === activeId) ?? task.questions[0];
  const state = progress[question.id];
  const closed = state.status !== 'open';
  const wrong = wrongIds[question.id] ?? [];
  const correctOption = question.options.find((o) => o.id === question.correctId);
  // «Верно…» ATLAS произносит, только если ни один ответ не был показан системой.
  const anyRevealed = task.questions.some((q) => progress[q.id].status === 'revealed');

  const submit = (optionId: string) => {
    const result = film.getState().answer(question.id, optionId);
    if (result === 'wrong' || result === 'revealed') {
      setWrongIds((w) => ({ ...w, [question.id]: [...(w[question.id] ?? []), optionId] }));
    }
    setPicked(null);
  };

  const slotOption = closed ? correctOption : question.options.find((o) => o.id === picked);
  const slot = fix
    ? { value: slotOption?.label ?? null, status: closed ? ('ok' as const) : undefined }
    : undefined;

  const selectQuestion = (id: string) => {
    setActiveId(id);
    setPicked(null);
  };

  return (
    <section className={styles.task} data-node={node.id} data-scene="task">
      {node.lines.length > 0 ? (
        <div className={styles.intro}>
          {node.lines.map((line, i) => (
            <DialogueLine key={i} line={line} />
          ))}
        </div>
      ) : null}
      <header className={styles.head}>
        <h2 className={styles.heading}>{task.heading}</h2>
        <p className={styles.instruction}>{task.instruction}</p>
      </header>

      <div className={styles.columns}>
        <div className={styles.codeColumn}>
          {multi ? (
            <div className={styles.selector} role="group" aria-label="Тестовое значение">
              {task.questions.map((q) => {
                const done = progress[q.id].status !== 'open';
                return (
                  <button
                    key={q.id}
                    type="button"
                    className={styles.segment}
                    aria-pressed={q.id === question.id}
                    onClick={() => selectQuestion(q.id)}
                  >
                    <span className={styles.segmentLabel}>{questionLabel(q)}</span>
                    {done ? <span className={styles.checked}>проверено</span> : null}
                  </button>
                );
              })}
            </div>
          ) : null}
          <CodeBlock key={question.id} code={question.code} slot={slot} />
        </div>

        <div className={styles.questionColumn}>
          <p className={styles.prompt}>{question.prompt}</p>
          <ol className={styles.answers} data-kind={fix ? 'operators' : 'outputs'}>
            {question.options.map((option, i) => {
              const isWrong = wrong.includes(option.id);
              const isCorrectMark = closed && option.id === question.correctId;
              // Неверный вариант остаётся доступным: по сценарию вторая ошибка возможна и ведёт к показу ответа.
              const disabled = closed;
              const cls = [
                fix ? styles.operator : styles.answer,
                isWrong ? styles.wrong : '',
                isCorrectMark ? styles.correct : '',
                fix && picked === option.id ? styles.picked : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <li key={option.id}>
                  <button
                    type="button"
                    className={cls}
                    disabled={disabled}
                    aria-pressed={fix ? picked === option.id : undefined}
                    onClick={() => (fix ? setPicked(option.id) : submit(option.id))}
                  >
                    {fix ? null : <span className={styles.answerNumber}>{i + 1}</span>}
                    <span className={fix ? undefined : styles.answerLabel}>{option.label}</span>
                    {isCorrectMark ? <span className={styles.mark}>верно</span> : null}
                  </button>
                </li>
              );
            })}
          </ol>
          {fix && !closed ? (
            <div className={styles.submitRow}>
              <Button tone="primary" disabled={picked === null} onClick={() => picked && submit(picked)}>
                Проверить
              </Button>
            </div>
          ) : null}

          <div className={styles.feedback} aria-live="polite" data-feedback>
            {state.status === 'open' && state.mistakes > 0 ? (
              <>
                <p className={styles.fault}>{task.wrongNote}</p>
                {state.hintShown ? <DialogueLine line={task.hint} /> : null}
              </>
            ) : null}
            {state.status === 'revealed' ? <p className={styles.reveal}>{renderInline(question.reveal)}</p> : null}
            {state.status === 'solved' && !fix && correctOption ? (
              <p className={styles.output}>
                <span aria-hidden="true">&gt;&gt;&gt; </span>
                {correctOption.label}
              </p>
            ) : null}
            {complete && !anyRevealed ? <DialogueLine line={task.success} /> : null}
          </div>

          {complete ? (
            <div className={styles.submitRow}>
              <Button tone="primary" onClick={() => film.getState().advance()}>
                {task.runLabel ?? 'Продолжить'}
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
