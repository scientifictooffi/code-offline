import { useEffect, useMemo, useRef } from 'react';
import type { ObserverProps } from '@/story/extensions';
import { moodEvents } from './mood';
import { sound } from './sound';

/** Невидимый наблюдатель игрового слоя: звук (по жесту участника) и журнал изменений настроения. */
export function GameObserver({ progress, log, videoOpen }: ObserverProps) {
  useEffect(() => sound.attach(), []);
  useEffect(() => {
    sound.setPause('video', videoOpen);
  }, [videoOpen]);

  const events = useMemo(() => moodEvents(progress), [progress]);
  // при загрузке эпизода уже существующие события не озвучиваются и не пишутся повторно
  const seen = useRef(events.length);
  useEffect(() => {
    const fresh = events.slice(seen.current);
    seen.current = events.length;
    let drop = false;
    let restore = false;
    for (const e of fresh) {
      if (e.kind === 'same') continue;
      if (e.kind === 'drop') drop = true;
      else restore = true;
      log({
        type: 'mood_change',
        data: { node: e.node, reason: e.kind === 'drop' ? 'wrong' : 'bonus', from: e.from, to: e.level },
      });
    }
    if (drop) sound.error();
    else if (restore) sound.success();
  }, [events, log]);

  return null;
}
