import { SESSIONS_HEADER, toColumns } from '@/session/columns';
import type { SessionValue } from '@/session/types';
import type { JournalEntry } from './journal';

export const EVENT_CSV_COLUMNS = ['session_id', 'seq', 'ts', 'step', 'type', 'data'] as const;

function escapeCsv(value: SessionValue | undefined): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** CSV сеансов этого браузера: одна строка на сеанс, столбцы как в листе sessions. RFC 4180, CRLF. */
export function toCsv(entries: JournalEntry[]): string {
  const lines = [SESSIONS_HEADER.join(',')];
  for (const { session } of entries) {
    const row = toColumns(session);
    lines.push(SESSIONS_HEADER.map((c) => escapeCsv(row[c])).join(','));
  }
  return lines.join('\r\n') + '\r\n';
}

/** CSV всех событий (лист events). */
export function eventsToCsv(entries: JournalEntry[]): string {
  const lines: string[] = [EVENT_CSV_COLUMNS.join(',')];
  for (const { session, events } of entries) {
    for (const e of events) {
      lines.push(
        [session.sessionId, e.seq, e.ts, e.step, e.type, JSON.stringify(e.data)].map((v) => escapeCsv(v)).join(','),
      );
    }
  }
  return lines.join('\r\n') + '\r\n';
}

export function toJson(entries: JournalEntry[]): string {
  return JSON.stringify(entries, null, 2);
}

/** Сохраняет текст файлом через временную ссылку. */
export function downloadText(filename: string, mime: string, text: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
