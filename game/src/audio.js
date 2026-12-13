// Golden Hour Angler — tiny synthesised sounds. Everything is an oscillator
// through the Web Audio API, so the game ships no sound files at all. The
// module never touches the AudioContext at import time: in Node (screenshot
// rendering) there is no audio and every call is a safe no-op.

let ctx = null;
let muted = false;

function audio() {
  if (muted) return null;
  try {
    if (typeof window === 'undefined' || !window.AudioContext) return null;
    if (!ctx) ctx = new window.AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

// One short tone: frequency slides from `from` to `to` over `seconds`.
function tone(from, to, seconds, type = 'sine', volume = 0.12, delay = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  } catch {
    // Sound is garnish: never let it break the game.
  }
}

export const sfx = {
  cast() {
    tone(520, 180, 0.28, 'sine', 0.1);
  },
  plip() {
    tone(880, 320, 0.12, 'sine', 0.1);
    tone(1200, 500, 0.1, 'sine', 0.06, 0.05);
  },
  nibble() {
    tone(700, 650, 0.06, 'triangle', 0.07);
  },
  bite() {
    tone(660, 660, 0.09, 'square', 0.08);
    tone(990, 990, 0.12, 'square', 0.08, 0.1);
  },
  reel() {
    tone(300, 340, 0.05, 'triangle', 0.05);
  },
  caught() {
    // A little rising arpeggio for a landed fish.
    [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.1, i * 0.09));
  },
  snap() {
    tone(220, 60, 0.3, 'sawtooth', 0.12);
  },
  buy() {
    tone(880, 880, 0.08, 'triangle', 0.09);
    tone(1174, 1174, 0.12, 'triangle', 0.09, 0.08);
  },
  click() {
    tone(500, 480, 0.05, 'triangle', 0.06);
  },
};
