// Synthesised sound: sliding rumble, stone clack, sweep swish, score chime.
let ctx = null, slideGain = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    slideGain = ctx.createGain(); slideGain.gain.value = 0;
    src.connect(filter).connect(slideGain).connect(ctx.destination); src.start();
  } catch { ctx = null; }
}
export function setMuted(m) { muted = m; if (slideGain) slideGain.gain.value = 0; }
export function slideLevel(v) {
  if (!ctx || !slideGain) return;
  slideGain.gain.setTargetAtTime(muted ? 0 : Math.min(0.16, v / 2600), ctx.currentTime, 0.08);
}
function tone(freq, dur, gain, type = 'sine', when = 0) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + when;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
}
export const clack = s => { tone(1900 + s * 900, 0.09, 0.12 + s * 0.2, 'triangle'); tone(640, 0.14, 0.1 + s * 0.14); };
export const release = () => tone(220, 0.18, 0.08, 'sine');
export const scoreChime = good => { tone(good ? 784 : 392, 0.35, 0.14); tone(good ? 1175 : 587, 0.5, 0.12, 'sine', 0.13); };
