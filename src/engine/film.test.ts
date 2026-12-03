import { beforeEach, describe, expect, it } from 'vitest';
import { createEventBus } from './bus';
import { createFilm, currentNode, isTaskComplete, type FilmStore } from './film';
import { createFixtureScenario } from './fixture';
import type { StampedEvent } from '@/scenario/types';

const scenario = createFixtureScenario();
let film: FilmStore;
let events: StampedEvent[];
let t: number;

const st = () => film.getState();
const entered = () => events.filter((e) => e.type === 'node_entered').map((e) => (e as { nodeId: string }).nodeId);
const types = () => events.map((e) => e.type);

beforeEach(() => {
  t = 0;
  const bus = createEventBus(() => (t += 3));
  events = [];
  bus.subscribe((e) => events.push(e));
  film = createFilm({ scenario, variant: 'A', bus });
  st().start();
});

const solveN02 = () => {
  st().answer('b30', 'o2');
  st().answer('b75', 'o1');
};

function playModule(first: 'energy' | 'comms') {
  st().choose(first);
  st().advance(); // intro -> task
  if (first === 'energy') solveN02();
  else st().answer('q1', 'o1');
  st().advance(); // task -> outro
  st().advance(); // outro -> next
}

describe('routing', () => {
  it('start is idempotent', () => {
    st().start();
    expect(types()).toEqual(['film_started', 'node_entered']);
    expect(st().nodeId).toBe('intro');
  });

  it.each([
    ['energy', 'comms', 'n02-intro', 'n03-intro'],
    ['comms', 'energy', 'n03-intro', 'n02-intro'],
  ] as const)('route %s first visits both modules once then n04-bridge', (first, second, e1, e2) => {
    st().advance(); // intro -> n01
    playModule(first);
    expect(st().nodeId).toBe(e2); // second entered automatically
    expect(st().restored.light).toBe(false);
    expect(entered()).not.toContain('n04-bridge');
    st().advance();
    if (second === 'energy') solveN02();
    else st().answer('q1', 'o1');
    st().advance();
    st().advance();
    expect(st().nodeId).toBe('n04-bridge');
    const n = entered();
    expect(n.filter((x) => x === e1)).toHaveLength(1);
    expect(n.filter((x) => x === e2)).toHaveLength(1);
    expect(n.indexOf('n04-bridge')).toBeGreaterThan(n.indexOf(e1));
    expect(n.indexOf('n04-bridge')).toBeGreaterThan(n.indexOf(e2));
  });

  it('module_completed is emitted before the next node is entered', () => {
    st().advance();
    playModule('energy');
    const i = types().indexOf('module_completed');
    expect(events[i]).toMatchObject({ system: 'energy' });
    expect(events[i + 1]).toMatchObject({ type: 'node_entered', nodeId: 'n03-intro' });
  });

  it('unknown choice id is a no-op; advance on choice is a no-op', () => {
    st().advance();
    st().choose('nope');
    st().advance();
    expect(st().nodeId).toBe('n01');
    expect(types()).not.toContain('choice_made');
  });

  it('choose is ignored outside choice nodes', () => {
    st().choose('energy');
    expect(st().nodeId).toBe('intro');
  });
});

describe('tasks', () => {
  beforeEach(() => {
    st().advance();
    st().choose('comms');
    st().advance(); // n03-task
  });

  it('correct first try', () => {
    expect(st().answer('q1', 'o1')).toBe('correct');
    expect(st().tasks.N03.questions.q1).toMatchObject({ status: 'solved', mistakes: 0 });
    const done = events.find((e) => e.type === 'task_completed');
    expect(done).toMatchObject({ taskId: 'N03', mistakes: 0, revealed: false });
    expect(events.find((e) => e.type === 'answer_submitted')).toMatchObject({ correct: true, attempt: 1 });
    expect(types()).not.toContain('hint_shown');
  });

  it('wrong then correct emits one hint', () => {
    expect(st().answer('q1', 'o2')).toBe('wrong');
    expect(st().tasks.N03.questions.q1).toMatchObject({ lastWrongId: 'o2', hintShown: true, status: 'open' });
    expect(st().answer('q1', 'o1')).toBe('correct');
    expect(types().filter((x) => x === 'hint_shown')).toHaveLength(1);
    const attempts = events.filter((e) => e.type === 'answer_submitted').map((e) => (e as { attempt: number }).attempt);
    expect(attempts).toEqual([1, 2]);
    expect(events.find((e) => e.type === 'task_completed')).toMatchObject({ mistakes: 1, revealed: false });
  });

  it('two wrongs reveal and the film continues', () => {
    st().answer('q1', 'o2');
    expect(st().answer('q1', 'o3')).toBe('revealed');
    expect(st().tasks.N03.questions.q1.status).toBe('revealed');
    expect(types()).toContain('answer_revealed');
    expect(events.find((e) => e.type === 'task_completed')).toMatchObject({ mistakes: 2, revealed: true });
    st().advance();
    expect(st().nodeId).toBe('n03-outro');
  });

  it('ignores answers after the question is closed', () => {
    st().answer('q1', 'o1');
    const count = events.length;
    expect(st().answer('q1', 'o2')).toBe('ignored');
    expect(st().tasks.N03.questions.q1.mistakes).toBe(0);
    expect(events).toHaveLength(count);
  });

  it('ignores unknown question or option', () => {
    expect(st().answer('zzz', 'o1')).toBe('ignored');
    expect(st().answer('q1', 'zzz')).toBe('ignored');
  });

  it('advance is blocked on an incomplete task', () => {
    st().advance();
    expect(st().nodeId).toBe('n03-task');
  });

  it('state updates are immutable', () => {
    const before = st().tasks;
    st().answer('q1', 'o2');
    expect(st().tasks).not.toBe(before);
    expect(before.N03.questions.q1.mistakes).toBe(0);
  });
});

describe('N02 with two questions', () => {
  beforeEach(() => {
    st().advance();
    st().choose('energy');
    st().advance();
  });

  it('requires both questions, in any order', () => {
    st().answer('b75', 'o1');
    st().advance();
    expect(st().nodeId).toBe('n02-task');
    expect(types()).not.toContain('task_completed');
    const node = currentNode(st(), scenario);
    expect(node.kind === 'task' && isTaskComplete(st(), node.task)).toBe(false);
    st().answer('b30', 'o2');
    expect(types().filter((x) => x === 'task_completed')).toHaveLength(1);
    st().advance();
    expect(st().nodeId).toBe('n02-outro');
  });

  it('sums mistakes across questions', () => {
    st().answer('b30', 'o1');
    st().answer('b30', 'o3'); // revealed
    st().answer('b75', 'o2');
    st().answer('b75', 'o1');
    expect(events.find((e) => e.type === 'task_completed')).toMatchObject({ mistakes: 3, revealed: true });
  });
});

describe('full run', () => {
  function toN05() {
    st().advance();
    playModule('energy');
    st().advance();
    st().answer('q1', 'o1');
    st().advance();
    st().advance();
    expect(st().nodeId).toBe('n04-bridge');
    st().advance();
    st().answer('q1', 'o3');
    st().advance();
    st().advance();
    expect(st().nodeId).toBe('n05');
  }

  it.each([
    ['stay', 'ending-a', 'A'],
    ['return', 'ending-b', 'B'],
  ] as const)('ending via %s', (opt, node, ending) => {
    toN05();
    expect(st().restored).toEqual({ energy: true, comms: true, light: true });
    st().choose(opt);
    expect(st().nodeId).toBe(node);
    st().advance();
    expect(st().nodeId).toBe('credits');
    expect(st().finished).toBe(false);
    const completed = events.filter((e) => e.type === 'film_completed');
    expect(completed).toEqual([expect.objectContaining({ ending })]);
    st().advance();
    expect(st().finished).toBe(true);
    expect(st().nodeId).toBe('credits');
    st().advance();
    expect(events.filter((e) => e.type === 'film_completed')).toHaveLength(1);
    expect(entered().filter((x) => x === 'credits')).toHaveLength(1);
  });

  it('emits events in order with non-decreasing at', () => {
    toN05();
    st().choose('stay');
    st().advance();
    expect(types()).toEqual([
      'film_started',
      'node_entered', // intro
      'node_entered', // n01
      'choice_made',
      'node_entered', // n02-intro
      'node_entered', // n02-task
      'answer_submitted',
      'answer_submitted',
      'task_completed',
      'node_entered', // n02-outro
      'module_completed',
      'node_entered', // n03-intro
      'node_entered', // n03-task
      'answer_submitted',
      'task_completed',
      'node_entered', // n03-outro
      'module_completed',
      'node_entered', // n04-bridge
      'node_entered', // n04-task
      'answer_submitted',
      'task_completed',
      'node_entered', // n04-outro
      'module_completed',
      'node_entered', // n05
      'choice_made',
      'node_entered', // ending-a
      'node_entered', // credits
      'film_completed',
    ]);
    for (let i = 1; i < events.length; i++) expect(events[i].at).toBeGreaterThanOrEqual(events[i - 1].at);
  });
});
