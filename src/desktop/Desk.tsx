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
  /** Карточка действия (вопрос узла или «Далее»); на телефоне закреплена внизу. */
  action: ReactNode;
}

type DeskTab = Tab | 'tasks';

const TABS: { id: DeskTab; label: string }[] = [
  { id: 'chat', label: 'Чат' },
  { id: 'code', label: 'Код' },
  { id: 'notes', label: 'Заметки' },
];
const TASKS_TAB: { id: DeskTab; label: string } = { id: 'tasks', label: 'Задачи' };

/**
 * Рабочий стол Аружан. Точки расширения игрового слоя: ext.MenuExtra (строка меню, таймер),
 * ext.Widgets (правая колонка, под заметками), ext.hideDayTasks.
 */
export function Desk({ view, focusKey, progress, ext, videoPct, videoDone, onOpenVideo, action }: Props) {
  const [tab, setTab] = useState<DeskTab>(view.focus);
  const [seenKey, setSeenKey] = useState(focusKey);
  if (seenKey !== focusKey) {
    setSeenKey(focusKey);
    setTab(view.focus);
  }
  const { MenuExtra, Widgets } = ext;
  const chat: ChatItem[] = view.chat;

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
        {(Widgets ? [...TABS, TASKS_TAB] : TABS).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            className={styles.tab}
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <main className={styles.grid} data-tab={tab}>
        <ChatWindow items={chat} botName={progress.botName} videoPct={videoPct} videoDone={videoDone} onOpenVideo={onOpenVideo} />
        <EditorWindow code={view.code} />
        {action}
        <TerminalWindow lines={view.terminal} />
        <div className={styles.side} data-pane="notes">
          <div className={styles.sidePart} data-part="notes">
            {view.doc ? <DocWindow id={view.doc} /> : null}
            <NotesWindow notes={view.notes} botName={progress.botName} showTasks={!ext.hideDayTasks} />
          </div>
          {Widgets ? (
            <div className={styles.sidePart} data-part="widgets" data-slot="widgets">
              <Widgets progress={progress} />
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
