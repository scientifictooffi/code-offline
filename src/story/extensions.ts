import { createContext, useContext, type ComponentType } from 'react';
import type { LogEvent } from '@/data/events';
import type { Session, SessionPatch } from '@/session/types';
import type { NodeN } from '@/data/events';
import type { BonusResult, EpisodeProgress, ReactionRule } from './types';

export const DEFAULT_BOT_NAME = 'Сәт Bot';

/** Что получает секретная сцена: ход эпизода и способ завершить эпизод. */
export interface BeforeCompleteProps {
  progress: EpisodeProgress;
  log: LogEvent;
  /** Закрыть сцену и завершить эпизод; extra дописывается в complete (например, secret_task: true). */
  proceed: (extra?: SessionPatch & { secret_task?: boolean }) => void;
}

/** Что получает сцена-вопрос (имя бота): сессия, журнал и «закрыть и идти дальше». */
export interface GateProps {
  session: Session;
  log: LogEvent;
  proceed: () => void;
}

/** Что получает карточка дополнительного вопроса. */
export interface BonusProps {
  node: NodeN;
  session: Session;
  /** Ответ уже дан (после перезагрузки карточка показывает результат). */
  answer: BonusResult | null;
  onAnswer: (result: BonusResult) => void;
  /** Подпись и обработчик кнопки «дальше» после ответа. */
  nextLabel: string;
  onNext: () => void;
}

/** Невидимый наблюдатель за ходом эпизода (звук, журнал изменений настроения). */
export interface ObserverProps {
  progress: EpisodeProgress;
  log: LogEvent;
  /** Открыто окно с видео. */
  videoOpen: boolean;
}

/**
 * Точки расширения для игрового слоя. Историю переписывать не нужно: передайте объект через
 * <StoryExtensionsProvider> (или подмените Episode1Step/Episode2Step в flow/registry.ts).
 */
export interface StoryExtensions {
  /** Имя бота: единственный источник для всех реплик ({bot}) и интерфейса. По умолчанию «Сәт Bot». */
  getBotName?: (session: Session) => string;
  /** Виджеты в правой колонке рабочего стола (трекер задач, кольцо «сдано с первого раза»). */
  Widgets?: ComponentType<{ progress: EpisodeProgress }>;
  /** Содержимое строки меню слева от часов истории (таймер «до открытия»). */
  MenuExtra?: ComponentType<{ progress: EpisodeProgress }>;
  /** Шаги bonus сценария (дополнительный вопрос по узлу). Без этого поля такие шаги пропускаются. */
  Bonus?: ComponentType<BonusProps>;
  /** Монтируется вместе с эпизодом: следит за progress, пишет журнал, управляет звуком. */
  Observer?: ComponentType<ObserverProps>;
  /** Заменяет обычный список задач дня в окне «Заметки» (без отметок). */
  hideDayTasks?: boolean;
  /** Значки-реакции в чате сразу после выбора в узле (игровой слой). Реплики не меняются. */
  reactions?: ReactionRule;
  /** Дополнение к complete эпизода (столбцы игрового слоя); мерджится до extra из beforeComplete. */
  completePatch?: (progress: EpisodeProgress, session: Session) => SessionPatch;
  /**
   * Вопрос к участнику до начала действия (имя бота). start — до первой реплики эпизода,
   * beforeLearning — при переходе к первому учебному узлу. Пока shouldShow истинно, горячие клавиши истории выключены.
   */
  gate?: {
    position: 'start' | 'beforeLearning';
    shouldShow: (session: Session) => boolean;
    Scene: ComponentType<GateProps>;
  };
  /** Сцена после последней сцены эпизода и до complete (секретная задача). */
  beforeComplete?: {
    shouldShow: (progress: EpisodeProgress) => boolean;
    Scene: ComponentType<BeforeCompleteProps>;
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
