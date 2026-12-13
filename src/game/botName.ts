import { readJson, writeJson } from '@/data/kv';
import { NS_DEV, NS_MAIN } from '@/flow/runtime';
import type { Session } from '@/session/types';
import { DEFAULT_BOT_NAME } from '@/story/extensions';

export const BOT_NAME_MAX = 20;

interface Stored {
  /** Вопрос уже задавали (даже если имя оставили пустым): повторно не спрашиваем. */
  asked: boolean;
  name: string;
}

/** Имя бота живёт в том же пространстве ключей, что и сессия, и переходит из эпизода в эпизод. */
export function botNameKey(session: Pick<Session, 'isTest' | 'sessionId'>): string {
  return `${session.isTest ? NS_DEV : NS_MAIN}:botname:${session.sessionId}`;
}

function read(session: Session): Stored {
  const raw = readJson<Partial<Stored> | null>(window.localStorage, botNameKey(session), null);
  return { asked: raw?.asked === true, name: typeof raw?.name === 'string' ? raw.name : '' };
}

export function cleanBotName(input: string): string {
  return input.trim().slice(0, BOT_NAME_MAX).trim();
}

export function getBotName(session: Session): string {
  return read(session).name || DEFAULT_BOT_NAME;
}

export function wasBotNameAsked(session: Session): boolean {
  return read(session).asked;
}

export function hasCustomBotName(session: Session): boolean {
  return read(session).name !== '';
}

/** Сохраняет ответ участника; пустое имя оставляет «Сәт Bot». Возвращает очищенное имя. */
export function saveBotName(session: Session, input: string): string {
  const name = cleanBotName(input);
  writeJson(window.localStorage, botNameKey(session), { asked: true, name } satisfies Stored);
  return name;
}
