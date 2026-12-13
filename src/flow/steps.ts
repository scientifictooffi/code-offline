import { STEPS, type Step } from '@/session/types';

export { STEPS };
export type { Step };

/** Следующий шаг потока; после done шагов нет. */
export function nextStep(step: Step): Step | null {
  const i = STEPS.indexOf(step);
  return i >= 0 && i < STEPS.length - 1 ? STEPS[i + 1] : null;
}
