import type { EpisodeProgress, LayerState, TaskId } from '@/story';
import deskStyles from '@/desktop/desktop.module.css';
import { EXPLAIN_INNER, LEVEL_MAX, NODE_TITLES, TASK_IDS, TASK_LABEL, cupsText } from './layer';
import { useFlash } from './useLayer';
import styles from './game.module.css';

export function Cup({ full }: { full: boolean }) {
  return (
    <svg className={styles.cup} viewBox="0 0 28 26" aria-hidden="true" data-cup={full ? 'full' : 'empty'}>
      <path
        d="M4 9h15v5.5a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6z M19 11h2a3 3 0 0 1 0 6h-2"
        fill={full ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {full ? <path d="M9 2.5c-1 1.2 1 2 0 3.5m5-3.5c-1 1.2 1 2 0 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" /> : null}
    </svg>
  );
}

/** Встроенная форма: статус Гульнар апай (три чашки) в шапке окна чата. */
export function ChatStatus({ progress }: { progress: EpisodeProgress }) {
  const flash = useFlash(progress, 'mood');
  const level = progress.layer?.state.level ?? LEVEL_MAX;
  return (
    <span
      key={flash.n}
      className={`${styles.headStatus} ${flash.on ? styles.flash : ''}`}
      role="img"
      aria-label={`Статус Гульнар апай: ${cupsText(level)}, ${level} из ${LEVEL_MAX}`}
      data-layer="cups"
      data-level={level}
      data-flash={flash.on ? '' : undefined}
    >
      <span className={styles.headName}>Гульнар апай</span>
      {Array.from({ length: LEVEL_MAX }, (_, i) => (
        <Cup key={i} full={i < level} />
      ))}
    </span>
  );
}

function taskText(id: TaskId, state: LayerState): string {
  const t = state.tasks[id];
  const label = TASK_LABEL[id];
  if (t.state === 'done') return `✓ ${label}${t.fixed && id === 'discounts' ? ' (с правкой)' : ''}`;
  if (t.state === 'pending') return `${label} — написано, ждёт проверки`;
  if (t.state === 'warn') return `${label} — с жалобами`;
  return label;
}

/** Встроенная форма: задачи, «Без правок» и пояснение в заметках Аружан. */
export function InnerNotes({ progress }: { progress: EpisodeProgress }) {
  const tasks = useFlash(progress, 'tasks');
  const score = useFlash(progress, 'score');
  const layer = progress.layer;
  if (!layer) return null;
  const { state } = layer;
  const clean = state.firstTry.length > 0 ? state.firstTry.map((n) => NODE_TITLES[n]).join(', ') : '—';
  return (
    <div className={styles.layerLines} data-layer="notes">
      <p className={deskStyles.label}>Задачи дня</p>
      <p
        key={`t${tasks.n}`}
        className={`${styles.tasksLine} ${styles.flashBlock} ${tasks.on ? styles.flash : ''}`}
        data-layer="tasks"
        data-flash={tasks.on ? '' : undefined}
      >
        {TASK_IDS.map((id, i) => {
          const s = state.tasks[id].state;
          const cls = s === 'done' ? styles.taskDone : s === 'pending' ? styles.taskPending : s === 'warn' ? styles.taskWarn : undefined;
          return (
            <span key={id}>
              {i > 0 ? ' · ' : ''}
              <span className={cls} data-task={id} data-state={s}>
                {taskText(id, state)}
              </span>
            </span>
          );
        })}
      </p>
      <p
        key={`s${score.n}`}
        className={`${styles.flashBlock} ${score.on ? styles.flash : ''}`}
        data-layer="firsttry"
        data-flash={score.on ? '' : undefined}
      >
        Без правок: {clean}
      </p>
      <p className={`${deskStyles.note} ${styles.explain}`} data-layer="explain">
        {EXPLAIN_INNER}
      </p>
    </div>
  );
}
