import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FilmProvider, goTo, makeFilm } from '@/app/testUtils';
import { scenario } from '@/scenario/scenario';
import type { TaskNode } from '@/scenario/types';
import { TaskScene } from './TaskScene';

afterEach(cleanup);

function setup(nodeId: 'n02-task' | 'n03-task' | 'n04-task') {
  const ctx = makeFilm('B');
  goTo(ctx.film, nodeId);
  const node = scenario.nodes[nodeId] as TaskNode;
  render(
    <FilmProvider value={ctx}>
      <TaskScene node={node} />
    </FilmProvider>,
  );
  return { ...ctx, node };
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('TaskScene', () => {
  it('shows wrongNote and the ATLAS hint after a first mistake and keeps both options available', () => {
    const { node } = setup('n03-task');
    expect(screen.queryByRole('group', { name: 'Тестовое значение' })).toBeNull();
    fireEvent.click(button(/Передать данные/));
    expect(screen.getByText(node.task.wrongNote)).toBeInTheDocument();
    expect(screen.getByText(/Сравни 40 и 70/)).toBeInTheDocument();
    expect(button(/Передать данные/)).toBeEnabled();
    expect(button(/Усилить сигнал/)).toBeEnabled();
  });

  it('two mistakes on a two-option question reveal the answer without the «Верно» line', () => {
    const { node } = setup('n03-task');
    fireEvent.click(button(/Передать данные/));
    fireEvent.click(button(/Передать данные/));
    expect(screen.getByText(/40 меньше 70, поэтому выполняется блок/)).toBeInTheDocument();
    expect(screen.queryByText(node.task.wrongNote)).toBeNull();
    expect(screen.queryByText(/^Верно\./)).toBeNull();
    expect(button('Продолжить')).toBeInTheDocument();
  });

  it('prints the program output and offers to continue after a correct answer', () => {
    setup('n03-task');
    fireEvent.click(button(/Усилить сигнал/));
    expect(screen.getByText(/Усилить сигнал/, { selector: 'p' })).toHaveTextContent('>>> Усилить сигнал');
    expect(button('Продолжить')).toBeInTheDocument();
  });

  it('reveals the explanation and marks the correct option after two mistakes', () => {
    setup('n04-task');
    fireEvent.click(button('>'));
    fireEvent.click(button('Проверить'));
    expect(screen.getByText(/Условие пока не подходит/)).toBeInTheDocument();
    fireEvent.click(button('>='));
    fireEvent.click(button('Проверить'));
    expect(screen.getByText(/Правильный оператор/)).toBeInTheDocument();
    const correct = screen.getByRole('button', { name: /^<\s*верно$/ });
    expect(correct).toBeDisabled();
    expect(document.querySelector('[data-slot="ok"]')).toHaveTextContent('<');
    expect(screen.queryByText(/^Верно\./)).toBeNull();
  });

  it('requires both test values in N02', () => {
    const { film } = setup('n02-task');
    const group = screen.getByRole('group', { name: 'Тестовое значение' });
    expect(within(group).getByRole('button', { name: /battery = 30/ })).toBeInTheDocument();
    expect(within(group).getByRole('button', { name: /battery = 75/ })).toBeInTheDocument();

    fireEvent.click(button(/Зарядиться/));
    expect(within(group).getAllByText('проверено')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Продолжить' })).toBeNull();

    fireEvent.click(within(group).getByRole('button', { name: /battery = 75/ }));
    fireEvent.click(button(/Начать миссию/));
    expect(within(group).getAllByText('проверено')).toHaveLength(2);
    expect(screen.getByText(/При 30 процентах программа выбирает зарядку/)).toBeInTheDocument();
    fireEvent.click(button('Продолжить'));
    expect(film.getState().nodeId).toBe('n02-outro');
  });

  it('N04: empty slot, Проверить needs a choice, then the runLabel button advances', () => {
    const { film } = setup('n04-task');
    expect(document.querySelector('[data-slot="empty"]')).toBeInTheDocument();
    expect(button('Проверить')).toBeDisabled();

    fireEvent.click(button('<'));
    expect(document.querySelector('[data-slot="filled"]')).toHaveTextContent('<');
    expect(screen.queryByRole('button', { name: 'ЗАПУСТИТЬ ПРОГРАММУ' })).toBeNull();

    fireEvent.click(button('Проверить'));
    expect(document.querySelector('[data-slot="ok"]')).toHaveTextContent('<');
    expect(screen.getByText(/^Верно\./)).toBeInTheDocument();
    fireEvent.click(button('ЗАПУСТИТЬ ПРОГРАММУ'));
    expect(film.getState().nodeId).toBe('n04-outro');
  });
});
