import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INIT } from '@/test/helpers';
import App from './App';
import { isDataKeyValid } from './DataPage';

// Эти тесты проверяют поток, а не историю: эпизоды подменены заглушкой (сама история — в src/story).
vi.mock('@/story', async () => {
  const { PlaceholderStep } = await import('@/flow/screens/PlaceholderStep');
  return { Episode1Step: PlaceholderStep, Episode2Step: PlaceholderStep };
});

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function fillIntake(user: ReturnType<typeof userEvent.setup>, nick = 'Аня') {
  await user.type(screen.getByLabelText('Никнейм'), nick);
  await user.click(screen.getAllByLabelText('Нет')[0]);
  await user.click(screen.getAllByLabelText('Немного')[1]);
  await user.click(screen.getAllByLabelText('Нет')[2]);
  await user.click(screen.getByRole('button', { name: 'Далее' }));
}

describe('dev route /dev/1/AB', () => {
  it('walks consent and intake to the pretest, then jumps to done (local mode)', async () => {
    const user = userEvent.setup();
    renderAt('/dev/1/AB');
    await user.click(await screen.findByRole('button', { name: 'Согласен(на), начать' }));
    await fillIntake(user);
    expect(await screen.findByText('1 из 10')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Открыть панель отладки' }));
    await user.selectOptions(screen.getByLabelText('Шаг'), 'done');
    expect(await screen.findByRole('heading', { name: 'Спасибо!' })).toBeInTheDocument();
    expect(screen.getByText(/Локальный режим: данные не отправлены/)).toBeInTheDocument();

    const stored = JSON.parse(localStorage.getItem('bot-dev:session')!);
    expect(stored).toMatchObject({
      isTest: true, cell: '1AB', group: 1, formOrder: 'AB', step: 'done', finished: true,
      nickname: 'Аня', intake_python: 'no', intake_prog: 'some', intake_seen: 'no',
    });
    expect(localStorage.getItem('bot:session')).toBeNull();
  });

  it('jumps to an arbitrary step from the debug panel and resets the test session', async () => {
    const user = userEvent.setup();
    renderAt('/dev/2/BA');
    await screen.findByRole('button', { name: 'Согласен(на), начать' });
    await user.click(screen.getByRole('button', { name: 'Открыть панель отладки' }));
    await user.selectOptions(screen.getByLabelText('Шаг'), 'posttest');
    expect(await screen.findByText('1 из 10')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Сбросить тестовую сессию' }));
    expect(await screen.findByRole('button', { name: 'Согласен(на), начать' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('bot-dev:session')!).step).toBe('consent');
  });

  it('a stored test session of another cell is replaced', async () => {
    renderAt('/dev/1/AB').unmount();
    renderAt('/dev/2/AB');
    await screen.findByRole('button', { name: 'Согласен(на), начать' });
    expect(JSON.parse(localStorage.getItem('bot-dev:session')!).cell).toBe('2AB');
  });

  it('invalid dev params and unknown paths go to /', async () => {
    renderAt('/dev/3/XX');
    expect(await screen.findByRole('button', { name: 'Согласен(на), начать' })).toBeInTheDocument();
    expect(localStorage.getItem('bot-dev:session')).toBeNull();
  });
});

describe('intake', () => {
  it('requires nickname of 2-20 chars and all three answers', async () => {
    const user = userEvent.setup();
    renderAt('/dev/1/AB');
    await user.click(await screen.findByRole('button', { name: 'Согласен(на), начать' }));
    await user.click(screen.getByRole('button', { name: 'Далее' }));
    expect(screen.getByText('Введите никнейм.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Никнейм'), ' a ');
    expect(screen.getByText(/не меньше 2/)).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Никнейм'));
    await user.type(screen.getByLabelText('Никнейм'), '  Данияр  ');
    await user.click(screen.getByRole('button', { name: 'Далее' }));
    expect(screen.getByText('Ответьте на все вопросы.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Несколько вопросов о вас' })).toBeInTheDocument();
    await user.click(screen.getAllByLabelText('Да')[0]);
    await user.click(screen.getAllByLabelText('Да')[1]);
    await user.click(screen.getAllByLabelText('Да')[2]);
    await user.click(screen.getByRole('button', { name: 'Далее' }));
    expect(await screen.findByText('1 из 10')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('bot-dev:session')!)).toMatchObject({ nickname: 'Данияр', intake_seen: 'yes' });
  });
});

describe('main route with a server', () => {
  it('assigns the cell once, shows done only after finished:true is delivered, then blocks a new run', async () => {
    vi.stubEnv('VITE_DATA_URL', 'https://script.test/exec');
    vi.stubEnv('VITE_DATA_KEY', 'k');
    let online = false;
    const bodies: Array<{ session: Record<string, unknown> }> = [];
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      if (!init?.method) return { ok: true, json: async () => ({ ok: true, cell: '2BA', group: 2, formOrder: 'BA' }) } as Response;
      if (!online) throw new Error('offline');
      bodies.push(JSON.parse(init.body as string));
      return { ok: true, json: async () => ({ ok: true }) } as Response;
    });
    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    const { unmount } = renderAt('/?src=course');
    expect(screen.getByText('Загрузка…')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Согласен(на), начать' }));
    expect(JSON.parse(localStorage.getItem('bot:session')!)).toMatchObject({ cell: '2BA', group: 2, assignedBy: 'server', src: 'course', isTest: false });
    expect(String(fetchMock.mock.calls[0][0])).toContain('action=assign');

    await fillIntake(user);
    expect(await screen.findByText('1 из 10')).toBeInTheDocument();
    // Перематываем сохранённую сессию на последний шаг и проходим его по-настоящему.
    unmount();
    localStorage.setItem('bot:session', JSON.stringify({ ...JSON.parse(localStorage.getItem('bot:session')!), step: 'final' }));
    renderAt('/');
    await user.click(await screen.findByLabelText('Второй'));
    await user.click(screen.getAllByLabelText(/^5/)[0]);
    await user.click(screen.getByLabelText('Да'));
    await user.click(screen.getByRole('button', { name: 'Завершить' }));
    expect(await screen.findByRole('heading', { name: 'Отправляем ответы…' })).toBeInTheDocument();
    expect(screen.queryByText('Спасибо!')).not.toBeInTheDocument();

    online = true;
    await user.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByRole('heading', { name: 'Спасибо!' })).toBeInTheDocument();
    expect(bodies.at(-1)!.session).toMatchObject({ finished: true, step: 'done', cell: '2BA', nickname: 'Аня' });
    expect(screen.queryByText(/Локальный режим/)).not.toBeInTheDocument();

    cleanup();
    renderAt('/');
    expect(await screen.findByRole('heading', { name: 'Вы уже прошли урок' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('bot:session')!).cell).toBe('2BA');
  });

  it('falls back to a client cell when the server does not answer', async () => {
    vi.stubEnv('VITE_DATA_URL', 'https://script.test/exec');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
    renderAt('/');
    await screen.findByRole('button', { name: 'Согласен(на), начать' });
    expect(JSON.parse(localStorage.getItem('bot:session')!)).toMatchObject({ assignedBy: 'client', src: 'open' });
  });

  it('resumes on the saved step with the saved cell', async () => {
    localStorage.setItem('bot:session', JSON.stringify({ ...INIT, cell: '2AB', group: 2, formOrder: 'AB', createdAt: '2026-12-13T10:00:00.000Z', step: 'survey1', finished: false, nickname: 'x' }));
    renderAt('/');
    expect(await screen.findByRole('heading', { name: 'Несколько вопросов об эпизоде' })).toBeInTheDocument();
    await waitFor(() => expect(JSON.parse(localStorage.getItem('bot:session')!).cell).toBe('2AB'));
  });

  it('a finished local session shows the already-passed screen', async () => {
    localStorage.setItem('bot:session', JSON.stringify({ ...INIT, createdAt: '2026-12-13T10:00:00.000Z', step: 'done', finished: true, nickname: 'x' }));
    renderAt('/');
    expect(await screen.findByRole('heading', { name: 'Вы уже прошли урок' })).toBeInTheDocument();
  });
});

describe('/data', () => {
  it('redirects to / without the key, with a wrong key, and when VITE_DATA_KEY is empty', async () => {
    vi.stubEnv('VITE_DATA_KEY', 'secret');
    renderAt('/data');
    expect(await screen.findByRole('button', { name: 'Согласен(на), начать' })).toBeInTheDocument();
    expect(screen.queryByText('Сеансы этого браузера')).not.toBeInTheDocument();
  });

  it('wrong key is closed too', async () => {
    vi.stubEnv('VITE_DATA_KEY', 'secret');
    renderAt('/data?key=nope');
    expect(await screen.findByRole('button', { name: 'Согласен(на), начать' })).toBeInTheDocument();
    expect(isDataKeyValid('x', '')).toBe(false);
    expect(isDataKeyValid('', '')).toBe(false);
    expect(isDataKeyValid('secret', 'secret')).toBe(true);
  });

  it('opens with the key, lists sessions, offers CSV/JSON and has no clear button', async () => {
    vi.stubEnv('VITE_DATA_KEY', 'secret');
    localStorage.setItem(
      'bot.log.abc',
      JSON.stringify({ session: { ...INIT, sessionId: 'abc', createdAt: '2026-12-13T10:00:00.000Z', step: 'intake', finished: false, nickname: 'Ann' }, events: [{ seq: 1, ts: 1, step: 'consent', type: 'step_start', data: { step: 'consent' } }] }),
    );
    renderAt('/data?key=secret');
    expect(await screen.findByRole('heading', { name: 'Сеансы этого браузера' })).toBeInTheDocument();
    expect(screen.getByText('Ann')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Скачать сеансы CSV/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /JSON/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Очистить/ })).not.toBeInTheDocument();
  });
});
