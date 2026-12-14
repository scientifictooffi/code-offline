import type { NodeN, NodeR } from '@/data/events';

export type EpisodeNo = 1 | 2;
export type NodeId = NodeN | NodeR;

/** Состояние истории: семь переменных из сценария плюс tested. */
export interface Flags {
  promise: 'confident' | 'honest' | null;
  clue: 'reviews' | 'register' | null;
  name_bug: boolean;
  type_bug: boolean;
  order_bug: boolean;
  logic_bug: boolean;
  tested: boolean;
}

export type Speaker = 'gulnar' | 'daniyar' | 'aruzhan' | 'timur' | 'erbol' | 'aigerim' | 'guest' | 'bot';

export interface CheckRow {
  guest: string;
  expected: string;
  got: string;
  ok: boolean;
}

/** Строка терминала. */
export type TermLine =
  | { k: 'cmd'; text: string }
  | { k: 'ask'; prompt: string; answer: string }
  | { k: 'out'; text: string }
  | { k: 'ok'; text: string }
  | { k: 'err'; text: string }
  | { k: 'table'; rows: CheckRow[] };

export type DocId = 'reviews' | 'register';
export type VideoNo = 1 | 2 | 3 | 4;

/** Значение, которое может зависеть от состояния. */
export type Dynamic<T> = T | ((flags: Flags) => T);

interface Base {
  /** Показывать шаг только при выполнении условия (по состоянию на этот момент). */
  when?: (flags: Flags) => boolean;
  /** Подпись кнопки продвижения вместо «Далее». */
  button?: string;
  /** После этого шага учебный узел считается закрытым (код исправлен); для трекера игрового слоя. */
  closes?: NodeN;
}

export interface MsgBeat extends Base {
  kind: 'msg';
  from: Speaker;
  text: string;
}
/** Строка автора в чате (не реплика): «Аружан исправляет код.» */
export interface NarrBeat extends Base {
  kind: 'narr';
  text: string;
}
export interface NoteBeat extends Base {
  kind: 'note';
  text: string;
}
export interface VideoBeat extends Base {
  kind: 'video';
  n: VideoNo;
  title: string;
  duration: string;
}
export interface ClockBeat extends Base {
  kind: 'clock';
  time: string;
}
/** Редактор целиком заменяется кодом; «___» — пропуск. */
export interface CodeBeat extends Base {
  kind: 'code';
  text: Dynamic<string>;
}
/** Подставить значение в пропуск редактора. */
export interface FillBeat extends Base {
  kind: 'fill';
  value: string;
}
export interface TermBeat extends Base {
  kind: 'term';
  /** Новый запуск: предыдущий вывод стирается. */
  run?: boolean;
  lines: Dynamic<TermLine[]>;
}
export interface DocBeat extends Base {
  kind: 'doc';
  id: DocId;
}

export interface Option {
  id: string;
  label: string;
  /** Метка в коде (моноширинный шрифт). */
  mono?: boolean;
  /** Что подставить в пропуск редактора. */
  fill?: string;
  /** Верный вариант (только для учебных узлов). */
  correct?: boolean;
  set?: Partial<Flags>;
  /** Ветка продолжения; потом история возвращается к общей линии. */
  branch?: Beat[];
}

export interface ChoiceBeat extends Base {
  /** choice — учебный узел (есть верный ответ и подсказка), story — сюжетный. */
  kind: 'choice' | 'story';
  node: NodeId;
  question: string;
  options: Option[];
  /** Подсказка Данияра (только учебные узлы). */
  hint?: string;
}

/** Дополнительный вопрос по узлу (игровой слой). В эпизоде без слоя такие шаги выбрасываются из сценария. */
export interface BonusBeat extends Base {
  kind: 'bonus';
  node: NodeN;
}

export type Beat =
  | BonusBeat
  | MsgBeat
  | NarrBeat
  | NoteBeat
  | VideoBeat
  | ClockBeat
  | CodeBeat
  | FillBeat
  | TermBeat
  | DocBeat
  | ChoiceBeat;

export type EndingId = 'clean' | 'hotfix' | 'complaints';

export type Tab = 'chat' | 'code' | 'notes';

export type ChatItem =
  | { kind: 'msg'; from: Speaker; text: string; time: string }
  | { kind: 'narr'; text: string; time: string }
  | { kind: 'video'; n: VideoNo; title: string; duration: string; time: string }
  /** Реакция Данияра игрового слоя: значок в потоке чата, реплик не меняет. */
  | { kind: 'reaction'; text: string; time: string };

/** Всё, что видно на рабочем столе в данный момент. */
export interface View {
  chat: ChatItem[];
  code: { text: string; slot: string | null } | null;
  terminal: TermLine[];
  notes: string[];
  doc: DocId | null;
  clock: string;
  focus: Tab;
}

/** Результат учебного узла. */
export interface NodeResult {
  option: string;
  correct: boolean;
  hintBefore: boolean;
}

/** Данные о ходе эпизода для игрового слоя (трекер, кольцо, таймер, секретная задача). */
export interface EpisodeProgress {
  episode: EpisodeNo;
  gameLayer: boolean;
  botName: string;
  /** Время истории, «ч:мм». */
  clock: string;
  flags: Flags;
  /** Пройденные учебные узлы эпизода: верно ли с первого раза и открывали ли подсказку. */
  nodes: Partial<Record<NodeN, NodeResult>>;
  /** Сколько учебных узлов этого эпизода пройдено верно (для кольца и секретной задачи). */
  correctCount: number;
  hintsUsed: number;
  /** Последняя сцена эпизода показана. */
  atEnd: boolean;
  /** Учебные узлы, закрытые к этому моменту: решены верно или исправлены историей. */
  closed: NodeN[];
  /** Сейчас показана сцена перед завершением эпизода (секретная задача). */
  sceneOpen: boolean;
  /** Ответы на дополнительные вопросы (игровой слой). */
  bonus: Partial<Record<NodeN, BonusResult>>;
}

/** Ответ на дополнительный вопрос: одна попытка. */
export interface BonusResult {
  option: string;
  correct: boolean;
}

/** Правило реакций: какие значки добавить в чат сразу после выбора в узле. */
export type ReactionRule = (node: NodeId, results: Partial<Record<NodeN, NodeResult>>) => string[];
