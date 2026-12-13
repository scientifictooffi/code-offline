import { useEffect, useRef } from 'react';

interface Handlers {
  onTogglePause?: () => void;
  onNext?: () => void;
}

function isInteractive(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(target.tagName);
}

/** Space — пауза, → или Enter — «Далее». Enter и Space на сфокусированной кнопке остаются за кнопкой. */
export function useSceneKeys({ onTogglePause, onNext }: Handlers) {
  const ref = useRef({ onTogglePause, onNext });
  useEffect(() => {
    ref.current = { onTogglePause, onNext };
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const typing = e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
      if (e.key === 'ArrowRight' && ref.current.onNext && !typing) {
        e.preventDefault();
        ref.current.onNext();
      } else if (e.key === 'Enter' && ref.current.onNext && !isInteractive(e.target)) {
        e.preventDefault();
        ref.current.onNext();
      } else if ((e.key === ' ' || e.code === 'Space') && ref.current.onTogglePause && !isInteractive(e.target)) {
        e.preventDefault();
        ref.current.onTogglePause();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);
}
