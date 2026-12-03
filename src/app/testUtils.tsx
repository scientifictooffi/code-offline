import type { ReactNode } from 'react';
import { createSession, createMemorySink, attachAnalytics } from '@/analytics';
import { createEventBus, createFilm, currentNode, type FilmStore } from '@/engine';
import { scenario } from '@/scenario/scenario';
import type { TaskNode, Variant } from '@/scenario/types';
import { fireEvent, screen } from '@testing-library/react';
import { FilmContext } from './filmContext';

/** Фильм на настоящем сценарии для тестов отдельных сцен. */
export function makeFilm(variant: Variant = 'B') {
  const bus = createEventBus();
  const film = createFilm({ scenario, variant, bus });
  const session = createSession(variant);
  attachAnalytics(bus, createMemorySink(), session);
  return { film, bus, session, variant, scenario };
}

/** Проходит по графу движка без плеера, пока не дойдёт до узла nodeId. */
export function goTo(film: FilmStore, nodeId: string, choices: Record<string, string> = {}) {
  film.getState().start();
  for (let i = 0; i < 200 && film.getState().nodeId !== nodeId; i++) {
    const node = currentNode(film.getState(), scenario);
    if (node.kind === 'choice') film.getState().choose(choices[node.id] ?? node.options[0].id);
    else if (node.kind === 'task') {
      for (const q of node.task.questions) film.getState().answer(q.id, q.correctId);
      film.getState().advance();
    } else film.getState().advance();
  }
  if (film.getState().nodeId !== nodeId) throw new Error(`goTo: не дошли до ${nodeId}`);
}

export function FilmProvider({
  value,
  children,
}: {
  value: ReturnType<typeof makeFilm>;
  children: ReactNode;
}) {
  return <FilmContext.Provider value={value}>{children}</FilmContext.Provider>;
}

/* ---------- помощники для тестов через DOM ---------- */

export function currentSceneRoot(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-node]');
}

export function currentNodeId(): string | null {
  return currentSceneRoot()?.getAttribute('data-node') ?? null;
}

function clickButtonContaining(text: string) {
  const button = screen
    .getAllByRole('button')
    .find((b) => !(b as HTMLButtonElement).disabled && b.textContent?.includes(text));
  if (!button) throw new Error(`Нет кнопки «${text}»`);
  fireEvent.click(button);
}

/** Решает все вопросы задания верными ответами через интерфейс, не нажимая кнопку продолжения. */
export function solveTaskViaUi(node: TaskNode) {
  const { task } = node;
  for (const q of task.questions) {
    if (task.questions.length > 1) {
      const label = q.code.split('\n')[0];
      fireEvent.click(screen.getByRole('button', { name: new RegExp(label) }));
    }
    const correct = q.options.find((o) => o.id === q.correctId)!;
    if (task.kind === 'fix-operator') {
      fireEvent.click(screen.getByRole('button', { name: correct.label }));
      fireEvent.click(screen.getByRole('button', { name: 'Проверить' }));
    } else {
      clickButtonContaining(correct.label);
    }
  }
}

/** Один шаг прохождения: пропускает сцену, делает выбор или решает задание. Возвращает false, если сцены нет. */
export function stepThroughScene(): boolean {
  const root = currentSceneRoot();
  if (!root) return false;
  const id = root.getAttribute('data-node');
  const kind = root.getAttribute('data-scene');
  if (kind === 'choice') {
    fireEvent.keyDown(window, { key: '1' });
  } else if (kind === 'task') {
    const node = scenario.nodes[id!] as TaskNode;
    solveTaskViaUi(node);
    fireEvent.click(screen.getByRole('button', { name: node.task.runLabel ?? 'Продолжить' }));
  } else {
    for (let i = 0; i < 3 && currentNodeId() === id; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Далее' }));
    }
  }
  return true;
}
