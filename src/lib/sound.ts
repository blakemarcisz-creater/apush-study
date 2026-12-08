import { loadJSON, saveJSON } from './storage';

let ctx: AudioContext | null = null;
let muted = loadJSON<boolean>('muted', true); // sounds are opt-in

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  saveJSON('muted', m);
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.08) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + dur + 0.02);
}

export function play(kind: 'correct' | 'wrong' | 'flip' | 'done') {
  if (muted) return;
  try {
    const AC =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (kind === 'correct') {
      tone(660, 0, 0.12);
      tone(880, 0.1, 0.18);
    } else if (kind === 'wrong') {
      tone(220, 0, 0.25, 'triangle', 0.1);
    } else if (kind === 'flip') {
      tone(520, 0, 0.05, 'sine', 0.04);
    } else {
      tone(523, 0, 0.12);
      tone(659, 0.12, 0.12);
      tone(784, 0.24, 0.25);
    }
  } catch {
    /* audio is optional */
  }
}
