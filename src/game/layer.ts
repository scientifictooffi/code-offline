import type { NodeN } from '@/data/events';
import {
  closesOf,
  isEnd,
  isStop,
  type EpisodeProgress,
  type LayerChatLine,
  type LayerEvent,
  type LayerInput,
  type LayerPlan,
  type LayerState,
  type TaskId,
  type TaskStatus,
  type Toast,
} from '@/story';

/**
 * Игровой слой: одно общее состояние и список событий, выведенные из хода эпизода. Обе формы
 * (встроенная и внешняя) только показывают их по-разному, поэтому не могут разойтись по времени.
 */

export const LEVEL_MAX = 3;

export const TASK_IDS: TaskId[] = ['hello', 'order', 'discounts', 'launch'];
export const TASK_LABEL: Record<TaskId, string> = {
  hello: 'Приветствие',
  order: 'Заказ',
  discounts: 'Скидки',
  launch: 'Запуск',
};

export const NODE_TITLES: Record<NodeN, string> = {
  N1: 'Приветствие',
  N2: 'Заказ',
  N3: 'Порядок скидок',
  N4: 'Скидки для студентов',
  N5: 'Запуск',
};

const NODE_TASK: Partial<Record<NodeN, TaskId>> = { N1: 'hello', N2: 'order' };

export const SECRET_PHRASE = 'Хочу, чтобы следующий проект вела ты';
export const EXPLAIN_INNER = 'У Гульнар апай статус ☕☕☕ — пока довольна';
export const EXPLAIN_OUTER = 'Рейтинг заказчика 3/3 — пока довольна';

const OPEN_AT = 18 * 60;

function minutes(clock: string): number {
  const [h, m] = clock.split(':').map(Number);
  return h * 60 + (m || 0);
}

/** Сколько минут осталось до 18:00 (не меньше нуля). */
export function minutesLeft(clock: string): number {
  return Math.max(0, OPEN_AT - minutes(clock));
}

/** Таймер внешней формы: 18:00 минус время истории, «ЧЧ:ММ:СС». Часы не идут сами. */
export function timerText(clock: string): string {
  const left = minutesLeft(clock);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(Math.floor(left / 60))}:${pad(left % 60)}:00`;
}

/** Строка меню встроенной формы: «9 ч», «6 ч 30 мин», «30 мин». */
export function menuLeft(clock: string): string {
  const left = minutesLeft(clock);
  if (left === 0) return 'открыто';
  const h = Math.floor(left / 60);
  const m = left % 60;
  if (h === 0) return `${m} мин`;
  return m === 0 ? `${h} ч` : `${h} ч ${m} мин`;
}

function hoursWord(h: number): string {
  if (h % 10 === 1 && h % 100 !== 11) return 'час';
  if (h % 10 >= 2 && h % 10 <= 4 && (h % 100 < 12 || h % 100 > 14)) return 'часа';
  return 'часов';
}

/** Фраза Гульнар апай: «До открытия 4 часа!», «Полчаса до открытия!». */
export function untilPhrase(clock: string): string {
  const left = minutesLeft(clock);
  if (left === 30) return 'Полчаса до открытия';
  const h = Math.floor(left / 60);
  const m = left % 60;
  if (h === 0) return `До открытия ${m} мин`;
  return m === 0 ? `До открытия ${h} ${hoursWord(h)}` : `До открытия ${h} ч ${m} мин`;
}

export function cupsText(level: number): string {
  return '☕'.repeat(level);
}

export function missionsDone(state: LayerState): number {
  return TASK_IDS.filter((t) => state.tasks[t].state === 'done').length;
}

export function points(state: LayerState): number {
  return 100 * state.firstTry.length;
}

const todo: TaskStatus = { state: 'todo', fixed: false };
const done: TaskStatus = { state: 'done', fixed: false };

type MoodOp = { kind: 'drop' | 'up' | 'full'; node: NodeN };
type Raw = Omit<LayerEvent, 'flash'> & { flash?: LayerEvent['flash']; op?: MoodOp };

/** События слоя эпизода. list — развёрнутый сценарий; события есть только для уже сделанных выборов. */
export function deriveLayer({ episode, list, picks, flags, botName }: LayerInput): LayerPlan {
  const initial: LayerState = {
    tasks: {
      hello: episode === 2 ? done : todo,
      order: episode === 2 ? done : todo,
      discounts: todo,
      launch: todo,
    },
    firstTry: [],
    level: LEVEL_MAX,
    clock: episode === 1 ? '9:00' : '13:00',
  };
  const raw: Raw[] = [];

  const choiceIdx = (node: NodeN) => list.findIndex((e) => e.beat.kind === 'choice' && e.beat.node === node);
  const isRight = (node: NodeN): boolean | null => {
    const b = list[choiceIdx(node)]?.beat;
    if (b?.kind !== 'choice' || picks[node] === undefined) return null;
    return b.options.find((o) => o.id === picks[node])?.correct === true;
  };
  const closeIdx = (after: number, node: NodeN) =>
    list.findIndex((e, i) => i > after && closesOf(e.beat).includes(node));

  // время истории: любое изменение часов; до 18:00 ещё и реплика Гульнар апай / окно
  let prev = initial.clock;
  list.forEach((e, i) => {
    if (e.beat.kind !== 'clock' || e.beat.time === prev) return;
    prev = e.beat.time;
    const open = minutesLeft(prev) > 0;
    raw.push({
      id: `time-${i}`,
      at: i,
      clock: prev,
      flash: ['time'],
      chat: open ? [{ kind: 'msg', from: 'gulnar', text: `${untilPhrase(prev)}!` }] : undefined,
      toasts: open ? [{ text: untilPhrase(prev), tone: 'info' }] : undefined,
    });
  });

  if (episode === 1) {
    // имя бота: вопрос Гульнар апай и ответ Аружан перед первой репликой Данияра (встроенная форма; во внешней — окно)
    const t = list.findIndex((e) => e.beat.kind === 'msg' && e.beat.from === 'daniyar');
    if (t >= 0) {
      raw.push({
        id: 'botname',
        at: t,
        phase: 'before',
        chat: [
          { kind: 'msg', from: 'gulnar', text: 'Как назовём бота?' },
          { kind: 'msg', from: 'aruzhan', text: botName },
        ],
      });
    }
    for (const node of ['N1', 'N2'] as const) {
      const right = isRight(node);
      if (right === null) continue;
      const c = choiceIdx(node);
      const task = NODE_TASK[node]!;
      if (right) {
        raw.push({
          id: `solved-${node}`,
          at: c,
          tasks: { [task]: done },
          firstTry: [node],
          solved: true,
          flash: ['tasks', 'score'],
          chat: [{ kind: 'reaction', text: `Данияр: «${NODE_TITLES[node]}» — с первого раза` }],
          toasts: [
            { text: '+10 XP', tone: 'good' },
            { text: 'Миссия выполнена!', tone: 'good' },
          ],
        });
      } else {
        raw.push({ id: `drop-${node}`, at: c, op: { kind: 'drop', node } });
        const f = closeIdx(c, node);
        if (f >= 0) raw.push({ id: `fix-${node}`, at: f, tasks: { [task]: done }, flash: ['tasks'], op: { kind: 'up', node } });
      }
    }
  } else {
    const c4 = choiceIdx('N4');
    if (isRight('N4') !== null) {
      raw.push({
        id: 'pending',
        at: c4,
        tasks: { discounts: { state: 'pending', fixed: false } },
        flash: ['tasks'],
        chat: [{ kind: 'sys', text: 'Скидки — написано, ждёт проверки' }],
        toasts: [{ text: 'Скидки — на проверке', tone: 'pending' }],
      });
    }
    const c5 = choiceIdx('N5');
    if (isRight('N5') !== null) {
      const tested = flags.tested;
      const bugs: NodeN[] = [...(flags.order_bug ? (['N3'] as const) : []), ...(flags.logic_bug ? (['N4'] as const) : [])];
      const rights = (['N3', 'N4'] as const).filter((n) => !bugs.includes(n));
      // с проверкой итог виден сразу; без проверки жалобы приходят в 18:20 (при ошибках) или запуск проходит молча
      let r = c5;
      if (!tested && bugs.length > 0) {
        const clock = list.findIndex((e, i) => i > c5 && e.beat.kind === 'clock' && e.beat.time === '18:20');
        const stop = clock >= 0 ? list.findIndex((e, i) => i > clock && isStop(e.beat)) : -1;
        if (stop >= 0) r = stop;
      }
      for (const node of bugs) raw.push({ id: `drop-${node}`, at: r, op: { kind: 'drop', node } });
      if (rights.length > 0) {
        const titles = rights.map((n) => `«${NODE_TITLES[n]}»`).join(', ');
        raw.push({
          id: 'solved-ep2',
          at: r,
          firstTry: rights,
          // без проверки верных ответов никто не подтверждает: ни значка, ни «+XP»
          solved: tested,
          flash: ['score'],
          chat: tested ? [{ kind: 'reaction', text: `Данияр: ${titles} — с первого раза` }] : undefined,
          toasts: tested ? [{ text: `+${10 * rights.length} XP`, tone: 'good' }] : undefined,
        });
      }
      const clean = bugs.length === 0;
      raw.push({
        id: 'tasks-n5',
        at: r,
        tasks: {
          discounts: clean ? done : todo,
          launch: clean ? done : tested ? todo : { state: 'warn', fixed: false },
        },
        flash: ['tasks'],
        toasts:
          clean && tested
            ? [{ text: 'Миссия выполнена!', tone: 'good' }]
            : !clean && !tested
              ? [{ text: 'Запуск — с жалобами', tone: 'bad' }]
              : undefined,
      });
      if (!clean) {
        const f = list.findIndex((e, i) => i > c5 && closesOf(e.beat).some((n) => bugs.includes(n)));
        if (f >= 0) {
          raw.push({
            id: 'fix',
            at: f,
            tasks: { discounts: { state: 'done', fixed: true }, launch: done },
            flash: ['tasks'],
            op: { kind: 'full', node: 'N5' },
          });
        }
      }
    }
  }

  // секретная задача: оба учебных узла эпизода верны с первого раза; показывается в конце эпизода
  const last = list.length - 1;
  if (last >= 0 && isEnd(list, last, picks) && secretFlags(episode, flags)) {
    raw.push({
      id: 'secret',
      at: last,
      secret: true,
      chat: [{ kind: 'msg', from: 'daniyar', text: SECRET_PHRASE }],
    });
  }

  // уровень считаем по порядку событий: настроение не ниже 1, возврат до 3
  const events: LayerEvent[] = [];
  let level = LEVEL_MAX;
  for (const { op, flash, ...e } of [...raw].sort((a, b) => a.at - b.at)) {
    const ev: LayerEvent = { ...e, flash: flash ?? [] };
    if (op) {
      const from = level;
      const to = op.kind === 'drop' ? Math.max(1, level - 1) : op.kind === 'up' ? Math.min(LEVEL_MAX, level + 1) : LEVEL_MAX;
      level = to;
      if (to !== from) {
        const drop = to < from;
        ev.level = to;
        ev.mood = { node: op.node, from, to, reason: drop ? 'wrong' : 'fixed' };
        ev.flash = [...ev.flash, 'mood'];
        const line: LayerChatLine = {
          kind: 'sys',
          text: drop ? `Гульнар апай сменила статус: ${cupsText(to)}` : `Гульнар апай снова довольна: ${cupsText(to)}`,
        };
        const toast: Toast = { text: `Рейтинг заказчика: ${to}/${LEVEL_MAX}`, tone: drop ? 'bad' : 'good' };
        ev.chat = [...(ev.chat ?? []), line];
        ev.toasts = [...(ev.toasts ?? []), toast];
      }
    }
    events.push(ev);
  }
  return { initial, events };
}

function secretFlags(episode: 1 | 2, f: EpisodeProgress['flags']): boolean {
  return episode === 1 ? !f.name_bug && !f.type_bug : !f.order_bug && !f.logic_bug;
}

/** Секретная задача: оба учебных узла игрового эпизода решены верно (по флагам ошибок). */
export function secretUnlocked(progress: EpisodeProgress): boolean {
  return secretFlags(progress.episode, progress.flags);
}
