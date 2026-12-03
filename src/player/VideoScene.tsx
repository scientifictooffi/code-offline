import { useCallback, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { EndingNode, VideoNode } from '@/scenario/types';
import { useFilmContext } from '@/app/filmContext';
import { Button, CodeBlock, DialogueLine } from '@/ui';
import { LineStack } from './LineStack';
import { ScreenText } from './ScreenText';
import { usePlaceholderTimer } from './usePlaceholderTimer';
import { useSceneKeys } from './useSceneKeys';
import styles from './player.module.css';

type Props = { node: VideoNode | EndingNode };

export function VideoScene({ node }: Props) {
  return node.clip ? <ClipScene node={node} clip={node.clip} /> : <PlaceholderScene node={node} />;
}

function PlaceholderScene({ node }: Props) {
  const { film } = useFilmContext();
  const advance = useCallback(() => film.getState().advance(), [film]);
  const timer = usePlaceholderTimer({
    durationSec: node.durationSec,
    lineCount: node.lines.length,
    onComplete: advance,
  });
  useSceneKeys({ onTogglePause: timer.togglePause, onNext: timer.next });
  const code = node.kind === 'video' ? node.code : undefined;
  const ratio = timer.totalMs > 0 ? Math.min(1, timer.elapsedMs / timer.totalMs) : 1;

  return (
    <section className={styles.scene} data-node={node.id} data-scene="placeholder">
      <div className={styles.video}>
        <div className={styles.picture}>
          <p className={styles.visual}>
            <span className={styles.label}>Кадр</span>
            {node.visual}
          </p>
          {node.screenText && node.screenText.length > 0 ? <ScreenText lines={node.screenText} /> : null}
          {code ? <CodeBlock code={code} /> : null}
        </div>
        <div className={styles.subs}>
          <LineStack lines={node.lines} count={timer.revealed} />
        </div>
        <div className={styles.hairline} aria-hidden="true">
          <div className={styles.hairlineFill} style={{ transform: `scaleX(${ratio})` }} />
        </div>
      </div>
      <div className={styles.controls}>
        <Button onClick={timer.togglePause} aria-pressed={timer.paused}>
          {timer.paused ? 'Продолжить' : 'Пауза'}
        </Button>
        <Button onClick={timer.next}>Далее</Button>
        <span className={styles.keys}>Пробел — пауза · → — далее</span>
      </div>
    </section>
  );
}

function ClipScene({ node, clip }: Props & { clip: string }) {
  const { film } = useFilmContext();
  const [params] = useSearchParams();
  const dev = params.get('dev') === '1';
  const videoRef = useRef<HTMLVideoElement>(null);
  const doneRef = useRef(false);
  const [lineIndex, setLineIndex] = useState(0);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    film.getState().advance();
  }, [film]);

  const onTimeUpdate = () => {
    const el = videoRef.current;
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0 || node.lines.length === 0) return;
    const index = Math.min(node.lines.length - 1, Math.floor((el.currentTime / el.duration) * node.lines.length));
    setLineIndex(index);
  };

  const togglePause = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) void el.play();
    else el.pause();
  }, []);

  useSceneKeys({ onTogglePause: togglePause, onNext: dev ? finish : undefined });

  const line = node.lines[lineIndex];
  return (
    <section className={styles.scene} data-node={node.id} data-scene="clip">
      <div className={styles.video}>
        <video
          ref={videoRef}
          className={styles.clip}
          src={`/clips/${clip}.mp4`}
          autoPlay
          playsInline
          onTimeUpdate={onTimeUpdate}
          onEnded={finish}
        />
        <div className={styles.caption} aria-live="polite">
          {line ? <DialogueLine key={lineIndex} line={line} /> : null}
        </div>
      </div>
      {dev ? (
        <div className={styles.controls}>
          <Button onClick={finish}>Далее</Button>
        </div>
      ) : null}
    </section>
  );
}
