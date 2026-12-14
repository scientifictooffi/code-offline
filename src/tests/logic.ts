import { readJson, writeJson } from '@/data/kv';
import { NS_DEV, NS_MAIN } from '@/flow/runtime';
import type { FormId, TestPhase } from '@/session/cells';
import type { Session } from '@/session/types';
import { FORM_A } from './formA';
import { FORM_B } from './formB';
import { DONT_KNOW, DONT_KNOW_TEXT, type TestItem } from './types';

export const ITEMS_PER_FORM = 10;
/** Среднее время на задание меньше этого порога (мс) — ответы считаются «быстрыми». */
export const FAST_MS = 3000;

export function getForm(form: FormId): readonly TestItem[] {
  return form === 'A' ? FORM_A : FORM_B;
}

export interface StoredAnswer {
  item: string;
  option: string;
  correct: boolean;
  ms: number;
}

export type StoredTests = Partial<Record<TestPhase, StoredAnswer[]>>;

/** Пространство ключей берётся из сессии: тестовая (/dev) использует dev-пространство. */
function key(session: Pick<Session, 'isTest' | 'sessionId'>): string {
  return `${session.isTest ? NS_DEV : NS_MAIN}:tests:${session.sessionId}`;
}

export function loadTests(session: Pick<Session, 'isTest' | 'sessionId'>, storage: Storage = window.localStorage): StoredTests {
  const raw = readJson<unknown>(storage, key(session), {});
  return raw !== null && typeof raw === 'object' ? (raw as StoredTests) : {};
}

export function saveAnswers(
  session: Pick<Session, 'isTest' | 'sessionId'>,
  phase: TestPhase,
  answers: StoredAnswer[],
  storage: Storage = window.localStorage,
): void {
  writeJson(storage, key(session), { ...loadTests(session, storage), [phase]: answers });
}

export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ShownOption {
  id: string;
  text: string;
}

/** Три варианта в порядке, зависящем от участника и задания; «Не знаю» всегда последний. */
export function optionsFor(item: TestItem, sessionId: string): ShownOption[] {
  const rnd = mulberry32(hash(`${sessionId}:${item.id}`));
  const arr: ShownOption[] = [...item.options];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return [...arr, { id: DONT_KNOW, text: DONT_KNOW_TEXT }];
}

/** Баллы по эпизодам: 0–5 за задания 1–5 и 6–10. */
export function scoreAnswers(form: readonly TestItem[], answers: readonly StoredAnswer[]): { E1: number; E2: number } {
  const score = { E1: 0, E2: 0 };
  for (const a of answers) {
    const item = form.find((it) => it.id === a.item);
    if (item && a.option === item.correct) score[item.episode === 1 ? 'E1' : 'E2'] += 1;
  }
  return score;
}

export function isFast(answers: readonly StoredAnswer[]): boolean {
  if (answers.length === 0) return false;
  return answers.reduce((sum, a) => sum + a.ms, 0) / answers.length < FAST_MS;
}
