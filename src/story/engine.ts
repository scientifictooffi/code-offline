import type { NodeN } from '@/data/events';
import type { Session } from '@/session/types';
import type {
  Beat,
  ChatItem,
  ChoiceBeat,
  EndingId,
  EpisodeNo,
  EpisodeProgress,
  Flags,
  NodeResult,
  ReactionRule,
  Speaker,
  Tab,
  TermLine,
  View,
} from './types';

/** Чистая логика истории: без React и без хранилища. Всё состояние — выборы (picks) и позиция. */

export type Picks = Record<string, string>;

export interface Expanded {
  beat: Beat;
  /** Состояние истории на момент этого шага (выборы до него уже учтены). */
  flags: Flags;
}

export function emptyFlags(): Flags {
  return { promise: null, clue: null, name_bug: false, type_bug: false, order_bug: false, logic_bug: false, tested: false };
}

const truthy = (v: unknown) => v === true || v === 'true' || v === 1 || v === '1';

/** Флаги эпизода 1, которые эпизод 2 берёт из сессии. */
export function flagsFromSession(session: Pick<Session, 'promise' | 'name_bug' | 'type_bug'>): Flags {
  return {
    ...emptyFlags(),
    promise: session.promise === 'confident' || session.promise === 'honest' ? session.promise : null,
    name_bug: truthy(session.name_bug),
    type_bug: truthy(session.type_bug),
  };
}

/**
 * Разворачивает сценарий по сделанным выборам: ветка выбранного варианта вставляется сразу после узла,
 * шаги с невыполненным when пропускаются. Невыбранный узел обрывает список: будущее ещё не определено.
 */
export function expand(script: Beat[], initial: Flags, picks: Picks): Expanded[] {
  const out: Expanded[] = [];
  const walk = (beats: Beat[], flags: Flags): { flags: Flags; stop: boolean } => {
    let current = flags;
    for (const beat of beats) {
      if (beat.when && !beat.when(current)) continue;
      out.push({ beat, flags: current });
      if (beat.kind === 'choice' || beat.kind === 'story') {
        const option = beat.options.find((o) => o.id === picks[beat.node]);
        if (!option) return { flags: current, stop: true };
        current = { ...current, ...option.set };
        const inner = walk(option.branch ?? [], current);
        current = inner.flags;
        if (inner.stop) return { flags: current, stop: true };
      }
    }
    return { flags: current, stop: false };
  };
  walk(script, initial);
  return out;
}

/** Флаги после всех сделанных выборов. */
export function finalFlags(script: Beat[], initial: Flags, picks: Picks): Flags {
  let flags = initial;
  for (const { beat } of expand(script, initial, picks)) {
    if (beat.kind === 'choice' || beat.kind === 'story') {
      const option = beat.options.find((o) => o.id === picks[beat.node]);
      if (option) flags = { ...flags, ...option.set };
    }
  }
  return flags;
}

/** Шаги, на которых история останавливается и ждёт «Далее». Остальные срабатывают вместе со следующей остановкой. */
export function isStop(beat: Beat): boolean {
  return (
    beat.kind === 'msg' ||
    beat.kind === 'narr' ||
    beat.kind === 'note' ||
    beat.kind === 'video' ||
    beat.kind === 'bonus' ||
    beat.kind === 'choice' ||
    beat.kind === 'story'
  );
}

/** Позиция следующей остановки после pos; в конце списка — последний шаг; если двигаться некуда — pos. */
export function nextPos(list: Expanded[], pos: number): number {
  for (let j = pos + 1; j < list.length; j++) if (isStop(list[j].beat)) return j;
  return Math.max(pos, list.length - 1);
}

export function pendingChoice(list: Expanded[], pos: number, picks: Picks): ChoiceBeat | null {
  const beat = list[pos]?.beat;
  if ((beat?.kind === 'choice' || beat?.kind === 'story') && picks[beat.node] === undefined) return beat;
  return null;
}

/** Последняя сцена показана: дальше только complete. */
export function isEnd(list: Expanded[], pos: number, picks: Picks): boolean {
  return list.length > 0 && pos >= list.length - 1 && pendingChoice(list, pos, picks) === null;
}

export function fmt(text: string, botName: string): string {
  return text.replaceAll('{bot}', botName);
}

function resolve<T>(value: T | ((f: Flags) => T), flags: Flags): T {
  return typeof value === 'function' ? (value as (f: Flags) => T)(flags) : value;
}

function focusFor(list: Expanded[], pos: number): Tab {
  let prev = pos - 1;
  while (prev >= 0 && !isStop(list[prev].beat)) prev--;
  const range = list.slice(prev + 1, pos + 1).map((e) => e.beat);
  const last = list[pos]?.beat;
  if (last && last.kind === 'choice') return 'code';
  if (range.some((b) => b.kind === 'term' || b.kind === 'fill')) return 'code';
  if (range.some((b) => b.kind === 'doc')) return 'notes';
  if (last?.kind === 'note') return 'notes';
  return 'chat';
}

/** Рабочий стол на момент pos: пересчитывается с начала, поэтому после перезагрузки всё на месте. */
export function buildView(
  list: Expanded[],
  pos: number,
  picks: Picks,
  hints: string[],
  botName: string,
  reactions?: ReactionRule,
): View {
  const chat: ChatItem[] = [];
  const notes: string[] = [];
  let code = null as View['code'];
  let terminal: TermLine[] = [];
  let doc = null as View['doc'];
  let clock = '9:00';
  for (let i = 0; i <= pos && i < list.length; i++) {
    const { beat, flags } = list[i];
    switch (beat.kind) {
      case 'clock':
        clock = beat.time;
        break;
      case 'msg':
        chat.push({ kind: 'msg', from: beat.from, text: fmt(beat.text, botName), time: clock });
        break;
      case 'narr':
        chat.push({ kind: 'narr', text: fmt(beat.text, botName), time: clock });
        break;
      case 'video':
        chat.push({ kind: 'video', n: beat.n, title: beat.title, duration: beat.duration, time: clock });
        break;
      case 'note':
        notes.push(fmt(beat.text, botName));
        break;
      case 'code':
        code = { text: fmt(resolve(beat.text, flags), botName), slot: null };
        break;
      case 'fill':
        if (code) code = { ...code, slot: beat.value };
        break;
      case 'term': {
        const lines = resolve(beat.lines, flags).map((l) => fmtLine(l, botName));
        terminal = beat.run ? lines : [...terminal, ...lines];
        break;
      }
      case 'doc':
        doc = beat.id;
        break;
      case 'choice':
      case 'story': {
        const option = beat.options.find((o) => o.id === picks[beat.node]);
        if (option?.fill !== undefined && code) code = { ...code, slot: option.fill };
        if (beat.kind === 'choice' && beat.hint && hints.includes(beat.node)) {
          chat.push({ kind: 'msg', from: 'daniyar' satisfies Speaker, text: beat.hint, time: clock });
        }
        if (reactions && option) {
          for (const text of reactions(beat.node, nodeResults(list.slice(0, i + 1), picks, hints))) {
            chat.push({ kind: 'reaction', text, time: clock });
          }
        }
        break;
      }
    }
  }
  return { chat, code, terminal, notes, doc, clock, focus: focusFor(list, pos) };
}

function fmtLine(line: TermLine, botName: string): TermLine {
  if (line.k === 'table') return line;
  if (line.k === 'ask') return { ...line, prompt: fmt(line.prompt, botName) };
  return { ...line, text: fmt(line.text, botName) };
}

/** Результаты учебных узлов, уже пройденных в этом эпизоде. */
export function nodeResults(list: Expanded[], picks: Picks, hints: string[]): Partial<Record<NodeN, NodeResult>> {
  const nodes: Partial<Record<NodeN, NodeResult>> = {};
  for (const { beat } of list) {
    if (beat.kind !== 'choice') continue;
    const option = beat.options.find((o) => o.id === picks[beat.node]);
    if (option) {
      nodes[beat.node as NodeN] = {
        option: option.id,
        correct: option.correct === true,
        hintBefore: hints.includes(beat.node),
      };
    }
  }
  return nodes;
}

/** Узлы, закрытые к позиции pos: верный выбор или шаг истории с пометкой closes. */
export function closedNodes(list: Expanded[], pos: number, picks: Picks): NodeN[] {
  const out: NodeN[] = [];
  for (let i = 0; i <= pos && i < list.length; i++) {
    const { beat } = list[i];
    if (beat.closes && !out.includes(beat.closes)) out.push(beat.closes);
    if (beat.kind === 'choice' && beat.options.find((o) => o.id === picks[beat.node])?.correct === true) {
      if (!out.includes(beat.node as NodeN)) out.push(beat.node as NodeN);
    }
  }
  return out;
}

export interface ProgressInput {
  episode: EpisodeNo;
  gameLayer: boolean;
  botName: string;
  script: Beat[];
  initial: Flags;
  picks: Picks;
  hints: string[];
  list: Expanded[];
  pos: number;
  sceneOpen?: boolean;
  bonus?: EpisodeProgress['bonus'];
}

export function buildProgress(i: ProgressInput): EpisodeProgress {
  const nodes = nodeResults(i.list, i.picks, i.hints);
  const clock = buildView(i.list, i.pos, i.picks, i.hints, i.botName).clock;
  return {
    episode: i.episode,
    gameLayer: i.gameLayer,
    botName: i.botName,
    clock,
    flags: finalFlags(i.script, i.initial, i.picks),
    nodes,
    correctCount: Object.values(nodes).filter((n) => n?.correct).length,
    hintsUsed: i.hints.length,
    atEnd: isEnd(i.list, i.pos, i.picks),
    closed: closedNodes(i.list, i.pos, i.picks),
    sceneOpen: i.sceneOpen === true,
    bonus: i.bonus ?? {},
  };
}

/** Без игрового слоя дополнительных вопросов нет: шаги bonus выбрасываются, сюжет остаётся прежним. */
export function withoutBonus(script: Beat[]): Beat[] {
  return script.some((b) => b.kind === 'bonus') ? script.filter((b) => b.kind !== 'bonus') : script;
}

/** Правило финала из сценария. */
export function endingFor(flags: Flags): EndingId {
  if (!flags.order_bug && !flags.logic_bug) return 'clean';
  return flags.tested ? 'hotfix' : 'complaints';
}

/** Семь выборов одной строкой: `R1=honest N1=ok N2=bug R2=reviews N3=ok N4=bug N5=test`. */
export function pathString(flags: Flags): string {
  const ok = (bug: boolean) => (bug ? 'bug' : 'ok');
  return [
    `R1=${flags.promise ?? 'none'}`,
    `N1=${ok(flags.name_bug)}`,
    `N2=${ok(flags.type_bug)}`,
    `R2=${flags.clue ?? 'none'}`,
    `N3=${ok(flags.order_bug)}`,
    `N4=${ok(flags.logic_bug)}`,
    `N5=${flags.tested ? 'test' : 'launch'}`,
  ].join(' ');
}

export function videoNumbers(episode: EpisodeNo): [1 | 3, 2 | 4] {
  return episode === 1 ? [1, 2] : [3, 4];
}
