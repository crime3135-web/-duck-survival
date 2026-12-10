import { settings } from './settings.js';
// Весь звук синтезируется через WebAudio — внешних аудиофайлов нет.
let ctx = null, master, musicGain, sfxGain, noiseBuf, musicTimer = null, ambient = null, step = 0;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); musicGain = ctx.createGain(); sfxGain = ctx.createGain();
  musicGain.connect(master); sfxGain.connect(master); master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes();
}
export function applyVolumes() {
  if (!ctx) return;
  master.gain.value = settings.vol; musicGain.gain.value = settings.music * 0.35; sfxGain.gain.value = settings.sfx;
}
function tone(freq, dur, type = 'sine', vol = 0.3, dest = sfxGain, when = 0, slideTo = null) {
  if (!ctx) return; const t = ctx.currentTime + when;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, freq, q = 1, vol = 0.3, type = 'bandpass', dest = sfxGain) {
  if (!ctx) return; const t = ctx.currentTime;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random(), dur + 0.05);
}
export const sfx = {
  step() { noise(0.09, 500 + Math.random() * 300, 0.8, 0.25); },
  stepWater() { noise(0.18, 900, 0.5, 0.25); },
  chop() { noise(0.12, 300, 1.5, 0.6); tone(120, 0.12, 'square', 0.25); },
  mine() { noise(0.06, 2500, 4, 0.5); tone(900, 0.08, 'triangle', 0.25, sfxGain, 0, 500); },
  hitHand() { noise(0.08, 400, 1, 0.3); },
  treeFall() { noise(0.9, 200, 0.5, 0.6, 'lowpass'); tone(90, 0.9, 'sawtooth', 0.2, sfxGain, 0, 40); },
  pickup() { tone(660, 0.08, 'sine', 0.3); tone(990, 0.12, 'sine', 0.3, sfxGain, 0.07); },
  open() { tone(300, 0.15, 'square', 0.2, sfxGain, 0, 500); tone(700, 0.2, 'triangle', 0.25, sfxGain, 0.12); },
  craft() { tone(500, 0.1, 'triangle', 0.3); tone(750, 0.1, 'triangle', 0.3, sfxGain, 0.1); tone(1000, 0.18, 'triangle', 0.3, sfxGain, 0.2); },
  jump() { tone(250, 0.15, 'sine', 0.2, sfxGain, 0, 450); },
  hurt() { tone(200, 0.25, 'sawtooth', 0.3, sfxGain, 0, 80); },
  ui() { tone(520, 0.06, 'sine', 0.2); },
  quack() { tone(480, 0.12, 'sawtooth', 0.25, sfxGain, 0, 300); tone(420, 0.14, 'sawtooth', 0.25, sfxGain, 0.14, 250); }
};
export function startAmbient() {
  if (!ctx || ambient) return;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
  const g = ctx.createGain(); g.gain.value = 0.08; s.connect(f); f.connect(g); g.connect(sfxGain); s.start();
  ambient = { s, g };
  // «птицы» днём
  ambient.birds = setInterval(() => { if (Math.random() < 0.5) { const b = 1800 + Math.random() * 800; tone(b, 0.08, 'sine', 0.06); tone(b * 1.2, 0.08, 'sine', 0.06, sfxGain, 0.1); } }, 3500);
}
export function stopAmbient() { if (ambient) { try { ambient.s.stop(); } catch (e) {} clearInterval(ambient.birds); ambient = null; } }
export function setNightAmbient(night) { if (ambient) ambient.g.gain.value = night ? 0.12 : 0.07; }
const MELODY = [261, 329, 392, 523, 392, 329, 293, 349, 440, 587, 440, 349];
export function startMusic() {
  if (!ctx || musicTimer) return; step = 0;
  musicTimer = setInterval(() => {
    const n = MELODY[step % MELODY.length]; tone(n, 0.5, 'triangle', 0.5, musicGain);
    if (step % 4 === 0) tone(n / 2, 1.6, 'sine', 0.5, musicGain); step++;
  }, 420);
}
export function stopMusic() { clearInterval(musicTimer); musicTimer = null; }
