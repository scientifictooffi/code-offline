import { useState } from 'react';
import { useStore } from 'zustand';
import type { Runtime } from './runtime';
import { stepRegistry } from './registry';
import { AlreadyDone } from './screens/AlreadyDone';
import { SendingScreen } from './screens/SendingScreen';
import { DebugPanel } from './DebugPanel';
import { useDataStatus } from './useDataStatus';
import styles from './FlowRunner.module.css';

interface Props {
  runtime: Runtime;
  /** Ручная проверка ячейки: панель отладки и сброс. */
  dev?: boolean;
  onReset?: () => void;
}

/** Показывает компонент текущего шага из реестра. done открывается только после подтверждённой отправки. */
export function FlowRunner({ runtime, dev = false, onReset }: Props) {
  const session = useStore(runtime.store, (s) => s.session);
  const status = useDataStatus(runtime.data);
  // Если страницу открыли уже на done, это повторный визит: разбор ответов не показываем.
  const [openedFinished] = useState(() => runtime.store.getState().session?.step === 'done');
  if (!session) return null;

  let screen;
  if (session.step === 'done') {
    if (!status.synced) {
      screen = <SendingScreen failed={status.failed} onRetry={() => void runtime.data.flush()} />;
    } else if (openedFinished) {
      screen = <AlreadyDone />;
    } else {
      const Done = stepRegistry.done;
      screen = (
        <>
          <Done session={session} complete={runtime.flow.complete} log={runtime.flow.log} />
          {status.local && import.meta.env.DEV ? (
            <p className={styles.localNote}>Локальный режим: данные не отправлены.</p>
          ) : null}
        </>
      );
    }
  } else {
    const Step = stepRegistry[session.step];
    screen = <Step key={session.step} session={session} complete={runtime.flow.complete} log={runtime.flow.log} />;
  }

  return (
    <>
      {screen}
      {dev ? <DebugPanel runtime={runtime} onReset={onReset} /> : null}
    </>
  );
}
