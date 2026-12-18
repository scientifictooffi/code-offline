import type { StepProps } from '@/flow/types';
import { EpisodeStep } from './EpisodeStep';

export function Episode1Step(props: StepProps) {
  return <EpisodeStep episode={1} {...props} />;
}

export function Episode2Step(props: StepProps) {
  return <EpisodeStep episode={2} {...props} />;
}

export { StoryExtensionsProvider, DEFAULT_BOT_NAME, type StoryExtensions, type GateProps, type ObserverProps, type LayerInput } from './extensions';
export { EpisodeStep };
export type { EpisodeProgress, EpisodeNo, Beat } from './types';
export * from './layer';
export { closesOf, isEnd, isStop, type Expanded } from './engine';
