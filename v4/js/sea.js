// Florida: the sea, Rosa's boat, fishing by hand, and what happens to fresh goods at sunset.
// Dock is the boat of one farm. Plans adds weather, news and orders to the World.

import { LOOKS, Machine, TAU, box, clamp, disc, dist, drawIcon, label, rand, sprite } from './entities.js';
import { BOAT_REST, CATCH_SKILL, COLLECTION, CONTRACT, EFFECT, FINDS, FRESH, GEAR, HALF, HAND_FISH, TRIPS, WEATHER, WEATHER_BAG } from './rules.js';
import { BOTTLES, CLIENTS, NEWS } from './texts.js';
import { Days } from './days.js';

/** Where things are, measured on the farm. The sea fills the lower left corner. */
export const BAY = { x: 0, y: 628, w: 420, h: 450, pier: 800, end: 178 };
export const SPOT = { x: 222, y: 802 };
const HOME = { x: 268, y: 752 }, FLOAT = { x: 118, y: 792 };

/** The outline of the sea, `d` pixels wider: a strip along the whole left side, and the bay with the pier. */
export function coast(ctx, d) {
  ctx.beginPath(); ctx.moveTo(-90, 318 - d); ctx.lineTo(40, 318 - d);
  ctx.bezierCurveTo(130 + d, 316 - d, 158 + d, 370, 150 + d, 450); ctx.bezierCurveTo(140 + d, 560, 190 + d, 600 - d, 290 + d, 628 - d);
  ctx.bezierCurveTo(400 + d, 660 - d, 424 + d, 700, 420 + d, 800); ctx.bezierCurveTo(414 + d, 900, 436 + d, 960, 416 + d, 1078 + d); ctx.lineTo(-90, 1078 + d); ctx.closePath();
}
/** Where nobody can walk. The crab traps stand on boards, so there is a way to them. */
export const deepSea = (traps) => [
  { x: 0, y: 340, w: 128, h: 300 }, { x: 0, y: 640, w: 384, h: 126 }, { x: 0, y: BAY.pier - 40, w: BAY.end - 14, h: 80 },
  ...(traps ? [{ x: 0, y: BAY.pier + 32, w: 150, h: 244 }, { x: 150, y: BAY.pier + 32, w: 254, h: 40 }] : [{ x: 0, y: BAY.pier + 32, w: 404, h: 244 }]),
];

/** Rosa's boat. With a captain it sails again and again until sunset. What it brings goes where it is needed most. */
export class Dock extends Machine {
  constructor(id, def, x, y, instant) {
    super({ id, kind: 'dock', name: def.name, x, y, makes: 'boat', brings: 'snapper', rate: 2, outX: x + 45, outY: y - 6, outCap: 0 }, instant);
    this.solid = { x: x - 44, y: y - 46, w: 40, h: 26 };
    this.rest = 0;                   // seconds until the crew is ready again
    this.out = 0;                    // seconds left of this trip
    this.long = 1;
    this.load = {};                  // how much of what is on board
  }
  get busy() { return false; }
  update(dt, w) {
    super.update(dt, w);
    const W = w.world, cap = this.captain(w);
    if (this.out > 0) {
      const was = this.out;
      this.out -= dt;
      if (was > 4 && this.out <= 4) W.events.push({ type: 'boat', way: 'home', trip: W.trips });
      if (this.out <= 0) this.land(w);
      return;
    }
    if (this.rest > 0) { this.rest -= dt; return; }
    if (cap && !cap.load && !cap.incoming && !cap.dayOff && W.t > 4 && W.t + this.trip(w, W.trip) < W.dayLen - 1) this.sail(w, cap);
  }
  /** Home again: the crew carries everything ashore. */
  land(w) {
    const W = w.world, c = w.workers.find((x) => x.away), n = this.total;
    this.out = 0; this.rest = BOAT_REST;
    for (const t in this.load) for (let i = 0; i < this.load[t]; i++) { w.made(t); w.stow(t, this.outX - 60, this.y - 20, i * 0.05); }
    W.lv.catch = (W.lv.catch || 0) + n; w.today.landed = (w.today.landed || 0) + n;
    if (c) { Object.assign(c, { away: false, x: w.ox + 300, y: BAY.pier }); c.happyT = 2; c.xp.field += this.long; }
    this.hop = 1;
    W.events.push({ type: 'catch', n, load: { ...this.load }, name: c?.name || 'The boat', first: W.trips === 1 });
    this.load = {};
  }
  get total() { return Object.values(this.load).reduce((a, n) => a + n, 0); }
  /** How long one trip takes. */
  trip(w, id) { return TRIPS[id].time * EFFECT.engine ** w.count('dock', 'engine'); }
  /** Trips in one market. */
  runs(w, id) { return Math.floor((w.world.dayLen - 5 + BOAT_REST) / (this.trip(w, id) + BOAT_REST)); }
  captain(w) { return w.workers.find((x) => x.job?.k === 'machine' && x.job.id === 'dock'); }
  /** What a trip brings home. */
  guess(w, id, cap = this.captain(w)) {
    const net = w.world.chest.own.nets, k = (CATCH_SKILL[0] + CATCH_SKILL[1] * (cap ? cap.skill.field : 2)) * (1 + (net ? GEAR.nets.levels[net - 1].fish : 0) + w.count('dock', 'bait') * EFFECT.bait);
    return Object.fromEntries(Object.entries(TRIPS[id].catch).filter(([t]) => w.shelves[t]).map(([t, n]) => [t, Math.max(1, Math.round(n * k))]));
  }
  sail(w, cap) {
    const W = w.world, id = TRIPS[W.trip] ? W.trip : 'near';
    W.trips = W.sailed === W.day ? W.trips + 1 : 1; W.sailed = W.day;
    this.load = this.guess(w, id, cap);
    this.out = this.long = this.trip(w, id);
    this.where = id;
    cap.release(); cap.task = null; cap.away = true;
    W.events.push({ type: 'boat', way: 'out', trip: W.trips });
  }
  pack() { return this.out ? { out: Math.max(0.1, Math.round(this.out * 10) / 10), long: this.long, load: { ...this.load }, where: this.where } : null; }
  /** Goes on with a trip from a save. Without a captain the catch is simply ashore. */
  unpack(s, w) {
    if (!s || !TRIPS[s.where] || !(s.out > 0 && s.out < 60 && s.long >= s.out && s.long < 60) || !s.load || typeof s.load !== 'object') return;
    const load = Object.fromEntries(['snapper', 'fish', 'shrimp', 'crab'].filter((t) => w.shelves[t] && Number.isInteger(s.load[t]) && s.load[t] > 0 && s.load[t] < 200).map((t) => [t, s.load[t]]));
    const cap = this.captain(w);
    Object.assign(this, { out: s.out, long: s.long, load, where: s.where });
    if (cap) cap.away = true;
  }

  /* --------------------------------------------------------------- drawing */

  /** Where the boat is right now: { x, y, dir, s, fish }. `fish` runs from 0 to 1 while the net is out. */
  get place() {
    const p = this.out ? 1 - this.out / this.long : 0, go = this.out ? clamp(Math.min(p / 0.32, (1 - p) / 0.3), 0, 1) : 0;
    const e = go * go * (3 - 2 * go), way = ROUTE[this.where] || ROUTE.near, back = p > 0.5;
    let i = 0, d = e * way.long;
    while (i < way.legs.length - 1 && d > way.legs[i]) d -= way.legs[i++];
    const a = way.pts[i], b = way.pts[i + 1], k = clamp(d / way.legs[i], 0, 1), left = b.x < a.x;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dir: go >= 1 ? way.look : (left ? -1 : 1) * (back ? -1 : 1), s: 1 - (1 - way.s) * e, fish: go >= 1 ? clamp((p - 0.32) / 0.38, 0, 1) : 0, go };
  }
  drawFloor() { /* nothing lies on the ground here */ }
  drawLack() { /* the boat needs no goods */ }
  collect(add, ctx, w) {
    add(this.y - 20, () => sprite(ctx, `pier|${LOOKS.key(this)}`, this.x, this.y, -64, -108, 82, 96, (c) => LOOKS.pier(c, this)));
    if (this.lv) for (const px of this.lv === 1 ? [96] : [40, 136, 232]) add(this.y + 20, () => sprite(ctx, `pierL|${this.lv}`, this.x - px - 10, this.y + 24, -20, -84, 40, 92, (c) => LOOKS.pierLamp(c, this)));
    const at = this.place, x = w.ox + at.x, y = at.y + Math.sin(w.time * 1.8) * 2.5, net = w.world.chest.own.nets;
    add(at.y, () => {
      if (at.go > 0.03 && at.go < 1) drawWake(ctx, x, y, at, w.time);
      if (at.fish) this.drawCatch(ctx, x, y, at, net, w.time);
      ctx.save(); ctx.translate(x, y); ctx.scale(at.s, at.s);
      drawBoat(ctx, 0, 0, w.time, this.out ? at.dir : 1, this, 1);
      ctx.restore();
    });
  }
  /** The net flies out, sinks, and comes up full of jumping fish. */
  drawCatch(ctx, x, y, at, net, t) {
    const f = at.fish, s = at.s * (0.62 + net * 0.13), nx = x + at.dir * (78 + net * 8) * at.s, sea = y + 12 * at.s, side = x + at.dir * 40 * at.s, top = y - 60 * at.s;
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2.4;
    for (const k of [0, 0.5]) { const r = ((t * 0.5 + k) % 1) * 34 * s + 10; ctx.globalAlpha = 1 - ((t * 0.5 + k) % 1); ctx.beginPath(); ctx.ellipse(nx, sea, r, r * 0.4, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
    const up = f < 0.14 ? f / 0.14 : f > 0.6 ? (f - 0.6) / 0.4 : -1;
    if (up < 0) { ctx.strokeStyle = '#5b463c'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(side, top); ctx.quadraticCurveTo(nx, sea - 40, nx + Math.sin(t * 5) * 2, sea); ctx.stroke(); disc(ctx, '#e8503f', nx, sea - 2, 4.5 * s); return; }
    const full = f > 0.5, X = full ? nx : side + (nx - side) * up, Y = full ? sea - up * 62 * s : top - Math.sin(up * Math.PI) * 34 + (sea - top) * up;
    ctx.strokeStyle = '#5b463c'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(side, top); ctx.lineTo(X, Y - 34 * s); ctx.stroke();
    drawNet(ctx, X, Y, net, full ? 1 : 0, t, s);
  }
}

const route = (pts, s, look) => { const legs = pts.slice(1).map((p, i) => dist(p.x, p.y, pts[i].x, pts[i].y)); return { pts, legs, long: legs.reduce((a, b) => a + b, 0), s, look }; };
/** The way to each fishing place. All of them are in sight; the deep sea is far away, so the boat looks small. */
const ROUTE = {
  near: route([HOME, { x: 190, y: 706 }, { x: 116, y: 692 }], 0.95, -1),
  reef: route([HOME, { x: 170, y: 690 }, { x: 88, y: 610 }, { x: 84, y: 540 }], 0.78, 1),
  deep: route([HOME, { x: 170, y: 690 }, { x: 78, y: 590 }, { x: 66, y: 400 }], 0.52, 1),
};
/** A net of size 0 to 3 around (x, y). `fill` of 1 shows fish that jump in it. */
export function drawNet(ctx, x, y, lv, fill, t, s = 1) {
  const [rope, rim, W] = [['#b9a07a', '#8c5a2d', 26], ['#4b7f96', '#a5753f', 34], ['#3f8f6a', '#e8503f', 44], ['#d99a22', '#2f6fae', 54]][lv];
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (fill) for (let i = 0; i < 4 + lv * 3; i++) drawIcon(ctx, 'snapper', Math.sin(i * 2.4) * W * 0.62, 6 - (i % 3) * 9 + Math.sin(t * 9 + i * 1.7) * 5, 0.75, Math.sin(t * 7 + i) * 0.5);
  ctx.strokeStyle = rope; ctx.lineWidth = 2.2; ctx.beginPath();
  for (let i = -3; i <= 3; i++) { ctx.moveTo(i * W / 3, -18); ctx.quadraticCurveTo(i * W / 3.2, 16, i * 3, 28); }
  for (let j = 0; j < 4; j++) { const r = W * (1 - j * 0.17); ctx.moveTo(-r, -8 + j * 10); ctx.quadraticCurveTo(0, 2 + j * 11, r, -8 + j * 10); }
  ctx.stroke();
  ctx.strokeStyle = rim; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.ellipse(0, -18, W, 8, 0, 0, TAU); ctx.stroke();
  if (lv > 1) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; disc(ctx, lv === 3 ? '#ffc93d' : '#fff', Math.cos(a) * W, -18 + Math.sin(a) * 8, 5); }
  if (lv === 3) for (const d of [-1, 1]) { ctx.fillStyle = '#e8503f'; ctx.beginPath(); ctx.moveTo(d * W, -44); ctx.lineTo(d * W + 17, -37); ctx.lineTo(d * W, -30); ctx.fill(); box(ctx, '#7a5636', d * W - 1.5, -46, 3, 28, 1); }
  ctx.restore();
}

/** Foam that trails behind the boat. */
function drawWake(ctx, x, y, at, t) {
  ctx.save(); ctx.translate(x, y + 12 * at.s); ctx.scale(-at.dir * at.s, at.s); ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const k = (t * 0.9 + i / 5) % 1; ctx.globalAlpha = 0.75 * (1 - k); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4 - k * 2; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(44 + k * 66, s * (3 + k * 15)); ctx.lineTo(62 + k * 72, s * (6 + k * 21)); ctx.stroke(); } }
  ctx.restore();
}
/** Everything that lives on the water: moving waves, light on the sea, and dolphins in the evening. */
export function drawWater(ctx, w) {
  const t = w.time, x0 = w.ox, eve = w.world.phase === 'evening' || w.world.trading && w.world.t > w.world.dayLen - 45;
  ctx.save(); ctx.translate(x0, 0); coast(ctx, -4); ctx.clip();
  // Long waves roll towards the beach.
  for (let i = 0; i < 7; i++) {
    const k = ((t * 0.045 + i / 7) % 1), y = 330 + k * 760, a = Math.sin(k * Math.PI);
    ctx.strokeStyle = `rgba(255,255,255,${0.42 * a})`; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-20, y);
    for (let x = 0; x <= 440; x += 40) ctx.quadraticCurveTo(x + 10, y - 9 + Math.sin(t * 1.4 + x * 0.03 + i) * 5, x + 40, y + Math.sin(t + x * 0.02 + i) * 6);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 15; i++) { const wx = (i * 83) % 380 + Math.sin(t * 0.8 + i) * 9, wy = 360 + (i * 97) % 690 + Math.sin(t * 1.6 + i) * 2; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 9, wy - 6, wx + 18, wy); ctx.quadraticCurveTo(wx + 27, wy - 6, wx + 36, wy); ctx.stroke(); }
  if (eve) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) disc(ctx, `rgba(255,170,90,${0.1 + 0.07 * Math.sin(t * 2 + i)})`, 90 + Math.sin(t * 0.7 + i * 2) * 30, 370 + i * 74, 70 - i * 3, 7); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
  // Dolphins jump now and then, and much more often when the sun goes down.
  const every = eve ? 6 : 34, n = Math.floor(t / every), k = (t % every) / 1.5, X = x0 + [40, 60, 30][n % 3], Y = [560, 660, 470][n % 3];
  for (const d of [0, 0.28]) {
    const p = k - d;
    if (p <= 0 || p >= 1) continue;
    const x = X + p * 74 - d * 50, y = Y - Math.sin(p * Math.PI) * 48 + d * 40;
    ctx.save(); ctx.translate(x, y); ctx.rotate((p - 0.5) * 2); ctx.beginPath(); ctx.fillStyle = '#5d86a8'; ctx.ellipse(0, 0, 21, 8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(-31, -8); ctx.lineTo(-28, 5); ctx.fill(); ctx.beginPath(); ctx.moveTo(-5, -6); ctx.lineTo(-7, -17); ctx.lineTo(6, -6); ctx.fill(); ctx.beginPath(); ctx.ellipse(22, 1.5, 7, 3, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#d9ebf5'; ctx.beginPath(); ctx.ellipse(3, 4, 14, 3.4, 0, 0, TAU); ctx.fill(); disc(ctx, '#2b3a48', 14, -2, 1.7); ctx.restore();
    if (p < 0.2 || p > 0.8) { ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(X - d * 50 + (p < 0.5 ? 0 : 74) + (i - 2) * 8, Y + d * 40 - (i % 2) * 8 - 3, 3.4, 0, TAU); ctx.fill(); } }
  }
}
const gull = (ctx, x, y, s, t) => { const f = Math.sin(t * 9) * 6; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4.4 * s; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - 15 * s, y - f * s); ctx.quadraticCurveTo(x - 6 * s, y - 7 * s, x, y); ctx.quadraticCurveTo(x + 6 * s, y - 7 * s, x + 15 * s, y - f * s); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y + 1, 5 * s, 3.6 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffb02e'; ctx.beginPath(); ctx.arc(x + 5.6 * s, y + 1, 1.8 * s, 0, TAU); ctx.fill(); };
/** Gulls over the bay. They follow the boat when it comes home full. */
export function drawAir(ctx, w) {
  const t = w.time, d = w.machines.find((m) => m.kind === 'dock'), x0 = w.ox;
  if (d?.out && d.out < d.long * 0.34) { const at = d.place; for (let i = 0; i < 5; i++) { const a = t * 1.3 + i * 1.26; gull(ctx, x0 + at.x - at.dir * 34 + Math.cos(a) * (44 + i * 5), at.y - 96 * at.s + Math.sin(a * 1.4) * 17 + (i % 2) * 12, 0.85, t + i); } }
  else for (let i = 0; i < 3; i++) gull(ctx, x0 + 40 + ((t * 21 + i * 170) % 330), 520 + i * 90 + Math.sin(t + i) * 14, 0.8, t * 0.7 + i);
}

export function drawBoat(ctx, x, y, t, dir = 1, b = {}, rough = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * (1.3 + rough * 0.2)) * 0.03 * rough); ctx.scale(dir, 1);
  sprite(ctx, `boat|${LOOKS.key(b)}`, 0, 0, ...LOOKS.boatSize, (c) => LOOKS.boat(c, b), false);
  ctx.restore();
}

/* ---------------------------------------------------------- fishing by hand */

export class Rod {
  constructor() { this.t = 0; this.next = 1.5; this.dip = 0; this.on = false; this.msg = 0; }
  update(dt, w) {
    const p = w.player, x = w.ox + SPOT.x, on = dist(p.x, p.y, x, SPOT.y) < 46 && Math.hypot(p.vx, p.vy) < 30 && !p.full;
    if (on !== this.on) { this.on = on; this.t = 0; this.dip = 0; this.next = rand(...HAND_FISH.wait); }
    if (!on) return;
    p.fx = -1; p.fy = 0.2;
    if (this.dip > 0) { this.dip -= dt; if (this.dip <= 0) { this.t = 0; this.next = rand(...HAND_FISH.wait); } return; }
    this.t += dt;
    if (this.t > this.next) { this.dip = HAND_FISH.dip; w.sfx('pop', 0); }
  }
  /** A tap. Returns true when it was meant for the rod. */
  pull(w) {
    if (!this.on) return false;
    const x = w.ox + FLOAT.x;
    if (this.dip > 0) {
      for (let i = 0; i < HAND_FISH.n && !w.player.full; i++) { w.player.receive(w, 'fish', x, FLOAT.y, false); w.made('fish'); }
      w.puff(x, FLOAT.y, 9, '#d9f3ff');
      w.world.mark('fished');
      if (Math.random() < HAND_FISH.rare) this.find(w, x);
    } else w.float('Too early!', w.player.x, w.player.y - 86, '#c94a38', 18);
    this.dip = 0; this.t = 0; this.next = rand(...HAND_FISH.wait);
    return true;
  }
  /** Something rare on the hook. What is still missing comes more often. */
  find(w, x) {
    const W = w.world, { finds } = W.chest, all = Object.keys(FINDS), missing = all.filter((k) => !finds[k]), list = missing.length && Math.random() < 0.65 ? missing : all;
    const id = list[Math.floor(Math.random() * list.length)], first = !finds[id];
    finds[id] = (finds[id] || 0) + 1;
    w.puff(x, FLOAT.y - 6, 26, '#e8f8ff'); W.ring(x, FLOAT.y); W.confetti(x, FLOAT.y - 60, 26);
    W.send(id, x, FLOAT.y, { x: w.player.x, y: w.player.y - 70 }, () => {}, { dur: 0.95, h: 130, s: 1.9 });
    if (FINDS[id].prize) W.toFund(FINDS[id].prize, { x, y: FLOAT.y - 30 }, 'fish');
    W.events.push({ type: 'find', id, first, text: id === 'bottle' ? BOTTLES[(finds[id] - 1) % BOTTLES.length] : '' });
    if (!W.chest.full && all.every((k) => finds[k])) { W.chest.full = true; W.chest.fund += COLLECTION; W.events.push({ type: 'collection', n: COLLECTION }); }
  }
  draw(ctx, w) {
    const X = w.ox + SPOT.x, t = w.time;
    ctx.setLineDash([9, 7]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(X, SPOT.y + 4, 34, 18, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    if (!this.on) { drawIcon(ctx, 'rod', X, SPOT.y - 6 + Math.sin(t * 3) * 3, 1.1); return; }
    const p = w.player, fx = w.ox + FLOAT.x, down = this.dip > 0, fy = FLOAT.y + (down ? 7 + Math.sin(t * 30) * 2 : Math.sin(t * 2.4) * 2);
    ctx.lineCap = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#7a5636'; ctx.beginPath(); ctx.moveTo(p.x - 8, p.y - 26); ctx.lineTo(p.x - 52, p.y - 66); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(p.x - 52, p.y - 66); ctx.quadraticCurveTo(p.x - 80, p.y - 30, fx, fy - 6); ctx.stroke();
    if (down) { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; for (const r of [14, 24]) { ctx.beginPath(); ctx.ellipse(fx, FLOAT.y + 6, r + Math.sin(t * 20) * 2, r * 0.45, 0, 0, TAU); ctx.stroke(); } }
    disc(ctx, '#fff', fx, fy, 7); ctx.fillStyle = '#e8412f'; ctx.beginPath(); ctx.arc(fx, fy, 7, Math.PI, 0); ctx.fill();
    if (down) { box(ctx, '#fff', fx - 38, fy - 58, 76, 32, 16); box(ctx, '#e8412f', fx - 35, fy - 55, 70, 26, 13); label(ctx, 'TAP!', fx, fy - 41, 17, '#fff'); }
  }
}

/* ------------------------------------------------- weather, news and orders */

const FAIR = { name: 'Sunny', icon: 'sun', sea: 'calm', chance: 0, crowd: 1, types: [] };

export class Plans extends Days {
  setupPlans() {
    this.skies = {};                 // weather by day
    this.news = {};                  // news by day
    this.trip = 'near';
    this.tripDay = 0;                // the day the player chose a trip
    this.sailed = 0;                 // the day the boat last went out
    this.trips = 0;                  // how often it went out on that day
    this.offers = [];
    this.contract = null;
  }
  get sea() { return this.farm?.bay ? SEA : null; }
  weather(day = this.day) { return this.skies[day] || null; }
  get sky() { return this.has('weather') ? WEATHER[this.weather()] || FAIR : FAIR; }
  /** The goods that people want more than usual on a day, only those on the shelves. */
  wanted(day) {
    if (!this.has('news')) return [];
    const w = WEATHER[this.weather(day)]?.types || [], n = NEWS.find((x) => x.id === this.news[day])?.types || [];
    return [...new Set([...w, ...n])].filter((t) => this.farm.shelves[t]);
  }
  /** One line about a day, or null when there is nothing to prepare for. */
  notice(day) {
    if (!this.has('weather') || !this.weather(day)) return null;
    const n = NEWS.find((x) => x.id === this.news[day]), sky = WEATHER[this.weather(day)];
    return { sky, icon: n ? 'news' : sky.icon, text: n ? n.text : sky.name, types: this.wanted(day) };
  }
  newSky() {
    if (!this.has('weather')) return;
    for (let d = this.day; d <= this.day + 1; d++) {
      if (!this.skies[d]) this.skies[d] = this.level.weather?.[d - 1] || WEATHER_BAG[Math.floor(rand(0, WEATHER_BAG.length))];
      if (d < 2 || this.news[d] !== undefined || !this.has('news')) continue;
      const goods = Object.keys(this.farm.shelves), list = NEWS.filter((n) => n.id !== this.news[d - 1] && n.types.every((t) => goods.includes(t)));
      this.news[d] = !WEATHER[this.skies[d]].types.length && list.length && Math.random() < 0.6 ? list[Math.floor(rand(0, list.length))].id : '';
    }
  }
  chooseTrip(id) { if (!TRIPS[id]) return; this.trip = id; this.tripDay = this.day; this.mark('trip'); }

  /* ---------------------------------------------------------------- orders */

  newOffers() {
    this.offers = [];
    if (!this.has('contracts') || this.contract) return;
    const f = this.farm, types = Object.keys(f.shelves), last = f.yesterday || f.today, used = new Set();
    for (let i = 0; i < CONTRACT.offers && used.size < types.length; i++) {
      const list = types.filter((t) => !used.has(t)), type = list[Math.floor(rand(0, list.length))], days = Math.round(rand(CONTRACT.days[0], CONTRACT.days[1]));
      used.add(type);
      const ease = Math.max(0.35, 1 - (this.lv.failed || 0) * 0.2 - Math.max(0, this.day - 4) * 0.1);      // nobody gets stuck
      const daily = Math.max(12, last.sold[type] || 0), n = Math.max(6, Math.round(daily * ease * CONTRACT.size * (0.55 + days * 0.45))), k = rand(...CONTRACT.pay) + (days === 1 ? 0.15 : 0);
      const pay = Math.round(n * f.price(type, 1) * k / 5) * 5;
      this.offers.push({ who: CLIENTS[(this.day * 3 + i + this.level.n) % CLIENTS.length], type, n, days, pay, fine: Math.round(pay * CONTRACT.fine / 5) * 5, times: Math.round(k * 10) / 10 });
    }
  }
  sign(i) {
    const o = this.offers[i];
    if (!o || this.contract) return false;
    this.contract = { ...o, got: 0, until: this.day + o.days - 1, first: true };
    this.offers = [];
    this.mark('signed');
    return true;
  }
  /** Goods on their way to a shelf may go into the order instead. */
  packs(type, shelf) {
    const c = this.contract;
    if (!c || c.type !== type || c.got >= c.n || (!c.first && shelf.count < shelf.cap * 0.5)) return false;
    if (++c.got >= c.n) this.fulfil();
    return true;
  }
  /** Takes what is on the shelf right now. */
  packShelf() {
    const c = this.contract, s = c && this.farm.shelves[c.type];
    if (!s) return;
    while (s.count > 0 && c.got < c.n) { s.count--; c.got++; }
    if (c.got >= c.n) this.fulfil();
  }
  fulfil() {
    const c = this.contract;
    this.contract = null;
    this.money += c.pay; this.farm.today.earned += c.pay; this.lv.earned += c.pay; this.lv.contracts++;
    this.events.push({ type: 'contract', ok: true, pay: c.pay, who: c.who });
  }
  contractNight() {
    const c = this.contract;
    if (!c || this.day < c.until) return;
    this.contract = null; this.lv.failed++;
    const fine = Math.min(this.money, c.fine);
    this.money -= fine;
    this.events.push({ type: 'contract', ok: false, pay: fine, who: c.who });
  }
}
/** What comes out of the sea does not keep, unless there is an ice house. Rosa's neighbors buy it for half the price. */
const SEA = {
  night(w, today) {
    const f = w.farm, d = f.machines.find((m) => m.kind === 'dock'), ice = f.ice;
    if (d?.out) d.land(f);
    for (const x of f.workers) x.away = false;
    w.landAll();
    if (ice) return;
    let n = 0, pay = 0;
    for (const t of FRESH) {
      const s = f.shelves[t];
      if (!s) continue;
      let k = s.count + s.back;
      s.count = 0; s.back = 0;
      for (const m of f.machines) for (const p of m.ports) if (p.needs === t) { k += p.count; p.count = 0; }
      n += k; pay += k * f.price(t) * HALF;
    }
    pay = Math.round(pay);
    if (!n) return;
    today.half = n; today.halfPay = pay;
    w.money += pay; w.lv.earned += pay;
  },
};
