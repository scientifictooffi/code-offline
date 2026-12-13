import { useEffect, useRef, type ReactNode } from 'react';
import { CodeBlock } from '@/ui';
import { DOCS } from '@/story/scripts/docs';
import type { ChatItem, DocId, Speaker, TermLine, View, VideoNo } from '@/story/types';
import styles from './desktop.module.css';

function Dots() {
  return (
    <span className={styles.dots} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

interface WinProps {
  title: string;
  tone: 'light' | 'dark';
  mono?: boolean;
  children: ReactNode;
  label?: string;
  dataPane?: string;
}

export function GlassWindow({ title, tone, mono, children, label, dataPane }: WinProps) {
  return (
    <section
      className={`${styles.win} ${tone === 'dark' ? styles.dark : styles.light}`}
      aria-label={label ?? title}
      data-pane={dataPane}
    >
      <header className={styles.bar}>
        <Dots />
        <span className={mono ? styles.mono : undefined}>{title}</span>
      </header>
      {children}
    </section>
  );
}

const NAMES: Record<Exclude<Speaker, 'bot'>, string> = {
  gulnar: 'Гүлнар апай',
  daniyar: 'Данияр · ментор',
  aruzhan: 'Аружан',
  timur: 'Тимур',
  erbol: 'Ербол ата',
  aigerim: 'Айгерим',
  guest: 'Гость',
};

interface ChatProps {
  items: ChatItem[];
  botName: string;
  videoPct: Record<string, number>;
  videoDone: Record<string, boolean>;
  onOpenVideo: (n: VideoNo) => void;
}

export function ChatWindow({ items, botName, videoPct, videoDone, onOpenVideo }: ChatProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [items.length]);

  return (
    <GlassWindow title="Кофейня «Сәт»" tone="light" dataPane="chat">
      <div className={styles.body} ref={bodyRef} role="log" aria-live="polite">
        <div className={styles.chat}>
          {items.map((item, i) => {
            if (item.kind === 'narr') {
              return (
                <p key={i} className={styles.narr}>
                  {item.text}
                </p>
              );
            }
            if (item.kind === 'reaction') {
              return (
                <p key={i} className={styles.reaction} data-reaction>
                  <span aria-hidden="true">👍</span> {item.text}
                </p>
              );
            }
            if (item.kind === 'video') {
              const done = videoDone[String(item.n)];
              const pct = videoPct[String(item.n)] ?? 0;
              return (
                <div key={i} className={styles.row}>
                  <span className={styles.who}>
                    {NAMES.daniyar} <span className={styles.time}>{item.time}</span>
                  </span>
                  <button
                    type="button"
                    className={styles.video}
                    onClick={() => onOpenVideo(item.n)}
                    data-video={item.n}
                    aria-label={`Видео «${item.title}», ${item.duration}. Открыть`}
                  >
                    <span className={styles.play} aria-hidden="true">
                      ▶
                    </span>
                    <span className={styles.videoTitle}>
                      {item.title} · {item.duration}
                    </span>
                    <span className={styles.videoState}>
                      {done ? 'Просмотрено' : pct > 0 ? `Просмотрено ${pct}%` : 'Нажмите, чтобы смотреть'}
                    </span>
                  </button>
                </div>
              );
            }
            const mine = item.from === 'aruzhan';
            const name = item.from === 'bot' ? botName : NAMES[item.from];
            return (
              <div key={i} className={styles.row} data-mine={mine ? '' : undefined}>
                <span className={styles.who}>
                  {name} <span className={styles.time}>{item.time}</span>
                </span>
                <span className={styles.bubble}>{item.text}</span>
              </div>
            );
          })}
        </div>
      </div>
    </GlassWindow>
  );
}

export function EditorWindow({ code }: { code: View['code'] }) {
  return (
    <GlassWindow title="bot.py" tone="dark" mono dataPane="editor" label="Редактор bot.py">
      <div className={`${styles.body} ${styles.editor}`}>
        {code ? (
          <CodeBlock code={code.text} slot={{ value: code.slot }} label="Код bot.py" />
        ) : (
          <p className={styles.empty}># пока пусто</p>
        )}
      </div>
    </GlassWindow>
  );
}

function TermRow({ line }: { line: TermLine }) {
  switch (line.k) {
    case 'cmd':
      return (
        <div>
          <span className={styles.dim}>~ % </span>
          {line.text}
        </div>
      );
    case 'ask':
      return (
        <div>
          {line.prompt}
          <span className={styles.input}>{line.answer}</span>
        </div>
      );
    case 'out':
      return <div>{line.text}</div>;
    case 'ok':
      return <div className={styles.okLine}>{line.text}</div>;
    case 'err':
      return <div className={styles.errLine}>{line.text}</div>;
    case 'table':
      return (
        <table className={styles.check} data-check>
          <thead>
            <tr>
              <th>Гость</th>
              <th>Должно быть</th>
              <th>Получилось</th>
            </tr>
          </thead>
          <tbody>
            {line.rows.map((r) => (
              <tr key={r.guest} className={r.ok ? styles.rowOk : styles.rowBad} data-row={r.ok ? 'ok' : 'bad'}>
                <td>{r.guest}</td>
                <td>{r.expected}</td>
                <td>
                  {r.got} {r.ok ? '✓' : '✗'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      );
  }
}

export function TerminalWindow({ lines }: { lines: TermLine[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);
  return (
    <GlassWindow title="Терминал" tone="dark" mono dataPane="term">
      <div className={styles.body} ref={ref} style={{ minHeight: 120 }}>
        <div className={styles.term} role="log">
          {lines.length === 0 ? <span className={styles.dim}>~ %</span> : null}
          {lines.map((l, i) => (
            <TermRow key={i} line={l} />
          ))}
        </div>
      </div>
    </GlassWindow>
  );
}

export function NotesWindow({ notes, botName, showTasks = true }: { notes: string[]; botName: string; showTasks?: boolean }) {
  return (
    <GlassWindow title="Заметки" tone="light" dataPane="notes-win">
      <div className={styles.body} data-notes>
        <div className={styles.notes}>
          {showTasks ? (
            <>
              <p className={styles.label}>Задача дня</p>
              <p className={styles.task}>Бот: приветствие → заказ → скидки. До 18:00</p>
            </>
          ) : null}
          <p className={styles.label}>Бот · {botName}</p>
          {notes.map((n, i) => (
            <p key={i} className={styles.note}>
              {n}
            </p>
          ))}
        </div>
      </div>
    </GlassWindow>
  );
}

export function DocWindow({ id }: { id: DocId }) {
  const doc = DOCS[id];
  return (
    <GlassWindow title={`${doc.title} · ${doc.file}`} tone="light" dataPane="doc-win" label={doc.title}>
      <div className={styles.body}>
        <div className={styles.docBody} data-doc={id}>
          {doc.reviews?.map((r) => (
            <div key={r.author} className={styles.review}>
              <b>
                {r.author} <span aria-label={`${r.stars} из 5`}>{'★'.repeat(r.stars)}</span>
              </b>
              <p>«{r.text}»</p>
            </div>
          ))}
          {doc.table ? (
            <table className={styles.docTable}>
              <thead>
                <tr>
                  {doc.table.head.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {doc.table.rows.map((row) => (
                  <tr key={row[0]}>
                    {row.map((c, i) => (
                      <td key={i}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  {doc.table.total.map((c, i) => (
                    <td key={i}>{c}</td>
                  ))}
                </tr>
              </tfoot>
            </table>
          ) : null}
        </div>
      </div>
    </GlassWindow>
  );
}
