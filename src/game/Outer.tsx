import { useState } from 'react';
import type { EpisodeProgress, TaskId, TaskStatus } from '@/story';
import { LEVEL_MAX, EXPLAIN_OUTER, SECRET_PHRASE, TASK_IDS, TASK_LABEL, missionsDone, points, timerText } from './layer';
import { useFlash, useToasts } from './useLayer';
import styles from './game.module.css';

function chipText(id: TaskId, t: TaskStatus): string {
  const label = TASK_LABEL[id];
  if (t.state === 'done') return `✓ ${label}`;
  if (t.state === 'pending') return `${label} — на проверке`;
  if (t.state === 'warn') return `${label} ⚠`;
  return label;
}

/** Внешняя форма: панель над чатом (миссии, очки, рейтинг заказчика, таймер) и всплывающие окна у чата. */
export function OuterPanel({ progress }: { progress: EpisodeProgress }) {
  const tasks = useFlash(progress, 'tasks');
  const score = useFlash(progress, 'score');
  const mood = useFlash(progress, 'mood');
  const time = useFlash(progress, 'time');
  const toasts = useToasts(progress);
  const [hintClosed, setHintClosed] = useState(false);
  const [cardClosed, setCardClosed] = useState(false);
  const layer = progress.layer;
  if (!layer) return null;
  const { state, events } = layer;
  const cls = (f: { on: boolean }) => (f.on ? styles.flash : undefined);
  const secret = events.some((e) => e.secret);
  // подсказка у панели видна, пока участник не ответил на первый учебный узел эпизода
  const hint = !hintClosed && Object.keys(progress.nodes).length === 0;

  return (
    <section className={styles.panel} aria-label="Миссии" data-layer="panel">
      <div className={styles.panelTop}>
        <strong key={`t${tasks.n}`} className={`${styles.flashBlock} ${cls(tasks) ?? ''}`} data-layer="missions" data-flash={tasks.on ? '' : undefined}>
          МИССИИ {missionsDone(state)}/{TASK_IDS.length}
        </strong>
        <span
          key={`c${time.n}`}
          className={`${styles.panelTimer} ${cls(time) ?? ''}`}
          data-layer="timer"
          data-flash={time.on ? '' : undefined}
          aria-label={`До открытия ${timerText(state.clock)}`}
        >
          {timerText(state.clock)}
        </span>
      </div>
      <ul key={`m${tasks.n}`} className={`${styles.chips} ${cls(tasks) ?? ''}`} aria-label="Список миссий">
        {TASK_IDS.map((id) => (
          <li key={id} className={styles.chip} data-task={id} data-state={state.tasks[id].state}>
            {chipText(id, state.tasks[id])}
          </li>
        ))}
      </ul>
      <div className={styles.panelRow}>
        <span key={`s${score.n}`} className={cls(score)} data-layer="score" data-flash={score.on ? '' : undefined}>
          Очки: {points(state)} · сдано с первого раза {state.firstTry.length}/2
        </span>
        <span key={`r${mood.n}`} className={cls(mood)} data-layer="rating" data-level={state.level} data-flash={mood.on ? '' : undefined}>
          Рейтинг заказчика: {state.level}/{LEVEL_MAX}
        </span>
      </div>
      {hint ? (
        <p className={styles.hint} data-layer="hint">
          <span>{EXPLAIN_OUTER}</span>
          <button type="button" className={styles.close} onClick={() => setHintClosed(true)} aria-label="Скрыть подсказку">
            ×
          </button>
        </p>
      ) : null}
      {secret && !cardClosed ? (
        <div className={styles.card} role="status" data-layer="secret-card">
          <div>
            <b>Достижение разблокировано: Будущий тимлид</b>
            {SECRET_PHRASE}
          </div>
          <button type="button" className={styles.close} onClick={() => setCardClosed(true)} aria-label="Закрыть карточку">
            ×
          </button>
        </div>
      ) : null}
      <div className={styles.toasts} aria-live="polite">
        {toasts.map((t) => (
          <p key={t.key} className={styles.toast} data-tone={t.tone} data-toast>
            {t.text}
          </p>
        ))}
      </div>
    </section>
  );
}
