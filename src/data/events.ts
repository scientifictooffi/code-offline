import type { Step } from '@/session/types';

export type NodeN = 'N1' | 'N2' | 'N3' | 'N4' | 'N5';
export type NodeR = 'R1' | 'R2';
export type TestPhaseName = 'pre' | 'post';

/** Событие по таблице ТЗ: type определяет форму data. Этап 1 пишет только step_start / step_end. */
export type EventPayload =
  | { type: 'step_start'; data: { step: Step } }
  | { type: 'step_end'; data: { step: Step } }
  | { type: 'choice'; data: { node: NodeN; option: string; correct: boolean; ms: number; hint_before: boolean } }
  | { type: 'story_choice'; data: { node: NodeR; option: string; ms: number } }
  | { type: 'hint_used'; data: { node: NodeN } }
  | { type: 'doc_open'; data: { file: string; ms: number } }
  | {
      type: 'video';
      data: { file: string; action: 'play' | 'pause' | 'end' | 'leave'; watched_pct: number };
    }
  | {
      type: 'test_answer';
      data: { phase: TestPhaseName; form: string; item: string; option: string; correct: boolean; ms: number };
    }
  | { type: 'survey_answer'; data: { survey: string; q: string; value: number | string } }
  | { type: 'retell_answer'; data: { q: number | string; length: number; ms: number } }
  | { type: 'intro_shown'; data: Record<string, never> }
  | { type: 'intro_done'; data: Record<string, never> }
  | { type: 'bot_named'; data: { length: number } }
  | { type: 'bonus_shown'; data: { node: NodeN } }
  | { type: 'bonus_answer'; data: { node: NodeN; option: string; correct: boolean; ms: number } }
  | { type: 'mood_change'; data: { node: NodeN; reason: 'wrong' | 'bonus'; from: number; to: number } }
  | { type: 'ending'; data: { ending: string; secret_task: boolean } };

export type EventType = EventPayload['type'];

/** Событие в очереди и в журнале. seq монотонен в рамках сессии, ts — миллисекунды с эпохи. */
export type SessionEvent = EventPayload & { seq: number; ts: number; step: Step };

/** Функция логирования, которую получает каждый шаг: step подставляется автоматически. */
export type LogEvent = (event: EventPayload) => void;
