// Sunpatch Garden — audio.js
// Every sound in the game is synthesised with the Web Audio API: short
// oscillator blips and filtered noise, no audio files at all. The garden
// stays silent until the player first interacts, which is when browsers
// allow audio to start.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

/** Call from the first pointer or key interaction so sounds can play. */
export function unlockAudio() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') void c.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

// One short tone: a sine or triangle wave that slides from `from` Hz to
// `to` Hz over `dur` seconds, fading out so it never clicks.
function tone(from, to, dur, type, gainValue, delay = 0) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// A burst of filtered noise, used for water splashes.
function noise(dur, filterFreq, gainValue, delay = 0) {
  if (muted) return;
  const c = ensureCtx();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = c.createGain();
  gain.gain.setValueAtTime(gainValue, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(t0);
}

// --- The garden's own little sounds, one function per game event. ---

export function playPlant() {
  tone(320, 180, 0.12, 'triangle', 0.16);
  tone(520, 640, 0.09, 'sine', 0.1, 0.05);
}

export function playWater() {
  noise(0.28, 1800, 0.22);
  noise(0.2, 900, 0.14, 0.08);
  tone(700, 420, 0.16, 'sine', 0.05, 0.02);
}

export function playHarvest() {
  tone(523, 523, 0.1, 'sine', 0.14);
  tone(659, 659, 0.1, 'sine', 0.14, 0.09);
  tone(784, 784, 0.16, 'sine', 0.16, 0.18);
}

export function playCoin() {
  tone(988, 988, 0.08, 'square', 0.06);
  tone(1319, 1319, 0.14, 'square', 0.06, 0.07);
}

export function playError() {
  tone(180, 120, 0.16, 'sawtooth', 0.07);
}

export function playDay() {
  // A little sunrise arpeggio when a new day dawns.
  tone(392, 392, 0.12, 'sine', 0.1);
  tone(494, 494, 0.12, 'sine', 0.1, 0.1);
  tone(587, 587, 0.2, 'sine', 0.12, 0.2);
}

export function playWither() {
  tone(300, 90, 0.4, 'sawtooth', 0.06);
}

export function playWin() {
  [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.18, 'triangle', 0.14, i * 0.12));
}
