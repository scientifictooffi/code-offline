import type { Step } from '@/session/types';
import { ConsentStep } from './screens/ConsentStep';
import { DoneStep } from './screens/DoneStep';
import { IntakeStep } from './screens/IntakeStep';
import { PlaceholderStep } from './screens/PlaceholderStep';
import { Episode1Step, Episode2Step } from '@/story';
import type { StepComponent } from './types';

/**
 * Реестр «шаг → компонент». Следующие этапы подменяют заглушки здесь:
 * этап 2 — pretest, survey1, retell, survey2, posttest, final (и разбор в done);
 * этапы 3–4 — episode1, episode2; этап 5 включает игровой слой внутри эпизодов.
 */
export const stepRegistry: Record<Step, StepComponent> = {
  consent: ConsentStep,
  intake: IntakeStep,
  pretest: PlaceholderStep,
  episode1: Episode1Step,
  survey1: PlaceholderStep,
  episode2: Episode2Step,
  retell: PlaceholderStep,
  survey2: PlaceholderStep,
  posttest: PlaceholderStep,
  final: PlaceholderStep,
  done: DoneStep,
};
