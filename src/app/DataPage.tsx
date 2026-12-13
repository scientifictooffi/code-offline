import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { readDataConfig } from '@/data/config';
import { downloadText, eventsToCsv, toCsv, toJson } from '@/data/export';
import { createJournal } from '@/data/journal';
import { Button, PaperWindow } from '@/ui';
import styles from './app.module.css';

/** Ключ из адреса совпадает с VITE_DATA_KEY. Пустой ключ в сборке закрывает страницу совсем. */
export function isDataKeyValid(provided: string | null, expected: string): boolean {
  return expected !== '' && provided === expected;
}

/** Служебная страница: только по ?key=<VITE_DATA_KEY>, без кнопки «Очистить». */
export function DataRoute() {
  const [params] = useSearchParams();
  if (!isDataKeyValid(params.get('key'), readDataConfig().key)) return <Navigate to="/" replace />;
  return <DataPage />;
}

function DataPage() {
  const [entries] = useState(() => createJournal(window.localStorage).list());
  return (
    <PaperWindow title="Сеансы этого браузера">
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">session_id</th>
              <th scope="col">nickname</th>
              <th scope="col">cell</th>
              <th scope="col">is_test</th>
              <th scope="col">step</th>
              <th scope="col">events</th>
              <th scope="col">finished</th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={7}>Нет сохранённых сеансов.</td>
              </tr>
            ) : (
              entries.map(({ session, events }) => (
                <tr key={session.sessionId}>
                  <td>{session.sessionId.slice(0, 8)}</td>
                  <td>{session.nickname ?? ''}</td>
                  <td>{session.cell}</td>
                  <td>{String(session.isTest)}</td>
                  <td>{session.step}</td>
                  <td>{events.length}</td>
                  <td>{String(session.finished)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className={styles.actions}>
        <Button onClick={() => downloadText('bot-sessions.csv', 'text/csv;charset=utf-8', toCsv(entries))}>
          Скачать сеансы CSV
        </Button>
        <Button onClick={() => downloadText('bot-events.csv', 'text/csv;charset=utf-8', eventsToCsv(entries))}>
          Скачать события CSV
        </Button>
        <Button onClick={() => downloadText('bot-sessions.json', 'application/json', toJson(entries))}>
          Скачать JSON
        </Button>
      </div>
    </PaperWindow>
  );
}
