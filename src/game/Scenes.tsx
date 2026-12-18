import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/ui';
import type { GateProps } from '@/story';
import { BOT_NAME_MAX, saveBotName } from './botName';
import styles from './game.module.css';

function useBotNameForm({ session, log, proceed }: GateProps) {
  const [value, setValue] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  // фокус без прокрутки: окно чата не должно прыгать
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = saveBotName(session, value);
    if (name.length > 0) log({ type: 'bot_named', data: { length: name.length } });
    proceed();
  };
  return { value, setValue, ref, submit };
}

/** Встроенная форма: Гульнар апай спрашивает прямо в чате, поле ввода — в конце переписки. */
export function BotNameInChat(props: GateProps) {
  const { value, setValue, ref, submit } = useBotNameForm(props);
  return (
    <form className={styles.inChat} onSubmit={submit} aria-label="Имя бота" data-scene="bot-name" data-form="inner">
      <p className={styles.who}>Гульнар апай</p>
      <p className={styles.bubble}>Как назовём бота?</p>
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
  );
}

/** Внешняя форма: системное окно «Назови своего бота» поверх рабочего стола. */
export function BotNameWindow(props: GateProps) {
  const { value, setValue, ref, submit } = useBotNameForm(props);
  return (
    <div className={styles.scene}>
      <form className={styles.sheet} onSubmit={submit} role="dialog" aria-label="Назови своего бота" data-scene="bot-name" data-form="outer">
        <p className={styles.badge}>Назови своего бота</p>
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
