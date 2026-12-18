import { useEffect, useRef, useState } from 'react';
import type { EpisodeProgress, FlashPart, Toast } from '@/story';

export const FLASH_MS = 1500;
export const TOAST_MS = 3500;

/**
 * Подсветка элемента на 1,5 с, когда слой изменил его. События, которые уже были при загрузке
 * эпизода (например, после перезагрузки страницы), не подсвечиваются.
 */
export function useFlash(progress: EpisodeProgress, part: FlashPart): { on: boolean; n: number } {
  const events = progress.layer?.events ?? [];
  const [seen, setSeen] = useState(events.length);
  const [flash, setFlash] = useState({ on: false, n: 0 });
  if (events.length !== seen) {
    setSeen(events.length);
    if (events.length > seen && events.slice(seen).some((e) => e.flash.includes(part))) {
      setFlash({ on: true, n: flash.n + 1 });
    }
  }
  useEffect(() => {
    if (!flash.on) return;
    const t = window.setTimeout(() => setFlash((f) => ({ ...f, on: false })), FLASH_MS);
    return () => window.clearTimeout(t);
  }, [flash.n, flash.on]);
  return flash;
}

export interface ActiveToast extends Toast {
  key: string;
}

/** Всплывающие окна у чата (внешняя форма): новые события слоя, каждое живёт несколько секунд. */
export function useToasts(progress: EpisodeProgress): ActiveToast[] {
  const events = progress.layer?.events ?? [];
  const [seen, setSeen] = useState(events.length);
  const [toasts, setToasts] = useState<ActiveToast[]>([]);
  if (events.length !== seen) {
    setSeen(events.length);
    if (events.length > seen) {
      const fresh = events
        .slice(seen)
        .flatMap((e) => (e.toasts ?? []).map((t, i) => ({ ...t, key: `${e.id}:${i}` })));
      if (fresh.length > 0) setToasts((prev) => [...prev, ...fresh]);
    }
  }
  const scheduled = useRef(new Set<string>());
  useEffect(() => {
    for (const t of toasts) {
      if (scheduled.current.has(t.key)) continue;
      scheduled.current.add(t.key);
      window.setTimeout(() => setToasts((prev) => prev.filter((x) => x.key !== t.key)), TOAST_MS);
    }
  }, [toasts]);
  return toasts;
}
