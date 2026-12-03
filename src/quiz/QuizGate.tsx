import styles from './quiz.module.css';

export function QuizGate({ sessionId }: { sessionId: string }) {
  return (
    <section className={styles.gate} data-scene="quiz">
      <h1 className={styles.title}>Фильм завершён. Далее — итоговый тест.</h1>
      <p className={styles.note}>Тест пока не подключён.</p>
      <dl className={styles.meta}>
        <dt>Код сеанса</dt>
        <dd className={styles.id}>{sessionId}</dd>
      </dl>
    </section>
  );
}
