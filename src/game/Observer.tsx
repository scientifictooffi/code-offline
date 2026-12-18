import { useEffect, useMemo, useRef } from 'react';
import type { ObserverProps } from '@/story/extensions';
import { sound } from './sound';

/** Невидимый наблюдатель слоя (обе формы): звук по жесту участника и журнал изменений настроения. */
export function GameObserver({ progress, log, videoOpen }: ObserverProps) {
  useEffect(() => sound.attach(), []);
  useEffect(() => {
    sound.setPause('video', videoOpen);
  }, [videoOpen]);

  const events = useMemo(() => progress.layer?.events ?? [], [progress.layer]);
  const form = progress.layer?.form;
  // события, которые уже были при загрузке эпизода, не озвучиваются и не пишутся повторно
  const seen = useRef(events.length);
  useEffect(() => {
    const fresh = events.slice(seen.current);
    seen.current = events.length;
    let drop = false;
    let good = false;
    for (const e of fresh) {
      if (e.mood) {
        if (e.mood.to < e.mood.from) drop = true;
        else good = true;
        log({ type: 'mood_change', data: { ...e.mood, form: form ?? 'none' } });
      }
      if (e.solved) good = true;
    }
    if (drop) sound.error();
    else if (good) sound.success();
  }, [events, form, log]);

  return null;
}
