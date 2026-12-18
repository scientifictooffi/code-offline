import { useMemo } from 'react';
import { layerFormFor } from '@/session/cells';
import type { StepProps } from '@/flow/types';
import { EpisodeStep, StoryExtensionsProvider, type StoryExtensions } from '@/story';
import type { EpisodeNo, LayerForm } from '@/story';
import { getBotName, hasCustomBotName, wasBotNameAsked } from './botName';
import { BotNameInChat, BotNameWindow } from './Scenes';
import { deriveLayer, secretUnlocked } from './layer';
import { GameObserver } from './Observer';
import { MenuExtras } from './Menu';
import { ChatStatus, InnerNotes } from './Inner';
import { OuterPanel } from './Outer';

/** Реплика, перед которой Гульнар апай спрашивает про имя бота (первая реплика Данияра в эпизоде 1). */
const ASK_BEFORE: NonNullable<StoryExtensions['gate']>['triggerAt'] = (beat) => beat.kind === 'msg' && beat.from === 'daniyar';

function extensionsFor(form: LayerForm, episode: EpisodeNo): StoryExtensions {
  return {
    getBotName,
    form,
    deriveLayer,
    MenuExtra: MenuExtras,
    Observer: GameObserver,
    ...(form === 'inner' ? { ChatHeader: ChatStatus, NotesExtra: InnerNotes } : { Panel: OuterPanel }),
    completePatch: (progress, session) => ({
      bot_named: hasCustomBotName(session),
      // колонка одна на оба эпизода: секретная задача открыта, если открыта хотя бы в одном
      secret_task: secretUnlocked(progress) || (episode === 2 && session.secret_task === true),
    }),
    // имя бота спрашивают только в эпизоде 1, сразу после R1; в эпизоде 2 оно уже есть
    gate:
      episode === 1
        ? {
            triggerAt: ASK_BEFORE,
            shouldShow: (session) => !wasBotNameAsked(session),
            Scene: form === 'inner' ? BotNameInChat : BotNameWindow,
            inline: form === 'inner',
          }
        : undefined,
  };
}

const EXT: Record<LayerForm, Record<EpisodeNo, StoryExtensions>> = {
  inner: { 1: extensionsFor('inner', 1), 2: extensionsFor('inner', 2) },
  outer: { 1: extensionsFor('outer', 1), 2: extensionsFor('outer', 2) },
};

/** Эпизод истории с игровым слоем: форма (встроенная или внешняя) зависит от группы и эпизода. Сюжет от формы не зависит. */
function Episode({ episode, ...props }: StepProps & { episode: EpisodeNo }) {
  const form = layerFormFor(props.session.group, episode);
  const ext = useMemo(() => EXT[form][episode], [form, episode]);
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
