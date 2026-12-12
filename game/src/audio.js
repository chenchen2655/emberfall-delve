// audio.js — Tiny synthesized sound effects. One clear job: bleeps, no files.
// Everything is a WebAudio oscillator, so the game loads nothing over the
// network. Safe to call before any user gesture: it stays silent until then.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function blip(freq, dur = 0.08, type = 'sine', gain = 0.05, when = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  try {
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Sound is garnish; never break the game.
  }
}

export const sfx = {
  click() { blip(660, 0.05, 'triangle', 0.04); },
  play() { blip(520, 0.07, 'triangle', 0.05); blip(780, 0.09, 'triangle', 0.04, 0.05); },
  hit() { blip(160, 0.12, 'sawtooth', 0.06); blip(90, 0.14, 'square', 0.04, 0.02); },
  block() { blip(320, 0.08, 'sine', 0.05); },
  coin() { blip(880, 0.06, 'sine', 0.05); blip(1320, 0.1, 'sine', 0.04, 0.06); },
  heal() { blip(440, 0.12, 'sine', 0.05); blip(660, 0.14, 'sine', 0.04, 0.08); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.16, 'triangle', 0.05, i * 0.11)); },
  defeat() { [400, 320, 240, 160].forEach((f, i) => blip(f, 0.2, 'sawtooth', 0.04, i * 0.13)); },
};
