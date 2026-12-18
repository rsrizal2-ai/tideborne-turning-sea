// TIDEBORNE sound: fully synthesized WebAudio — deep-sea drones, shell chimes,
// splash thuds and a slow tide swell. No audio files, nothing over the network.

let ctx = null;
let master = null;
let muted = false;
let droneNodes = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startDrone();
  } catch { ctx = null; }
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.linearRampToValueAtTime(m ? 0 : 0.5, ctx.currentTime + 0.15);
  return muted;
}
export function isMuted() { return muted; }

function startDrone() {
  // Two detuned low sines + filtered noise = the pressure of deep water.
  const gain = ctx.createGain(); gain.gain.value = 0.05; gain.connect(master);
  for (const freq of [55, 55.7, 110.4]) {
    const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = freq;
    osc.connect(gain); osc.start();
  }
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain); lfo.start();
  droneNodes = gain;
}

function tone(freq, dur, { type = 'sine', vol = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { vol = 0.25, low = 400, high = 2400, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass';
  filter.frequency.setValueAtTime(high, t0);
  filter.frequency.exponentialRampToValueAtTime(low, t0 + dur);
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t0);
}

export const sfx = {
  select() { tone(660, 0.09, { type: 'triangle', vol: 0.12 }); },
  play() { noiseBurst(0.28, { vol: 0.2, low: 300, high: 1600 }); tone(196, 0.3, { type: 'triangle', vol: 0.16, slideTo: 294 }); },
  spell() { tone(880, 0.4, { type: 'sine', vol: 0.14, slideTo: 1760 }); tone(1320, 0.35, { vol: 0.08, delay: 0.07 }); },
  attack() { noiseBurst(0.16, { vol: 0.3, low: 200, high: 900 }); tone(90, 0.22, { type: 'sine', vol: 0.3, slideTo: 55 }); },
  heroHit() { tone(70, 0.4, { vol: 0.36, slideTo: 42 }); noiseBurst(0.3, { vol: 0.22, low: 150, high: 700 }); },
  death() { tone(320, 0.5, { type: 'triangle', vol: 0.16, slideTo: 80 }); noiseBurst(0.45, { vol: 0.14, low: 250, high: 1200 }); },
  heal() { tone(523, 0.35, { vol: 0.12 }); tone(784, 0.4, { vol: 0.12, delay: 0.1 }); },
  tide() { noiseBurst(0.9, { vol: 0.16, low: 500, high: 300 }); tone(147, 0.9, { vol: 0.1, slideTo: 196 }); },
  error() { tone(160, 0.16, { type: 'square', vol: 0.07 }); },
  win() { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, { type: 'triangle', vol: 0.16, delay: i * 0.13 })); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.8, { type: 'triangle', vol: 0.15, delay: i * 0.17 })); },
};
