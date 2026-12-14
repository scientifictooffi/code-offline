import type { StepProps } from '@/flow/types';
import { EpisodeStep } from './EpisodeStep';

export function Episode1Step(props: StepProps) {
  return <EpisodeStep episode={1} {...props} />;
}

export function Episode2Step(props: StepProps) {
  return <EpisodeStep episode={2} {...props} />;
}

export { StoryExtensionsProvider, DEFAULT_BOT_NAME, type StoryExtensions, type BeforeCompleteProps, type GateProps, type BonusProps, type ObserverProps } from './extensions';
export { EpisodeStep };
export type { EpisodeProgress, EpisodeNo } from './types';
