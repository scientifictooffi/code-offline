import type { NodeN } from '@/data/events';
import type { EpisodeNo, EpisodeProgress, NodeId, NodeResult, ReactionRule } from '@/story/types';

/**
 * В эпизоде 2 ошибки N3 и N4 по сценарию скрыты от участника до проверки в N5 (отложенное последствие).
 * false: реакция и рост кольца за N3/N4 показываются, когда N5 уже выбран (таблица проверки или финал).
 * true: сразу после выбора (буквально по ТЗ), но тогда игровой слой раскрывает правильность раньше времени.
 */
export const REVEAL_EP2_IMMEDIATELY = false;

/** Учебные узлы, которые считает кольцо (N5 не считается). */
export const RING_NODES: Record<EpisodeNo, [NodeN, NodeN]> = { 1: ['N1', 'N2'], 2: ['N3', 'N4'] };

export const NODE_TITLES: Record<NodeN, string> = {
  N1: 'Приветствие',
  N2: 'Заказ',
  N3: 'Порядок скидок',
  N4: 'Скидки для студентов',
  N5: 'Запуск',
};

/** Результат узла виден игровому слою: в эпизоде 1 сразу, в эпизоде 2 по переключателю или после выбора N5. */
export function isRevealed(episode: EpisodeNo, results: Partial<Record<NodeN, NodeResult>>): boolean {
  return episode === 1 || REVEAL_EP2_IMMEDIATELY || results.N5 !== undefined;
}

export function ringCount(progress: EpisodeProgress): number {
  if (!isRevealed(progress.episode, progress.nodes)) return 0;
  return RING_NODES[progress.episode].filter((n) => progress.nodes[n]?.correct === true).length;
}

/** Реакции Данияра для buildView: значок на верном решении, когда оно уже раскрыто. */
export function reactionRule(episode: EpisodeNo): ReactionRule {
  const text = (n: NodeN) => `Данияр: «${NODE_TITLES[n]}» — с первого раза`;
  return (node: NodeId, results) => {
    const ring = RING_NODES[episode];
    if (episode === 1 || REVEAL_EP2_IMMEDIATELY) {
      const n = node as NodeN;
      return ring.includes(n) && results[n]?.correct ? [text(n)] : [];
    }
    if (node !== 'N5') return [];
    return ring.filter((n) => results[n]?.correct).map(text);
  };
}

export type TaskId = 'hello' | 'order' | 'discounts' | 'launch';

export const TASKS: { id: TaskId; label: string }[] = [
  { id: 'hello', label: 'Приветствие' },
  { id: 'order', label: 'Заказ' },
  { id: 'discounts', label: 'Скидки' },
  { id: 'launch', label: 'Запуск в 18:00' },
];

/** Какие задачи дня отмечены. Сюжетные узлы R1 и R2 в трекере не участвуют. */
export function doneTasks(progress: EpisodeProgress): Record<TaskId, boolean> {
  const ep2 = progress.episode === 2;
  return {
    // в эпизоде 2 утренние задачи уже сданы в истории
    hello: ep2 || progress.closed.includes('N1'),
    order: ep2 || progress.closed.includes('N2'),
    // скидки отмечаются после N4 независимо от ответа: правильность N3/N4 скрыта до N5
    discounts: ep2 && progress.nodes.N4 !== undefined,
    launch: ep2 && progress.atEnd,
  };
}

/** Секретная задача: оба учебных узла игрового эпизода решены верно (по флагам ошибок). */
export function secretUnlocked(progress: EpisodeProgress): boolean {
  const f = progress.flags;
  return progress.episode === 1 ? !f.name_bug && !f.type_bug : !f.order_bug && !f.logic_bug;
}

const CLOSING = 18 * 60;

/** «до открытия ч:мм» = 18:00 минус время истории; после 18:00 — 0:00. */
export function untilOpening(clock: string): string {
  const [h, m] = clock.split(':').map(Number);
  const left = Math.max(0, CLOSING - (h * 60 + (m || 0)));
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}
