import { useState, useSyncExternalStore } from 'react';
import type { EpisodeProgress } from '@/story/types';
import { MOOD_MAX, moodCaption, moodEvents, moodLevel } from './mood';
import { sound } from './sound';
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

function SoundToggle() {
  const muted = useSyncExternalStore(sound.subscribe, sound.isMuted);
  return (
    <button
      type="button"
      className={styles.mute}
      onClick={() => sound.setMuted(!muted)}
      aria-pressed={muted}
      aria-label={muted ? 'Включить звук' : 'Выключить звук'}
      title={muted ? 'Включить звук' : 'Выключить звук'}
      data-sound-skip
      data-sound-toggle
    >
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
        <path d="M3 8v4h3l4 3.5v-11L6 8z" fill="currentColor" />
        {muted ? (
          <path d="M13 7.5l4 5m0-5l-4 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        ) : (
          <path d="M13 7a4 4 0 010 6m2-8.5a7 7 0 010 11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        )}
      </svg>
    </button>
  );
}

/** Строка меню игрового слоя: переключатель звука и таймер. */
export function MenuExtras({ progress }: { progress: EpisodeProgress }) {
  return (
    <span className={styles.menuExtras}>
      <SoundToggle />
      <MenuTimer progress={progress} />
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

function Cup({ full }: { full: boolean }) {
  return (
    <svg className={styles.cup} viewBox="0 0 28 26" width="28" height="26" aria-hidden="true" data-cup={full ? 'full' : 'empty'}>
      <path
        d="M4 9h15v5.5a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6z M19 11h2a3 3 0 0 1 0 6h-2"
        fill={full ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {full ? <path d="M9 2.5c-1 1.2 1 2 0 3.5m5-3.5c-1 1.2 1 2 0 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" /> : null}
    </svg>
  );
}

/** «Настроение Гульнар»: три чашки и строка о последнем изменении. Выводится из хода эпизода, поэтому переживает перезагрузку. */
function Mood({ progress }: { progress: EpisodeProgress }) {
  const events = moodEvents(progress);
  const level = moodLevel(events);
  const caption = moodCaption(events);
  // анимируем только изменение на экране, но не состояние, восстановленное после перезагрузки
  const [seen, setSeen] = useState(level);
  const [anim, setAnim] = useState<{ dir: 'down' | 'up'; n: number } | null>(null);
  if (seen !== level) {
    setSeen(level);
    setAnim({ dir: level < seen ? 'down' : 'up', n: (anim?.n ?? 0) + 1 });
  }
  return (
    <section
      className={`${styles.card} ${styles.mood}`}
      aria-label={`Настроение Гульнар: ${level} из ${MOOD_MAX}`}
      data-widget="mood"
      data-level={level}
    >
      <h2 className={styles.title}>Настроение Гульнар</h2>
      <div className={styles.cups} key={anim?.n ?? 0} data-anim={anim?.dir}>
        {Array.from({ length: MOOD_MAX }, (_, i) => (
          <span key={i} className={styles.cupSlot}>
            <Cup full={i < level} />
          </span>
        ))}
      </div>
      <p className={styles.moodCaption} role="status" aria-live="polite" data-mood-caption>
        {caption}
      </p>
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
      <Mood progress={progress} />
      <Ring progress={progress} />
    </>
  );
}
