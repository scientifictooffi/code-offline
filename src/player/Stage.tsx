import { currentNode } from '@/engine';
import { useFilm, useFilmContext } from '@/app/filmContext';
import { TaskScene } from '@/tasks/TaskScene';
import { ChoiceScene } from './ChoiceScene';
import { VideoScene } from './VideoScene';
import styles from './player.module.css';

/** Рисует текущий узел сценария. key по id сбрасывает состояние сцены при переходе. */
export function Stage() {
  const { scenario } = useFilmContext();
  const nodeId = useFilm((s) => s.nodeId);
  const node = currentNode({ nodeId }, scenario);
  return (
    <div className={styles.frame}>
      {node.kind === 'choice' ? (
        <ChoiceScene key={node.id} node={node} />
      ) : node.kind === 'task' ? (
        <TaskScene key={node.id} node={node} />
      ) : (
        <VideoScene key={node.id} node={node} />
      )}
    </div>
  );
}
