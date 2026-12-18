import { readJson, writeJson } from '@/data/kv';
import { NS_DEV, NS_MAIN } from '@/flow/runtime';
import type { Session } from '@/session/types';
import type { EpisodeNo } from './types';

/** Что переживает перезагрузку страницы: выборы, позиция и просмотр видео. Флаги выводятся из выборов. */
export interface StoryState {
  v: 1;
  picks: Record<string, string>;
  pos: number;
  /** Узлы, где открывали подсказку. */
  hints: string[];
  /** Максимальная доля просмотра видео, %, по номеру. */
  videoPct: Record<string, number>;
  /** Ролик досмотрен (или перемотан до конца). */
  videoDone: Record<string, boolean>;
  startedAt: number;
  /** Когда показан текущий шаг (для ms выбора). */
  since: number;
  /** Вводный экран эпизода 1 закрыт. */
  introDone: boolean;
}

/** Ключ localStorage: то же пространство, что и у сессии (основное или dev), плюс id сессии и эпизод. */
export function storyKey(session: Pick<Session, 'isTest' | 'sessionId'>, episode: EpisodeNo): string {
  const ns = session.isTest ? NS_DEV : NS_MAIN;
  return `${ns}:story:${session.sessionId}:ep${episode}`;
}

export function freshState(now: number): StoryState {
  return { v: 1, picks: {}, pos: -1, hints: [], videoPct: {}, videoDone: {}, startedAt: now, since: now, introDone: false };
}

export function loadState(storage: Storage, key: string): StoryState | null {
  // старые сохранения могут содержать bonus и bonusShown: лишние поля просто не читаются
  const raw = readJson<Partial<StoryState> | null>(storage, key, null);
  if (!raw || raw.v !== 1 || typeof raw.pos !== 'number' || typeof raw.picks !== 'object' || raw.picks === null) {
    return null;
  }
  return {
    v: 1,
    picks: raw.picks,
    pos: raw.pos,
    hints: Array.isArray(raw.hints) ? raw.hints : [],
    videoPct: raw.videoPct ?? {},
    videoDone: raw.videoDone ?? {},
    startedAt: raw.startedAt ?? Date.now(),
    since: raw.since ?? Date.now(),
    // старые сохранения без поля: эпизод уже идёт, вводный экран не показываем
    introDone: typeof raw.introDone === 'boolean' ? raw.introDone : true,
  };
}

export function saveState(storage: Storage, key: string, state: StoryState): void {
  writeJson(storage, key, state);
}
