import type { Step } from '@/session/types';
import { ConsentStep } from './screens/ConsentStep';
import { DoneStep } from './screens/DoneStep';
import { IntakeStep } from './screens/IntakeStep';
import { GameEpisode1Step, GameEpisode2Step } from '@/game';
import { FinalStep } from '@/surveys/FinalStep';
import { RetellStep } from '@/surveys/RetellStep';
import { Survey1Step, Survey2Step } from '@/surveys/EpisodeSurvey';
import { PosttestStep, PretestStep } from '@/tests/TestStep';
import type { StepComponent } from './types';

/** Реестр «шаг → компонент». */
export const stepRegistry: Record<Step, StepComponent> = {
  consent: ConsentStep,
  intake: IntakeStep,
  pretest: PretestStep,
  episode1: GameEpisode1Step,
  survey1: Survey1Step,
  episode2: GameEpisode2Step,
  retell: RetellStep,
  survey2: Survey2Step,
  posttest: PosttestStep,
  final: FinalStep,
  done: DoneStep,
};
