import type { EpisodeProgress } from '@/story/types';
import { TASKS, doneTasks, ringCount, untilOpening } from './tasks';
import styles from './game.module.css';

/** Таймер в строке меню: 18:00 минус время истории (не реальное). */
export function MenuTimer({ progress }: { progress: EpisodeProgress }) {
  return (
    <span className={styles.timer} data-timer>
      до открытия {untilOpening(progress.clock)}
    </span>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Tracker({ progress }: { progress: EpisodeProgress }) {
  const done = doneTasks(progress);
  const current = TASKS.find((t) => !done[t.id])?.id ?? null;
  const secretOpen = progress.sceneOpen;
  return (
    <section className={`${styles.card} ${styles.tracker}`} aria-label="Задачи дня" data-widget="tracker">
      <h2 className={styles.title}>Задачи дня</h2>
      <ul className={styles.tasks}>
        {TASKS.map((t) => {
          const state = done[t.id] ? 'done' : t.id === current ? 'current' : 'todo';
          return (
            <li key={t.id} className={styles.task} data-task={t.id} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
              <span className={styles.mark} aria-hidden="true">
                {state === 'done' ? <Check /> : null}
              </span>
              <span>{t.label}</span>
              {state === 'done' ? <span className={styles.sr}>выполнено</span> : null}
            </li>
          );
        })}
        <li className={styles.task} data-task="secret" data-state={secretOpen ? 'open' : 'locked'}>
          <span className={`${styles.mark} ${styles.secretMark}`} aria-hidden="true">
            {secretOpen ? '★' : ''}
          </span>
          <span>{secretOpen ? 'Секретная задача: проект «Доставка»' : 'Секретная задача'}</span>
          {!secretOpen ? <span className={styles.sr}>закрыто</span> : null}
        </li>
      </ul>
    </section>
  );
}

const R = 30;
const C = 2 * Math.PI * R;

function Ring({ progress }: { progress: EpisodeProgress }) {
  const n = ringCount(progress);
  return (
    <section className={`${styles.card} ${styles.ring}`} aria-label={`Сдано с первого раза: ${n} из 2`} data-widget="ring">
      <svg className={styles.dial} viewBox="0 0 76 76" aria-hidden="true">
        <circle cx="38" cy="38" r={R} className={styles.track} />
        <circle
          cx="38"
          cy="38"
          r={R}
          className={styles.arc}
          strokeDasharray={`${(C * n) / 2} ${C}`}
          transform="rotate(-90 38 38)"
        />
        <text x="38" y="44" textAnchor="middle" className={styles.count} data-count>
          {n}/2
        </text>
      </svg>
      <div className={styles.ringText}>
        <span>Сдано с первого раза</span>
        <span className={styles.botLabel}>Бот</span>
        <strong className={styles.botName} data-bot-name>
          {progress.botName}
        </strong>
      </div>
    </section>
  );
}

/** Правая колонка рабочего стола: трекер задач дня и кольцо «Сдано с первого раза». */
export function Widgets({ progress }: { progress: EpisodeProgress }) {
  return (
    <>
      <Tracker progress={progress} />
      <Ring progress={progress} />
    </>
  );
}
