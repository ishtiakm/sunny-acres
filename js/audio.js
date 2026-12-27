// Procedural sound effects. Everything is synthesised with the Web Audio API.
// Nothing is scheduled until a user gesture has unlocked the context (Safari and
// Chrome both require one), so sounds never pile up and burst out on resume.

const PENTATONIC = [0, 2, 4, 7, 9];
const semi = (n) => Math.pow(2, n / 12);

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.last = {};
  }

  /** Call from a pointer/keyboard handler. Safe to call repeatedly. */
  unlock() {
    if (!this.ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch { return; }
      const c = this.ctx;
      this.master = c.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 5;
      this.master.connect(comp).connect(c.destination);

      this.noiseBuf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state !== 'running') this.ctx.resume()?.catch?.(() => {});
  }

  setMuted(m) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.015);
  }

  /** True when a sound may play now; `gap` rate-limits repeated sounds by name. */
  ready(name, gap = 0) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return false;
    const now = this.ctx.currentTime;
    if (now - (this.last[name] ?? -1) < gap) return false;
    this.last[name] = now;
    return true;
  }

  tone({ f, to = f, at = 0, dur = 0.12, type = 'sine', vol = 0.2, attack = 0.004 }) {
    const c = this.ctx, t = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise({ at = 0, dur = 0.1, vol = 0.1, freq = 3000, q = 0.8, type = 'bandpass' }) {
    const c = this.ctx, t = c.currentTime + at;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  /** Item pop. Climbs a pentatonic scale with `n`, so growing stacks sing upwards. */
  pop(n = 0, vol = 1) {
    if (!this.ready(vol < 1 ? 'popFar' : 'pop', 0.03)) return;
    const k = Math.max(0, Math.min(n, 14));
    const f = 275 * semi(PENTATONIC[k % 5] + 12 * Math.floor(k / 5));
    this.tone({ f: f * 0.72, to: f, dur: 0.13, vol: 0.26 * vol });
    this.tone({ f: f * 2, dur: 0.07, vol: 0.05 * vol, type: 'triangle' });
  }

  /** Cash register "ka-ching". */
  chime() {
    if (!this.ready('chime', 0.08)) return;
    this.noise({ dur: 0.05, vol: 0.16, freq: 4200 });
    this.tone({ f: 1568, at: 0.05, dur: 0.38, vol: 0.13, type: 'triangle' });
    this.tone({ f: 2093, at: 0.12, dur: 0.5, vol: 0.13, type: 'triangle' });
    this.tone({ f: 4186, at: 0.12, dur: 0.25, vol: 0.03 });
  }

  /** Fast coin tick; `p` from 0 to 1 raises the pitch as a pad fills. */
  tick(p = 0) {
    if (!this.ready('tick', 0.045)) return;
    this.tone({ f: 1350 + p * 900, dur: 0.045, vol: 0.075, type: 'square', attack: 0.001 });
    this.tone({ f: 2700 + p * 1800, dur: 0.06, vol: 0.05 });
  }

  cash(n = 0) {
    if (!this.ready('cash', 0.035)) return;
    const f = 780 * semi(PENTATONIC[n % 5] + (Math.floor(n / 5) % 3) * 4);
    this.tone({ f, to: f * 1.25, dur: 0.09, vol: 0.13, type: 'triangle' });
  }

  /** Major-chord fanfare for a new zone. */
  fanfare() {
    if (!this.ready('fanfare', 0.3)) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone({ f, at: i * 0.09, dur: 0.24, vol: 0.17, type: 'triangle' });
      this.tone({ f: f / 2, at: i * 0.09, dur: 0.2, vol: 0.07, type: 'square' });
    });
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f) =>
      this.tone({ f, at: 0.4, dur: 0.95, vol: 0.1, type: 'triangle', attack: 0.015 }));
    this.noise({ at: 0.4, dur: 0.4, vol: 0.05, freq: 7000, type: 'highpass' });
  }

  upgrade() {
    if (!this.ready('upgrade', 0.1)) return;
    [659.25, 830.6, 987.77].forEach((f, i) => this.tone({ f, at: i * 0.06, dur: 0.22, vol: 0.16, type: 'triangle' }));
  }

  ding() {
    if (!this.ready('ding', 0.5)) return;
    this.tone({ f: 1318.5, dur: 0.35, vol: 0.045 });
  }

  /** Friendly two-note vehicle horn. */
  horn() {
    if (!this.ready('horn', 1)) return;
    for (const at of [0, 0.2]) for (const f of [349, 440]) this.tone({ f, at, dur: 0.16, vol: 0.06, type: 'square', attack: 0.01 });
  }

  full() {
    if (!this.ready('full', 0.8)) return;
    this.tone({ f: 300, to: 210, dur: 0.16, vol: 0.18, type: 'triangle' });
  }

  click() {
    if (!this.ready('click', 0.03)) return;
    this.tone({ f: 620, to: 820, dur: 0.07, vol: 0.14 });
  }
}

export const audio = new AudioEngine();
