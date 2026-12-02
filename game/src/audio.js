// Sunpatch Garden — audio.js
// Every sound in the game is synthesised with the Web Audio API: short
// oscillator tones and filtered noise, no audio files at all. The garden
// stays silent until the player first interacts, which is when browsers
// allow audio to start.

let audioCtx = null;
let isMuted = false;

function context() {
  if (audioCtx) return audioCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = new AC();
  return audioCtx;
}

/** Call from the first pointer or key interaction so sounds can play. */
export function unlockAudio() {
  const c = context();
  if (c && c.state === 'suspended') void c.resume();
}

export function toggleMute() {
  isMuted = !isMuted;
  return isMuted;
}

export function muted() {
  return isMuted;
}

// One short tone: a wave that slides from `from` Hz to `to` Hz over
// `dur` seconds, fading out so it never clicks.
function blip(from, to, dur, type, volume, delay = 0) {
  if (isMuted) return;
  const c = context();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// A burst of filtered noise, used for water splashes.
function splash(dur, cutoff, volume, delay = 0) {
  if (isMuted) return;
  const c = context();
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
  filter.frequency.value = cutoff;
  const gain = c.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(t0);
}

// --- The garden's own little sounds, one per game event. ---

export function playSound(name) {
  switch (name) {
    case 'plant':
      blip(300, 170, 0.12, 'triangle', 0.16);
      blip(540, 660, 0.09, 'sine', 0.1, 0.05);
      break;
    case 'water':
      splash(0.3, 1600, 0.2);
      splash(0.22, 800, 0.13, 0.09);
      blip(720, 430, 0.15, 'sine', 0.05, 0.02);
      break;
    case 'harvest':
      blip(523, 523, 0.1, 'sine', 0.14);
      blip(659, 659, 0.1, 'sine', 0.14, 0.09);
      blip(784, 784, 0.16, 'sine', 0.16, 0.18);
      blip(1047, 1047, 0.1, 'sine', 0.1, 0.26);
      break;
    case 'coin':
      blip(988, 988, 0.08, 'square', 0.05);
      blip(1319, 1319, 0.14, 'square', 0.05, 0.07);
      break;
    case 'error':
      blip(170, 110, 0.16, 'sawtooth', 0.06);
      break;
    case 'clear':
      blip(320, 90, 0.35, 'sawtooth', 0.05);
      break;
    case 'day':
      // A little sunrise arpeggio when a new day dawns.
      blip(392, 392, 0.12, 'sine', 0.1);
      blip(494, 494, 0.12, 'sine', 0.1, 0.1);
      blip(587, 587, 0.2, 'sine', 0.12, 0.2);
      break;
    case 'win':
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) =>
        blip(f, f, 0.18, 'triangle', 0.13, i * 0.12),
      );
      break;
    default:
      break;
  }
}
