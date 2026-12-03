import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StampedEvent } from '../scenario/types';
import { CSV_COLUMNS, downloadText, toCsv, toJson } from './export';
import type { StoredSession } from './sink';

const header = CSV_COLUMNS.join(',');

function session(events: StampedEvent[], overrides: Partial<StoredSession> = {}): StoredSession {
  return {
    id: 'abcd2345',
    variant: 'A',
    startedAt: '2026-01-01T10:00:00.000Z',
    userAgent: 'test-agent',
    events,
    ...overrides,
  };
}

/** Parses one CSV line into a column -> value map, using the header order. */
function rowAsObject(line: string): Record<string, string> {
  const values = splitCsvLine(line);
  return Object.fromEntries(CSV_COLUMNS.map((c, i) => [c, values[i] ?? '']));
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

describe('toCsv', () => {
  it('writes the header first with the documented column order and CRLF endings', () => {
    const csv = toCsv([session([{ type: 'film_started', variant: 'A', at: 0 }])]);
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe(
      'session_id,variant,started_at,at_ms,type,node_id,task_id,question_id,option_id,correct,attempt,system,mistakes,revealed,ending',
    );
    expect(csv.endsWith('\r\n')).toBe(true);
  });

  it('emits one row per event across sessions', () => {
    const csv = toCsv([
      session([
        { type: 'film_started', variant: 'A', at: 0 },
        { type: 'node_entered', nodeId: 'N01', at: 10 },
      ]),
      session([{ type: 'film_completed', ending: 'B', at: 20 }], { id: 'zzzz2345' }),
    ]);
    const lines = csv.split('\r\n').filter((l) => l.length > 0);
    expect(lines).toHaveLength(1 + 3);
  });

  it('writes an empty CSV body with only a header when there are no events', () => {
    expect(toCsv([])).toBe(`${header}\r\n`);
  });

  it('places answer_submitted fields in the right columns', () => {
    const csv = toCsv([
      session([
        {
          type: 'answer_submitted',
          taskId: 'N02',
          questionId: 'q30',
          optionId: 'opt2',
          correct: false,
          attempt: 2,
          at: 1500,
        },
      ]),
    ]);
    const row = rowAsObject(csv.split('\r\n')[1]);
    expect(row).toEqual({
      session_id: 'abcd2345',
      variant: 'A',
      started_at: '2026-01-01T10:00:00.000Z',
      at_ms: '1500',
      type: 'answer_submitted',
      node_id: '',
      task_id: 'N02',
      question_id: 'q30',
      option_id: 'opt2',
      correct: 'false',
      attempt: '2',
      system: '',
      mistakes: '',
      revealed: '',
      ending: '',
    });
  });

  it('places choice_made fields in the right columns', () => {
    const csv = toCsv([
      session([{ type: 'choice_made', nodeId: 'N01', optionId: 'explore', at: 300 }]),
    ]);
    const row = rowAsObject(csv.split('\r\n')[1]);
    expect(row.type).toBe('choice_made');
    expect(row.node_id).toBe('N01');
    expect(row.option_id).toBe('explore');
    expect(row.task_id).toBe('');
    expect(row.correct).toBe('');
  });

  it('places task_completed fields in the right columns', () => {
    const csv = toCsv([
      session([{ type: 'task_completed', taskId: 'N04', mistakes: 3, revealed: true, at: 9000 }]),
    ]);
    const row = rowAsObject(csv.split('\r\n')[1]);
    expect(row).toMatchObject({
      type: 'task_completed',
      task_id: 'N04',
      mistakes: '3',
      revealed: 'true',
      question_id: '',
      option_id: '',
      attempt: '',
      system: '',
      ending: '',
    });
  });

  it('places film_completed fields in the right columns', () => {
    const csv = toCsv([session([{ type: 'film_completed', ending: 'B', at: 42 }])]);
    const row = rowAsObject(csv.split('\r\n')[1]);
    expect(row).toMatchObject({
      type: 'film_completed',
      ending: 'B',
      at_ms: '42',
      node_id: '',
      task_id: '',
      system: '',
    });
  });

  it('places module_completed system in the system column', () => {
    const csv = toCsv([session([{ type: 'module_completed', system: 'comms', at: 7 }])]);
    expect(rowAsObject(csv.split('\r\n')[1]).system).toBe('comms');
  });

  it('quotes fields containing commas, quotes, or newlines and doubles quotes', () => {
    const csv = toCsv([
      session([{ type: 'choice_made', nodeId: 'N,01', optionId: 'say "hi"\nnow', at: 1 }]),
    ]);
    expect(csv).toContain('"N,01"');
    expect(csv).toContain('"say ""hi""\nnow"');
    const row = rowAsObject(csv.slice(csv.indexOf('\r\n') + 2).replace(/\r\n$/, ''));
    expect(row.node_id).toBe('N,01');
    expect(row.option_id).toBe('say "hi"\nnow');
  });

  it('does not quote plain fields', () => {
    const csv = toCsv([session([{ type: 'node_entered', nodeId: 'N01', at: 1 }])]);
    expect(csv.split('\r\n')[1]).not.toContain('"');
  });
});

describe('toJson', () => {
  it('pretty-prints with two-space indentation', () => {
    const sessions = [session([{ type: 'film_started', variant: 'A', at: 0 }])];
    expect(toJson(sessions)).toBe(JSON.stringify(sessions, null, 2));
  });
});

describe('downloadText', () => {
  // jsdom does not implement object URLs, so provide them for the duration of each test.
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;

  afterEach(() => {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('clicks a temporary download link and revokes the object URL afterwards', () => {
    vi.useFakeTimers();
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:test');
    const revokeObjectURL = vi.fn<(url: string) => void>();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;

    const clicks: { download: string; href: string; attached: boolean }[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicks.push({ download: this.download, href: this.href, attached: this.isConnected });
    });

    downloadText('events.csv', 'text/csv', 'a,b\r\n');

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(createObjectURL.mock.calls[0][0].type).toBe('text/csv');
    expect(clicks).toEqual([{ download: 'events.csv', href: 'blob:test', attached: true }]);
    expect(document.querySelector('a[download]')).toBeNull();

    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:test');
  });
});
