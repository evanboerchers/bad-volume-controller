// Web Audio wrapper: a single oscillator routed through a gain node.
// volume is 0..1; we scale it down so full volume is comfortable, not painful.
const MAX_GAIN = 0.2;
const FREQUENCY = 220; // A3, a calm tone

let ctx = null;
let osc = null;
let gain = null;

export function start() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  osc = ctx.createOscillator();
  gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = FREQUENCY;
  gain.gain.value = 0;
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
}

export function setVolume(v) {
  if (!gain || !ctx) return;
  // Smooth the change slightly to avoid clicks.
  const target = Math.max(0, Math.min(1, v)) * MAX_GAIN;
  gain.gain.setTargetAtTime(target, ctx.currentTime, 0.02);
}

export function stop() {
  if (ctx) ctx.suspend();
}

// A short decaying white-noise burst — used for both the deliberate pop and
// the over-inflation burst. No-op if the audio context hasn't started yet.
export function playPop() {
  if (!ctx) return;
  const dur = 0.12;
  const bufferSize = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize); // decaying noise
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const popGain = ctx.createGain();
  popGain.gain.value = 0.5;
  noise.connect(popGain);
  popGain.connect(ctx.destination);
  noise.start();
}
