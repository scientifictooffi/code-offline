import { lazy, Suspense, useEffect, useState } from 'react';
import { attachAnalytics, createLocalSink, createSession } from '@/analytics';
import { createEventBus, createFilm } from '@/engine';
import { QuizGate } from '@/quiz';
import { Stage } from '@/player';
import { scenario as defaultScenario } from '@/scenario/scenario';
import type { Scenario, Variant } from '@/scenario/types';
import { TopBar } from '@/ui';
import { FilmContext, useFilm, useFilmContext, type FilmContextValue } from './filmContext';
import { StartScreen } from './StartScreen';
import styles from './app.module.css';

// Единственная точка входа в слой геймификации. Вариант B его не загружает.
const GamificationLayer = lazy(() => import('@/gamification/GamificationLayer'));

interface Props {
  variant: Variant;
  scenario?: Scenario;
}

export function FilmSession({ variant, scenario = defaultScenario }: Props) {
  // Инициализатор чистый: в StrictMode он вызывается дважды, лишний результат выбрасывается.
  const [value] = useState<FilmContextValue>(() => {
    const bus = createEventBus();
    const film = createFilm({ scenario, variant, bus });
    return { bus, film, variant, scenario, session: createSession(variant) };
  });

  // Побочный эффект (запись в localStorage, подписка) живёт в эффекте с отпиской.
  useEffect(() => attachAnalytics(value.bus, createLocalSink(), value.session), [value]);

  return (
    <FilmContext.Provider value={value}>
      <Shell />
    </FilmContext.Provider>
  );
}

function Shell() {
  const { bus, variant, session, scenario } = useFilmContext();
  const started = useFilm((s) => s.started);
  const finished = useFilm((s) => s.finished);
  const nodeId = useFilm((s) => s.nodeId);
  const title = started && !finished ? scenario.nodes[nodeId]?.title : undefined;

  return (
    <div className={styles.shell}>
      <TopBar title={title} />
      {variant === 'A' ? (
        <Suspense fallback={null}>
          <GamificationLayer bus={bus} />
        </Suspense>
      ) : null}
      <main className={styles.main}>
        {!started ? <StartScreen /> : finished ? <QuizGate sessionId={session.id} /> : <Stage />}
      </main>
    </div>
  );
}
