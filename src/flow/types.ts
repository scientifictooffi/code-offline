import type { ComponentType } from 'react';
import type { LogEvent } from '@/data/events';
import type { Session, SessionPatch } from '@/session/types';

/**
 * Контракт шага. Каждый шаг потока — отдельный компонент, который получает только это.
 * Шаг сам решает, когда он закончен, и вызывает complete(patch): поток запишет patch в сессию,
 * залогирует step_end, перейдёт на следующий шаг и отправит данные.
 */
export interface StepProps {
  /** Актуальная сессия (читать; менять только через complete). */
  session: Session;
  /** Завершить шаг; patch — поля сессии, которые шаг заполнил (столбцы данных и nickname). */
  complete: (patch?: SessionPatch) => void;
  /** Записать событие в журнал и очередь отправки; step подставляется автоматически. */
  log: LogEvent;
}

export type StepComponent = ComponentType<StepProps>;
