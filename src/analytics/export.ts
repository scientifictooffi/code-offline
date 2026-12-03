import type { StampedEvent } from '../scenario/types';
import type { StoredSession } from './sink';

export const CSV_COLUMNS = [
  'session_id',
  'variant',
  'started_at',
  'at_ms',
  'type',
  'node_id',
  'task_id',
  'question_id',
  'option_id',
  'correct',
  'attempt',
  'system',
  'mistakes',
  'revealed',
  'ending',
] as const;

type CsvColumn = (typeof CSV_COLUMNS)[number];
type CsvRow = Record<CsvColumn, string>;

export function toJson(sessions: StoredSession[]): string {
  return JSON.stringify(sessions, null, 2);
}

function emptyRow(): CsvRow {
  return Object.fromEntries(CSV_COLUMNS.map((c) => [c, ''])) as CsvRow;
}

/** Maps one event onto the flat columns. Fields that do not apply to the event type stay empty. */
function eventFields(event: StampedEvent): Partial<CsvRow> {
  switch (event.type) {
    case 'film_started':
      return {};
    case 'node_entered':
      return { node_id: event.nodeId };
    case 'choice_made':
      return { node_id: event.nodeId, option_id: event.optionId };
    case 'answer_submitted':
      return {
        task_id: event.taskId,
        question_id: event.questionId,
        option_id: event.optionId,
        correct: String(event.correct),
        attempt: String(event.attempt),
      };
    case 'hint_shown':
    case 'answer_revealed':
      return { task_id: event.taskId, question_id: event.questionId };
    case 'task_completed':
      return {
        task_id: event.taskId,
        mistakes: String(event.mistakes),
        revealed: String(event.revealed),
      };
    case 'module_completed':
      return { system: event.system };
    case 'film_completed':
      return { ending: event.ending };
  }
}

function escapeCsv(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** One CSV row per event, header first, RFC 4180 quoting, CRLF line endings. */
export function toCsv(sessions: StoredSession[]): string {
  const lines: string[] = [CSV_COLUMNS.join(',')];
  for (const session of sessions) {
    for (const event of session.events) {
      const row = emptyRow();
      row.session_id = session.id;
      row.variant = session.variant;
      row.started_at = session.startedAt;
      row.at_ms = String(event.at);
      row.type = event.type;
      Object.assign(row, eventFields(event));
      lines.push(CSV_COLUMNS.map((c) => escapeCsv(row[c])).join(','));
    }
  }
  return lines.join('\r\n') + '\r\n';
}

/** Saves text as a file through a temporary object URL and a synthetic link click. */
export function downloadText(filename: string, mime: string, text: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoke on the next tick: some browsers still need the URL alive while the download starts.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
