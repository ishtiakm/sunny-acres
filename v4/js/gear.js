// The tractor: bought once, it rides along on Rose's truck and works in every state with fields.
// A worker drives it over a whole field in one pass, and the player can take it for a ride.

import { WET, box, disc, dist, drawIcon, drawPerson, elastic, scaled, shadow, sprite } from './entities.js';
import { GEAR } from './rules.js';
import { drawNet } from './sea.js';
import { paintHelper } from './helpers.js';

const PARK = { x: 505, y: 562 }, LANE = 556, GATE = { x: 806, y: LANE }, BEHIND = 356;
const LOOK = [null, { a: '#a93a2b', b: '#e8503f', c: '#ff8a70' }, { a: '#2f7a3e', b: '#4fae5a', c: '#8fdc8a' }, { a: '#1f4f96', b: '#3f82dc', c: '#8fc0ff' }];

/** Facing right, wheels at (0, 0). The bigger models carry a trailer. */
function paint(c, lv) {
  const k = LOOK[lv];
  if (lv > 1) {                                        // the trailer
    const L = lv === 3 ? 74 : 54, X = -44 - L;
    box(c, '#6d7583', -48, -13, 16, 4, 2);
    box(c, '#8c5a2d', X, -34, L, 24, 4); box(c, '#c9955a', X, -36, L, 18, 4); for (let i = 1; i < L / 13; i++) box(c, '#a5753f', X + i * 13, -36, 2, 18, 0);
    if (lv === 3) { box(c, '#ffc93d', X, -39, L, 5, 2); box(c, k.b, X + 6, -28, L - 12, 6, 2); }
  }
  if (lv === 1) {
    box(c, k.a, -28, -34, 34, 24, 7); box(c, k.b, -28, -36, 34, 20, 7);
    box(c, k.a, 0, -36, 38, 25, 7); box(c, k.b, 0, -38, 36, 20, 7); box(c, k.c, 4, -36, 26, 4, 2); box(c, '#5b4a3a', -24, -42, 18, 8, 3);
  } else {
    box(c, k.a, -34, -44, 44, 34, 8); box(c, k.b, -34, -46, 44, 30, 8); box(c, k.a, 2, -46, lv === 3 ? 54 : 46, 34, 9); box(c, k.b, 2, -48, lv === 3 ? 52 : 44, 28, 9); box(c, k.c, 8, -45, 30, 5, 2.5);
    for (const x of [-32, 4]) box(c, '#3b3f4a', x, -88, 4, 44, 1.5);                     // the roof stands on four posts
    box(c, k.a, -40, -94, 56, 9, 4); box(c, k.c, -40, -96, 56, 6, 3);
    if (lv === 3) { disc(c, '#fff3b0', -30, -99, 4.5); disc(c, '#fff3b0', 8, -99, 4.5); box(c, '#ffc93d', 6, -34, 46, 5, 2); drawIcon(c, 'star', 30, -24, 0.6); }
  }
  const front = lv === 3 ? 56 : lv === 2 ? 48 : 38;
  box(c, '#6d7583', 20, lv === 1 ? -56 : -66, 5, 20, 2); disc(c, '#ffe58a', front, -28, 4);
  // The cutter in front is as wide as the machine is good.
  box(c, '#8b95a3', front, -11, 14, 5, 2); for (let i = 0; i < 2 + lv; i++) { c.fillStyle = lv === 3 ? '#ffc93d' : '#dfe3e8'; c.beginPath(); c.moveTo(front + 12, -20 + i * 5); c.lineTo(front + 24, -16 + i * 5); c.lineTo(front + 12, -14 + i * 5); c.fill(); }
}
const wheels = (lv) => [[-16, lv === 1 ? 16 : 20], [26, lv === 1 ? 10 : 12], ...(lv > 1 ? [[-66, 9]] : []), ...(lv === 3 ? [[-96, 9]] : [])];

export function drawTractor(ctx, x, y, lv, o = {}) {
  const { dir = 1, wheel = 0, who = null, load = 0, type = 'wheat', time = 0, s = 1 } = o, hop = o.moving ? Math.abs(Math.sin(wheel * 1.7)) * 1.6 : 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
  shadow(ctx, lv > 1 ? -20 : 0, 0, lv === 3 ? 90 : lv === 2 ? 72 : 46, 9, 0.24);
  if (lv > 1) for (let i = 0; i < Math.min(lv * 6, load); i++) drawIcon(ctx, type, -56 - (i % (lv === 3 ? 5 : 3)) * 13, -40 - Math.floor(i / (lv === 3 ? 5 : 3)) * 9 - hop, 0.85);
  if (who) { ctx.save(); ctx.translate(-14, (lv === 1 ? -24 : -28) - hop); ctx.scale(0.82, 0.82); ctx.beginPath(); ctx.rect(-30, -80, 60, 72); ctx.clip(); drawPerson(ctx, { x: 0, y: 0, vx: 0, vy: 0, fx: 0.8, fy: 0.3, walk: 0, moveAmt: 0, squash: 0, age: 9 + time, phase: 1 }, who, false); ctx.restore(); }
  sprite(ctx, `tractor|${lv}`, 0, -hop, -134, -106, 222, 112, (c) => paint(c, lv), false);
  if (lv === 1) for (let i = 0; i < Math.min(4, load); i++) drawIcon(ctx, type, -30 - i * 3, -40 - i * 6 - hop, 0.8);
  for (const [wx, r] of wheels(lv)) { disc(ctx, '#3b3f4a', wx, -r + 2, r); disc(ctx, r > 14 && lv === 3 ? '#ffc93d' : '#f3e6c8', wx, -r + 2, r * 0.52); ctx.strokeStyle = '#8b8371'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx - Math.cos(wheel) * r * 0.48, 2 - r - Math.sin(wheel) * r * 0.48); ctx.lineTo(wx + Math.cos(wheel) * r * 0.48, 2 - r + Math.sin(wheel) * r * 0.48); ctx.stroke(); }
  ctx.restore();
}
/** A machine in the shop, painted into a box of w by h. */
export function paintGear(c, kind, lv, w, h) {
  c.save(); c.translate(w / 2, h - 10);
  if (kind !== 'tractor' && kind !== 'nets') { if (lv) paintHelper(c, kind, lv, w - 6, h - 12); else { c.globalAlpha = 0.5; drawIcon(c, { sprinkler: 'rain', milker: 'milk', belt: 'basket', donkey: 'hand', wagon: 'table', skiff: 'fish' }[kind], 0, -h / 2 + 10, h / 34); } }
  else if (!lv) { c.globalAlpha = 0.5; drawIcon(c, kind === 'tractor' ? 'hand' : 'rod', 0, -h / 2 + 10, h / 34); }
  else if (kind === 'tractor') { const s = Math.min(w / (lv === 1 ? 100 : 206), h / 112); drawTractor(c, lv === 1 ? 0 : 28 * s, 0, lv, { s }); } else drawNet(c, 0, -h / 2 + 6, lv, 1, 0, Math.min(w / 118, h / 88));
  c.restore();
}

export class Tractor {
  constructor() { Object.assign(this, { ...PARK, path: [], state: 'park', who: null, rider: null, cargo: {}, dir: 1, wheel: 0, smoke: 0, plot: null, moving: false, age: 9, rest: 3 }); }
  get spec() { return GEAR.tractor.levels[this.lv - 1]; }
  get load() { let n = 0; for (const t in this.cargo) n += this.cargo[t]; return n; }
  get type() { return Object.keys(this.cargo).find((t) => this.cargo[t] > 0) || 'wheat'; }

  /* ----------------------------------------------------------------- work */

  /** The field that is worth a drive: enough is ripe, and somebody needs it. */
  target(w) {
    let best = null, top = 0;
    for (const t in w.plots) {
      if (WET.has(t)) continue;           // no tractor drives into a pond
      const p = w.plots[t], n = Math.min(p.ripeCount, this.spec.plants);
      if (n < Math.min(4, p.crops.length * 0.5)) continue;
      const s = w.shelves[t], room = (s?.space || 0) + w.targets().reduce((a, q) => a + (q.needs === t ? q.space : 0), 0);
      if (room < 4) continue;
      const v = Math.min(n, room) * (w.short(t) || w.machines.some((m) => w.short(m.makes) && m.ports.some((q) => q.needs === t)) ? 2 : 1);
      if (v > top) { top = v; best = p; }
    }
    return best;
  }
  /** Who should come over now: the driver, or somebody without a job and with empty hands. */
  driver(w) { return w.workers.find((x) => x.job?.k === 'tractor' && !x.dayOff) || (w.workers.some((x) => x.job?.k === 'tractor') ? null : w.workers.find((x) => !x.job && !x.dayOff && !x.away && !x.atTill && !x.load && !x.task) || null); }
  calls(w, x) { return this.state === 'park' && !this.rider && this.rest <= 0 && !!this.plot && this.wanted === x; }
  start(w, x) {
    const p = this.plot;
    if (!p) return;
    const l = p.x - p.w / 2 - 44, r = p.x + p.w / 2 + 44;
    this.who = x; x.driving = true; x.task = null; x.release();
    this.state = 'work'; this.edge = l;
    this.path = [{ x: l, y: LANE }, { x: l, y: p.y + 18 }, { x: r, y: p.y + 18, cut: true }, { x: r, y: LANE }];
    w.sfx('horn');
  }
  deliverPath(w) {
    if (this.lv === 1) return [{ ...GATE, drop: true }];
    // With a trailer it drives along the shelves.
    const stops = Object.keys(this.cargo).map((t) => w.shelves[t]).filter(Boolean).sort((a, b) => a.x - b.x);
    return [GATE, { x: 846, y: 400 }, { x: 860, y: BEHIND, drop: 'ports' }, ...stops.map((s) => ({ x: s.x, y: BEHIND, drop: s.type })), { x: 846, y: BEHIND }, GATE];
  }
  cut(w, x0, x1, p) {
    let n = this.done;
    for (const c of p.crops) if (c.ripe && !c.gold && n < this.spec.plants && c.x > Math.min(x0, x1) + 30 && c.x <= Math.max(x0, x1) + 30) { c.by?.release(); c.pick(w); n++; this.cargo[p.type] = (this.cargo[p.type] || 0) + 1; w.sfx('pop', n % 12, 0.5); }
    this.done = n;
  }
  /** Everything on the trailer flies to where it is needed. */
  drop(w, what) {
    let i = 0;
    for (const t in this.cargo) {
      if (typeof what === 'string' && what !== 'ports' && what !== t) continue;
      let n = this.cargo[t];
      if (what === 'ports') n = Math.min(n, w.targets().reduce((a, q) => a + (q.needs === t ? q.space : 0), 0));
      for (let j = 0; j < n; j++) w.world.fling(t, this.x - 60 * this.dir * (this.lv > 1 ? 1 : 0.3), this.y - 40, i++ * 0.045, what === 'ports');
      this.cargo[t] -= n;
      if (!this.cargo[t]) delete this.cargo[t];
    }
  }
  /** In the evening it rolls back to its place. */
  idle(dt, w) {
    this.lv = w.world.chest.own.tractor;
    if (!this.lv) return;
    this.age += dt;
    const d = dist(this.x, this.y, PARK.x, PARK.y), k = Math.min(1, 170 * dt / Math.max(d, 0.001));
    this.moving = d > 6;
    if (!this.moving) { Object.assign(this, PARK); this.dir = 1; return; }
    if (Math.abs(PARK.x - this.x) > 1) this.dir = PARK.x > this.x ? 1 : -1;
    this.x += (PARK.x - this.x) * k; this.y += (PARK.y - this.y) * k; this.wheel += 170 * dt / 13;
  }
  update(dt, w) {
    this.lv = w.world.chest.own.tractor;
    if (!this.lv) return;
    this.age += dt; this.rest -= dt;
    const x0 = this.x, y0 = this.y;
    if (this.rider) this.ride(dt, w);
    else if (this.state === 'park') {
      if ((this.think = (this.think || 0) - dt) <= 0) { this.think = 0.5; this.plot = this.target(w); this.wanted = this.plot && this.driver(w); }
    } else {
      const k = 0.85 + 0.05 * (this.who?.skill.field || 2), to = this.path[0];
      let step = this.spec.speed * k * dt * (to?.cut ? 0.72 : 1);
      if (!to) this.finish(w);
      else {
        const d = dist(this.x, this.y, to.x, to.y), q = Math.min(1, step / Math.max(d, 0.001));
        const nx = this.x + (to.x - this.x) * q, ny = this.y + (to.y - this.y) * q;
        if (to.cut) this.cut(w, this.x, nx, this.plot);
        this.x = nx; this.y = ny;
        if (q >= 1) { this.path.shift(); if (to.drop) this.drop(w, to.drop); if (!this.path.length && this.state === 'work') { this.state = 'bring'; this.path = this.load ? this.deliverPath(w) : []; this.path.push({ ...PARK }); } }
      }
      if (this.who) { this.who.x = this.x; this.who.y = this.y; this.who.busyT += dt; this.who.workT += dt; this.who.xp.field += dt; }
    }
    const v = Math.hypot(this.x - x0, this.y - y0) / Math.max(dt, 1e-4);
    this.moving = v > 12;
    if (Math.abs(this.x - x0) > 0.05) this.dir = this.x > x0 ? 1 : -1;
    this.wheel += (Math.abs(this.x - x0) + Math.abs(this.y - y0)) / 13;
    if (this.moving && (this.smoke -= dt) <= 0) { this.smoke = 0.16; w.steam(this.x + 22 * this.dir, this.y - (this.lv === 1 ? 60 : 72)); }
  }
  finish(w) {
    this.drop(w); this.done = 0; this.state = 'park'; this.plot = null; this.rest = 0.4; this.dir = 1;
    if (this.who) { Object.assign(this.who, { driving: false, idleT: 0, think: 0.2 }); this.who = null; }
  }

  /* ------------------------------------------------------------- for fun */

  near(w) { return !!this.lv && !this.rider && this.state === 'park' && dist(w.player.x, w.player.y, this.x, this.y) < 96; }
  mount(w) { if (!this.near(w)) return false; w.player.release(); this.rider = w.player; this.dir = w.player.fx < 0 ? -1 : 1; w.sfx('horn'); w.world.mark('rode'); return true; }
  dismount(w) {
    if (!this.rider) return;
    this.rider = null; this.done = 0; this.rest = 4;
    this.path = [{ ...PARK }]; this.state = 'bring';
    w.player.y += 30;
  }
  /** The player is on the seat: everything ripe under the wheels is picked and flies off at once. */
  ride(dt, w) {
    const p = this.rider;
    this.x = p.x; this.y = p.y;
    const reach = 40 + this.lv * 16;
    for (const t in w.plots) for (const c of w.plots[t].crops) if (c.ripe && !c.gold && dist(c.x, c.y, this.x, this.y) < reach) {
      const s = w.shelves[t], room = (s?.space || 0) + w.targets().reduce((a, q) => a + (q.needs === t ? q.space : 0), 0);
      if (room < 1) continue;
      c.by?.release(); c.pick(w); w.world.fling(t, c.x, c.y - 26); w.sfx('pop', this.n = ((this.n || 0) + 1) % 12, 0.6);
    }
  }
  /** Closing time. */
  park(w, quick = true) {
    this.rider = null;
    for (const t in this.cargo) { const s = w.shelves[t]; if (s) { const n = Math.min(s.space, this.cargo[t]); s.count += n; s.back += this.cargo[t] - n; } }
    this.cargo = {}; this.done = 0; this.state = 'park'; this.path = []; this.plot = null; this.rest = 3; if (quick) { Object.assign(this, PARK); this.dir = 1; }
    if (this.who) { this.who.driving = false; this.who = null; }
  }

  collect(add, ctx, w) {
    if (!this.lv) return;
    const s = elastic(this.age / 0.8), who = this.rider ? this.rider.look : this.who?.look;
    add(this.y + (this.rider ? 1 : 0), () => scaled(ctx, this.x, this.y, s, s, () => drawTractor(ctx, this.x, this.y, this.lv, { dir: this.dir, wheel: this.wheel, moving: this.moving, who, load: this.load, type: this.type, time: w.time })));
  }
}
