export class AudioSys {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.master = 0.7;
    this.volume = { master: 0.7, sfx: 0.8, ambient: 0.3 };
    // must be resumed on user gesture
  }
  init() {
    if (this.ctx) return;
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  }
  _noiseBurst(dur, filterFreq, vol = 0.3) {
    if (!this.ctx || !this.enabled) return;
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, sr * dur, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const filt = this.ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = filterFreq;
    const g = this.ctx.createGain(); g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    src.connect(filt).connect(g).connect(this.ctx.destination);
    src.start(); src.stop(this.ctx.currentTime + dur);
  }
  _tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null) {
    if (!this.ctx || !this.enabled) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, this.ctx.currentTime + dur);
    g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(); o.stop(this.ctx.currentTime + dur);
  }
  shot(type) {
    if (!this.enabled) return;
    const v = this.volume.sfx;
    if (type === 'pistol' || type === 'improvised') { this._noiseBurst(0.08, 3000, 0.35 * v); this._tone(220, 0.05, 'square', 0.15 * v, 80); }
    else if (type === 'rifle') { this._noiseBurst(0.1, 2500, 0.4 * v); this._tone(180, 0.08, 'sawtooth', 0.2 * v, 60); }
    else if (type === 'shotgun') { this._noiseBurst(0.18, 1200, 0.5 * v); this._tone(90, 0.15, 'sawtooth', 0.25 * v, 40); }
    else if (type === 'sniper') { this._noiseBurst(0.25, 2000, 0.55 * v); this._tone(140, 0.2, 'sawtooth', 0.28 * v, 50); }
  }
  reload() { this._tone(400, 0.05, 'square', 0.15); setTimeout(() => this._tone(600, 0.05, 'square', 0.15), 100); setTimeout(() => this._tone(800, 0.06, 'square', 0.18), 220); }
  hit() { this._tone(900, 0.06, 'square', 0.2, 500); }
  pickup() { this._tone(600, 0.05, 'sine', 0.15, 900); this._tone(900, 0.08, 'sine', 0.12, 1200); }
  chop() { this._noiseBurst(0.12, 800, 0.3); this._tone(200, 0.1, 'triangle', 0.15); }
  mine() { this._noiseBurst(0.1, 1500, 0.35); this._tone(500, 0.06, 'square', 0.15); }
  crate() { this._noiseBurst(0.2, 600, 0.25); this._tone(300, 0.1, 'triangle', 0.15); }
  hurt() { this._tone(140, 0.2, 'sawtooth', 0.3, 80); }
  footstep() { this._noiseBurst(0.04, 900, 0.08); }
  setVolume(name, v) {
    this.volume[name] = v;
    if (name === 'master') { this.master = v; this.enabled = v > 0; }
  }
}