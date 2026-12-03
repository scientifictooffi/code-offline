import { useCallback, useEffect, useRef, useState } from 'react';

const TICK_MS = 100;

interface Options {
  durationSec: number;
  lineCount: number;
  onComplete: () => void;
}

export interface PlaceholderTimer {
  elapsedMs: number;
  totalMs: number;
  paused: boolean;
  revealed: number;
  togglePause(): void;
  /** Первое нажатие показывает все оставшиеся реплики, следующее завершает сцену. */
  next(): void;
}

/**
 * Таймер сцены-заглушки. Время копится по тикам интервала, поэтому пауза его останавливает.
 * Интервал снимается при размонтировании, а onComplete вызывается не больше одного раза на экземпляр.
 */
export function usePlaceholderTimer({ durationSec, lineCount, onComplete }: Options): PlaceholderTimer {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [paused, setPaused] = useState(false);
  const [forced, setForced] = useState(false);
  const doneRef = useRef(false);
  const completeRef = useRef(onComplete);
  const totalMs = durationSec * 1000;

  useEffect(() => {
    completeRef.current = onComplete;
  });

  useEffect(() => {
    if (paused) return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const delta = now - last;
      last = now;
      setElapsedMs((e) => e + delta);
    }, TICK_MS);
    return () => clearInterval(id);
  }, [paused]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    completeRef.current();
  }, []);

  useEffect(() => {
    if (elapsedMs >= totalMs) finish();
  }, [elapsedMs, totalMs, finish]);

  const timed =
    lineCount === 0 ? 0 : Math.min(lineCount, Math.floor(elapsedMs / (totalMs / lineCount)) + 1);
  const revealed = forced ? lineCount : timed;

  const togglePause = useCallback(() => setPaused((p) => !p), []);
  const next = useCallback(() => {
    if (revealed < lineCount) setForced(true);
    else finish();
  }, [revealed, lineCount, finish]);

  return { elapsedMs, totalMs, paused, revealed, togglePause, next };
}
