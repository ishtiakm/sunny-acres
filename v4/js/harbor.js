// Florida: the ice house, and how the ponds, the crab traps, the palms and Hotel Rosa look.

import { ICONS, LOOKS, Machine, TAU, box, clamp, disc, drawIcon, elastic, label, rr, shadow, sprite } from './entities.js';
import { FRESH, ICE, STORE } from './rules.js';

const line = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };

/* ----------------------------------------------------------- the ice house */

/** One box in the ice house. Helpers bring what a full pond has too much of. */
class Bin {
  constructor(m, needs, inX, inY) { Object.assign(this, { m, needs, inX, inY, count: 0, incoming: 0, bump: 0, ice: true }); }
  /** One kind never takes more than a third of the house. */
  get space() { return Math.max(0, Math.min(this.m.room, this.m.cap / 3 - this.count - this.incoming)); }
  accept(w, a, far) {
    const p = a.take(this.needs), n = a.streak++;
    if (!p) return;
    this.incoming++;
    w.send(this.needs, p.x, p.y, { x: this.inX, y: this.inY - 14 }, () => { this.incoming--; this.count++; this.bump = 1; w.sfx('pop', n, far ? 0.18 : 1); });
  }
  give(w, a) { this.count--; this.bump = 1; a.receive(w, this.needs, this.inX, this.inY - 22, a !== w.player); }
}
export class IceHouse extends Machine {
  constructor(id, def, x, y, instant) {
    super({ id, kind: 'ice', name: def.name, x, y, makes: 'ice', rate: 1, outX: x, outY: y + 60, outCap: 0 }, instant);
    this.solid = { x: x - 84, y: y - 40, w: 168, h: 44 };
    this.bins = FRESH.map((t, i) => new Bin(this, t, x - 62 + i * 62, y + 44));
  }
  get cap() { return this.lv ? ICE.big : ICE.small; }
  get busy() { return false; }
  get stored() { return this.bins.reduce((a, b) => a + b.count + b.incoming, 0); }
  get room() { return Math.max(0, this.cap - this.stored); }
  bin(type) { return this.bins.find((b) => b.needs === type); }
  /** Nothing leaves by itself: helpers fetch it when a kitchen or a shelf runs low, or the player does. */
  update(dt) {
    this.age += dt;
    for (const b of this.bins) b.bump = Math.max(0, b.bump - dt * 5);
  }
  pack() { return this.bins.map((b) => b.count + b.incoming); }
  unpack(list) { let left = this.cap; (Array.isArray(list) ? list : []).slice(0, this.bins.length).forEach((n, i) => { if (Number.isInteger(n) && n > 0) { this.bins[i].count = Math.min(n, left); left -= this.bins[i].count; } }); }
  drawFloor() { /* the boxes stand in front */ }
  drawLack() { /* it needs nothing */ }
  collect(add, ctx) {
    const s = elastic(this.age / 0.8);
    add(this.y + 2, () => { ctx.save(); ctx.translate(this.x, this.y); ctx.scale(s, s); sprite(ctx, `ice|${this.lv || 0}`, 0, 0, -130, -190, 260, 210, (c) => LOOKS.ice(c, this)); ctx.restore(); });
    for (const b of this.bins) add(b.inY, () => { this.crate(ctx, b.inX, b.inY, b.needs, b.count, '#9fd3e6', b.bump); label(ctx, String(b.count), b.inX, b.inY + 16, 15, '#fff', '#2f7f96', 4); });
  }
}
LOOKS.ice = (c, b) => {
  const big = !!b.lv, W = big ? 104 : 86;
  shadow(c, 0, 4, W + 12, 13);
  box(c, '#bfe3ee', -W, -88, W * 2, 92, 10); box(c, '#e8f7fb', -W + 6, -82, W * 2 - 12, 80, 8);
  for (let i = 0; i < 4; i++) box(c, 'rgba(120,190,212,.35)', -W + 10, -72 + i * 19, W * 2 - 20, 3, 1);
  poly(c, '#4fb3c9', [[-W - 14, -84], [-W + 14, -138], [W - 14, -138], [W + 14, -84]]); poly(c, '#7fd3e2', [[-W - 6, -90], [-W + 17, -134], [W - 17, -134], [W + 6, -90]]);
  for (let i = -2; i <= 2; i++) disc(c, '#fff', i * W * 0.4, -86, 15, 8);
  box(c, '#4a8fa6', -24, -60, 48, 64, 6); box(c, '#6fb8cd', -20, -56, 40, 58, 5); disc(c, '#fff', 12, -26, 3.4);
  disc(c, '#fff', 0, -112, 17); drawIcon(c, 'ice', 0, -112, 1);
  if (big) { box(c, '#bfe3ee', 48, -176, 34, 48, 6); disc(c, '#4fb3c9', 65, -176, 19, 7); disc(c, '#fff', 65, -178, 14, 4); }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) poly(c, 'rgba(255,255,255,.95)', [[s * (W - 14 - i * 14) - 4, -84], [s * (W - 14 - i * 14) + 4, -84], [s * (W - 14 - i * 14), -70 + i * 3]]);
};

/* ---------------------------------------------------------- the storehouse */

/** One kind of goods in the storehouse. The market brings it, the restaurant takes it. */
class Rack extends Bin {
  get space() { return Math.max(0, this.m.cap - this.count - this.incoming); }
  accept(w, a, far) { const n = this.incoming; super.accept(w, a, far); if (this.incoming > n) this.m.note(w, this.needs); }
}
/** Between the market and the restaurant: two rows of boxes, one for every kind that the restaurant cooks with. */
export class Storehouse extends Machine {
  constructor(id, def, x, y, instant, raw) {
    super({ id, kind: 'store', name: def.name, x, y, makes: 'store', rate: 1, outX: x, outY: y + 60, outCap: 0 }, instant);
    this.solid = { x: x - 84, y: y - 40, w: 168, h: 44 };
    this.bins = raw.map((t, i) => new Rack(this, t, x - 72 + (i % 3) * 72, y + 54 + Math.floor(i / 3) * 76));
  }
  get cap() { return STORE.cap[Math.min(this.lv || 0, 2)]; }
  get busy() { return false; }
  bin(type) { return this.bins.find((b) => b.needs === type); }
  /** Counts what came in: for the board that proves that the market feeds both. */
  note(w, type) { const s = w.today.stored; s[type] = (s[type] || 0) + 1; w.counted(type); }
  update(dt) { this.age += dt; for (const b of this.bins) b.bump = Math.max(0, b.bump - dt * 5); }
  pack() { return this.bins.map((b) => b.count + b.incoming); }
  unpack(list) { (Array.isArray(list) ? list : []).slice(0, this.bins.length).forEach((n, i) => { if (Number.isInteger(n) && n > 0) this.bins[i].count = Math.min(n, STORE.cap[2] + 20); }); }
  drawFloor() { /* the boxes stand in front */ }
  drawLack() { /* it needs nothing */ }
  collect(add, ctx) {
    const s = elastic(this.age / 0.8);
    add(this.y + 2, () => { ctx.save(); ctx.translate(this.x, this.y); ctx.scale(s, s); sprite(ctx, `store|${this.lv || 0}`, 0, 0, -130, -200, 260, 220, (c) => LOOKS.store(c, this)); ctx.restore(); });
    for (const b of this.bins) add(b.inY, () => { this.crate(ctx, b.inX, b.inY, b.needs, Math.min(b.count, 9), '#b67a42', b.bump); label(ctx, String(b.count), b.inX, b.inY + 14, 15, '#fff', b.count ? '#7a4f2a' : '#c0432f', 4); });
  }
}
LOOKS.store = (c, b) => {
  const lv = b.lv || 0, W = 92, H = lv > 1 ? 112 : 84;
  shadow(c, 0, 4, W + 12, 13);
  box(c, '#a8683a', -W, -H, W * 2, H + 4, 6); for (let i = 0; i < Math.floor(H / 14); i++) box(c, i & 1 ? '#c98a4f' : '#d59a5e', -W + 4, -H + 4 + i * 14, W * 2 - 8, 12, 2);
  poly(c, '#7d3f2a', [[-W - 16, -H + 4], [0, -H - 56], [W + 16, -H + 4]]); poly(c, '#b5563a', [[-W - 6, -H], [0, -H - 50], [W + 6, -H]]);
  for (let i = 1; i < 4; i++) line(c, 'rgba(90,35,20,.35)', 2.5, [[-W + 6 + i * 21, -H - i * 10.4], [W - 6 - i * 21, -H - i * 10.4]]);
  box(c, '#6b4426', -44, -58, 88, 62, 5);
  for (const y of [-40, -20]) box(c, '#8c5a34', -40, y + 12, 80, 4, 1);
  [['fish', -26, -36], ['lime', 0, -36], ['crab', 26, -36], ['coconut', -26, -14], ['shrimp', 0, -14], ['spice', 26, -14]].forEach(([k, x, y]) => drawIcon(c, k, x, y, 0.72));
  for (const s of [-1, 1]) { box(c, '#7a4a2a', s * 60 - 14, -56, 28, 60, 4); line(c, '#a8683a', 4, [[s * 60 - 9, -50], [s * 60 + 9, -4]]); line(c, '#a8683a', 4, [[s * 60 + 9, -50], [s * 60 - 9, -4]]); }
  if (lv > 1) for (const x of [-46, 0, 46]) { box(c, '#6b4426', x - 13, -96, 26, 24, 4); box(c, '#ffe6a6', x - 10, -93, 20, 18, 3); }
  disc(c, '#fff', 0, -H - 20, 16); drawIcon(c, 'store', 0, -H - 20, 0.95);
  if (lv) { box(c, '#b67a42', W - 4, -30, 26, 30, 4); box(c, '#8c5a34', W - 4, -18, 26, 4, 1); drawIcon(c, 'coconut', W + 9, -34, 0.6); }
};

/* ------------------------------------------------------- ponds and traps */

/** What is painted under the plants of `b`. */
const soil = {
  pond(c, b) {
    const { w, h } = b, lv = b.lv || 0, shallow = b.type === 'shrimp', a = w / 2, k = h / 2;
    const blob = (col, d, dy = 0) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 28; i++) { const q = i / 28 * TAU, r = 1 + Math.sin(q * 3 + (shallow ? 2 : 0)) * 0.035; c.lineTo(Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.62 * (a + d) * r, Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** 0.62 * (k + d) * r + dy); } c.closePath(); c.fill(); };
    blob('rgba(90,70,30,.18)', 14, 6); blob(lv > 1 ? '#fff6e6' : '#e6cd8e', 13); blob(lv > 1 ? '#d9c79c' : '#cfb277', 6);
    blob(shallow ? '#6fdccf' : '#2f9fc4', 0); blob(shallow ? '#9beadd' : '#4bb9d9', -7, 2); blob(shallow ? '#b9f3e6' : '#66cbe6', -22, 4);
    if (shallow) for (let i = 0; i < 9; i++) disc(c, 'rgba(226,197,130,.6)', -a + 30 + (i * 53) % (w - 60), -k + 24 + (i * 37) % (h - 48), 9, 4);
    const stones = lv ? 20 : 11;
    for (let i = 0; i < stones; i++) { const q = i / stones * TAU + 0.2, x = Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.62 * (a + 8), y = Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** 0.62 * (k + 8); disc(c, '#a79f92', x, y + 2, 9, 6); disc(c, lv === 3 ? '#ffe08a' : '#d6cfc2', x, y, 8.4, 5.4); }
  },
  traps(c, b) {
    const { w, h } = b, a = w / 2 + 12, k = h / 2 + 12, lv = b.lv || 0;
    // A raft of boards. The baskets hang in the water between them.
    box(c, 'rgba(20,70,110,.28)', -a + 4, -k + 10, a * 2, k * 2, 8);
    for (let x = -a; x < a - 4; x += 21) { box(c, (x / 21) & 1 ? '#c99a63' : '#d4a771', x, -k, 20, k * 2, 3); }
    box(c, '#a5753f', -a, k - 5, a * 2, 8, 3);
    for (let x = a; x < a + 56; x += 21) box(c, '#c99a63', x, -26, 20, 56, 3);
    for (const p of b.crops) { const x = p.x - b.x, y = p.y - b.y; box(c, '#8c5a2d', x - 28, y - 21, 56, 36, 9); box(c, '#2f9fc4', x - 24, y - 18, 48, 30, 7); box(c, '#5cc4de', x - 22, y - 10, 44, 21, 6); }
    for (const [x, y] of [[-a, -k], [a, -k], [-a, k], [a, k]]) { box(c, '#8c5a2d', x - 6, y - 12, 12, 20, 4); box(c, lv === 3 ? '#ffc93d' : '#e0ab6d', x - 6, y - 14, 12, 7, 3); }
  },
};
/** What stands around a pond or the traps: [y of its feet, painter]. */
const waterTop = (b) => {
  const a = b.w / 2, k = b.h / 2, lv = b.lv || 0, out = [], traps = b.type === 'crab';
  const reed = (c, x, y) => { for (const [d, h] of [[-7, 30], [0, 42], [7, 34]]) { line(c, '#5fa04e', 3.4, [[x + d * 0.4, y], [x + d, y - h]]); if (h > 32) box(c, '#8a5a34', x + d - 3, y - h - 8, 6, 15, 3); } };
  const buoy = (c, x, y) => { disc(c, 'rgba(255,255,255,.7)', x, y + 2, 14, 5); disc(c, '#e8503f', x, y - 6, 10); box(c, '#fff', x - 10, y - 9, 20, 5, 2); line(c, '#7a5230', 3, [[x, y - 15], [x, y - 28]]); poly(c, '#ffc93d', [[x, y - 29], [x + 14, y - 24], [x, y - 19]]); };
  if (traps) { for (let i = 0; i < 1 + lv; i++) out.push([-k - 6, (c) => buoy(c, -a + 20 + i * 62, -k - 12)]); }
  else { out.push([-k + 6, (c) => { reed(c, -a + 2, -k + 14); if (lv) reed(c, a - 6, -k + 10); }]); if (lv > 1) out.push([k + 4, (c) => { reed(c, a - 2, k + 6); reed(c, -a + 6, k + 8); }]); }
  const post = (x, icon) => out.push([k + 12, (c) => { const y = k + 14; shadow(c, x, y, 12, 4); box(c, '#7a5230', x - 3, y - 26, 6, 27, 2); box(c, '#7a5230', x - 20, y - 50, 40, 28, 6); box(c, '#fff6e0', x - 18, y - 48, 36, 24, 5); drawIcon(c, b.type, x - 6, y - 36, 0.62); drawIcon(c, icon, x + 9, y - 36, 0.5); }]);
  if (b.opt?.quality) post(0, 'star');
  if (b.opt?.fast) out.push([k + 10, (c) => { const x = -a + 26, y = k + 12; box(c, '#6d9db5', x - 13, y - 20, 26, 20, 4); box(c, '#8fc0d6', x - 15, y - 23, 30, 7, 3); drawIcon(c, b.type, x, y - 28, 0.55); }]);
  return out;
};
/** Fish, shrimp and crabs that are growing up. They move, so they are not sprites. */
const swim = {
  fish(c, o, t) {
    const st = o.stage, k = [0.45, 0.72, 1][st], q = t * (0.9 + (o.sway % 1) * 0.5) + o.sway * 3, x = Math.sin(q) * 13, dir = Math.cos(q) > 0 ? -1 : 1;
    // A ripe one jumps out of the water every few seconds.
    const j = st === 2 ? ((t * 0.42 + o.sway) % 1) / 0.24 : 2;
    if (j < 1) { const up = Math.sin(j * Math.PI) * 44; disc(c, 'rgba(255,255,255,.55)', x, 0, 15, 5.5); c.save(); c.translate(x + (j - 0.5) * 16 * dir, -up - 4); c.scale(dir === 1 ? 1.15 : -1.15, 1.15); c.rotate((0.5 - j) * -1.7); ICONS.fish(c); c.restore(); return; }
    c.save(); c.translate(x, Math.sin(q * 1.7) * 3); c.scale(k * dir, k); disc(c, 'rgba(16,74,110,.35)', 2, 5, 13, 6);
    c.globalAlpha = st === 2 ? 1 : 0.62; ICONS.fish(c); c.restore();
    if (st === 2) { c.strokeStyle = `rgba(255,255,255,${0.35 + 0.25 * Math.sin(t * 3 + o.sway)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(x, 5, 17, 7, 0, 0, TAU); c.stroke(); }
  },
  shrimp(c, o, t) {
    const st = o.stage, k = [0.4, 0.7, 1.05][st], q = t * 0.7 + o.sway * 2;
    for (let i = 0; i < 1 + st; i++) { const b = (t * 0.7 + i * 0.37 + o.sway) % 1; c.strokeStyle = `rgba(255,255,255,${0.95 * (1 - b)})`; c.lineWidth = 1.8; c.beginPath(); c.arc((i - 1) * 9 + Math.sin(q + i) * 3, 4 - b * 32, 2 + b * 3.6, 0, TAU); c.stroke(); }
    c.save(); c.translate(Math.sin(q) * 9, st === 2 ? -4 - Math.abs(Math.sin(t * 3.4 + o.sway)) * 8 : 2); c.scale(k * (Math.cos(q) > 0 ? -1 : 1), k); c.globalAlpha = st === 2 ? 1 : 0.6; ICONS.shrimp(c); c.restore();
  },
  crab(c, o, t) {
    const st = o.stage, ripe = st === 2, wig = ripe ? Math.sin(t * 13 + o.sway) * 0.09 * (Math.sin(t * 1.7 + o.sway) > 0.1 ? 1 : 0.2) : 0, y = ripe ? -8 : st ? 2 : 8;
    c.save(); c.translate(0, y + Math.sin(t * 1.6 + o.sway) * 1.5); c.rotate(wig);
    // The basket sinks deeper while it is empty.
    c.globalAlpha = ripe ? 1 : st ? 0.85 : 0.6;
    line(c, '#8a6238', 2.4, [[0, -20], [0, -34]]); disc(c, '#e8503f', 0, -36, 4.6);
    box(c, '#a5753f', -19, -18, 38, 25, 8); box(c, '#d9b06f', -16, -15, 32, 19, 6);
    if (st) for (let i = 0; i < st + 1; i++) { c.save(); c.translate((i - st / 2) * 11, -7 - (i % 2) * 5); c.scale(0.62, 0.62); ICONS.crab(c); c.restore(); }
    for (let i = -2; i <= 2; i++) line(c, 'rgba(110,72,34,.75)', 2, [[i * 7, -18], [i * 7, 7]]); line(c, '#8a6238', 3, [[-18, -6], [18, -6]]);
    c.restore();
    if (!ripe) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 6, 20, 6, 0, 0, TAU); c.stroke(); }
  },
};
/** The hand net that scoops a fish out of the pond. */
function handNet(c, x, y, px, py, prog, type) {
  const up = clamp(prog, 0, 1), nx = x, ny = y - Math.sin(up * Math.PI) * 26 + 4;
  line(c, '#a5753f', 4, [[px, py - 26], [nx, ny - 8]]);
  c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(nx + i * 6, ny - 6); c.quadraticCurveTo(nx + i * 5, ny + 8, nx, ny + 14); } c.stroke();
  if (up > 0.35) drawIcon(c, type, nx, ny + 1, 0.8);
  c.strokeStyle = '#3f8f9c'; c.lineWidth = 3.6; c.beginPath(); c.ellipse(nx, ny - 6, 15, 6, 0, 0, TAU); c.stroke();
}
/** A palm. Ripe coconuts lie in the sand under it. */
function palm(c, st, nuts) {
  const k = [0.45, 0.76, 1][st];
  c.save(); c.scale(k, k);
  for (let i = 0; i < 7; i++) box(c, i & 1 ? '#a87848' : '#bd8d59', -5 + i * 1.3, -10 - i * 9, 10 - i * 0.5, 11, 3);
  const X = 6, Y = -66;
  for (const [a, col] of [[-2.9, '#3f9a4b'], [-0.25, '#3f9a4b'], [-2.35, '#54b058'], [-0.8, '#54b058'], [-1.57, '#74c96a'], [2.75, '#3f9a4b'], [0.35, '#3f9a4b']]) { c.strokeStyle = col; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + Math.cos(a) * 17, Y + Math.sin(a) * 17 - 7, X + Math.cos(a) * 32, Y + Math.sin(a) * 18 + 9); c.stroke(); }
  if (st) for (const [a, b] of [[1, -60], [10, -58], [5, -54]]) { disc(c, '#6b4428', a, b, 5); disc(c, '#8f6240', a - 1, b - 1.2, 3.4); }
  c.restore();
  if (nuts) for (const [a, b] of [[-17, 0], [16, 3]]) { c.save(); c.translate(a, b - 5); c.scale(0.72, 0.72); ICONS.coconut(c); c.restore(); }
}
/** Red, yellow and green rows. */
function spices(c, st, n) {
  const k = [0.4, 0.75, 1][st], [dark, col, light] = [['#8f2417', '#e0432c', '#ff8566'], ['#a9760c', '#f5b82e', '#ffe08a'], ['#2f7a35', '#59b14b', '#a5dc7c']][n % 3];
  c.save(); c.scale(k, k);
  disc(c, '#3c8a42', 0, -9, 19, 11); disc(c, '#57ab54', -2, -14, 15, 9);
  if (st) for (const [a, b] of [[-11, -15], [-3, -24], [6, -17], [12, -11], [0, -12]]) { disc(c, dark, a, b + 1, 5.4, 6.4); disc(c, col, a, b, 4.8, 5.8); disc(c, light, a - 1.4, b - 2, 1.7, 2.2); }
  c.restore();
}

/* The rest of the game asks for these looks by name. */
Object.assign(LOOKS, { palm, spices, wetTop: waterTop, wetSoil: (c, b) => soil[b.type === 'crab' ? 'traps' : 'pond'](c, b), wet: (c, o, w) => { swim[o.type](c, o, w.time); }, net: handNet });

/* ------------------------------------------------------------- Hotel Rosa */

/** Which building lights which window: row and column, from the ground up. The last four wait for the restaurant. */
export const WINDOWS = ['lime', 'grill', 'shrimp', 'field', 'coconut', 'crab', 'ice', 'shack', 'spice', 'dock', 'crabhouse', 'terrace', 'table6', 'platter', 'festival'];
export const HOTEL = { x: 330, y: 268, w: 400, h: 250 };
/** Where a window is, measured from the middle of the ground floor. */
export const windowAt = (i) => ({ x: (i % 5 - 2) * 70, y: -56 - Math.floor(i / 5) * 58 });
/** `lit(id)` says how bright a window is, from 0 to 1. `t` lets the light move a little. */
export function drawHotel(c, x, y, lit, t = 0, night = 0) {
  c.save(); c.translate(x, y);
  shadow(c, 0, 4, 206, 16);
  sprite(c, 'hotel', 0, 0, -226, -292, 452, 312, (g) => {
    box(g, '#e8b79c', -190, -204, 380, 208, 8); box(g, '#ffdcc6', -184, -200, 368, 200, 7);
    for (let i = 0; i < 3; i++) box(g, '#fff4e8', -190, -34 - i * 58, 380, 7, 3);
    poly(g, '#2f8f9c', [[-206, -198], [-176, -238], [176, -238], [206, -198]]); poly(g, '#49b0bc', [[-196, -203], [-172, -234], [172, -234], [196, -203]]);
    box(g, '#fff4e8', -96, -286, 192, 44, 12); box(g, '#2f8f9c', -91, -281, 182, 34, 9); label(g, 'HOTEL ROSA', 0, -263, 25, '#fff6e0');
    for (const s of [-1, 1]) box(g, '#7a5230', s * 70 - 3, -244, 6, 10, 1);
    box(g, '#7a4a34', -24, -32, 48, 34, 5); disc(g, '#ffd77a', 14, -14, 2.6);
    for (const s of [-1, 1]) { box(g, '#b98556', s * 48 - 9, -14, 18, 16, 3); disc(g, '#4fa34f', s * 48, -20, 14, 11); disc(g, '#ff8fb5', s * 48 - 4, -24, 3); disc(g, '#ff8fb5', s * 48 + 5, -20, 3); }
  });
  WINDOWS.forEach((id, i) => {
    const k = clamp(lit(id), 0, 1), p = windowAt(i), glow = k >= 1 ? 1 : k * 0.35;
    box(c, '#fff4e8', p.x - 19, p.y - 20, 38, 40, 6); box(c, '#46586f', p.x - 15, p.y - 16, 30, 32, 4);
    if (glow) { c.globalAlpha = glow; box(c, '#ffd66e', p.x - 15, p.y - 16, 30, 32, 4); box(c, '#fff0b8', p.x - 11, p.y - 12, 22, 14, 3); c.globalAlpha = 1; }
    if (k >= 1) { const m = Math.sin(t * 0.7 + i * 2.1); if (m > -0.2) { disc(c, 'rgba(110,74,40,.75)', p.x + m * 6, p.y + 6, 5); box(c, 'rgba(110,74,40,.75)', p.x + m * 6 - 7, p.y + 10, 14, 6, 3); } }
    c.fillStyle = '#fff4e8'; c.fillRect(p.x - 1.5, p.y - 16, 3, 32);
    if (night && k >= 1) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(p.x, p.y, 4, p.x, p.y, 52); g.addColorStop(0, `rgba(255,190,90,${0.24 * night})`); g.addColorStop(1, 'rgba(255,170,70,0)'); c.fillStyle = g; c.fillRect(p.x - 54, p.y - 54, 108, 108); c.restore(); }
  });
  c.restore();
}
/** The picture on the button and in the card: the hotel at dusk, and its light on the water. */
export function paintHotel(canvas, lit) {
  const W = canvas.width, H = canvas.height, c = canvas.getContext('2d'), s = Math.min(W / HOTEL_VIEW.w, H / HOTEL_VIEW.h);
  c.setTransform(1, 0, 0, 1, 0, 0);
  const sky = c.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#4a4f8f'); sky.addColorStop(0.55, '#f0917a'); sky.addColorStop(0.72, '#ffd08a'); c.fillStyle = sky; c.fillRect(0, 0, W, H);
  c.fillStyle = '#2f8f9c'; c.fillRect(0, H * 0.8, W, H); c.fillStyle = '#e8cf95'; c.fillRect(0, H * 0.76, W, H * 0.05);
  c.setTransform(s, 0, 0, s, W / 2, H * 0.79);
  drawHotel(c, 0, 0, lit, 0, 0.8);
  c.globalCompositeOperation = 'lighter';
  WINDOWS.forEach((id, i) => { if (lit(id) >= 1) { const p = windowAt(i); for (let j = 0; j < 3; j++) { c.fillStyle = `rgba(255,190,90,${0.28 - j * 0.07})`; rr(c, p.x - 15 + j * 3, 12 + j * 15 + Math.floor(i / 5) * 3, 30 - j * 6, 5, 2); c.fill(); } } });
  c.globalCompositeOperation = 'source-over';
}
export const HOTEL_VIEW = { w: 430, h: 372 };
/** Where a window is in that picture, in percent. */
export function windowSpot(i) { const p = windowAt(i); return { x: 50 + p.x / HOTEL_VIEW.w * 100, y: 79 + p.y / HOTEL_VIEW.h * 100 }; }
