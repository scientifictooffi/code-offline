import type { Line, Question, Scenario, TaskSpec, VideoNode } from '@/scenario/types';

const line: Line = { speaker: 'ATLAS', text: '...' };

const video = (id: string, extra: Partial<VideoNode> & Pick<VideoNode, 'next'>): VideoNode => ({
  id,
  title: id,
  act: 1,
  kind: 'video',
  clip: null,
  durationSec: 1,
  visual: '',
  lines: [line],
  ...extra,
});

const q = (id: string, correctId: string, count = 3): Question => ({
  id,
  prompt: id,
  code: '',
  options: Array.from({ length: count }, (_, i) => ({ id: `o${i + 1}`, label: `o${i + 1}` })),
  correctId,
  reveal: 'because',
});

const task = (id: TaskSpec['id'], system: TaskSpec['system'], questions: Question[]): TaskSpec => ({
  id,
  system,
  heading: id,
  instruction: '',
  kind: id === 'N04' ? 'fix-operator' : 'predict',
  questions,
  wrongNote: 'again',
  hint: line,
  success: line,
  maxAttempts: 2,
});

export function createFixtureScenario(): Scenario {
  const nodes: Scenario['nodes'] = {};
  const add = (...list: Scenario['nodes'][string][]) => list.forEach((n) => (nodes[n.id] = n));

  add(
    video('intro', { next: 'n01' }),
    {
      id: 'n01',
      title: 'n01',
      act: 1,
      kind: 'choice',
      lines: [line],
      prompt: 'where?',
      options: [
        { id: 'energy', label: 'energy', next: 'n02-intro' },
        { id: 'comms', label: 'comms', next: 'n03-intro' },
      ],
    },
    video('n02-intro', { next: 'n02-task' }),
    {
      id: 'n02-task',
      title: 'n02-task',
      act: 2,
      kind: 'task',
      lines: [line],
      task: task('N02', 'energy', [q('b30', 'o2'), q('b75', 'o1')]),
      next: 'n02-outro',
    },
    video('n02-outro', { completes: 'energy', next: { route: 'afterModule' } }),
    video('n03-intro', { next: 'n03-task' }),
    {
      id: 'n03-task',
      title: 'n03-task',
      act: 3,
      kind: 'task',
      lines: [line],
      task: task('N03', 'comms', [q('q1', 'o1')]),
      next: 'n03-outro',
    },
    video('n03-outro', { completes: 'comms', next: { route: 'afterModule' } }),
    video('n04-bridge', { next: 'n04-task' }),
    {
      id: 'n04-task',
      title: 'n04-task',
      act: 4,
      kind: 'task',
      lines: [line],
      task: task('N04', 'light', [q('q1', 'o3', 4)]),
      next: 'n04-outro',
    },
    video('n04-outro', { completes: 'light', next: 'n05' }),
    {
      id: 'n05',
      title: 'n05',
      act: 5,
      kind: 'choice',
      lines: [line],
      prompt: 'end?',
      options: [
        { id: 'stay', label: 'stay', next: 'ending-a' },
        { id: 'return', label: 'return', next: 'ending-b' },
      ],
    },
    {
      id: 'ending-a',
      title: 'ending-a',
      act: 5,
      kind: 'ending',
      ending: 'A',
      clip: null,
      durationSec: 1,
      visual: '',
      lines: [line],
      next: 'credits',
    },
    {
      id: 'ending-b',
      title: 'ending-b',
      act: 5,
      kind: 'ending',
      ending: 'B',
      clip: null,
      durationSec: 1,
      visual: '',
      lines: [line],
      next: 'credits',
    },
    video('credits', { next: 'credits' }),
  );

  return {
    start: 'intro',
    credits: 'credits',
    moduleEntry: { energy: 'n02-intro', comms: 'n03-intro', light: 'n04-bridge' },
    nodes,
  };
}
