/** WebAudio로 만드는 도트 게임 사운드 (외부 음원 파일 없이 합성) */

type SfxName = 'tap' | 'correct' | 'wrong' | 'coin' | 'levelup' | 'feed' | 'pop' | 'open';

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let musicGain: GainNode | null = null;
let musicTimer: ReturnType<typeof setInterval> | null = null;
let step = 0;
let nextNoteTime = 0;
let soundOn = true;
let musicOn = true;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.5;
    masterGain.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.0;
    musicGain.connect(masterGain);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function configureAudio(opts: { sound: boolean; music: boolean }) {
  soundOn = opts.sound;
  musicOn = opts.music;
  if (!musicOn) stopMusic();
  else startMusic();
}

function note(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function blip(
  freq: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  delay = 0,
  slideTo?: number,
  target: GainNode | null = null,
) {
  const c = ensureCtx();
  if (!c || !masterGain) return;
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + duration);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.02, duration * 0.3));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain);
  gain.connect(target ?? masterGain);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

export function playSfx(name: SfxName) {
  if (!soundOn) return;
  switch (name) {
    case 'tap':
      blip(660, 0.06, 'square', 0.06);
      break;
    case 'pop':
      blip(880, 0.08, 'triangle', 0.08, 0, 1320);
      break;
    case 'correct':
      blip(note(76), 0.09, 'square', 0.07);
      blip(note(83), 0.12, 'square', 0.06, 0.08);
      break;
    case 'wrong':
      blip(180, 0.16, 'sawtooth', 0.05);
      blip(140, 0.2, 'square', 0.04, 0.1);
      break;
    case 'coin':
      blip(note(88), 0.06, 'square', 0.05);
      blip(note(93), 0.09, 'square', 0.04, 0.05);
      break;
    case 'levelup':
      [72, 76, 79, 84].forEach((n, i) => blip(note(n), 0.14, 'square', 0.07, i * 0.09));
      break;
    case 'feed':
      blip(320, 0.07, 'triangle', 0.07);
      blip(240, 0.09, 'triangle', 0.05, 0.07);
      break;
    case 'open':
      blip(note(79), 0.07, 'triangle', 0.05, 0, note(88));
      break;
    default:
      break;
  }
}

/** 아주 단순한 칩튠 루프 (F - C - Dm - Bb) */
const CHORDS = [
  [53, 57, 60, 64],
  [48, 52, 55, 60],
  [50, 53, 57, 62],
  [46, 50, 53, 58],
];
const STEP_MS = 125; // 8분음표 기준

function scheduleStep() {
  const c = ensureCtx();
  if (!c || !musicGain) return;
  if (nextNoteTime === 0) nextNoteTime = c.currentTime + 0.1;
  const horizon = c.currentTime + 0.25;
  while (nextNoteTime < horizon) {
    const delay = Math.max(0, nextNoteTime - c.currentTime);
    const bar = Math.floor(step / 8) % 4;
    const beat = step % 8;
    const chord = CHORDS[bar];
    // 베이스
    if (beat === 0 || beat === 4) {
      blip(note(chord[0] - 12), 0.3, 'triangle', 0.1, delay, undefined, musicGain);
    }
    // 아르페지오 (2분음표 간격)
    if (beat % 2 === 0) {
      const arp = chord[(beat / 2) % chord.length] + 12;
      blip(note(arp), 0.18, 'square', 0.03, delay, undefined, musicGain);
    }
    step += 1;
    nextNoteTime += STEP_MS / 1000;
  }
}

export function startMusic() {
  if (!musicOn) return;
  const c = ensureCtx();
  if (!c || !musicGain) return;
  musicGain.gain.cancelScheduledValues(c.currentTime);
  musicGain.gain.setTargetAtTime(0.5, c.currentTime, 0.6);
  if (musicTimer) return;
  nextNoteTime = 0;
  musicTimer = setInterval(scheduleStep, 60);
}

export function stopMusic() {
  const c = ensureCtx();
  if (c && musicGain) musicGain.gain.setTargetAtTime(0, c.currentTime, 0.2);
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

export function haptic(ms = 12) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(ms);
    } catch {
      /* 무시 */
    }
  }
}
