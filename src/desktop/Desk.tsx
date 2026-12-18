import { useState, type ReactNode } from 'react';
import type { StoryExtensions } from '@/story/extensions';
import type { ChatItem, EpisodeProgress, Tab, View, VideoNo } from '@/story/types';
import { ChatWindow, DocWindow, EditorWindow, NotesWindow, TerminalWindow } from './Windows';
import styles from './desktop.module.css';

interface Props {
  view: View;
  /** Меняется при каждом шаге истории: по нему активная вкладка (на телефоне) переключается на окно, где идёт действие. */
  focusKey: number;
  progress: EpisodeProgress;
  ext: StoryExtensions;
  videoPct: Record<string, number>;
  videoDone: Record<string, boolean>;
  onOpenVideo: (n: VideoNo) => void;
  /** Встроенная сцена в конце чата (вопрос про имя бота, встроенная форма). */
  chatTail?: ReactNode;
  /** Карточка действия (вопрос узла или «Далее»); на телефоне закреплена внизу. */
  action: ReactNode;
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'chat', label: 'Чат' },
  { id: 'code', label: 'Код' },
  { id: 'notes', label: 'Заметки' },
];

/** Сколько раз слой менял заметки (встроенная форма): пояснение при первом появлении плюс события задач и «Без правок». */
function notesStamp(progress: EpisodeProgress): number {
  if (progress.layer?.form !== 'inner') return 0;
  return 1 + progress.layer.events.filter((e) => e.flash.includes('tasks') || e.flash.includes('score')).length;
}

/**
 * Рабочий стол Аружан. Точки расширения игрового слоя (ext): MenuExtra (строка меню), ChatHeader (шапка чата),
 * NotesExtra (верх заметок вместо «Задачи дня»), Panel (панель над чатом).
 */
export function Desk({ view, focusKey, progress, ext, chatTail, videoPct, videoDone, onOpenVideo, action }: Props) {
  const [tab, setTab] = useState<Tab>(view.focus);
  const [seenKey, setSeenKey] = useState(focusKey);
  if (seenKey !== focusKey) {
    setSeenKey(focusKey);
    setTab(view.focus);
  }
  const { MenuExtra, ChatHeader, NotesExtra, Panel } = ext;
  const chat: ChatItem[] = view.chat;
  // точка на вкладке «Заметки» (телефон): слой дописал заметки, а открыта другая вкладка
  const stamp = notesStamp(progress);
  const [seenStamp, setSeenStamp] = useState(() => (progress.layer && progress.layer.events.length > 0 ? stamp : 0));
  if (tab === 'notes' && seenStamp !== stamp) setSeenStamp(stamp);
  const notesDot = tab !== 'notes' && stamp > seenStamp;

  return (
    <div className={styles.desk} data-desk>
      <header className={styles.menu}>
        <div className={styles.menuItems} aria-hidden="true">
          <span>✦ Аружан</span>
          <span>Файл</span>
          <span>Правка</span>
          <span>Вид</span>
          <span>Окно</span>
        </div>
        <div className={styles.menuRight}>
          <span data-slot="menu-extra">{MenuExtra ? <MenuExtra progress={progress} /> : null}</span>
          <span className={styles.clock} data-clock aria-label={`Время в истории ${view.clock}`}>
            {view.clock}
          </span>
        </div>
      </header>

      <div className={styles.tabs} role="tablist" aria-label="Окна">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            className={styles.tab}
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {t.id === 'notes' && notesDot ? <i className={styles.dot} data-notes-dot aria-label="Новое в заметках" /> : null}
          </button>
        ))}
      </div>

      <main className={styles.grid} data-tab={tab}>
        <div className={styles.chatCol} data-pane="chatcol">
          {Panel ? <Panel progress={progress} /> : null}
          <ChatWindow
            items={chat}
            botName={progress.botName}
            videoPct={videoPct}
            videoDone={videoDone}
            onOpenVideo={onOpenVideo}
            header={ChatHeader ? <ChatHeader progress={progress} /> : null}
            tail={chatTail}
          />
        </div>
        <EditorWindow code={view.code} />
        {action}
        <TerminalWindow lines={view.terminal} />
        <div className={styles.side} data-pane="notes">
          <div className={styles.sidePart} data-part="notes">
            {view.doc ? <DocWindow id={view.doc} /> : null}
            <NotesWindow
              notes={view.notes}
              botName={progress.botName}
              showTasks={!NotesExtra}
              extra={NotesExtra ? <NotesExtra progress={progress} /> : null}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
