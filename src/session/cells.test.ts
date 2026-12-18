import { describe, expect, it } from 'vitest';
import { CELLS, formFor, layerFormFor, makeCell, parseCell, randomCell } from './cells';
import { SESSIONS_HEADER, toColumns } from './columns';
import { DATA_COLUMNS, emptyData, type Session } from './types';

describe('cell rules', () => {
  it('group 1: inner form in episode 1, outer in episode 2; group 2: the other way round', () => {
    expect([layerFormFor(1, 1), layerFormFor(1, 2)]).toEqual(['inner', 'outer']);
    expect([layerFormFor(2, 1), layerFormFor(2, 2)]).toEqual(['outer', 'inner']);
  });

  it('formOrder AB: pretest A, posttest B; BA: the other way round', () => {
    expect([formFor('AB', 'pre'), formFor('AB', 'post')]).toEqual(['A', 'B']);
    expect([formFor('BA', 'pre'), formFor('BA', 'post')]).toEqual(['B', 'A']);
  });

  it('splits and joins cells', () => {
    expect(CELLS.map(parseCell)).toEqual([
      { group: 1, formOrder: 'AB' },
      { group: 1, formOrder: 'BA' },
      { group: 2, formOrder: 'AB' },
      { group: 2, formOrder: 'BA' },
    ]);
    expect(makeCell(2, 'BA')).toBe('2BA');
    expect(randomCell(() => 0.99)).toBe('2BA');
    expect(randomCell(() => 1)).toBe('2BA');
  });
});

describe('sessions sheet columns', () => {
  const session = {
    ...emptyData(),
    sessionId: 'x',
    createdAt: '2026-12-13T10:00:00.000Z',
    src: 'open',
    cell: '1AB',
    group: 1,
    formOrder: 'AB',
    assignedBy: 'client',
    isTest: true,
    isMobile: false,
    step: 'consent',
    finished: false,
    nickname: null,
  } as Session;

  it('puts nickname right after session_id and last_seq last', () => {
    expect(SESSIONS_HEADER.slice(0, 3)).toEqual(['session_id', 'nickname', 'created_at']);
    expect(SESSIONS_HEADER.at(-1)).toBe('last_seq');
    expect(new Set(SESSIONS_HEADER).size).toBe(SESSIONS_HEADER.length);
  });

  it('covers every column from the spec', () => {
    for (const c of ['fast_flag', 'pre_E1', 'post_E2', 'video_pct_4', 'path', 'retell_ms', 's1_q6', 's2_q1', 'final_more', 'total_ms']) {
      expect(DATA_COLUMNS).toContain(c);
    }
    expect(DATA_COLUMNS).toHaveLength(52);
  });

  it('serialises a session as snake_case sheet columns', () => {
    const cols = toColumns(session);
    expect(cols).toMatchObject({ session_id: 'x', created_at: session.createdAt, form_order: 'AB', is_test: true, step: 'consent', pre_E1: null });
    expect(Object.keys(cols).sort()).toEqual(SESSIONS_HEADER.filter((c) => c !== 'last_seq').sort());
  });
});
