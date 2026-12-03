import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { scenario } from '@/scenario/scenario';
import App from './App';
import { currentNodeId, stepThroughScene } from './testUtils';
import { VARIANT_KEY } from './variant';

function Probe() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}

function renderAt(path: string) {
  return render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <App />
        <Probe />
      </MemoryRouter>
    </StrictMode>,
  );
}

const gamification = () => document.querySelector('[data-gamification]');

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('variant B play-through', () => {
  it('goes from the start screen to the quiz gate without any gamification', () => {
    vi.useFakeTimers();
    renderAt('/s/m2');
    expect(gamification()).toBeNull();
    expect(screen.getByRole('heading', { name: 'CODE: OFFLINE' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Начать' }));
    const visited: string[] = [];
    for (let i = 0; i < 80 && stepThroughScene(); i++) {
      visited.push(currentNodeId() ?? 'quiz');
      expect(gamification()).toBeNull();
    }

    expect(screen.getByText('Фильм завершён. Далее — итоговый тест.')).toBeInTheDocument();
    expect(gamification()).toBeNull();
    expect(visited).toEqual(expect.arrayContaining(['n02-task', 'n03-task', 'n04-task']));

    const key = Object.keys(window.localStorage).find((k) => k.startsWith('co.session.'))!;
    const sessionId = key.replace('co.session.', '');
    expect(screen.getByText(sessionId)).toBeInTheDocument();
  });

  it('auto-advances a placeholder scene after durationSec, once, under StrictMode', () => {
    vi.useFakeTimers();
    renderAt('/s/m2');
    fireEvent.click(screen.getByRole('button', { name: 'Начать' }));
    expect(currentNodeId()).toBe('s01');
    act(() => {
      vi.advanceTimersByTime(scenario.nodes['s01'].kind === 'video' ? 15_900 : 0);
    });
    expect(currentNodeId()).toBe('s01');
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(currentNodeId()).toBe('s02');
  });

  it('pauses with Space', () => {
    vi.useFakeTimers();
    renderAt('/s/m2');
    fireEvent.click(screen.getByRole('button', { name: 'Начать' }));
    fireEvent.keyDown(document.body, { key: ' ' });
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(currentNodeId()).toBe('s01');
    expect(screen.getByRole('button', { name: 'Продолжить' })).toBeInTheDocument();
  });
});

describe('variant A', () => {
  it('renders the gamification layer and fills a core after a module completes', async () => {
    renderAt('/s/k7');
    await waitFor(() => expect(gamification()).toBeInTheDocument());
    const filled = () => document.querySelectorAll('[data-gamification] li[data-filled="true"]').length;
    expect(filled()).toBe(0);

    fireEvent.click(screen.getByRole('button', { name: 'Начать' }));
    for (let i = 0; i < 80 && currentNodeId() !== 'n02-outro'; i++) stepThroughScene();
    expect(currentNodeId()).toBe('n02-outro');
    expect(filled()).toBe(0);

    stepThroughScene();
    expect(filled()).toBe(1);
    expect(document.querySelector('[data-restoration]')).toHaveTextContent('33%');
    expect(document.querySelector('[data-points]')).toHaveTextContent('200');
  });
});

describe('routing', () => {
  it('assigns a variant once and reuses it', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.9);
    const first = renderAt('/');
    expect(screen.getByTestId('path')).toHaveTextContent('/s/m2');
    expect(window.localStorage.getItem(VARIANT_KEY)).toBe('B');
    first.unmount();

    random.mockReturnValue(0.1);
    renderAt('/');
    expect(screen.getByTestId('path')).toHaveTextContent('/s/m2');
    expect(window.localStorage.getItem(VARIANT_KEY)).toBe('B');
  });

  it('sends unknown routes to /', () => {
    window.localStorage.setItem(VARIANT_KEY, 'A');
    renderAt('/nope');
    expect(screen.getByTestId('path')).toHaveTextContent('/s/k7');
    cleanup();
    renderAt('/s/zz');
    expect(screen.getByTestId('path')).toHaveTextContent('/s/k7');
  });

  it('never shows variant names to the participant', () => {
    renderAt('/s/m2');
    expect(document.body.textContent).not.toMatch(/гамифик|контрольн/i);
  });
});
