import type { NodeN } from '@/data/events';
import type { Speaker } from './types';

import type { LayerForm } from '@/session/cells';
export type { LayerForm };

export type TaskId = 'hello' | 'order' | 'discounts' | 'launch';
/** todo — не начата; pending — написано, ждёт проверки; warn — запущено с жалобами; done — выполнена. */
export type TaskState = 'todo' | 'pending' | 'warn' | 'done';
export interface TaskStatus {
  state: TaskState;
  /** Выполнена после правки (а не с первого раза). */
  fixed: boolean;
}

/** Общее состояние слоя: обе формы показывают его по-своему. Выводится из хода эпизода. */
export interface LayerState {
  tasks: Record<TaskId, TaskStatus>;
  /** Узлы, сданные с первого раза, в порядке показа. */
  firstTry: NodeN[];
  /** Рейтинг заказчика / число чашек Гульнар апай, 1..3. */
  level: number;
  /** Время истории, «ч:мм». */
  clock: string;
}

/** Что подсвечивается на 1,5 с при изменении. */
export type FlashPart = 'tasks' | 'score' | 'mood' | 'time';

/** Строка слоя в чате (встроенная форма). */
export type LayerChatLine =
  | { kind: 'sys'; text: string }
  | { kind: 'reaction'; text: string }
  | { kind: 'msg'; from: Speaker; text: string };

/** Всплывающее окно у чата (внешняя форма). */
export interface Toast {
  text: string;
  tone: 'good' | 'bad' | 'info' | 'pending';
}

export interface LayerEvent {
  id: string;
  /** Индекс шага сценария, на котором событие срабатывает. */
  at: number;
  /** before: строки чата идут перед репликой этого шага, иначе после неё. */
  phase?: 'before' | 'after';
  tasks?: Partial<Record<TaskId, TaskStatus>>;
  firstTry?: NodeN[];
  level?: number;
  clock?: string;
  /** Изменение настроения: для журнала и звука. */
  mood?: { node: NodeN; from: number; to: number; reason: 'wrong' | 'fixed' };
  /** Верный ответ с первого раза: для звука. */
  solved?: boolean;
  flash: FlashPart[];
  chat?: LayerChatLine[];
  toasts?: Toast[];
  /** Секретная задача открыта. */
  secret?: boolean;
}

export interface LayerPlan {
  initial: LayerState;
  events: LayerEvent[];
}

/** Слой на текущий момент: состояние и события, уже наступившие. */
export interface LayerView {
  form: LayerForm;
  state: LayerState;
  events: LayerEvent[];
}

export function foldLayer(plan: LayerPlan, pos: number): { state: LayerState; events: LayerEvent[] } {
  const events = plan.events.filter((e) => e.at <= pos);
  let state = plan.initial;
  for (const e of events) {
    state = {
      tasks: e.tasks ? mergeTasks(state.tasks, e.tasks) : state.tasks,
      firstTry: e.firstTry ? [...state.firstTry, ...e.firstTry.filter((n) => !state.firstTry.includes(n))] : state.firstTry,
      level: e.level ?? state.level,
      clock: e.clock ?? state.clock,
    };
  }
  return { state, events };
}

function mergeTasks(a: LayerState['tasks'], b: Partial<LayerState['tasks']>): LayerState['tasks'] {
  return { ...a, ...b } as LayerState['tasks'];
}
