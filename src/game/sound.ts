/**
 * Звук игрового слоя, целиком на Web Audio (файлов нет). Всё включается только вызовом attach() из игрового эпизода;
 * без него модуль ничего не создаёт. Звук начинается после первого жеста участника (политика автовоспроизведения).
 */

const MUTE_KEY = 'bot:sound-muted';

type PauseReason = 'video' | 'hidden';

type Ctor = typeof AudioContext;

function audioCtor(): Ctor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

/** Аккорды: 4 такта на прогрессию, ноты в MIDI (низкий регистр, мягкие септаккорды). */
const PROGRESSIONS: number[][][] = [
  [
    [48, 52, 55, 59], // Cmaj7
    [45, 48, 52, 55], // Am7
    [41, 45, 48, 52], // Fmaj7
    [43, 47, 50, 52], // G6
  ],
  [
    [41, 45, 48, 52], // Fmaj7
    [40, 43, 47, 50], // Em7
    [38, 41, 45, 48], // Dm7
    [48, 52, 55, 59], // Cmaj7
  ],
];

const BPM = 68;
const BEAT = 60 / BPM;
const LOOKAHEAD = 1.5;
const TICK_MS = 400;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicBus: GainNode | null = null;
let attached = false;
let unlocked = false;
let timer: ReturnType<typeof setInterval> | null = null;
let nextBar = 0;
let nextTime = 0;
let musicOn = false;
const pauses = new Set<PauseReason>();
const listeners = new Set<() => void>();
let muted = readMuted();

function readMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function emit() {
  for (const l of listeners) l();
}

function ensureContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = audioCtor();
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.8;
    // лёгкое эхо смягчает тембр: без него синус звучит сухо
    const echo = ctx.createDelay(1);
    echo.delayTime.value = 0.38;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.28;
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 1600;
    musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(master);
    musicBus.connect(echo);
    echo.connect(soft);
    soft.connect(feedback);
    feedback.connect(echo);
    soft.connect(master);
    master.connect(ctx.destination);
  } catch {
    ctx = null;
    master = null;
    musicBus = null;
  }
  return ctx;
}

/** Нота с мягкой атакой и затуханием. */
function tone(
  out: AudioNode,
  freq: number,
  at: number,
  dur: number,
  gain: number,
  type: OscillatorType = 'sine',
  attack = 0.02,
) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(gain, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g);
  g.connect(out);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

function scheduleBar(bar: number, at: number) {
  if (!musicBus) return;
  const prog = PROGRESSIONS[Math.floor(bar / 4) % PROGRESSIONS.length];
  const chord = prog[bar % 4];
  const barLen = BEAT * 4;
  // подложка: аккорд целиком, медленная атака
  for (const n of chord) tone(musicBus, midi(n), at, barLen * 1.1, 0.03, 'triangle', 0.5);
  // арпеджио восьмыми, тихо
  const order = [0, 2, 1, 3, 2, 1, 3, 2];
  order.forEach((idx, i) => tone(musicBus!, midi(chord[idx] + 12), at + i * BEAT * 0.5, BEAT * 1.6, 0.035));
  // редкая мелодическая нота: не каждый такт и каждый раз новая, чтобы не надоедало
  for (const beat of [0, 2]) {
    if (Math.random() < 0.45) {
      const note = chord[Math.floor(Math.random() * chord.length)] + 24;
      tone(musicBus, midi(note), at + beat * BEAT + BEAT * 0.25, BEAT * 2.2, 0.03, 'sine', 0.05);
    }
  }
}

function tick() {
  if (!ctx || !musicOn) return;
  while (nextTime < ctx.currentTime + LOOKAHEAD) {
    scheduleBar(nextBar, nextTime);
    nextBar += 1;
    nextTime += BEAT * 4;
  }
}

function shouldPlay(): boolean {
  return attached && unlocked && !muted && pauses.size === 0;
}

function applyMusic() {
  const play = shouldPlay();
  if (play && !musicOn) {
    const c = ensureContext();
    if (!c || !musicBus) return;
    musicOn = true;
    nextTime = Math.max(nextTime, c.currentTime + 0.15);
    tick();
    timer = setInterval(tick, TICK_MS);
    musicBus.gain.cancelScheduledValues(c.currentTime);
    musicBus.gain.setTargetAtTime(0.5, c.currentTime, 0.4);
  } else if (!play && musicOn) {
    musicOn = false;
    if (timer) clearInterval(timer);
    timer = null;
    if (ctx && musicBus) {
      musicBus.gain.cancelScheduledValues(ctx.currentTime);
      musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    }
  }
}

function sfxReady(): AudioContext | null {
  if (!attached || !unlocked || muted) return null;
  const c = ensureContext();
  if (!c || !master) return null;
  if (c.state === 'suspended') void c.resume().catch(() => undefined);
  return c;
}

function unlock() {
  if (unlocked) return;
  const c = ensureContext();
  if (!c) return;
  void c.resume().catch(() => undefined);
  unlocked = true;
  applyMusic();
}

export const sound = {
  /** Включить звук игрового слоя; возвращает функцию, которая всё останавливает (конец эпизода). */
  attach(): () => void {
    attached = true;
    const onGesture = () => unlock();
    const onClick = (e: Event) => {
      const el = e.target instanceof Element ? e.target.closest('button') : null;
      if (el && !el.disabled && !el.closest('[data-sound-skip]')) sound.click();
    };
    const onVisibility = () => sound.setPause('hidden', document.hidden);
    window.addEventListener('pointerdown', onGesture, true);
    window.addEventListener('keydown', onGesture, true);
    document.addEventListener('click', onClick, true);
    document.addEventListener('visibilitychange', onVisibility);
    onVisibility();
    return () => {
      window.removeEventListener('pointerdown', onGesture, true);
      window.removeEventListener('keydown', onGesture, true);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('visibilitychange', onVisibility);
      attached = false;
      pauses.clear();
      applyMusic();
      const c = ctx;
      ctx = null;
      master = null;
      musicBus = null;
      unlocked = false;
      nextTime = 0;
      if (c) void c.close().catch(() => undefined);
    };
  },

  setPause(reason: PauseReason, on: boolean) {
    if (on) pauses.add(reason);
    else pauses.delete(reason);
    if (attached) applyMusic();
  },

  /** Мягкий щелчок по кнопке истории. */
  click() {
    const c = sfxReady();
    if (!c || !master) return;
    const t = c.currentTime;
    tone(master, 760, t, 0.06, 0.05, 'sine', 0.004);
  },

  /** Настроение упало: два мягких нисходящих тона. */
  error() {
    const c = sfxReady();
    if (!c || !master) return;
    const t = c.currentTime;
    tone(master, midi(64), t, 0.28, 0.09, 'triangle', 0.01);
    tone(master, midi(59), t + 0.17, 0.4, 0.09, 'triangle', 0.01);
  },

  /** Верный ответ, настроение вернулось: короткое восходящее арпеджио. */
  success() {
    const c = sfxReady();
    if (!c || !master) return;
    const t = c.currentTime;
    [72, 76, 79, 84].forEach((n, i) => tone(master!, midi(n), t + i * 0.09, 0.5, 0.07, 'sine', 0.01));
  },

  isMuted: () => muted,

  setMuted(value: boolean) {
    muted = value;
    try {
      window.localStorage.setItem(MUTE_KEY, value ? '1' : '0');
    } catch {
      // хранилище недоступно: настройка живёт до перезагрузки
    }
    if (attached) applyMusic();
    emit();
  },

  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};
