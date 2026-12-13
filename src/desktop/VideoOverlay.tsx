import { useEffect, useRef } from 'react';
import type { VideoNo } from '@/story/types';
import styles from './desktop.module.css';

export type VideoAction = 'play' | 'pause' | 'end' | 'leave';

interface Props {
  n: VideoNo;
  title: string;
  /** Максимальная доля просмотра, % (из прошлых открытий). */
  initialPct: number;
  /** pct — максимум просмотренного, ended — дошли до конца или перемотали до конца. */
  onProgress: (n: VideoNo, pct: number, ended: boolean) => void;
  onEvent: (n: VideoNo, action: VideoAction, pct: number) => void;
  onClose: () => void;
}

/** Ролик в большом окне по центру, остальное затемнено. Без звука (звуковой дорожки нет), без автозапуска. */
export function VideoOverlay({ n, title, initialPct, onProgress, onEvent, onClose }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const maxRef = useRef(initialPct);

  const measure = () => {
    const v = ref.current;
    if (!v || !Number.isFinite(v.duration) || v.duration <= 0) return false;
    maxRef.current = Math.max(maxRef.current, Math.min(100, Math.round((v.currentTime / v.duration) * 100)));
    return v.ended || v.currentTime >= v.duration - 0.6;
  };

  const close = () => {
    ref.current?.pause();
    const reachedEnd = measure();
    onProgress(n, maxRef.current, reachedEnd);
    onEvent(n, 'leave', maxRef.current);
    onClose();
  };
  const closeRef2 = useRef(close);
  useEffect(() => {
    closeRef2.current = close;
  });

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef2.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={`Видео «${title}»`}>
      <div className={styles.player}>
        <video
          ref={ref}
          src={`${import.meta.env.BASE_URL}video/python_${n}.mp4`}
          controls
          playsInline
          preload="metadata"
          muted
          onPlay={() => onEvent(n, 'play', maxRef.current)}
          onPause={() => {
            const v = ref.current;
            if (v && !v.ended) {
              const reachedEnd = measure();
              onProgress(n, maxRef.current, reachedEnd);
              onEvent(n, 'pause', maxRef.current);
            }
          }}
          onTimeUpdate={() => {
            const reachedEnd = measure();
            onProgress(n, maxRef.current, reachedEnd);
          }}
          onSeeked={() => {
            const reachedEnd = measure();
            onProgress(n, maxRef.current, reachedEnd);
          }}
          onEnded={() => {
            maxRef.current = 100;
            onProgress(n, 100, true);
            onEvent(n, 'end', 100);
          }}
        />
        <div className={styles.playerBar}>
          <span>{title}</span>
          <button ref={closeRef} type="button" className={styles.closeBtn} onClick={close} data-close>
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
}
