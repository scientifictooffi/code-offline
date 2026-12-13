import type { Step } from '@/session/types';
import { ConsentStep } from './screens/ConsentStep';
import { DoneStep } from './screens/DoneStep';
import { IntakeStep } from './screens/IntakeStep';
import { PlaceholderStep } from './screens/PlaceholderStep';
import { FinalStep } from '@/surveys/FinalStep';
import { RetellStep } from '@/surveys/RetellStep';
import { Survey1Step, Survey2Step } from '@/surveys/EpisodeSurvey';
import { PosttestStep, PretestStep } from '@/tests/TestStep';
import type { StepComponent } from './types';

/**
 * Реестр «шаг → компонент». Следующие этапы подменяют заглушки здесь:
 * этап 2 — pretest, survey1, retell, survey2, posttest, final (и разбор в done);
 * этапы 3–4 — episode1, episode2; этап 5 включает игровой слой внутри эпизодов.
 */
export const stepRegistry: Record<Step, StepComponent> = {
  consent: ConsentStep,
  intake: IntakeStep,
  pretest: PretestStep,
  episode1: PlaceholderStep,
  survey1: Survey1Step,
  episode2: PlaceholderStep,
  retell: RetellStep,
  survey2: Survey2Step,
  posttest: PosttestStep,
  final: FinalStep,
  done: DoneStep,
};
