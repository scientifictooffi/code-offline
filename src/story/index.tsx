import type { StepProps } from '@/flow/types';
import { EpisodeStep } from './EpisodeStep';

export function Episode1Step(props: StepProps) {
  return <EpisodeStep episode={1} {...props} />;
}

export function Episode2Step(props: StepProps) {
  return <EpisodeStep episode={2} {...props} />;
}

export { StoryExtensionsProvider, DEFAULT_BOT_NAME, type StoryExtensions, type BeforeCompleteProps } from './extensions';
export type { EpisodeProgress } from './types';
