import { createEventBus, createFilm } from '@/engine';
import { scenario } from './scenario';
import type { StampedEvent, TaskNode } from './types';

/** Проходит фильм целиком: на развилках выбирает по picks, задания решает верно. */
function playThrough(picks: Record<string, string>) {
  const bus = createEventBus();
  const events: StampedEvent[] = [];
  bus.subscribe((e) => events.push(e));
  const film = createFilm({ scenario, variant: 'B', bus });
  const visited: string[] = [];
  film.getState().start();

  for (let guard = 0; guard < 200 && !film.getState().finished; guard++) {
    const state = film.getState();
    const node = scenario.nodes[state.nodeId];
    visited.push(node.id);
    if (node.kind === 'choice') {
      state.choose(picks[node.id]);
    } else {
      if (node.kind === 'task') {
        for (const q of node.task.questions) state.answer(q.id, q.correctId);
      }
      state.advance();
    }
  }
  return { visited, events, state: film.getState() };
}

describe('сценарий', () => {
  const nodes = Object.values(scenario.nodes);

  it('ключ узла совпадает с его id', () => {
    for (const [key, node] of Object.entries(scenario.nodes)) expect(node.id).toBe(key);
  });

  it('все переходы ведут в существующие узлы', () => {
    const ids = new Set(Object.keys(scenario.nodes));
    const targets: string[] = [scenario.start, scenario.credits, ...Object.values(scenario.moduleEntry)];
    for (const node of nodes) {
      if (node.kind === 'choice') targets.push(...node.options.map((o) => o.next));
      else if (typeof node.next === 'string') targets.push(node.next);
    }
    for (const t of targets) expect(ids.has(t), t).toBe(true);
  });

  it('в каждом вопросе правильный ответ есть среди вариантов', () => {
    const tasks = nodes.filter((n): n is TaskNode => n.kind === 'task');
    expect(tasks.map((t) => t.task.id).sort()).toEqual(['N02', 'N03', 'N04']);
    for (const { task } of tasks) {
      expect(task.maxAttempts).toBe(2);
      for (const q of task.questions) {
        expect(q.options.some((o) => o.id === q.correctId), `${task.id}/${q.id}`).toBe(true);
      }
    }
  });

  it.each([
    ['energy', 'stay', 'A'],
    ['energy', 'return', 'B'],
    ['comms', 'stay', 'A'],
    ['comms', 'return', 'B'],
  ] as const)('маршрут %s → %s доходит до титров, финал %s', (first, last, ending) => {
    const { visited, events, state } = playThrough({ n01: first, n05: last });
    expect(state.finished).toBe(true);
    expect(state.restored).toEqual({ energy: true, comms: true, light: true });
    expect(events.at(-1)).toMatchObject({ type: 'film_completed', ending });

    // оба модуля обязательны и проходятся ровно один раз, теплица — после них
    for (const id of ['n02-task', 'n03-task', 'n04-task']) {
      expect(visited.filter((v) => v === id), id).toHaveLength(1);
    }
    expect(visited.indexOf('n04-task')).toBeGreaterThan(visited.indexOf('n02-task'));
    expect(visited.indexOf('n04-task')).toBeGreaterThan(visited.indexOf('n03-task'));
    const firstTask = first === 'energy' ? 'n02-task' : 'n03-task';
    const secondTask = first === 'energy' ? 'n03-task' : 'n02-task';
    expect(visited.indexOf(firstTask)).toBeLessThan(visited.indexOf(secondTask));
  });

  it('набор сцен не зависит от порядка модулей', () => {
    const a = playThrough({ n01: 'energy', n05: 'stay' }).visited;
    const b = playThrough({ n01: 'comms', n05: 'stay' }).visited;
    expect([...a].sort()).toEqual([...b].sort());
  });

  it('фильм без заданий укладывается в 10 минут', () => {
    const { visited } = playThrough({ n01: 'energy', n05: 'stay' });
    const seconds = visited.reduce((sum, id) => {
      const node = scenario.nodes[id];
      return sum + (node.kind === 'video' || node.kind === 'ending' ? node.durationSec : 0);
    }, 0);
    expect(seconds).toBeLessThanOrEqual(600);
  });
});
