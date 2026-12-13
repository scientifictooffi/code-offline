import { DATA_COLUMNS, type Session, type SessionCore, type SessionValue } from './types';

/** Служебные поля → столбцы листа sessions. Порядок задаёт порядок в заголовке. */
const CORE_COLUMNS: ReadonlyArray<[keyof SessionCore, string]> = [
  ['sessionId', 'session_id'],
  ['nickname', 'nickname'],
  ['createdAt', 'created_at'],
  ['src', 'src'],
  ['cell', 'cell'],
  ['group', 'group'],
  ['formOrder', 'form_order'],
  ['assignedBy', 'assigned_by'],
  ['isTest', 'is_test'],
  ['isMobile', 'is_mobile'],
  ['step', 'step'],
  ['finished', 'finished'],
];

/** Служебный столбец сервера (дедупликация событий); клиент его не шлёт. */
export const SERVER_COLUMN = 'last_seq';

/** Полный заголовок листа sessions, в том числе last_seq. */
export const SESSIONS_HEADER: string[] = [
  ...CORE_COLUMNS.map(([, column]) => column),
  ...DATA_COLUMNS,
  SERVER_COLUMN,
];

/** Объект session для отправки: ключи — столбцы листа sessions. */
export function toColumns(session: Session): Record<string, SessionValue> {
  const out: Record<string, SessionValue> = {};
  for (const [field, column] of CORE_COLUMNS) out[column] = session[field];
  for (const column of DATA_COLUMNS) out[column] = session[column];
  return out;
}
