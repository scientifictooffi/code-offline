/**
 * Контракт между сценарием, движком, плеером, заданиями, аналитикой и слоем геймификации.
 * Сценарий — это данные. Движок ходит по графу и публикует события.
 * Слой геймификации (версия A) только слушает события и ничего не меняет в графе.
 */

export type Variant = 'A' | 'B';

export type Speaker = 'NOVA' | 'ATLAS';

export interface Line {
  speaker: Speaker;
  text: string;
  /** Ремарка из сценария: «удивлённо», «спокойно, нейтрально». */
  mood?: string;
}

/** Три системы станции. energy и comms проходятся в любом порядке, light — после обеих. */
export type SystemId = 'energy' | 'comms' | 'light';

export type NodeId = string;

/** Куда идти дальше: конкретный узел или решение движка после модуля N02/N03. */
export type Next = NodeId | { route: 'afterModule' };

interface BaseNode {
  id: NodeId;
  /** Название сцены или узла из сценария. */
  title: string;
  act: 1 | 2 | 3 | 4 | 5;
}

/** Видеосцена. Пока клипа нет (clip === null), плеер показывает заглушку на durationSec секунд. */
export interface VideoNode extends BaseNode {
  kind: 'video';
  /** Имя файла в public/clips без расширения, например «V01». */
  clip: string | null;
  durationSec: number;
  /** Описание кадра из сценария, показывается только в заглушке. */
  visual: string;
  lines: Line[];
  /** Текст на экранах станции: SYSTEM ERROR, ENERGY SYSTEM: OPERATIONAL. */
  screenText?: string[];
  /** Код Python, который показан в сцене. */
  code?: string;
  /** Если сцена завершает модуль, движок отметит систему восстановленной. */
  completes?: SystemId;
  next: Next;
}

export interface ChoiceOption {
  id: string;
  label: string;
  detail?: string;
  next: NodeId;
}

/** Развилка сюжета: N01 и N05. Неправильного ответа нет. */
export interface ChoiceNode extends BaseNode {
  kind: 'choice';
  lines: Line[];
  prompt: string;
  options: ChoiceOption[];
}

export interface AnswerOption {
  id: string;
  label: string;
}

export interface Question {
  id: string;
  prompt: string;
  code: string;
  options: AnswerOption[];
  correctId: string;
  /** Объяснение, которое показывается вместе с правильным ответом после второй ошибки. */
  reveal: string;
}

export type TaskId = 'N02' | 'N03' | 'N04';

export interface TaskSpec {
  id: TaskId;
  system: SystemId;
  /** Заголовок интерфейса: «Диагностика энергосистемы». */
  heading: string;
  instruction: string;
  /**
   * predict — предсказать вывод программы.
   * fix-operator — выбрать оператор сравнения; в code стоит метка «[ ? ]».
   */
  kind: 'predict' | 'fix-operator';
  /** N02 содержит два вопроса (30% и 75%), пользователь проходит оба в любом порядке. */
  questions: Question[];
  /** Сообщение интерфейса при ошибке: «Проверь условие ещё раз.» */
  wrongNote: string;
  /** Подсказка ATLAS после первой ошибки. */
  hint: Line;
  /** Реплика ATLAS после верного решения всего задания. */
  success: Line;
  /** После стольких ошибок в одном вопросе показывается правильный ответ. По сценарию — 2. */
  maxAttempts: number;
  /** Кнопка запуска после решения: «ЗАПУСТИТЬ ПРОГРАММУ» в N04. */
  runLabel?: string;
}

export interface TaskNode extends BaseNode {
  kind: 'task';
  lines: Line[];
  task: TaskSpec;
  next: Next;
}

export type EndingId = 'A' | 'B';

export interface EndingNode extends BaseNode {
  kind: 'ending';
  ending: EndingId;
  clip: string | null;
  durationSec: number;
  visual: string;
  lines: Line[];
  screenText?: string[];
  /** Узел титров. */
  next: NodeId;
}

export type ScenarioNode = VideoNode | ChoiceNode | TaskNode | EndingNode;

export interface Scenario {
  start: NodeId;
  /** Узел титров; после него фильм считается завершённым и открывается итоговый тест. */
  credits: NodeId;
  /** Входные узлы модулей, нужны движку для маршрута afterModule. */
  moduleEntry: Record<SystemId, NodeId>;
  nodes: Record<NodeId, ScenarioNode>;
}

/** События, которые публикует движок. Поле at (мс от начала сеанса) добавляет шина. */
export type FilmEvent =
  | { type: 'film_started'; variant: Variant }
  | { type: 'node_entered'; nodeId: NodeId }
  | { type: 'choice_made'; nodeId: NodeId; optionId: string }
  | {
      type: 'answer_submitted';
      taskId: TaskId;
      questionId: string;
      optionId: string;
      correct: boolean;
      /** Номер попытки в этом вопросе, с 1. */
      attempt: number;
    }
  | { type: 'hint_shown'; taskId: TaskId; questionId: string }
  | { type: 'answer_revealed'; taskId: TaskId; questionId: string }
  | {
      type: 'task_completed';
      taskId: TaskId;
      /** Суммарное число ошибок по всем вопросам задания. */
      mistakes: number;
      /** Был ли хотя бы один ответ показан системой. */
      revealed: boolean;
    }
  | { type: 'module_completed'; system: SystemId }
  | { type: 'film_completed'; ending: EndingId };

export type StampedEvent = FilmEvent & { at: number };

export type EventListener = (event: StampedEvent) => void;
