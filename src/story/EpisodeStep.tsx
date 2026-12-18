import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionCard, Desk, VideoOverlay, type NextAction, type VideoAction } from '@/desktop';
import type { SessionPatch } from '@/session/types';
import type { StepProps } from '@/flow/types';
import { useSceneKeys } from '@/player/useSceneKeys';
import {
  buildProgress,
  buildView,
  emptyFlags,
  endingFor,
  expand,
  finalFlags,
  flagsFromSession,
  isEnd,
  nextPos,
  pathString,
  pendingChoice,
} from './engine';
import { selectBotName, useStoryExtensions } from './extensions';
import { Intro } from './Intro';
import { freshState, loadState, saveState, storyKey, type StoryState } from './persist';
import { SCRIPTS } from './scripts';
import type { EpisodeNo, VideoNo } from './types';

const VIDEOS: Record<EpisodeNo, [VideoNo, VideoNo]> = { 1: [1, 2], 2: [3, 4] };

interface Props extends StepProps {
  episode: EpisodeNo;
}

function initState(storage: Storage, key: string, script: ReturnType<typeof expand>, now: number): StoryState {
  const saved = loadState(storage, key);
  const base = saved ?? freshState(now);
  // позиция не может выходить за пределы развёрнутого сценария
  const pos = base.pos < 0 ? nextPos(script, -1) : Math.min(base.pos, script.length - 1);
  return { ...base, pos };
}

/** Один эпизод истории: рабочий стол, ход по шагам сценария, сохранение позиции, события и complete. */
export function EpisodeStep({ episode, session, complete, log }: Props) {
  const ext = useStoryExtensions();
  const script = SCRIPTS[episode];
  const form = ext.form ?? null;
  const botName = selectBotName(session, ext);
  const initial = useMemo(() => (episode === 1 ? emptyFlags() : flagsFromSession(session)), [episode, session]);
  const key = storyKey(session, episode);

  const [state, setState] = useState<StoryState>(() =>
    initState(window.localStorage, key, expand(script, initial, loadState(window.localStorage, key)?.picks ?? {}), Date.now()),
  );
  const stateRef = useRef(state);
  const [openVideo, setOpenVideo] = useState<VideoNo | null>(null);
  const gate = ext.gate;
  const [gateOpen, setGateOpen] = useState(false);
  const introOpen = episode === 1 && !state.introDone;
  const finishing = useRef(false);

  const commit = useCallback(
    (next: StoryState) => {
      stateRef.current = next;
      setState(next);
      saveState(window.localStorage, key, next);
    },
    [key],
  );

  const list = useMemo(() => expand(script, initial, state.picks), [script, initial, state.picks]);
  const flags = useMemo(() => finalFlags(script, initial, state.picks), [script, initial, state.picks]);
  const plan = useMemo(
    () => ext.deriveLayer?.({ episode, list, picks: state.picks, flags, botName }) ?? null,
    [ext, episode, list, state.picks, flags, botName],
  );
  const view = useMemo(
    () => buildView(list, state.pos, state.picks, state.hints, botName, form === 'inner' && plan ? plan.events : []),
    [list, state.pos, state.picks, state.hints, botName, form, plan],
  );
  const current = list[state.pos]?.beat ?? null;
  const choice = pendingChoice(list, state.pos, state.picks);
  const atEnd = isEnd(list, state.pos, state.picks);
  const progress = useMemo(
    () =>
      buildProgress({
        episode,
        form,
        botName,
        script,
        initial,
        picks: state.picks,
        hints: state.hints,
        list,
        pos: state.pos,
        layer: plan,
      }),
    [episode, form, botName, script, initial, state.picks, state.hints, list, state.pos, plan],
  );

  // первое сохранение: позиция «первая остановка» должна пережить перезагрузку
  useEffect(() => {
    saveState(window.localStorage, key, stateRef.current);
  }, [key]);

  const finish = (extra?: SessionPatch) => {
    if (finishing.current) return;
    finishing.current = true;
    const s = stateRef.current;
    const flags = finalFlags(script, initial, s.picks);
    const [v1, v2] = VIDEOS[episode];
    const pct = (n: VideoNo) => Math.round(s.videoPct[String(n)] ?? 0);
    const common: SessionPatch = {
      [`ep${episode}_game`]: form,
      [`ep${episode}_ms`]: Date.now() - s.startedAt,
      [`hints_ep${episode}`]: s.hints.length,
      [`video_pct_${v1}`]: pct(v1),
      [`video_pct_${v2}`]: pct(v2),
    };
    let patch: SessionPatch;
    if (episode === 1) {
      patch = { ...common, promise: flags.promise, name_bug: flags.name_bug, type_bug: flags.type_bug };
    } else {
      const ending = endingFor(flags);
      patch = {
        ...common,
        clue: flags.clue,
        order_bug: flags.order_bug,
        logic_bug: flags.logic_bug,
        tested: flags.tested,
        ending,
        path: pathString(flags),
      };
    }
    const merged: SessionPatch = { ...patch, ...ext.completePatch?.(progress, session), ...extra };
    if (episode === 2) {
      const secret = merged.secret_task !== undefined ? merged.secret_task : session.secret_task;
      log({ type: 'ending', data: { ending: endingFor(flags), secret_task: secret === true } });
    }
    complete(merged);
  };

  const pick = (optionId: string) => {
    const s = stateRef.current;
    const c = pendingChoice(expand(script, initial, s.picks), s.pos, s.picks);
    if (!c) return;
    const option = c.options.find((o) => o.id === optionId);
    if (!option) return;
    const ms = Date.now() - s.since;
    if (c.kind === 'story') {
      log({ type: 'story_choice', data: { node: c.node as 'R1' | 'R2', option: optionId, ms } });
      if (c.node === 'R2') log({ type: 'doc_open', data: { file: optionId, ms } });
    } else {
      log({
        type: 'choice',
        data: {
          node: c.node as 'N1' | 'N2' | 'N3' | 'N4' | 'N5',
          option: optionId,
          correct: option.correct === true,
          ms,
          hint_before: s.hints.includes(c.node),
        },
      });
    }
    const picks = { ...s.picks, [c.node]: optionId };
    const nextList = expand(script, initial, picks);
    commit({ ...s, picks, pos: nextPos(nextList, s.pos), since: Date.now() });
  };

  const hint = () => {
    const s = stateRef.current;
    const c = pendingChoice(expand(script, initial, s.picks), s.pos, s.picks);
    if (!c || c.kind !== 'choice' || s.hints.includes(c.node)) return;
    log({ type: 'hint_used', data: { node: c.node as 'N1' | 'N2' | 'N3' | 'N4' | 'N5' } });
    commit({ ...s, hints: [...s.hints, c.node] });
  };

  const closeGate = () => {
    setGateOpen(false);
    next();
  };

  const videoBlocked = current?.kind === 'video' && !state.videoDone[String(current.n)];
  const canNext = !choice && !videoBlocked && !gateOpen && !introOpen && openVideo === null;

  const next = () => {
    const s = stateRef.current;
    const l = expand(script, initial, s.picks);
    if (pendingChoice(l, s.pos, s.picks)) return;
    const beat = l[s.pos]?.beat;
    if (beat?.kind === 'video' && !s.videoDone[String(beat.n)]) return;
    if (isEnd(l, s.pos, s.picks)) {
      finish();
      return;
    }
    if (gate?.shouldShow(session)) {
      const target = nextPos(l, s.pos);
      if (l.slice(s.pos + 1, target + 1).some((e) => gate.triggerAt(e.beat))) {
        setGateOpen(true);
        return;
      }
    }
    commit({ ...s, pos: nextPos(l, s.pos), since: Date.now() });
  };

  useSceneKeys({ onNext: canNext ? next : undefined });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || openVideo !== null || gateOpen || introOpen) return;
      const i = Number(e.key) - 1;
      if (!choice || !Number.isInteger(i) || i < 0 || i >= choice.options.length) return;
      if (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      e.preventDefault();
      pick(choice.options[i].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onVideoProgress = (n: VideoNo, pct: number, ended: boolean) => {
    const s = stateRef.current;
    const k = String(n);
    const prev = s.videoPct[k] ?? 0;
    const done = ended || s.videoDone[k] === true;
    if (pct <= prev && done === (s.videoDone[k] === true)) return;
    commit({
      ...s,
      videoPct: { ...s.videoPct, [k]: Math.max(prev, pct) },
      videoDone: done ? { ...s.videoDone, [k]: true } : s.videoDone,
    });
  };

  const onVideoEvent = (n: VideoNo, action: VideoAction, pct: number) => {
    log({ type: 'video', data: { file: `python_${n}.mp4`, action, watched_pct: pct } });
  };

  const nextAction: NextAction | null = choice
    ? null
    : {
        label: current?.button ?? (atEnd ? 'Завершить эпизод' : 'Далее'),
        disabled: !canNext,
        note: videoBlocked ? 'Досмотрите видео до конца (или перемотайте в конец).' : undefined,
      };

  const openMeta = openVideo !== null ? view.chat.find((c) => c.kind === 'video' && c.n === openVideo) : null;
  const GateScene = gate?.Scene;
  const Observer = ext.Observer;

  return (
    <>
      <Desk
        view={view}
        focusKey={state.pos}
        progress={progress}
        ext={ext}
        chatTail={gateOpen && GateScene && gate?.inline && !introOpen ? <GateScene session={session} log={log} proceed={closeGate} /> : null}
        videoPct={state.videoPct}
        videoDone={state.videoDone}
        onOpenVideo={setOpenVideo}
        action={
          <ActionCard
            choice={choice}
            hintUsed={choice ? state.hints.includes(choice.node) : false}
            onPick={pick}
            onHint={hint}
            next={nextAction}
            onNext={next}
          />
        }
      />
      {Observer ? <Observer progress={progress} log={log} videoOpen={openVideo !== null} /> : null}
      {openVideo !== null && openMeta && openMeta.kind === 'video' ? (
        <VideoOverlay
          key={openVideo}
          n={openVideo}
          title={openMeta.title}
          initialPct={state.videoPct[String(openVideo)] ?? 0}
          onProgress={onVideoProgress}
          onEvent={onVideoEvent}
          onClose={() => setOpenVideo(null)}
        />
      ) : null}
      {introOpen ? <Intro log={log} onDone={() => commit({ ...stateRef.current, introDone: true })} /> : null}
      {gateOpen && GateScene && !gate?.inline && !introOpen ? <GateScene session={session} log={log} proceed={closeGate} /> : null}
    </>
  );
}
