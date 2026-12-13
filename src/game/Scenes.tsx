import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/ui';
import type { BeforeCompleteProps, GateProps } from '@/story/extensions';
import { BOT_NAME_MAX, saveBotName } from './botName';
import styles from './game.module.css';

/** Гүлнар апай просит назвать бота. Пока фокус в поле, клавиши истории не срабатывают (шаг в этот момент на паузе). */
export function BotNameScene({ session, log, proceed }: GateProps) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = saveBotName(session, value);
    if (name.length > 0) log({ type: 'bot_named', data: { length: name.length } });
    proceed();
  };

  return (
    <div className={styles.scene}>
      <form className={styles.sheet} onSubmit={submit} role="dialog" aria-label="Имя бота" data-scene="bot-name">
        <p className={styles.who}>Гүлнар апай</p>
        <p className={styles.bubble}>Кстати, как назовём бота? Придумай ему имя!</p>
        <div className={styles.form}>
          <input
            ref={ref}
            className={styles.input}
            value={value}
            maxLength={BOT_NAME_MAX}
            onChange={(e) => setValue(e.target.value)}
            aria-label="Имя бота"
            placeholder="Например, Кофебро"
            autoComplete="off"
            data-bot-input
          />
          <Button tone="primary" type="submit" data-bot-submit>
            Назвать
          </Button>
        </div>
        <p className={styles.hintLine}>До {BOT_NAME_MAX} символов. Можно оставить пустым: бот останется «Сәт Bot».</p>
      </form>
    </div>
  );
}

/** Секретная задача: короткая сцена в конце игрового эпизода. */
export function SecretScene({ proceed }: BeforeCompleteProps) {
  return (
    <div className={styles.scene}>
      <section className={styles.sheet} role="dialog" aria-label="Секретная задача" data-scene="secret">
        <p className={styles.badge}>★ Секретная задача открыта</p>
        <p className={styles.who}>Данияр · ментор</p>
        <p className={styles.bubble}>
          Слушай, ты сегодня всё сдала с первого раза. На следующей неделе у меня новый проект — бот для доставки.
          Хочешь вести его сама?
        </p>
        <p className={styles.who} style={{ alignSelf: 'flex-end' }}>
          Аружан
        </p>
        <p className={`${styles.bubble} ${styles.mine}`}>Хочу!</p>
        <div className={styles.form}>
          <Button autoFocus tone="primary" onClick={() => proceed({ secret_task: true })} data-next>
            Далее
          </Button>
        </div>
      </section>
    </div>
  );
}
