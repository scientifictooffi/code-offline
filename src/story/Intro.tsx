import { useEffect, useRef } from 'react';
import { Button } from '@/ui';
import deskStyles from '@/desktop/desktop.module.css';
import type { LogEvent } from '@/data/events';
import styles from './Intro.module.css';

const CAST = [
  { name: 'Аружан', chip: 'это вы', text: 'Джуниор-веб-разработчица, Python видит впервые. Решения за неё принимаете вы.', you: true },
  { name: 'Гульнар апай', chip: 'заказчица', text: 'Владелица кофейни.', you: false },
  { name: 'Данияр', chip: 'ментор', text: 'Ментор Аружан. Он в самолёте и помогает короткими видео.', you: false },
];

interface Props {
  log: LogEvent;
  onDone: () => void;
}

/** Вводный экран перед первой репликой эпизода 1. Пока открыт, клавиши истории выключены (см. EpisodeStep). */
export function Intro({ log, onDone }: Props) {
  const close = () => {
    log({ type: 'intro_done', data: {} });
    onDone();
  };
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  const card = useRef<HTMLElement>(null);
  const shown = useRef(false);
  useEffect(() => {
    // фокус на кнопку без прокрутки: на низком экране карточка должна открываться с заголовка
    card.current?.querySelector<HTMLButtonElement>('[data-intro-next]')?.focus({ preventScroll: true });
    if (shown.current) return;
    shown.current = true;
    log({ type: 'intro_shown', data: {} });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- показ пишется один раз
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      // Enter на кнопке сработает как click
      const onButton = e.target instanceof HTMLElement && e.target.tagName === 'BUTTON';
      if (e.key === 'ArrowRight' || (e.key === 'Enter' && !onButton)) {
        e.preventDefault();
        closeRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={styles.overlay}>
      <section
        ref={card}
        className={`${deskStyles.win} ${deskStyles.light} ${styles.card}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="intro-title"
        data-scene="intro"
      >
        <header className={deskStyles.bar}>
          <span className={deskStyles.dots} aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>Кофейня «Сәт»</span>
        </header>
        <div className={`${deskStyles.body} ${styles.body}`}>
          <p className={styles.kicker}>Кофейня «Сәт» · день открытия</p>
          <h1 id="intro-title" className={styles.title}>
            Бот к открытию
          </h1>
          <p className={styles.lead}>
            Сегодня в 18:00 открывается кофейня «Сәт». До открытия нужно сделать Telegram-бота: он здоровается с гостями,
            принимает заказ и считает скидки.
          </p>
          <ul className={styles.cast}>
            {CAST.map((c) => (
              <li key={c.name} className={styles.person} data-you={c.you ? '' : undefined}>
                <span className={styles.avatar} aria-hidden="true">
                  {c.name[0]}
                </span>
                <span className={styles.who}>
                  <span className={styles.nameRow}>
                    <b>{c.name}</b>
                    <span className={styles.chip}>{c.chip}</span>
                  </span>
                  <span className={styles.role}>{c.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className={styles.ask}>Начинаем?</p>
          <div className={deskStyles.nextRow}>
            <Button tone="primary" onClick={close} data-intro-next>
              Далее
            </Button>
            <span className={deskStyles.keys}>или → / Enter</span>
          </div>
        </div>
      </section>
    </div>
  );
}
