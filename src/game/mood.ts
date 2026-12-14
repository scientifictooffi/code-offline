import type { NodeN } from '@/data/events';
import type { EpisodeProgress } from '@/story/types';
import { RING_NODES, isRevealed } from './tasks';

/** «Настроение Гульнар»: три чашки. Стартует полной, неверный ответ в узле кольца снимает одну, дополнительный вопрос возвращает одну. */
export const MOOD_MAX = 3;

export type MoodKind = 'drop' | 'restore' | 'same';

export interface MoodEvent {
  node: NodeN;
  kind: MoodKind;
  /** Уровень после события. */
  level: number;
  /** Уровень до события. */
  from: number;
}

export const MOOD_CAPTION_FULL = 'Гульнар в хорошем настроении';

const DROP_CAPTION: Record<NodeN, string> = {
  N1: 'Гульнар расстроилась: бот назвал гостя «name»',
  N2: 'Гульнар расстроилась: чек посчитан с ошибкой',
  N3: 'Гульнар расстроилась: скидка пенсионеру не та',
  N4: 'Гульнар расстроилась: скидка студента не по правилам',
  N5: '',
};

const RESTORE_CAPTION = 'Гульнар снова улыбается: с этой темой всё ясно';
const SAME_CAPTION = 'Настроение Гульнар не изменилось';

/**
 * События настроения, выведенные из хода эпизода (после перезагрузки получатся те же).
 * Эпизод 1: узлы по порядку, у каждого сначала падение, затем дополнительный вопрос.
 * Эпизод 2: падения появляются только когда результат раскрыт (после N5), дополнительные вопросы идут после.
 */
export function moodEvents(progress: EpisodeProgress): MoodEvent[] {
  const nodes = RING_NODES[progress.episode];
  const revealed = isRevealed(progress.episode, progress.nodes);
  const dropped = (n: NodeN) => revealed && progress.nodes[n] !== undefined && !progress.nodes[n]?.correct;
  const raw: { node: NodeN; kind: MoodKind }[] = [];
  const bonusOf = (n: NodeN) => {
    const b = progress.bonus[n];
    if (b && dropped(n)) raw.push({ node: n, kind: b.correct ? 'restore' : 'same' });
  };
  if (progress.episode === 1) {
    for (const n of nodes) {
      if (dropped(n)) raw.push({ node: n, kind: 'drop' });
      bonusOf(n);
    }
  } else {
    for (const n of nodes) if (dropped(n)) raw.push({ node: n, kind: 'drop' });
    for (const n of nodes) bonusOf(n);
  }
  let level = MOOD_MAX;
  return raw.map((e) => {
    const from = level;
    if (e.kind === 'drop') level = Math.max(0, level - 1);
    if (e.kind === 'restore') level = Math.min(MOOD_MAX, level + 1);
    return { ...e, from, level };
  });
}

export function moodLevel(events: MoodEvent[]): number {
  return events.length > 0 ? events[events.length - 1].level : MOOD_MAX;
}

/** Одна строка под чашками: что случилось в последний раз. */
export function moodCaption(events: MoodEvent[]): string {
  const last = events[events.length - 1];
  if (!last) return MOOD_CAPTION_FULL;
  if (last.kind === 'drop') return DROP_CAPTION[last.node];
  return last.kind === 'restore' ? RESTORE_CAPTION : SAME_CAPTION;
}
