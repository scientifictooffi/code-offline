import { useMemo } from 'react';
import { gameLayerFor } from '@/session/cells';
import type { StepProps } from '@/flow/types';
import { EpisodeStep, StoryExtensionsProvider, type StoryExtensions } from '@/story';
import type { EpisodeNo } from '@/story';
import { getBotName, hasCustomBotName, wasBotNameAsked } from './botName';
import { BotNameScene, SecretScene } from './Scenes';
import { secretUnlocked, reactionRule } from './tasks';
import { BonusCard } from './Bonus';
import { GameObserver } from './Observer';
import { MenuExtras, Widgets } from './Widgets';

/** Имя бота хранится в localStorage и звучит во всех эпизодах, в том числе без игрового слоя. */
const PLAIN: StoryExtensions = { getBotName };

function gameExtensions(episode: EpisodeNo): StoryExtensions {
  return {
    getBotName,
    Widgets,
    MenuExtra: MenuExtras,
    Bonus: BonusCard,
    Observer: GameObserver,
    hideDayTasks: true,
    reactions: reactionRule(episode),
    // эти столбцы пишет только игровой эпизод: эпизод без слоя их не трогает
    completePatch: (progress, session) => ({
      bot_named: hasCustomBotName(session),
      secret_task: secretUnlocked(progress),
    }),
    gate: {
      position: episode === 1 ? 'beforeLearning' : 'start',
      shouldShow: (session) => !wasBotNameAsked(session),
      Scene: BotNameScene,
    },
    beforeComplete: { shouldShow: secretUnlocked, Scene: SecretScene },
  };
}

const GAME: Record<EpisodeNo, StoryExtensions> = { 1: gameExtensions(1), 2: gameExtensions(2) };

/** Эпизод истории с игровым слоем или без него по ячейке участника. Сюжет от слоя не зависит. */
function Episode({ episode, ...props }: StepProps & { episode: EpisodeNo }) {
  const ext = useMemo(
    () => (gameLayerFor(props.session.group, episode) ? GAME[episode] : PLAIN),
    [props.session.group, episode],
  );
  return (
    <StoryExtensionsProvider value={ext}>
      <EpisodeStep episode={episode} {...props} />
    </StoryExtensionsProvider>
  );
}

export function GameEpisode1Step(props: StepProps) {
  return <Episode episode={1} {...props} />;
}

export function GameEpisode2Step(props: StepProps) {
  return <Episode episode={2} {...props} />;
}
