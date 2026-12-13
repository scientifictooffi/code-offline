import type { Cell, FormOrder, Group } from './cells';

export const STEPS = [
  'consent',
  'intake',
  'pretest',
  'episode1',
  'survey1',
  'episode2',
  'retell',
  'survey2',
  'posttest',
  'final',
  'done',
] as const;
export type Step = (typeof STEPS)[number];

export type Source = 'course' | 'open';
export type AssignedBy = 'server' | 'client';

/** Значение одного столбца листа sessions. */
export type SessionValue = string | number | boolean | null;

/** Столбцы листа sessions, которые заполняют следующие этапы. Имена в точности как в таблице. */
export const DATA_COLUMNS = [
  'intake_python',
  'intake_prog',
  'intake_seen',
  'fast_flag',
  'pre_form',
  'pre_E1',
  'pre_E2',
  'post_form',
  'post_E1',
  'post_E2',
  'ep1_game',
  'ep2_game',
  'ep1_ms',
  'ep2_ms',
  'hints_ep1',
  'hints_ep2',
  'video_pct_1',
  'video_pct_2',
  'video_pct_3',
  'video_pct_4',
  'promise',
  'clue',
  'name_bug',
  'type_bug',
  'order_bug',
  'logic_bug',
  'tested',
  'ending',
  'secret_task',
  'bot_named',
  'path',
  'retell_1',
  'retell_2',
  'retell_3',
  'retell_ms',
  's1_q1',
  's1_q2',
  's1_q3',
  's1_q4',
  's1_q5',
  's1_q6',
  's2_q1',
  's2_q2',
  's2_q3',
  's2_q4',
  's2_q5',
  's2_q6',
  'final_pref',
  'final_why',
  'final_vs_video',
  'final_more',
  'total_ms',
] as const;
export type DataColumn = (typeof DATA_COLUMNS)[number];

/** Ответ входной анкеты: «Нет / Немного / Да». */
export type Level3 = 'no' | 'some' | 'yes';

/** Служебные поля сессии (camelCase), в таблицу уходят в snake_case — см. columns.ts. */
export interface SessionCore {
  sessionId: string;
  createdAt: string;
  src: Source;
  cell: Cell;
  group: Group;
  formOrder: FormOrder;
  assignedBy: AssignedBy;
  isTest: boolean;
  isMobile: boolean;
  step: Step;
  finished: boolean;
  nickname: string | null;
}

/** Открытый словарь: поля, которые дописывают следующие этапы. Пока все null. */
export type SessionData = Record<DataColumn, SessionValue>;

export type Session = SessionCore & SessionData;

/** Что шаг передаёт в complete(): столбцы данных и никнейм. Остальным управляет поток. */
export type SessionPatch = Partial<SessionData> & { nickname?: string | null };

export function emptyData(): SessionData {
  return Object.fromEntries(DATA_COLUMNS.map((c) => [c, null])) as SessionData;
}
