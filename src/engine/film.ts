import { createStore, type StoreApi } from 'zustand/vanilla';
import type {
  EndingId,
  Next,
  NodeId,
  Scenario,
  ScenarioNode,
  SystemId,
  TaskId,
  TaskNode,
  TaskSpec,
  Variant,
} from '@/scenario/types';
import type { EventBus } from './bus';

export interface QuestionProgress {
  status: 'open' | 'solved' | 'revealed';
  mistakes: number;
  lastWrongId: string | null;
  hintShown: boolean;
}

export interface TaskProgress {
  questions: Record<string, QuestionProgress>;
}

export interface FilmState {
  nodeId: NodeId;
  started: boolean;
  finished: boolean;
  ending: EndingId | null;
  restored: Record<SystemId, boolean>;
  tasks: Record<TaskId, TaskProgress>;
}

export type AnswerResult = 'correct' | 'wrong' | 'revealed' | 'ignored';

export interface FilmActions {
  start(): void;
  advance(): void;
  choose(optionId: string): void;
  answer(questionId: string, optionId: string): AnswerResult;
}

export type Film = FilmState & FilmActions;
export type FilmStore = StoreApi<Film>;

export interface CreateFilmOptions {
  scenario: Scenario;
  variant: Variant;
  bus: EventBus;
}

export function currentNode(state: Pick<FilmState, 'nodeId'>, scenario: Scenario): ScenarioNode {
  const node = scenario.nodes[state.nodeId];
  if (!node) throw new Error(`Unknown node: ${state.nodeId}`);
  return node;
}

export function isTaskComplete(state: Pick<FilmState, 'tasks'>, task: TaskSpec): boolean {
  const progress = state.tasks[task.id];
  return task.questions.every((q) => {
    const status = progress?.questions[q.id]?.status;
    return status === 'solved' || status === 'revealed';
  });
}

function initialTasks(scenario: Scenario): Record<TaskId, TaskProgress> {
  const tasks = {} as Record<TaskId, TaskProgress>;
  for (const node of Object.values(scenario.nodes)) {
    if (node.kind !== 'task') continue;
    const questions: Record<string, QuestionProgress> = {};
    for (const q of node.task.questions) {
      questions[q.id] = { status: 'open', mistakes: 0, lastWrongId: null, hintShown: false };
    }
    tasks[node.task.id] = { questions };
  }
  return tasks;
}

export function createFilm({ scenario, variant, bus }: CreateFilmOptions): FilmStore {
  return createStore<Film>((set, get) => {
    const resolve = (next: Next): NodeId => {
      if (typeof next === 'string') return next;
      const { restored } = get();
      if (restored.energy && restored.comms) return scenario.moduleEntry.light;
      return restored.energy ? scenario.moduleEntry.comms : scenario.moduleEntry.energy;
    };

    const enter = (nodeId: NodeId) => {
      const node = scenario.nodes[nodeId];
      if (!node) throw new Error(`Unknown node: ${nodeId}`);
      set(node.kind === 'ending' ? { nodeId, ending: node.ending } : { nodeId });
      bus.emit({ type: 'node_entered', nodeId });
      if (nodeId === scenario.credits) {
        const { ending } = get();
        if (ending) bus.emit({ type: 'film_completed', ending });
      }
    };

    return {
      nodeId: scenario.start,
      started: false,
      finished: false,
      ending: null,
      restored: { energy: false, comms: false, light: false },
      tasks: initialTasks(scenario),

      start() {
        if (get().started) return;
        set({ started: true });
        bus.emit({ type: 'film_started', variant });
        bus.emit({ type: 'node_entered', nodeId: scenario.start });
      },

      advance() {
        const state = get();
        if (!state.started || state.finished) return;
        const node = currentNode(state, scenario);
        if (node.kind === 'choice') return;
        if (node.id === scenario.credits) {
          set({ finished: true });
          return;
        }
        if (node.kind === 'task' && !isTaskComplete(state, node.task)) return;
        if (node.kind === 'video' && node.completes) {
          const system = node.completes;
          set({ restored: { ...state.restored, [system]: true } });
          bus.emit({ type: 'module_completed', system });
        }
        enter(resolve(node.next));
      },

      choose(optionId) {
        const state = get();
        if (!state.started || state.finished) return;
        const node = currentNode(state, scenario);
        if (node.kind !== 'choice') return;
        const option = node.options.find((o) => o.id === optionId);
        if (!option) return;
        bus.emit({ type: 'choice_made', nodeId: node.id, optionId });
        enter(option.next);
      },

      answer(questionId, optionId) {
        const state = get();
        if (!state.started || state.finished) return 'ignored';
        const node = currentNode(state, scenario);
        if (node.kind !== 'task') return 'ignored';
        const { task } = node as TaskNode;
        const question = task.questions.find((q) => q.id === questionId);
        const prev = state.tasks[task.id]?.questions[questionId];
        if (!question || !prev || prev.status !== 'open') return 'ignored';
        if (!question.options.some((o) => o.id === optionId)) return 'ignored';

        const correct = optionId === question.correctId;
        const attempt = prev.mistakes + 1;
        const next: QuestionProgress = { ...prev };
        let result: AnswerResult;
        let hint = false;
        let revealed = false;

        if (correct) {
          next.status = 'solved';
          result = 'correct';
        } else {
          next.mistakes = prev.mistakes + 1;
          next.lastWrongId = optionId;
          if (next.mistakes >= task.maxAttempts) {
            next.status = 'revealed';
            revealed = true;
            result = 'revealed';
          } else {
            hint = !prev.hintShown;
            next.hintShown = true;
            result = 'wrong';
          }
        }

        set({
          tasks: {
            ...state.tasks,
            [task.id]: { questions: { ...state.tasks[task.id].questions, [questionId]: next } },
          },
        });

        bus.emit({
          type: 'answer_submitted',
          taskId: task.id,
          questionId,
          optionId,
          correct,
          attempt,
        });
        if (hint) bus.emit({ type: 'hint_shown', taskId: task.id, questionId });
        if (revealed) bus.emit({ type: 'answer_revealed', taskId: task.id, questionId });

        const after = get();
        if (isTaskComplete(after, task)) {
          const all = Object.values(after.tasks[task.id].questions);
          bus.emit({
            type: 'task_completed',
            taskId: task.id,
            mistakes: all.reduce((sum, q) => sum + q.mistakes, 0),
            revealed: all.some((q) => q.status === 'revealed'),
          });
        }
        return result;
      },
    };
  });
}
