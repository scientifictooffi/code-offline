import { useSyncExternalStore } from 'react';
import type { EpisodeProgress } from '@/story';
import { menuLeft } from './layer';
import { sound } from './sound';
import { useFlash } from './useLayer';
import styles from './game.module.css';

function SoundToggle() {
  const muted = useSyncExternalStore(sound.subscribe, sound.isMuted);
  return (
    <button
      type="button"
      className={styles.mute}
      onClick={() => sound.setMuted(!muted)}
      aria-pressed={muted}
      aria-label={muted ? 'Включить звук' : 'Выключить звук'}
      title={muted ? 'Включить звук' : 'Выключить звук'}
      data-sound-skip
      data-sound-toggle
    >
      <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
        <path d="M3 8v4h3l4 3.5v-11L6 8z" fill="currentColor" />
        {muted ? (
          <path d="M13 7.5l4 5m0-5l-4 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        ) : (
          <path d="M13 7a4 4 0 010 6m2-8.5a7 7 0 010 11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        )}
      </svg>
    </button>
  );
}

/** Таймер «до открытия» в строке меню (встроенная форма): 18:00 минус время истории. */
function MenuTimer({ progress }: { progress: EpisodeProgress }) {
  const flash = useFlash(progress, 'time');
  const clock = progress.layer?.state.clock ?? progress.clock;
  return (
    <span key={flash.n} className={`${styles.timer} ${flash.on ? styles.flash : ''}`} data-timer data-flash={flash.on ? '' : undefined}>
      до открытия: {menuLeft(clock)}
    </span>
  );
}

/** Строка меню: переключатель звука (обе формы) и, во встроенной форме, таймер. */
export function MenuExtras({ progress }: { progress: EpisodeProgress }) {
  return (
    <span className={styles.menuExtras}>
      <SoundToggle />
      {progress.layer?.form === 'inner' ? <MenuTimer progress={progress} /> : null}
    </span>
  );
}
