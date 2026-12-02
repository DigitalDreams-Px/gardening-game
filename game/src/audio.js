// Sunpatch Garden — audio: every sound is synthesized with WebAudio.
// No audio files, no network: just oscillators and a little filtered noise.

let ctx = null;

function ensure() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type, vol, slideTo) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + start + dur);
  gain.gain.setValueAtTime(0, ac.currentTime + start);
  gain.gain.linearRampToValueAtTime(vol, ac.currentTime + start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.05);
}

function noise(start, dur, vol, filterFreq) {
  const ac = ensure();
  if (!ac) return;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, ac.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(ac.currentTime + start);
}

// Each effect is a few tones: short, cheerful, garden-soft.
export const sounds = {
  unlock() { ensure(); },
  plant(muted) { if (muted) return; tone(420, 0, 0.12, 'sine', 0.12, 640); tone(640, 0.08, 0.1, 'sine', 0.08, 880); },
  water(muted) { if (muted) return; noise(0, 0.35, 0.14, 1200); tone(300, 0.05, 0.3, 'sine', 0.05, 180); },
  harvest(muted) { if (muted) return; tone(660, 0, 0.1, 'triangle', 0.12); tone(880, 0.08, 0.12, 'triangle', 0.12); tone(1320, 0.16, 0.18, 'triangle', 0.1); },
  coin(muted) { if (muted) return; tone(990, 0, 0.09, 'square', 0.05); tone(1320, 0.07, 0.16, 'square', 0.05); },
  buy(muted) { if (muted) return; tone(520, 0, 0.1, 'triangle', 0.1); tone(780, 0.07, 0.14, 'triangle', 0.09); },
  error(muted) { if (muted) return; tone(160, 0, 0.16, 'sawtooth', 0.06, 120); },
  click(muted) { if (muted) return; tone(700, 0, 0.05, 'sine', 0.06); },
  day(muted) { if (muted) return; tone(523, 0, 0.14, 'triangle', 0.1); tone(659, 0.12, 0.14, 'triangle', 0.1); tone(784, 0.24, 0.22, 'triangle', 0.1); },
  win(muted) { if (muted) return; [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.25, 'triangle', 0.12)); },
  lose(muted) { if (muted) return; [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.3, 'triangle', 0.09)); },
};
