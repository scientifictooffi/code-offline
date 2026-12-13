import type { DataConfig } from '@/data/config';
import { isCell, parseCell, randomCell, type Cell, type FormOrder, type Group } from './cells';
import type { AssignedBy, Source } from './types';

export const ASSIGN_TIMEOUT_MS = 5000;

export interface Assignment {
  cell: Cell;
  group: Group;
  formOrder: FormOrder;
  assignedBy: AssignedBy;
}

export interface AssignDeps {
  config: DataConfig;
  sessionId: string;
  src: Source;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
  random?: () => number;
}

function clientAssignment(random: () => number): Assignment {
  const cell = randomCell(random);
  return { cell, ...parseCell(cell), assignedBy: 'client' };
}

/**
 * Просит у сервера ячейку (GET ?action=assign). Нет ответа за 5 секунд, ошибка
 * или не задан VITE_DATA_URL — ячейка выбирается случайно на клиенте.
 */
export async function assignCell(deps: AssignDeps): Promise<Assignment> {
  const { config, sessionId, src, timeoutMs = ASSIGN_TIMEOUT_MS } = deps;
  const random = deps.random ?? Math.random;
  const fetchFn = deps.fetchFn ?? ((...a: Parameters<typeof fetch>) => fetch(...a));
  if (config.url === null) return clientAssignment(random);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const query = new URLSearchParams({ action: 'assign', sessionId, src, key: config.key });
    const separator = config.url.includes('?') ? '&' : '?';
    const res = await fetchFn(`${config.url}${separator}${query.toString()}`, { signal: controller.signal });
    const json = (await res.json()) as { ok?: unknown; cell?: unknown } | null;
    if (!res.ok || json?.ok !== true || !isCell(json.cell)) return clientAssignment(random);
    return { cell: json.cell, ...parseCell(json.cell), assignedBy: 'server' };
  } catch {
    return clientAssignment(random);
  } finally {
    clearTimeout(timer);
  }
}
