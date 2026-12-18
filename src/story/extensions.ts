import { createContext, useContext, type ComponentType } from 'react';
import type { LogEvent } from '@/data/events';
import type { Session, SessionPatch } from '@/session/types';
import type { Expanded, Picks } from './engine';
import type { LayerForm, LayerPlan } from './layer';
import type { Beat, EpisodeNo, EpisodeProgress, Flags } from './types';

export const DEFAULT_BOT_NAME = 'Сәт Bot';

/** Что получает сцена-вопрос (имя бота): сессия, журнал и «закрыть и идти дальше». */
export interface GateProps {
  session: Session;
  log: LogEvent;
  proceed: () => void;
}

/** Невидимый наблюдатель за ходом эпизода (звук, журнал изменений настроения). */
export interface ObserverProps {
  progress: EpisodeProgress;
  log: LogEvent;
  /** Открыто окно с видео. */
  videoOpen: boolean;
}

/** Всё, из чего слой выводит свои события: только ход эпизода, никакого собственного состояния. */
export interface LayerInput {
  episode: EpisodeNo;
  list: Expanded[];
  picks: Picks;
  flags: Flags;
  botName: string;
}

/**
 * Точки расширения для игрового слоя. Историю переписывать не нужно: передайте объект через
 * <StoryExtensionsProvider> (или подмените Episode1Step/Episode2Step в flow/registry.ts).
 */
export interface StoryExtensions {
  /** Имя бота: единственный источник для всех реплик ({bot}) и интерфейса. По умолчанию «Сәт Bot». */
  getBotName?: (session: Session) => string;
  /** Форма слоя в этом эпизоде. Без неё слоя нет. */
  form?: LayerForm;
  /** События слоя, выведенные из хода эпизода (переживают перезагрузку). */
  deriveLayer?: (input: LayerInput) => LayerPlan;
  /** Содержимое строки меню слева от часов истории (звук, таймер). */
  MenuExtra?: ComponentType<{ progress: EpisodeProgress }>;
  /** Правая часть шапки окна чата (статус Гульнар апай). */
  ChatHeader?: ComponentType<{ progress: EpisodeProgress }>;
  /** Верх окна «Заметки»: задачи, «Без правок», пояснение. Заменяет «Задачу дня». */
  NotesExtra?: ComponentType<{ progress: EpisodeProgress }>;
  /** Панель над чатом и всплывающие окна у чата. */
  Panel?: ComponentType<{ progress: EpisodeProgress }>;
  /** Монтируется вместе с эпизодом: следит за progress, пишет журнал, управляет звуком. */
  Observer?: ComponentType<ObserverProps>;
  /** Дополнение к complete эпизода (столбцы игрового слоя); мерджится до extra. */
  completePatch?: (progress: EpisodeProgress, session: Session) => SessionPatch;
  /** Вопрос к участнику перед шагом истории (имя бота). Пока он открыт, горячие клавиши истории выключены. */
  gate?: {
    /** Вопрос открывается, когда история собирается показать этот шаг. */
    triggerAt: (beat: Beat) => boolean;
    shouldShow: (session: Session) => boolean;
    Scene: ComponentType<GateProps>;
    /** Сцена встроена в окно чата (иначе — отдельное окно поверх рабочего стола). */
    inline?: boolean;
  };
}

const StoryExtensionsContext = createContext<StoryExtensions>({});

export const StoryExtensionsProvider = StoryExtensionsContext.Provider;

export function useStoryExtensions(): StoryExtensions {
  return useContext(StoryExtensionsContext);
}

export function selectBotName(session: Session, ext: StoryExtensions): string {
  return ext.getBotName?.(session) ?? DEFAULT_BOT_NAME;
}
