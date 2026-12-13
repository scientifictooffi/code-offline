import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useStore } from 'zustand';
import { FlowRunner } from '@/flow/FlowRunner';
import { createRuntime, NS_DEV, NS_MAIN, type Runtime } from '@/flow/runtime';
import { Loading } from '@/flow/screens/Loading';
import { assignCell } from '@/session/assign';
import { makeCell, parseCell, type Cell, type FormOrder, type Group } from '@/session/cells';
import type { Source } from '@/session/types';
import { readDataConfig } from '@/data/config';
import { newSessionId } from './id';

const MOBILE_MAX = 768;

function readSource(params: URLSearchParams): Source {
  return params.get('src') === 'course' ? 'course' : 'open';
}

/** Один assign на одну вкладку: двойной монтаж StrictMode не запускает второй запрос. */
let pendingAssign: { key: string; sessionId: string; promise: ReturnType<typeof assignCell> } | null = null;

function assignOnce(src: Source) {
  if (!pendingAssign || pendingAssign.key !== src) {
    const sessionId = newSessionId();
    pendingAssign = { key: src, sessionId, promise: assignCell({ config: readDataConfig(), sessionId, src }) };
  }
  return pendingAssign;
}

const isMobile = () => typeof window !== 'undefined' && window.innerWidth < MOBILE_MAX;

/** Основной вход: `/?src=course|open`. Ячейку выдаёт сервер, при сбое — случайно на клиенте. */
export function MainPage() {
  const [params] = useSearchParams();
  const src = readSource(params);
  const [runtime] = useState<Runtime>(() => createRuntime({ ns: NS_MAIN }));
  const hasSession = useStore(runtime.store, (s) => s.session !== null);

  useEffect(() => runtime.attachLifecycle(), [runtime]);

  useEffect(() => {
    if (hasSession) return;
    let cancelled = false;
    const pending = assignOnce(src);
    void pending.promise.then((a) => {
      if (cancelled || runtime.store.getState().session) return;
      pendingAssign = null;
      runtime.flow.start({
        sessionId: pending.sessionId,
        src,
        cell: a.cell,
        group: a.group,
        formOrder: a.formOrder,
        assignedBy: a.assignedBy,
        isTest: false,
        isMobile: isMobile(),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [hasSession, runtime, src]);

  if (!hasSession) return <Loading />;
  return <FlowRunner runtime={runtime} />;
}

function parseDevParams(group: string | undefined, formOrder: string | undefined): Cell | null {
  if ((group !== '1' && group !== '2') || (formOrder !== 'AB' && formOrder !== 'BA')) return null;
  return makeCell(Number(group) as Group, formOrder as FormOrder);
}

/** Ручная проверка ячейки. Сессия тестовая, ключи localStorage отдельные. */
export function DevPage({ group, formOrder }: { group: string | undefined; formOrder: string | undefined }) {
  const cell = parseDevParams(group, formOrder);
  // Смена ячейки в адресе даёт новую сессию.
  return cell ? <DevSession key={cell} cell={cell} /> : null;
}

function DevSession({ cell }: { cell: Cell }) {
  const [params] = useSearchParams();
  const src = readSource(params);
  const [runtime] = useState<Runtime>(() => {
    const rt = createRuntime({ ns: NS_DEV });
    // Сохранённая тестовая сессия другой ячейки не подходит.
    if (rt.store.getState().session && rt.store.getState().session!.cell !== cell) rt.reset();
    return rt;
  });
  const hasSession = useStore(runtime.store, (s) => s.session !== null);

  useEffect(() => runtime.attachLifecycle(), [runtime]);

  useEffect(() => {
    if (hasSession || runtime.store.getState().session) return;
    runtime.flow.start({
      sessionId: newSessionId(),
      src,
      cell,
      ...parseCell(cell),
      assignedBy: 'client',
      isTest: true,
      isMobile: isMobile(),
    });
  }, [hasSession, runtime, cell, src]);

  if (!hasSession) return <Loading />;
  return <FlowRunner runtime={runtime} dev onReset={runtime.reset} />;
}
