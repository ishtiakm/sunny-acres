// Machines that help on their own: sprinklers, a milking machine, conveyor belts, a donkey cart and a second boat.
// Like the tractor they are bought once and ride along to every state. They never break and need nobody.

import { WET, TAU, box, disc, dist, drawIcon, drawPerson, shadow } from './entities.js';
import { line, tri } from './fair.js';
import { GEAR } from './rules.js';

const HOME = { x: 575, y: 905 }, WAY = 505, NORTH = 300, GATE = { x: 846, y: 556 }, BEHIND = 356, FLOOR = 588, EAST = 2412;
const SEA = { x: 96, y: 868 };

/* ----------------------------------------------------------------- pictures */

/** A sprinkler with a small rainbow over the drops. */
function drawSprinkler(c, t, lv) {
  shadow(c, 0, 0, 13, 4); box(c, '#6d7583', -3, -22, 6, 23, 2); box(c, lv > 1 ? '#e86f9a' : '#4fa3e0', -9, -27, 18, 7, 3);
  const a = Math.sin(t * 1.6), r = lv > 1 ? 62 : 46;
  if (lv) { c.lineWidth = 3.4; ['#ff8f8f', '#ffd66b', '#9be08a', '#8cc7f5'].forEach((k, i) => { c.strokeStyle = k; c.globalAlpha = 0.5; c.beginPath(); c.arc(0, -10, r - i * 3.4, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }); c.globalAlpha = 1; }
  c.fillStyle = 'rgba(190,232,255,.95)'; c.beginPath();
  for (let i = 0; i < 16; i++) { const k = (t * 1.1 + i / 16) % 1, s = i % 2 ? 1 : -1, x = s * (0.55 + 0.45 * Math.abs(a)) * r * 1.15 * k, y = -28 - Math.sin(k * Math.PI) * 30 + k * 28, q = 2.8 - k; c.moveTo(x + q, y); c.arc(x, y, q, 0, TAU); }
  c.fill();
}
function drawMilker(c, t, lv, busy) {
  shadow(c, 0, 0, 30, 6); const k = busy ? Math.sin(t * 9) * 2 : 0;
  box(c, '#9fb0c0', -24, -40, 28, 41, 8); box(c, '#dfe8ef', -24, -40, 22, 38, 8); box(c, '#7cc7ef', -18, -14 - (t * 9 % 16), 12, 12 + (t * 9 % 16), 3); box(c, '#6d7583', -26, -45, 32, 7, 3); drawIcon(c, 'milk', 17, -13, 1);
  line(c, '#6d7583', 3, [-10, -45], [-10, -54 + k], [-34, -54 + k], [-40, -30]); if (lv > 1) { box(c, '#ffc93d', -24, -30, 28, 5, 1); disc(c, busy ? '#7be08a' : '#ffc93d', 11, -42, 4); } disc(c, '#e8503f', -10, -54 + k, 4);
}
function drawCart(c, t, o) {
  c.save(); c.scale(o.dir || 1, 1); const hop = o.run ? Math.abs(Math.sin(t * 9)) * 3 : 0, big = o.lv > 1, w = big ? 62 : 46;
  shadow(c, -20, 1, big ? 66 : 54, 8, 0.22); line(c, '#7a5636', 4, [-24, -18], [8, -18]);
  for (let i = 0; i < Math.min(o.load || 0, big ? 10 : 6); i++) drawIcon(c, o.type || 'milk', -34 - (i % (big ? 5 : 3)) * 12, -36 - Math.floor(i / (big ? 5 : 3)) * 10, 0.85);
  box(c, '#8c5a2d', -24 - w, -30, w, 20, 4); box(c, big ? '#4fa3e0' : '#d9a05f', -24 - w, -32, w, 15, 4); for (const x of big ? [-36, -72] : [-46]) { disc(c, '#5b3a2a', x, -9, 11); disc(c, '#e0ab6d', x, -9, 7.5); line(c, '#5b3a2a', 2, [x - Math.cos(o.x / 11) * 7, -9 - Math.sin(o.x / 11) * 7], [x + Math.cos(o.x / 11) * 7, -9 + Math.sin(o.x / 11) * 7]); }
  // The donkey: gray, with long ears and a straw hat.
  c.translate(18, -hop); for (const [x, k] of [[-13, 1], [-7, -1], [6, -1], [12, 1]]) box(c, '#7d7a80', x - 2.5 + (o.run ? Math.sin(t * 9) * 3 * k : 0), -16, 5, 17, 2);
  box(c, '#a3a0a8', -19, -34, 37, 21, 10); box(c, '#e8503f', -8, -37, 14, 10, 3); tri(c, '#a3a0a8', [9, -30], [18, -52], [28, -46], [18, -22]); box(c, '#a3a0a8', 17, -56, 19, 14, 6); box(c, '#dcd6cf', 28, -52, 10, 10, 5); disc(c, '#2e221c', 25, -51, 1.8);
  for (const x of [15, 21]) { c.save(); c.translate(x, -54); c.rotate(-0.25 + Math.sin(t * 2 + x) * 0.12); box(c, '#8b8890', -2.5, -19, 6, 20, 3); c.restore(); } disc(c, '#d9a03a', 23, -57, 12, 3.5); box(c, '#e5b44b', 17, -65, 12, 9, 4); c.restore();
}
function drawSkiff(c, t, o) {
  c.save(); c.translate(0, Math.sin(t * 2.2) * 2.5); c.scale(o.dir || 1, 1); c.rotate(Math.sin(t * 1.7) * 0.04);
  disc(c, 'rgba(255,255,255,.55)', -2, 4, 50, 7); line(c, '#8c5a2d', 4, [-4, -14], [-4, -92]); tri(c, '#fff6e6', [0, -90], [0, -26], [38, -28]); tri(c, '#e8503f', [0, -90], [0, -68], [13, -68]);
  c.save(); c.translate(-24, -8); c.scale(0.62, 0.62); c.beginPath(); c.rect(-40, -80, 80, 68); c.clip(); drawPerson(c, { x: 0, y: 0, vx: 0, vy: 0, fx: 0.5, fy: 0.3, walk: 0, moveAmt: 0, squash: 0, age: 9 + t, phase: 2 }, { skin: '#d9a071', hair: '#8d8d96', shirt: '#2f6fae', shoes: '#333', hat: 'cap', band: '#fff' }, false); c.restore();
  tri(c, '#2f8f6d', [-48, -18], [50, -20], [34, 5]); tri(c, '#2f8f6d', [-48, -18], [34, 5], [-36, 5]); box(c, '#fff6e6', -49, -21, 98, 6, 3); for (let i = 0; i < Math.min(6, o.load || 0); i++) drawIcon(c, 'fish', 6 + (i % 3) * 11, -25 - Math.floor(i / 3) * 7, 0.7); c.restore();
}
/** A picture for the shop. */
export function paintHelper(c, kind, lv, w, h) {
  const at = { sprinkler: [0, 0, 118, 84], milker: [8, 0, 92, 74], belt: [0, 0, 150, 84], donkey: [14, 0, 158, 92], skiff: [0, -6, 116, 104] }[kind], s = Math.min(w / at[2], h / at[3]); c.scale(s, s); c.translate(at[0], at[1]);
  if (kind === 'sprinkler') drawSprinkler(c, 0.7, lv); else if (kind === 'milker') drawMilker(c, 0.7, lv, true); else if (kind === 'donkey') drawCart(c, 0.4, { lv, load: lv * 6, x: 0 }); else if (kind === 'skiff') drawSkiff(c, 0.4, { load: lv * 3 });
  else for (let i = 0; i < lv; i++) { const y = -18 - i * 32; box(c, '#6d7583', -60, y - 4, 5, 22 + i * 32, 2); box(c, '#6d7583', 54, y - 4, 5, 22 + i * 32, 2); track(c, -66, y, 66, y, 0.4); drawIcon(c, 'bread', -30 + i * 12, y - 11, 1); drawIcon(c, 'bread', 14 + i * 12, y - 11, 1); }
}
/** A piece of belt with rolling slats. */
function track(c, x0, y0, x1, y1, t) {
  line(c, '#4e5663', 17, [x0, y0], [x1, y1]); line(c, '#8b95a3', 12, [x0, y0], [x1, y1]);
  const d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d; c.strokeStyle = '#6d7583'; c.lineWidth = 2; c.beginPath();
  for (let k = (t * 60) % 15; k < d; k += 15) { const x = x0 + ux * k, y = y0 + uy * k; c.moveTo(x - uy * 5, y + ux * 5); c.lineTo(x + uy * 5, y - ux * 5); } c.stroke(); disc(c, '#4e5663', x0, y0, 8); disc(c, '#4e5663', x1, y1, 8); disc(c, '#c7cfd8', x0, y0, 4); disc(c, '#c7cfd8', x1, y1, 4);
}

/* -------------------------------------------------------------- at work */

export class Helpers {
  constructor(farm) { Object.assign(this, { f: farm, haul: {}, belts: {}, donkey: { ...HOME, dir: 1, run: false, path: [], load: 0, type: '', rest: 2 }, boat: { ...SEA, dir: -1, t: 0, state: 'home', rest: 5, load: 0 } }); }
  get own() { return this.f.world.chest.own; }
  spec(kind) { return GEAR[kind].levels[(this.own[kind] || 0) - 1]; }
  /** Goods that are on the way right now, so that a save keeps them. */
  cargo(type) { let n = this.donkey.type === type ? this.donkey.load : 0; for (const id in this.belts) for (const i of this.belts[id].items) if (i.type === type) n++; return n; }
  /** What the belts or the cart could bring on this farm: everything that waits ready at a kitchen or a pen. */
  choices(kind) { return this.f.machines.filter((m) => (m.kind === 'house' || kind === 'donkey' && (m.kind === 'cow' || m.kind === 'coop')) && this.f.shelves[m.makes]).map((m) => m.makes); }
  /** With one belt only one kitchen can have it. The cart and the long belts take as many goods as you like. */
  single(kind) { return kind === 'belt' && this.spec('belt')?.kitchens === 1; }
  /** Whether `type` is brought by the belts or the cart. Without a choice the cart takes milk and eggs, and belts go to every kitchen they can. */
  brings(kind, type) {
    const pick = this.haul[kind] || {};
    if (this.single(kind)) { const l = this.choices(kind); return type === (l.includes(this.haul.one) ? this.haul.one : l[0]); }
    return pick[type] ?? (kind === 'belt' || this.f.machines.some((m) => m.makes === type && m.kind !== 'house'));
  }
  /** The player decides. */
  assign(kind, type) {
    if (!this.spec(kind) || !this.choices(kind).includes(type)) return false;
    if (this.single(kind)) this.haul.one = type; else (this.haul[kind] ||= {})[type] = !this.brings(kind, type);
    // What still lies on a belt that goes away arrives at once.
    const on = this.houses.map((m) => m.id);
    for (const id in this.belts) if (!on.includes(id)) this.unload(id);
    return true;
  }
  pack() { return JSON.parse(JSON.stringify(this.haul)); }
  unpack(s) {
    if (!s || typeof s !== 'object') return;
    if (typeof s.one === 'string') this.haul.one = s.one;
    for (const kind of ['belt', 'donkey']) for (const t of Object.keys(this.f.shelves)) if (typeof s[kind]?.[t] === 'boolean') (this.haul[kind] ||= {})[t] = s[kind][t];
  }
  get houses() { return this.spec('belt') ? this.f.machines.filter((m) => m.kind === 'house' && this.f.shelves[m.makes] && this.brings('belt', m.makes)) : []; }
  /** The cart or a belt under a finger: 'donkey', 'belt' or null. */
  at(x, y) {
    if (this.own.donkey && Math.abs(x - this.donkey.x + 20 * this.donkey.dir) < 62 && y > this.donkey.y - 62 && y < this.donkey.y + 12) return 'donkey';
    for (const m of this.houses) { const [x0, y0, x1, y1] = this.route(m), dx = x1 - x0, dy = y1 - y0, k = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy))); if (dist(x, y, x0 + dx * k, y0 + dy * k) < 20) return 'belt'; }
    return null;
  }
  route(m) { const s = this.f.shelves[m.makes]; return [m.outX, m.outY - 52, s.x + 34, s.y - 58]; }
  update(dt) { if (this.own.belt) this.runBelts(dt); if (this.own.donkey) this.runDonkey(dt); if (this.own.skiff && this.f.bay) this.runBoat(dt); }
  runBelts(dt) {
    const f = this.f, spec = this.spec('belt');
    for (const m of this.houses) {
      const b = (this.belts[m.id] ||= { items: [], t: 1 }), s = f.shelves[m.makes], [x0, y0, x1, y1] = this.route(m), d = Math.hypot(x1 - x0, y1 - y0);
      for (const i of b.items) i.k += 135 * dt / d;
      if (b.items[0]?.k >= 1) { b.items.shift(); if (f.world.packs(m.makes, s)) f.puff(s.x, s.y - 30, 4, '#ffe58a'); else if (s.count < s.cap) s.count++; else s.back++; s.bump = 1; }
      if ((b.t -= dt) <= 0 && m.output > 0 && s.space > b.items.length) { b.t = spec.every; m.output--; b.items.push({ k: 0, type: m.makes }); }
    }
  }
  /** Something to fetch: goods that are ready and that the cart may take, and somebody who needs them. */
  job() {
    const f = this.f; let best = null, top = 2;
    for (const m of f.machines) {
      if (m.output < 3 || !this.choices('donkey').includes(m.makes) || !this.brings('donkey', m.makes)) continue;
      const s = f.shelves[m.makes], port = f.targets().filter((q) => q.needs === m.makes && q.space > 1).sort((a, b) => a.count - b.count)[0], room = (s?.space || 0) + (port?.space || 0), n = Math.min(m.output, room);
      if (n > top) { top = n; best = { m, port: port && (!s || port.count <= s.count) ? port : null, s }; }
    }
    return best;
  }
  runDonkey(dt) {
    const f = this.f, k = this.donkey;
    k.run = false;
    if (!k.path.length) {
      if ((k.rest -= dt) > 0) return;
      const j = this.job(); k.rest = 1;
      if (!j) { if (dist(k.x, k.y, HOME.x, HOME.y) > 6) k.path = this.way(k, HOME); return; }
      k.job = j; k.path = [...this.way(k, { x: j.m.outX + 26, y: j.m.outY + 34 }), { get: true }];
      return;
    }
    const to = k.path[0];
    if (to.get) { const { m, s } = k.job, n = this.brings('donkey', m.makes) ? Math.min(this.spec('donkey').load, m.output) : 0; k.path.shift(); if (!n) return; m.output -= n; k.load = n; k.type = m.makes; f.sfx('pop', 4, 0.6); const { port } = k.job; k.path = [...this.way(k, port ? { x: port.inX, y: port.inY + 46 } : { x: s.x, y: BEHIND, shop: true }), { drop: true }]; return; }
    if (to.drop) { k.path.shift(); for (let i = 0; i < k.load; i++) f.world.fling(k.type, k.x - 46 * k.dir, k.y - 34, i * 0.06, !!k.job.port); k.load = 0; k.rest = 0.6; k.path = []; return; }
    const d = dist(k.x, k.y, to.x, to.y), v = Math.min(d, 128 * dt); k.run = true;
    if (d > 0.01) { k.x += (to.x - k.x) / d * v; k.y += (to.y - k.y) / d * v; if (Math.abs(to.x - k.x) > 2) k.dir = to.x > k.x ? 1 : -1; }
    if (d <= v + 0.5) k.path.shift();
  }
  /** Along the paths of the farm: down the west side, through the gate, along the lane behind the shelves,
      and over the market floor to a kitchen in the back field, around the shelves on the shorter side. */
  way(a, b) {
    const zone = (p) => (p.shop ? 1 : p.x < 880 ? 0 : p.y < 400 ? 1 : 2), z = zone(a), e = zone(b), out = [], N = { x: GATE.x, y: BEHIND }, S = { x: GATE.x, y: FLOOR };
    if (z === e) { const l = [(p) => ({ x: WAY, y: p.y }), (p) => ({ x: p.x, y: BEHIND }), (p) => ({ x: p.x, y: FLOOR })][z]; out.push(l(a), l(b)); }
    else if (z + e === 3) {
      const x = this.f.fieldOpen && EAST * 2 - a.x - b.x < a.x + b.x - GATE.x * 2 ? EAST : GATE.x, y = z === 1 ? [BEHIND, FLOOR] : [FLOOR, BEHIND];
      out.push({ x: a.x, y: y[0] }, { x, y: y[0] }, { x, y: y[1] }, { x: b.x, y: y[1] });
    } else {
      if (z === 0) out.push({ x: WAY, y: a.y }); else if (z === 1) out.push({ x: a.x, y: BEHIND }, N, GATE, { x: WAY, y: GATE.y }); else out.push({ x: a.x, y: FLOOR }, S, GATE, { x: WAY, y: GATE.y });
      if (e === 0) out.push({ x: WAY, y: b.y });
      else if (e === 1 && b.y < 330 && !b.shop) out.push({ x: WAY, y: NORTH }, { x: b.x, y: NORTH });
      else out.push({ x: WAY, y: GATE.y }, GATE, e === 1 ? N : S, { x: b.x, y: e === 1 ? BEHIND : FLOOR });
    }
    out.push({ x: b.x, y: b.y }); return out;
  }
  /** Captain Pepe sails around the bay and comes home with a few fish. */
  runBoat(dt) {
    const f = this.f, b = this.boat, dock = f.machines.find((m) => m.kind === 'dock'), W = f.world;
    if (!dock) return;
    if (b.state === 'home') { b.rest -= dt; if (b.rest <= 0 && W.t < W.dayLen - 24) { b.state = 'out'; b.t = 0; } return; }
    b.t += dt; const q = b.t / 21, x = b.x; b.x = SEA.x - Math.sin(q * Math.PI) * 330; b.y = SEA.y + Math.sin(q * TAU) * 34; b.dir = b.x < x ? -1 : 1; if (q > 0.5) b.load = this.spec('skiff').fish;
    if (q < 1) return;
    const n = b.load; Object.assign(b, { ...SEA, state: 'home', rest: 6, load: 0, dir: -1 }); for (let i = 0; i < n; i++) { f.made('fish'); f.stow('fish', b.x + 30, b.y - 20, i * 0.06); } W.lv.catch = (W.lv.catch || 0) + n; f.today.landed += n; W.float(`+${n}`, b.x, b.y - 100, '#2f7f96', 24); f.sfx('pop', 6, 0.7);
  }
  unload(id) { for (const i of this.belts[id].items) { const s = this.f.shelves[i.type]; if (s) { if (s.space > 0) s.count++; else s.back++; } } this.belts[id].items = []; }
  /** Closing time: everything that is on the way arrives. */
  close() {
    for (const id in this.belts) this.unload(id);
    const k = this.donkey, s = this.f.shelves[k.type]; if (s) { const n = Math.min(s.space, k.load); s.count += n; s.back += k.load - n; } Object.assign(k, { ...HOME, path: [], load: 0, rest: 2, run: false });
    if (this.boat.state === 'out') for (let i = 0; i < this.boat.load; i++) { this.f.made('fish'); this.f.stow('fish', this.boat.x, this.boat.y); } Object.assign(this.boat, { ...SEA, state: 'home', rest: 5, load: 0 });
  }
  collect(add, ctx) {
    const f = this.f, t = f.world.calm ? 0.4 : f.time, { own } = this, at = (x, y, fn, o = 0) => add(y + o, () => { ctx.save(); ctx.translate(x, y); fn(); ctx.restore(); });
    if (own.sprinkler) for (const k in f.plots) { if (WET.has(k)) continue; const p = f.plots[k]; at(p.x - p.w / 2 + 4, p.y - p.h / 2 + 6, () => drawSprinkler(ctx, t + p.x, own.sprinkler)); if (own.sprinkler > 1) at(p.x + p.w / 2 - 4, p.y + p.h / 2 - 2, () => drawSprinkler(ctx, t + p.y, 1)); }
    if (own.milker) for (const m of f.machines) if (m.kind === 'cow') at(m.x + 104, m.y + 116, () => drawMilker(ctx, t, own.milker, m.busy));
    if (own.belt) for (const m of this.houses) { const [x0, y0, x1, y1] = this.route(m); add(Math.max(y0, y1) + 62, () => {
      const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(d / 190)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; box(ctx, '#6d7583', x - 3, y, 6, i === n ? 44 : 54, 2); }
      track(ctx, x0, y0, x1, y1, t); for (const i of this.belts[m.id]?.items || []) drawIcon(ctx, i.type, x0 + (x1 - x0) * i.k, y0 + (y1 - y0) * i.k - 11, 1); }); }
    if (own.donkey) at(this.donkey.x, this.donkey.y, () => drawCart(ctx, t, { ...this.donkey, lv: own.donkey }));
    if (own.skiff && f.bay && f.machines.some((m) => m.kind === 'dock')) at(this.boat.x, this.boat.y, () => drawSkiff(ctx, t, this.boat));
  }
}
