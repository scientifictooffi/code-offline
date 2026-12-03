import { useState } from 'react';
import { createLocalSink, downloadText, toCsv, toJson } from '@/analytics';
import { Button } from '@/ui';
import styles from './app.module.css';

export function DataPage() {
  const [sink] = useState(() => createLocalSink());
  const [sessions, setSessions] = useState(() => sink.list());

  const clear = () => {
    if (!window.confirm('Удалить все сохранённые сеансы с этого устройства?')) return;
    sink.clear();
    setSessions(sink.list());
  };

  return (
    <main className={styles.data}>
      <h1 className={styles.dataTitle}>Сеансы</h1>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">id</th>
            <th scope="col">variant</th>
            <th scope="col">startedAt</th>
            <th scope="col">events</th>
            <th scope="col">finished</th>
          </tr>
        </thead>
        <tbody>
          {sessions.length === 0 ? (
            <tr>
              <td colSpan={5} className={styles.empty}>
                Нет сохранённых сеансов.
              </td>
            </tr>
          ) : (
            sessions.map((s) => (
              <tr key={s.id}>
                <td>{s.id}</td>
                <td>{s.variant}</td>
                <td>{s.startedAt}</td>
                <td>{s.events.length}</td>
                <td>{s.events.some((e) => e.type === 'film_completed') ? 'yes' : 'no'}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <div className={styles.actions}>
        <Button onClick={() => downloadText('code-offline.csv', 'text/csv;charset=utf-8', toCsv(sessions))}>
          Скачать CSV
        </Button>
        <Button onClick={() => downloadText('code-offline.json', 'application/json', toJson(sessions))}>
          Скачать JSON
        </Button>
        <Button onClick={clear}>Очистить</Button>
      </div>
    </main>
  );
}
