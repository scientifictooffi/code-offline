import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SESSIONS_HEADER } from '@/session/columns';

const read = (name: string) => readFileSync(resolve(process.cwd(), 'server/apps-script', name), 'utf8');
const LOGIC = read('logic.js');
const CODE = read('Code.gs');

/* eslint-disable @typescript-eslint/no-explicit-any */
type Fn = (...args: any[]) => any;

/** logic.js исполняется как есть: в Apps Script это такой же скрипт с глобальными функциями. */
function loadLogic(): Record<string, Fn> & { CELLS: string[] } {
  return new Function(
    `${LOGIC}\nreturn { CELLS, countByCell, pickCell, assignCell, selectNewEvents, buildSessionRow, buildEventRows, isAuthorized, validateBody, sanitizeValue };`,
  )();
}
const L = loadLogic();

const HOUR = 3600 * 1000;
const NOW = Date.parse('2026-12-13T12:00:00Z');
const iso = (msAgo: number) => new Date(NOW - msAgo).toISOString();

describe('server logic: balancing', () => {
  it('counts finished and recent (<2h) non-test rows only', () => {
    const rows = [
      { cell: '1AB', finished: true, created_at: iso(10 * HOUR) }, // завершено: считается
      { cell: '1AB', finished: false, created_at: iso(10 * HOUR) }, // брошено давно: нет
      { cell: '1BA', finished: false, created_at: iso(HOUR) }, // идёт сейчас: считается
      { cell: '2AB', finished: true, is_test: true, created_at: iso(HOUR) }, // тест: нет
      { cell: '2BA', finished: false, created_at: new Date(NOW - 119 * 60000) }, // Date из листа
      { cell: '??', finished: true },
    ];
    expect(L.countByCell(rows, NOW)).toEqual({ '1AB': 1, '1BA': 1, '2AB': 0, '2BA': 1 });
  });

  it('accepts TRUE/true strings from the sheet', () => {
    expect(L.countByCell([{ cell: '1AB', finished: 'TRUE', created_at: iso(9 * HOUR) }], NOW)['1AB']).toBe(1);
  });

  it('picks the minimum, ties are random', () => {
    const counts = { '1AB': 3, '1BA': 1, '2AB': 1, '2BA': 2 };
    expect(L.pickCell(counts, () => 0)).toBe('1BA');
    expect(L.pickCell(counts, () => 0.99)).toBe('2AB');
    expect(L.assignCell([], NOW, () => 0.5)).toEqual({ cell: '2AB', group: 2, formOrder: 'AB' });
  });

  it('keeps cells balanced for sequential assignments', () => {
    const rows: Array<Record<string, unknown>> = [];
    const got: Record<string, number> = {};
    for (let i = 0; i < 8; i++) {
      const a = L.assignCell(rows, NOW, Math.random);
      rows.push({ cell: a.cell, finished: false, created_at: iso(1000) });
      got[a.cell] = (got[a.cell] ?? 0) + 1;
    }
    expect(Object.values(got)).toEqual([2, 2, 2, 2]);
  });
});

describe('server logic: events and rows', () => {
  it('selects only seq > last_seq, no duplicates, sorted', () => {
    const r = L.selectNewEvents([{ seq: 5 }, { seq: 3 }, { seq: 5 }, { seq: 4 }, { seq: 'x' }, { seq: 1.5 }], 3);
    expect(r.events.map((e: { seq: number }) => e.seq)).toEqual([4, 5]);
    expect(r.maxSeq).toBe(5);
    expect(L.selectNewEvents([{ seq: 1 }], 7)).toEqual({ events: [], maxSeq: 7 });
  });

  it('updates passed fields and keeps the rest, writes only header columns', () => {
    const head = ['session_id', 'nickname', 'cell', 'step', 'finished', 'last_seq'];
    const existing = ['s1', 'ann', '1AB', 'consent', false, 4];
    const row = L.buildSessionRow(head, existing, { step: 'done', finished: true, cell: '2BA', last_seq: 99, extra: 'x' }, { last_seq: 6 });
    expect(row).toEqual(['s1', 'ann', '1AB', 'done', true, 6]);
  });

  it('truncates long strings and oversized event data', () => {
    expect(L.sanitizeValue('я'.repeat(5000))).toHaveLength(1000);
    const [row] = L.buildEventRows('s', [{ seq: 1, ts: 5, step: 'x', type: 'choice', data: { t: 'z'.repeat(5000) } }], 'now');
    expect(JSON.parse(row[6]).truncated).toBe(true);
  });

  it('rejects bad keys and oversized batches', () => {
    expect(L.isAuthorized('k', 'k')).toBe(true);
    expect(L.isAuthorized('k', '')).toBe(false);
    expect(L.isAuthorized('', '')).toBe(false);
    expect(L.isAuthorized(undefined, 'k')).toBe(false);
    expect(L.validateBody({ sessionId: 's', events: new Array(201).fill({}) })).toBe('too_many_events');
    expect(L.validateBody({ sessionId: 's', events: [] })).toBeNull();
  });
});

/* ---------- Code.gs на фальшивых сервисах Google ---------- */

class FakeSheet {
  constructor(public data: unknown[][]) {}
  getDataRange() {
    return { getValues: () => this.data.map((r) => [...r]) };
  }
  getLastRow() {
    return this.data.length;
  }
  getLastColumn() {
    return this.data[0].length;
  }
  getRange(row: number, col: number, nr = 1, nc = 1) {
    return {
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => this.data[row - 1 + i]?.[col - 1 + j] ?? '')),
      setValues: (vals: unknown[][]) => {
        vals.forEach((r, i) => {
          this.data[row - 1 + i] ??= [];
          r.forEach((v, j) => (this.data[row - 1 + i][col - 1 + j] = v));
        });
      },
    };
  }
}

function setup(key: string | null = 'secret') {
  const sessions = new FakeSheet([SESSIONS_HEADER]);
  const events = new FakeSheet([['received_at', 'session_id', 'seq', 'ts', 'step', 'type', 'data']]);
  const sheets: Record<string, FakeSheet> = { sessions, events };
  const SpreadsheetApp = { getActiveSpreadsheet: () => ({ getSheetByName: (n: string) => sheets[n] }) };
  const LockService = { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) };
  const ContentService = {
    MimeType: { JSON: 'json' },
    createTextOutput: (text: string) => ({ text, setMimeType() {} }),
  };
  const PropertiesService = { getScriptProperties: () => ({ getProperty: () => key }) };
  const api = new Function(
    'SpreadsheetApp',
    'LockService',
    'ContentService',
    'PropertiesService',
    `${LOGIC}\n${CODE}\nreturn { doGet, doPost };`,
  )(SpreadsheetApp, LockService, ContentService, PropertiesService) as { doGet: Fn; doPost: Fn };
  const get = (params: Record<string, string>) => JSON.parse(api.doGet({ parameter: params }).text);
  const post = (body: unknown) => JSON.parse(api.doPost({ postData: { contents: JSON.stringify(body) } }).text);
  const rowOf = (id: string) => {
    const r = sessions.data.find((x) => x[0] === id);
    return r ? Object.fromEntries(SESSIONS_HEADER.map((h, i) => [h, r[i]])) : undefined;
  };
  return { get, post, sessions, events, rowOf };
}

describe('Code.gs', () => {
  it('lists every sheet column in the header comment, in client order', () => {
    const line = CODE.split('\n').find((l) => l.startsWith(' * session_id,'))!;
    expect(line.slice(3)).toBe(SESSIONS_HEADER.join(','));
    expect(CODE).toContain(' * received_at,session_id,seq,ts,step,type,data');
  });

  it('has no line break between return and its value in json()', () => {
    expect(CODE).not.toMatch(/return\s*\n/);
  });

  it('assign creates the session row and is idempotent', () => {
    const t = setup();
    const a = t.get({ action: 'assign', sessionId: 's1', src: 'course', key: 'secret' });
    expect(a.ok).toBe(true);
    expect(a.cell).toMatch(/^[12](AB|BA)$/);
    const row = t.rowOf('s1')!;
    expect(row).toMatchObject({ src: 'course', cell: a.cell, assigned_by: 'server', is_test: false, finished: false, last_seq: 0 });
    expect(t.get({ action: 'assign', sessionId: 's1', src: 'open', key: 'secret' }).cell).toBe(a.cell);
    expect(t.sessions.data).toHaveLength(2);
  });

  it('assign gives four different cells to four simultaneous starts', () => {
    const t = setup();
    const cells = ['a', 'b', 'c', 'd'].map((id) => t.get({ action: 'assign', sessionId: id, src: 'open', key: 'secret' }).cell);
    expect(new Set(cells).size).toBe(4);
  });

  it('rejects requests without the right key', () => {
    const t = setup();
    expect(t.get({ action: 'assign', sessionId: 's1', key: 'nope' }).ok).toBe(false);
    expect(t.post({ key: 'nope', sessionId: 's1', events: [] }).ok).toBe(false);
    expect(t.sessions.data).toHaveLength(1);
    expect(setup(null).get({ action: 'assign', sessionId: 's1', key: '' }).ok).toBe(false);
  });

  it('upserts the session on every post, including finished, and dedups events by seq', () => {
    const t = setup();
    t.get({ action: 'assign', sessionId: 's1', src: 'open', key: 'secret' });
    const cell = t.rowOf('s1')!.cell;
    const ev = (seq: number) => ({ seq, ts: 1000 + seq, step: 'consent', type: 'step_start', data: { step: 'consent' } });
    expect(t.post({ key: 'secret', sessionId: 's1', session: { step: 'intake', nickname: 'Ann', cell: '2BA' }, events: [ev(1), ev(2)] }).ok).toBe(true);
    expect(t.rowOf('s1')).toMatchObject({ step: 'intake', nickname: 'Ann', cell, last_seq: 2 });
    expect(t.events.data).toHaveLength(3);

    // повтор той же пачки и пересечение: дублей нет
    t.post({ key: 'secret', sessionId: 's1', session: { step: 'done', finished: true, pre_E1: 4 }, events: [ev(1), ev(2), ev(3)] });
    expect(t.events.data.map((r) => r[2]).slice(1)).toEqual([1, 2, 3]);
    expect(t.rowOf('s1')).toMatchObject({ step: 'done', finished: true, pre_E1: 4, last_seq: 3, nickname: 'Ann' });
  });

  it('creates a row for a session that was never assigned (client-side or dev)', () => {
    const t = setup();
    t.post({ key: 'secret', sessionId: 'dev1', session: { session_id: 'dev1', cell: '1AB', is_test: true, assigned_by: 'client' }, events: [] });
    expect(t.rowOf('dev1')).toMatchObject({ cell: '1AB', is_test: true, assigned_by: 'client' });
    expect(String(t.rowOf('dev1')!.created_at)).not.toBe('');
  });

  it('refuses more than 200 events in one request', () => {
    const t = setup();
    const events = Array.from({ length: 201 }, (_, i) => ({ seq: i + 1, ts: 1, step: 'x', type: 'y', data: {} }));
    expect(t.post({ key: 'secret', sessionId: 's1', events }).ok).toBe(false);
    expect(t.events.data).toHaveLength(1);
  });
});
