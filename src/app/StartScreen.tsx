import { useFilmContext } from './filmContext';
import { Button } from '@/ui';
import styles from './app.module.css';

export function StartScreen() {
  const { film } = useFilmContext();
  return (
    <section className={styles.start} data-scene="start">
      <h1 className={styles.filmTitle}>CODE: OFFLINE</h1>
      <p className={styles.lede}>Станция ORBIT-7 перестала отвечать. Разберись в её программе вместе с NOVA и ATLAS.</p>
      <div className={styles.startRow}>
        <Button tone="primary" onClick={() => film.getState().start()}>
          Начать
        </Button>
        <span className={styles.hint}>Пробел — пауза · → или Enter — далее</span>
      </div>
    </section>
  );
}
