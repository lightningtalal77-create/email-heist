// A small synth: a tiptoeing bass line and the sound effects. Nothing to download.
let ctx, master, music, timer, beat = 0, next = 0, on = true;

export function wake() {
  if (!ctx) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    master = ctx.createGain(); master.gain.value = on ? 0.5 : 0; master.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 0.34; music.connect(master);
    next = ctx.currentTime + 0.1;
    timer = setInterval(schedule, 60);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
}
export function setSound(value) { on = value; if (master) master.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, 0.04); }

function note(freq, at, length, { type = "triangle", gain = 0.3, to = freq, out = master } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + length);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(g).connect(out); o.start(at); o.stop(at + length + 0.03);
}
let hiss;
function noise(at, length, { gain = 0.2, freq = 3000, out = master } = {}) {
  if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = hiss; f.type = "bandpass"; f.frequency.value = freq; g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  s.connect(f).connect(g).connect(out); s.start(at, Math.random() * 0.5); s.stop(at + length + 0.02);
}

const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const BASS = [40, 0, 43, 0, 45, 46, 47, 0, 40, 0, 43, 0, 47, 45, 43, 42, 45, 0, 48, 0, 50, 51, 52, 0, 47, 0, 46, 0, 45, 43, 42, 0];
const TUNE = { 6: 71, 7: 74, 14: 76, 22: 79, 23: 76, 28: 71, 30: 70 };
function schedule() {
  if (next < ctx.currentTime - 1) next = ctx.currentTime;
  while (next < ctx.currentTime + 0.18) {
    const i = beat % 32;
    if (BASS[i]) note(hz(BASS[i]), next, 0.24, { gain: 0.7, out: music });
    if (i % 4 === 2) noise(next, 0.05, { gain: 0.22, freq: 7000, out: music });
    if (i % 8 === 4) noise(next, 0.1, { gain: 0.3, freq: 1800, out: music });
    if (TUNE[i] && beat % 64 > 31) note(hz(TUNE[i]), next, 0.16, { type: "square", gain: 0.07, out: music });
    next += i % 2 ? 0.125 : 0.165;
    beat++;
  }
}

const FX = {
  tap: (t) => note(520, t, 0.07, { gain: 0.2, to: 720 }),
  send: (t) => { noise(t, 0.35, { gain: 0.35, freq: 1400 }); note(300, t, 0.3, { to: 900, gain: 0.2 }); },
  scan: (t) => [0, 0.12, 0.24].forEach((d) => note(1250, t + d, 0.06, { type: "square", gain: 0.06 })),
  pass: (t) => { note(660, t, 0.1, { gain: 0.25 }); note(880, t + 0.09, 0.16, { gain: 0.25 }); },
  held: (t) => { noise(t, 0.16, { gain: 0.9, freq: 300 }); note(120, t, 0.3, { type: "square", gain: 0.3, to: 50 }); },
  eat: (t) => { note(200, t, 0.09, { gain: 0.35, to: 90 }); note(170, t + 0.13, 0.09, { gain: 0.3, to: 80 }); },
  talk: (t) => note(250 + Math.random() * 130, t, 0.05, { type: "square", gain: 0.05 }),
  digit: (t) => { for (let i = 0; i < 6; i++) note(300, t + i * 0.05, 0.03, { type: "square", gain: 0.08 }); note(988, t + 0.32, 0.3, { gain: 0.35 }); },
  wrong: (t) => { note(190, t, 0.18, { type: "square", gain: 0.14 }); note(140, t + 0.16, 0.28, { type: "square", gain: 0.14 }); },
  open: (t) => { noise(t, 0.8, { gain: 0.5, freq: 240 }); [523, 659, 784, 1047, 1319].forEach((f, i) => note(f, t + 0.35 + i * 0.1, 0.4, { gain: 0.28 })); },
  lose: (t) => [392, 370, 349, 330].forEach((f, i) => note(f, t + i * 0.2, 0.3, { gain: 0.25 })),
};
export function fx(name) { if (ctx && on) FX[name](ctx.currentTime); }
document.addEventListener("visibilitychange", () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
