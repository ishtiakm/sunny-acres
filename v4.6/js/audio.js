// Procedural sound effects. Everything is synthesised with the Web Audio API.
// Nothing is scheduled until a user gesture has unlocked the context (Safari and
// Chrome both require one), so sounds never pile up and burst out on resume.

const PENTATONIC = [0, 2, 4, 7, 9];
const semi = (n) => Math.pow(2, n / 12);

/* One tune per state: eight eighth notes per bar, in half tones above middle C. null is a rest. */
const _ = null;
const TUNES = [
  // Iowa: an easy walk in the morning.
  { bpm: 104, voice: 'triangle', bass: [0, 5, 7, 0, 9, 5, 7, 0], minor: [4], melody: [
    7, _, 9, 7, 4, _, 0, _, 5, _, 9, _, 12, _, 9, _, 11, _, 9, 7, 5, _, 2, _, 4, _, _, _, 7, _, _, _,
    12, _, 11, 9, 7, _, 4, _, 9, _, 7, 5, 9, _, 12, _, 11, 9, 7, _, 5, 4, 2, _, 0, _, 4, _, 0, _, _, _] },
  // Texas: a trotting horse.
  { bpm: 126, voice: 'sawtooth', bass: [7, 7, 0, 7, 7, 4, 2, 7], minor: [5], melody: [
    7, _, 7, 9, 11, _, 7, _, 14, _, 11, _, 7, _, _, _, 12, _, 12, 11, 9, _, 7, _, 11, _, 14, _, 11, _, _, _,
    7, _, 7, 9, 11, _, 14, _, 16, _, 14, _, 11, _, _, _, 9, _, 9, 11, 12, _, 9, _, 7, _, 11, _, 7, _, _, _] },
  // Florida: sun, sand and a soft swing.
  { bpm: 112, voice: 'sine', bass: [5, 2, 7, 0, 5, 9, 7, 0], minor: [1, 5], melody: [
    9, _, _, 12, _, _, 9, _, 5, _, _, 9, _, _, 5, _, 7, _, _, 11, _, _, 14, _, 12, _, _, 7, _, _, 4, _,
    9, _, _, 12, _, _, 17, _, 16, _, _, 12, _, _, 9, _, 11, _, 14, _, 11, _, 7, _, 12, _, _, _, 12, _, _, _] },
  // The road between the states.
  { bpm: 96, voice: 'triangle', bass: [0, 9, 5, 7], minor: [1], melody: [4, _, 7, _, 12, _, 7, _, 9, _, 4, _, 0, _, _, _, 5, _, 9, _, 12, _, 9, _, 11, _, 7, _, 7, _, _, _] },
  // The terrace at sunset: slow and soft, for people who sit.
  { bpm: 78, voice: 'sine', bass: [5, 4, 2, 7, 5, 9, 2, 0], minor: [1, 2, 5, 6], melody: [
    12, _, _, _, 9, _, 7, _, 11, _, _, _, 7, _, _, _, 9, _, _, 5, _, _, 2, _, 5, _, 7, _, _, _, _, _,
    12, _, _, _, 14, _, 12, _, 16, _, _, _, 12, _, _, _, 14, _, _, 9, _, _, 5, _, 7, _, 4, _, _, _, _, _] },
];

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.last = {};
    this.tune = null;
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

  /* ------------------------------------------------------------------ music */

  /** Chooses the tune: a number, or null for silence. `party` plays it faster, with drums. */
  play(tune, party = false) {
    if (tune === this.tune && party === this.party) return;
    this.tune = tune; this.party = party; this.beat = 0;
    this.when = this.ctx ? this.ctx.currentTime + 0.15 : 0;
  }
  /** Call often. Notes are planned a moment ahead, so the rhythm stays steady when a frame is late. */
  music(quiet) {
    const c = this.ctx;
    if (this.tune === null || !c || c.state !== 'running') return;
    const T = TUNES[this.tune], len = 60 / T.bpm / 2 / (this.party ? 1.22 : 1), v = this.muted ? 0 : quiet ? 0.45 : 1;
    if (this.when < c.currentTime) this.when = c.currentTime + 0.05;
    while (this.when < c.currentTime + 0.35) {
      const b = this.beat++, bar = Math.floor(b / 8) % T.bass.length, step = b % 8, note = T.melody[b % T.melody.length], at = this.when - c.currentTime;
      if (v) {
        if (note !== null) this.tone({ f: 261.63 * semi(note), at, dur: len * 1.7, vol: (T.voice === 'sawtooth' ? 0.022 : 0.05) * v, type: T.voice, attack: 0.012 });
        const root = 65.41 * semi(T.bass[bar]);
        if (step % 4 === 0) this.tone({ f: step ? root * 1.5 : root, at, dur: len * 3, vol: 0.075 * v, type: 'triangle', attack: 0.01 });
        if (step % 4 === 2) for (const k of [0, T.minor?.includes(bar) ? 3 : 4, 7]) this.tone({ f: root * 4 * semi(k), at, dur: len * 0.9, vol: 0.017 * v, type: 'triangle' });
        if (this.party || step % 2) this.noise({ at, dur: 0.04, vol: (this.party && step % 2 === 0 ? 0.05 : 0.018) * v, freq: 7500, type: 'highpass' });
        if (this.party && step % 4 === 0) this.tone({ f: 120, to: 48, at, dur: 0.14, vol: 0.16 * v });
      }
      this.when += len;
    }
  }

  /** Item pop. Climbs a pentatonic scale with `n`, so growing stacks sing upwards. */
  pop(n = 0, vol = 1) {
    if (!this.ready(vol < 1 ? 'popFar' : 'pop', 0.03)) return;
    const k = Math.max(0, Math.min(n, 14));
    const f = 275 * semi(PENTATONIC[k % 5] + 12 * Math.floor(k / 5));
    this.tone({ f: f * 0.72, to: f, dur: 0.13, vol: 0.26 * vol });
    this.tone({ f: f * 2, dur: 0.07, vol: 0.05 * vol, type: 'triangle' });
  }

  /** Something sizzles on a grill. */
  sizzle() { if (this.ready('sizzle', 0.5)) this.noise({ dur: 0.7, vol: 0.025, freq: 6200, q: 0.5 }); }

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

  /** One knock of a hammer on wood. */
  hammer() {
    if (!this.ready('hammer', 0.12)) return;
    this.tone({ f: 420, dur: 0.05, vol: 0.07, type: 'square', attack: 0.002 }); this.tone({ f: 190, dur: 0.08, vol: 0.12, type: 'triangle', attack: 0.002 });
  }

  ding() {
    if (!this.ready('ding', 0.5)) return;
    this.tone({ f: 1318.5, dur: 0.35, vol: 0.045 });
  }

  /** An empty van drives off. */
  sad() { if (!this.ready('horn', 0.6)) return; this.tone({ f: 330, to: 294, dur: 0.4, type: 'square', vol: 0.06, attack: 0.02 }); this.tone({ f: 262, to: 175, at: 0.42, dur: 0.75, type: 'square', vol: 0.06, attack: 0.02 }); }
  /** The truck's friendly two-note horn. */
  horn() {
    if (!this.ready('horn', 1)) return;
    for (const at of [0, 0.2]) for (const f of [349, 440]) this.tone({ f, at, dur: 0.16, vol: 0.06, type: 'square', attack: 0.01 });
  }

  /** The tunes of the truck: [note, start, length]. */
  honk(id) {
    if (!this.ready('honk', 1.2)) return;
    const N = { toot: [[349, 0, 0.16], [440, 0.22, 0.3]], polka: [[523, 0, 0.12], [392, 0.16, 0.08], [392, 0.26, 0.08], [440, 0.38, 0.12], [392, 0.54, 0.14], [494, 0.78, 0.12], [523, 0.94, 0.24]], bells: [[1047, 0, 0.4], [1319, 0.2, 0.4], [1568, 0.4, 0.4], [2093, 0.62, 0.7]], march: [[392, 0, 0.14], [523, 0.18, 0.14], [659, 0.36, 0.14], [784, 0.54, 0.3], [659, 0.88, 0.12], [784, 1.04, 0.4]] }[id];
    if (N) for (const [f, at, dur] of N) this.tone({ f, at, dur, vol: id === 'bells' ? 0.1 : 0.06, type: id === 'bells' ? 'sine' : 'square', attack: 0.01 }); else { this.tone({ f: 150, to: 205, dur: 0.35, vol: 0.09, type: 'sawtooth', attack: 0.08 }); this.tone({ f: 205, to: 120, at: 0.35, dur: 0.75, vol: 0.09, type: 'sawtooth', attack: 0.01 }); }
  }
  full() {
    if (!this.ready('full', 0.8)) return;
    this.tone({ f: 300, to: 210, dur: 0.16, vol: 0.18, type: 'triangle' });
  }

  /** A camera. */
  shutter() {
    if (!this.ready('shutter', 0.3)) return;
    this.tone({ f: 1500, to: 500, dur: 0.05, vol: 0.12, type: 'square' });
    this.tone({ f: 700, to: 1700, at: 0.09, dur: 0.05, vol: 0.09, type: 'square' });
  }
  click() {
    if (!this.ready('click', 0.03)) return;
    this.tone({ f: 620, to: 820, dur: 0.07, vol: 0.14 });
  }
}

export const audio = new AudioEngine();
