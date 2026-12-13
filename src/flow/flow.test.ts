import { beforeEach, describe, expect, it } from 'vitest';
import { INIT, makeRuntime } from '@/test/helpers';
import { nextStep, STEPS } from './steps';

beforeEach(() => localStorage.clear());

describe('steps', () => {
  it('has the 11 steps in the required order', () => {
    expect([...STEPS]).toEqual([
      'consent', 'intake', 'pretest', 'episode1', 'survey1', 'episode2', 'retell', 'survey2', 'posttest', 'final', 'done',
    ]);
    expect(nextStep('consent')).toBe('intake');
    expect(nextStep('done')).toBeNull();
  });
});

describe('flow', () => {
  it('walks forward step by step and never back; done is final', () => {
    const rt = makeRuntime();
    rt.flow.start(INIT);
    const seen = [rt.store.getState().session!.step];
    for (let i = 0; i < 15; i++) {
      rt.flow.complete();
      seen.push(rt.store.getState().session!.step);
    }
    expect(seen.slice(0, 11)).toEqual([...STEPS]);
    expect(new Set(seen.slice(10))).toEqual(new Set(['done']));
    const s = rt.store.getState().session!;
    expect(s.finished).toBe(true);
    expect(s.total_ms).toEqual(expect.any(Number));
  });

  it('keeps only the allowed patch fields and merges them', () => {
    const rt = makeRuntime();
    rt.flow.start(INIT);
    rt.flow.complete({ nickname: 'Аня', intake_python: 'no', cell: '2BA', finished: true, step: 'done' } as never);
    const s = rt.store.getState().session!;
    expect(s).toMatchObject({ nickname: 'Аня', intake_python: 'no', cell: '1AB', finished: false, step: 'intake' });
  });

  it('logs step_end and step_start with increasing seq', () => {
    const rt = makeRuntime();
    rt.flow.start(INIT);
    rt.flow.complete();
    const events = JSON.parse(localStorage.getItem(`bot.log.${INIT.sessionId}`)!).events;
    expect(events.map((e: { seq: number; type: string; step: string }) => [e.seq, e.type, e.step])).toEqual([
      [1, 'step_start', 'consent'],
      [2, 'step_end', 'consent'],
      [3, 'step_start', 'intake'],
    ]);
  });

  it('resumes from the same step and the same cell after a reload', () => {
    const rt = makeRuntime();
    rt.flow.start({ ...INIT, cell: '2BA', group: 2, formOrder: 'BA' });
    rt.flow.complete({ nickname: 'Ann' });
    rt.flow.complete();
    const reloaded = makeRuntime();
    const s = reloaded.store.getState().session!;
    expect(s).toMatchObject({ step: 'pretest', cell: '2BA', group: 2, formOrder: 'BA', sessionId: INIT.sessionId, nickname: 'Ann' });
    reloaded.flow.complete();
    expect(reloaded.store.getState().session!.step).toBe('episode1');
  });

  it('after done the stored session stays finished (no new run is started)', () => {
    const rt = makeRuntime();
    rt.flow.start(INIT);
    rt.flow.jump('done');
    const reloaded = makeRuntime();
    expect(reloaded.store.getState().session).toMatchObject({ step: 'done', finished: true });
  });

  it('dev namespace is separate and reset removes it', () => {
    const main = makeRuntime();
    main.flow.start(INIT);
    const dev = makeRuntime({ ns: 'bot-dev' });
    expect(dev.store.getState().session).toBeNull();
    dev.flow.start({ ...INIT, sessionId: 'dev-1', isTest: true });
    expect(makeRuntime().store.getState().session!.sessionId).toBe(INIT.sessionId);
    dev.reset();
    expect(makeRuntime({ ns: 'bot-dev' }).store.getState().session).toBeNull();
    expect(localStorage.getItem('bot.log.dev-1')).toBeNull();
    expect(makeRuntime().store.getState().session).not.toBeNull();
  });
});
