// "Irrfan's": the terrace over the sand, its tables, its guests, its own team, the kitchen yard in front of it, and the counter where finished plates wait.
// A visit is one small thing after the other: come, hand, dishes, eating, coins. Every step can be done by the player or by
// a waiter, and nobody takes a job that somebody else is on. Money is booked once, when the coins are picked up or at sunset.

import { Actor, FONT, HAIR, House, LOOKS, SHIRTS, SKINS, TAU, box, clamp, disc, dist, drawIcon, drawPerson, elastic, label, pick, rand, rr, shadow } from './entities.js';
import { LIGHT, MANAGER, REST, STORE, TREATS } from './rules.js';
import { GOODS } from './levels.js';
import { PEOPLE } from './texts.js';

const line = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };

/* ------------------------------------------------------------------ places */

/** The land of the terrace: from here to here, and how far the sea comes down behind it. */
export const LAND = { from: 2560, right: 4566, sea: 232 };
export const DECK = { x: 3618, y: 258, w: 900 };
/** The kitchen yard lies between the garden and the terrace: the storehouse, three kitchens, and the steps up to the boards. */
export const HALL = 3588;
const YARD = { x: 2830, y: 268, w: 760, h: 232 }, STAIRS = { x: 3604, y: 470 };
/** Where somebody from the garden steps into the yard. */
export const INTO = { x: 2590, y: 470 };
/** The terrace grows with its tables: how far down the boards go for up to 4, 8 and 10 tables. */
const BOTTOM = [640, 800, 904];
/** From here up the player stands at the counter. */
const AT_COUNTER = 462;
/** The boxes of one kitchen stand this far apart, and the places on the counter that far. A dish comes into the hands only
    from this close, so that two of them are never within reach at once. */
const BOX = 72, PLACE = 100, REACH = 42;
/** Marks an order that the player brings. */
const ME = 'me';
/** Where the manager's cart waits, and its way behind the shelves of the market. */
const DOCK = { x: 2566, y: 540 }, ROAD = 338, TURN = 2440;
/** The way from the garden onto the terrace, and the gate in the front fence where the guests come in. */
export const STEP = { x: 2520, y: 470 };
export const REST_DOOR = 4068;
const TABLES = [[3955, 500], [4181, 500], [3728, 500], [4408, 500], [3728, 665], [3955, 665], [4181, 665], [4408, 665], [3728, 830], [4408, 830]];
export const tableAt = (n) => TABLES[n - 1];
const LANES = [410, 556, 722, 886], AISLES = [3842, 4068, 4294];
const COUNTER = { x: 3798, y: 338 }, PICK = 412;
const near = (list, v) => list.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
/** Between the tables people walk along the lanes. */
function way(x0, y0, x1, y1) {
  const out0 = x0 < HALL, out1 = x1 < HALL;
  if (out0 && out1) return [];
  if (out0) return [{ ...STAIRS }, ...way(STAIRS.x, STAIRS.y, x1, y1)];
  if (out1) return [...way(x0, y0, STAIRS.x, STAIRS.y), { ...STAIRS }];
  const a = near(LANES, y0), b = near(LANES, y1);
  if (a === b) return Math.abs(x0 - x1) < 60 ? [] : [{ x: x0, y: a }, { x: x1, y: a }];
  const v = AISLES.reduce((p, q) => (Math.abs(x0 - q) + Math.abs(x1 - q) < Math.abs(x0 - p) + Math.abs(x1 - p) ? q : p));
  return [{ x: x0, y: a }, { x: v, y: a }, { x: v, y: b }, { x: x1, y: b }];
}
const num = (v, max) => (Number.isFinite(v) ? clamp(v, 0, max) : 0);

/* ------------------------------------------------------------------ guests */

const newLook = () => { const s = pick(SHIRTS); return { skin: pick(SKINS), hair: pick(HAIR), shirt: s, band: pick(SHIRTS), shoes: pick(['#5a4636', '#3f4757', '#c9a06a']), bun: Math.random() < 0.25, long: Math.random() < 0.35, hat: Math.random() < 0.22 ? 'straw' : '' }; };
class Guest extends Actor {
  constructor(x, y, look) { super(x, y); Object.assign(this, { look, path: [], seat: null, sit: false, out: false, gone: false, speed: rand(...REST.walk), age: 0.7, waveT: 0, clapT: 0 }); }
  go(list) { this.path = list; this.sit = false; }
  update(dt) {
    this.vx = this.vy = 0; this.waveT = Math.max(0, this.waveT - dt); this.clapT = Math.max(0, this.clapT - dt);
    const q = this.path[0];
    if (q) { if (this.walkTo(dt, q.x, q.y, this.speed)) this.path.shift(); }
    else if (this.out) this.gone = true;
    else if (this.seat) { this.sit = true; this.fx = this.seat.fx; this.fy = this.seat.fy; }
    this.animate(dt);
  }
  draw(ctx, talk) {
    const look = this.clapT > 0 ? { ...this.look, clap: 1 + Math.sin(this.age * 22) } : this.waveT > 0 ? { ...this.look, wave: Math.sin(this.waveT * 16) } : this.look;
    if (!this.sit) { drawPerson(ctx, this, look, false); return; }
    // On a chair the legs are out of sight.
    ctx.save(); ctx.beginPath(); ctx.rect(this.x - 40, this.y - 110, 80, 98); ctx.clip();
    ctx.translate(0, -5 - (talk ? Math.abs(Math.sin(this.age * 5 + this.phase)) * 2.4 : 0)); drawPerson(ctx, this, look, false); ctx.restore();
  }
}

/* ------------------------------------------------------- tables and counter */

class Table {
  constructor(n, instant) { const [x, y] = TABLES[n - 1]; Object.assign(this, { id: `table${n}`, n, kind: 'table', name: `Table ${n}`, x, y, age: instant ? 9 : 0, visit: null, touch: 0, work: 0 }); this.solid = { x: x - 32, y: y - 24, w: 64, h: 30 }; }
  /** Where a guest sits: at the sides first, then behind the table. Nobody sits in front, so everybody sees the plates. */
  chair(i) { const { x, y } = this; return [{ x: x - 57, y: y - 2, fx: 0.8, fy: 0.2 }, { x: x + 57, y: y - 2, fx: -0.8, fy: 0.2 }, { x: x - 24, y: y - 30, fx: 0.1, fy: 0.6 }, { x: x + 24, y: y - 30, fx: -0.1, fy: 0.6 }][i]; }
}
/** One place on the counter, for the plates of one kitchen. */
class Plate {
  constructor(r, needs, inX) { Object.assign(this, { r, needs, inX, inY: 374, count: 0, incoming: 0, bump: 0, plate: true }); }
  get space() { return this.r.open ? Math.max(0, this.r.hold - this.count - this.incoming) : 0; }
  accept(w, a, far) {
    const p = a.take(this.needs), n = a.streak++;
    if (!p) return;
    this.incoming++;
    w.send(this.needs, p.x, p.y, { x: this.inX, y: this.inY - 34 }, () => { this.incoming--; this.count++; this.bump = 1; w.sfx('pop', n, far ? 0.18 : 1); });
  }
  give(w, a) { this.count--; this.bump = 1; a.receive(w, this.needs, this.inX, this.inY - 34, a !== w.player); }
}

/** A kitchen of the restaurant, the drinks machine or the place for the platter: all their boxes stand in a row in front. */
export class Station extends House {
  constructor(id, def, x, y, instant) {
    super(id, def, x, y, instant); this.station = true;
    const n = def.needs.length, step = BOX;
    this.ports.forEach((p, i) => { p.inX = x - n * step / 2 + i * step; p.inY = y + 54; });
    this.outX = x + n * step / 2; this.outY = y + 54;
    this.solid = { x: x - 48, y: y - 30, w: 96, h: 32 }; this.inCap = 14;
  }
  update(dt, w) { this.busyT = this.busy ? (this.busyT || 0) + dt : 0; super.update(dt, w); }
  idle(dt) { this.age += dt; this.hop = Math.max(0, this.hop - dt * 3); }
  drawFloor() { /* the boxes say it all */ }
  collect(add, ctx, w) {
    const s = elastic(this.age / 0.8), grow = (fn) => () => { ctx.save(); ctx.translate(this.x, this.y); ctx.scale(s, s); ctx.translate(-this.x, -this.y); fn(); ctx.restore(); };
    add(this.y, grow(() => { const b = this.busy ? Math.sin(w.time * 14) * 0.015 : 0; ctx.save(); ctx.translate(this.x, this.y); ctx.scale(1 - b, 1 + b); LOOKS[this.kind](ctx, this, w.time); ctx.restore(); this.bar(ctx, this.x, this.y + 6); }));
    this.collectCrates(add, ctx, grow);
  }
}

/* -------------------------------------------------------------- the house */

const PACK = ['come', 'hand', 'dishes', 'eating', 'coins'];
export class Restaurant {
  constructor(farm) {
    Object.assign(this, { f: farm, tables: [], guests: [], line: [], plates: {}, nextT: 4, pass: { id: 'pass', kind: 'pass', name: 'The counter', ...COUNTER, age: 0, work: 0 }, calm: null, boomT: 1,
      buzz: 1, sign: null, signT: 0, cart: { ...DOCK, dir: -1, load: [], path: [], rest: 1 } });
    const { from, sea } = LAND;
    this.water = { x: from, y: 0, w: 3300, h: sea + 14 };
  }
  get open() { return this.f.unlocked.has('terrace'); }
  /** The land shows as soon as the storehouse can be built, with the old boards still lying around. */
  get land() { const f = this.f; return !!f.def.terrace && (this.open || !!f.store || f.def.pads.find((p) => p.id === 'store').needs.every((x) => f.unlocked.has(x)) || f.machines.some((m) => m.station) || !!f.meadow?.beach); }
  /** Whether the player stands on this side. */
  near(x) { return x > LAND.from; }
  get festival() { return this.f.world.eventOn; }
  /** The boats and the fireworks stay until the festival evening is over. */
  get party() { const w = this.f.world; return w.eventOn || !!w.show || (w.fairs > 0 && w.fairDay === w.day); }

  way(...a) { return way(...a); }
  /** How far down the boards go. */
  get bottom() { const n = this.tables.length; return BOTTOM[n > 8 ? 2 : n > 4 ? 1 : 0]; }

  /* ------------------------------------------------------------ its own team */

  /** The people of the restaurant. They never work in the market and never count there. */
  get crew() { return this.f.workers.filter((h) => h.crew); }
  get cooks() { return this.f.workers.filter((h) => h.job?.k === 'cook'); }
  /** How many can work here: one waiter for every two tables, and a cook for every kitchen. */
  get needs() { return [Math.ceil(this.tables.length / 2), clamp(this.f.machines.filter((m) => m.kind === 'kitchen').length, 1, REST.cooks)]; }
  get places() { const [a, b] = this.needs; return this.open ? Math.min(REST.most, a + b) : 0; }
  get free() { return Math.max(0, this.places - this.crew.length); }
  get fee() { return REST.fee[0] + REST.fee[1] * this.crew.length; }
  /** Who is missing most: a waiter and a cook in turn. */
  get next() { const [a, b] = this.needs, w = this.waiters.length, c = this.cooks.length; return c < b && (w > c || w >= a) ? 'cook' : 'waiter'; }
  welcome(h) {
    h.job = { k: this.next, id: '' }; h.crew = true; h.cars = false;
    Object.assign(h, { x: REST_DOOR + rand(-30, 30), y: 1050 }); h.happyT = 2;
  }
  /** Waiters of an older save join the restaurant as long as it has places. */
  gather() {
    for (const h of this.crew) if (h.job?.k !== 'waiter' && h.job?.k !== 'cook') { h.job = { k: 'waiter', id: '' }; h.task = null; }
    for (const h of this.f.workers) if (!h.crew && h.job?.k === 'waiter' && this.free) { h.crew = true; h.cars = false; }
  }
  /** Whether anybody carries goods to the kitchens and dishes to the counter. */
  get stocked() { return this.cooks.some((h) => !h.dayOff); }

  /* ------------------------------------------------------------- building */

  openUp(instant) {
    this.pass.age = instant ? 9 : 0;
    this.f.solids.push(this.pass.solid = { x: COUNTER.x - 156, y: COUNTER.y - 34, w: 312, h: 40 });
    this.addTable(1, instant); this.addTable(2, instant);
    // Rosa has cooked for the opening: the first guests do not have to wait.
    if (!instant) { for (const b of this.bins) b.count = 4; this.buzz = 1; } else this.buzz = this.tables.length;
  }
  /** Happy groups at the newest table (`cheers`) make room for the next one. */
  get newest() { return this.tables.reduce((a, t) => (!a || t.n > a.n ? t : a), null); }
  addTable(n, instant) { if (this.tables.some((t) => t.n === n)) return; this.cheers = 0; const t = new Table(n, instant); this.tables.push(t); this.tables.sort((a, b) => a.n - b.n); this.f.solids.push(t.solid); }
  building(key) { return !this.open ? null : key === 'pass' ? this.pass : this.tables.find((t) => t.id === key) || null; }
  get keys() { return this.open ? ['pass', ...this.tables.map((t) => t.id)] : []; }
  /** What the improvements do. */
  get hold() { return REST.hold[this.f.count('pass', 'pass')]; }
  get tray() { return REST.tray[this.f.count('pass', 'pass')]; }
  /** The tables from left to right, in one piece for every waiter. That zone is theirs. */
  zone(h) {
    const l = this.waiters.filter((x) => !x.dayOff), i = l.indexOf(h), n = this.tables.length, key = `${n}|${l.length}`;
    if (i < 0 || !n) return [];
    if (this.zoneKey !== key) { this.zoneKey = key; const all = [...this.tables].sort((a, b) => a.x - b.x || a.y - b.y); this.zones = l.map((_, k) => all.slice(Math.floor(k * n / l.length), Math.max(Math.floor((k + 1) * n / l.length), Math.floor(k * n / l.length) + 1))); }
    return this.zones[i] || [];
  }
  /** Where a waiter waits: beside a table at the edge of the zone, never in the aisle. */
  stand(h) {
    const z = this.zone(h), t = z[z.length - 1], i = this.waiters.indexOf(h), twin = this.waiters.slice(0, i).filter((x) => this.zone(x).at(-1) === t).length;
    if (!t) return { x: 3700 + i * 44, y: this.bottom - 14, act: 'napkin' };
    const s = twin % 2 ? 1 : -1;
    return { x: t.x + s * (42 + Math.floor(twin / 2) * 30), y: t.y + 40, act: i % 2 ? 'candle' : 'napkin', fx: -s * 0.6, fy: 0.4 };
  }
  seats(t) { return this.f.count(t.id, 'seats') ? 4 : 2; }
  waits(t) { return this.f.count(t.id, 'shade') ? REST.shade : 1; }
  /** One place on the counter for every kitchen that cooks. */
  get bins() {
    if (!this.open) return [];
    return this.f.def.main.map((id, i) => { const m = this.f.machines.find((x) => x.id === id); return m && (this.plates[m.makes] ||= new Plate(this, m.makes, COUNTER.x + (i - 1) * PLACE)); }).filter(Boolean);
  }
  bin(type) { return this.open ? this.bins.find((b) => b.needs === type) || null : null; }
  station(type) { return this.f.machines.find((m) => (m.kind === 'drinks' || m.kind === 'platter') && m.makes === type) || null; }

  /* ------------------------------------------------------------ what there is */

  get waiters() { return this.f.workers.filter((h) => h.job?.k === 'waiter'); }
  price(type) { return this.f.price(type, 1); }
  /** Finished plates of one kind that wait here, and those nobody is on the way to yet. */
  stock(type) { return this.station(type)?.output ?? this.bin(type)?.count ?? 0; }
  spare(type) { let n = this.stock(type); for (const h of this.f.workers) for (const o of h.serve?.items || []) if (!o.got && o.it.type === type) n--; return n; }
  /** Plates that were ordered and are on nobody's list. */
  wanted(type) { let n = 0; for (const t of this.tables) if (t.visit?.s === 'dishes') for (const o of t.visit.order) if (o.type === type && !o.here && !o.by) n++; return n; }
  /** What the kitchens can really cook now: [type, how many could still be ordered]. */
  menu() {
    const f = this.f, out = [];
    for (const m of f.machines) {
      if (m.kind !== 'kitchen' && m.kind !== 'platter') continue;
      const own = m.kind === 'platter', there = own ? m.output : this.stock(m.makes) + this.coming(m.makes);
      // Without a cook nobody carries plates over, so only what lies on the counter can be ordered.
      out.push([m.makes, Math.max(0, there + (own ? 0 : this.stocked ? m.output : 0) + (own || this.stocked ? Math.min(...m.ports.map((p) => p.count)) : 0) - this.ordered(m.makes))]);
    }
    return out;
  }
  /** Plates that a cook is carrying to the counter. */
  coming(type) { let n = this.plates[type]?.incoming || 0; for (const h of this.cooks) for (const k of [...h.stack, ...h.air]) if (k === type) n++; return n; }
  /** Whether at least `n` plates are cooked, or can be cooked from what lies in the kitchens. */
  ready(n) { return this.menu().reduce((a, [, k]) => a + k, 0) >= n; }
  ordered(type) { let n = 0; for (const t of this.tables) for (const o of t.visit?.order || []) if (o.type === type && !o.here) n++; return n; }

  /* ----------------------------------------------------------------- visits */

  arrive(dt) {
    const f = this.f, w = f.world, left = w.dayLen - w.t;
    if (w.guided || left < REST.last || (this.nextT -= dt) > 0) return;
    const p = w.t / w.dayLen, [a, b] = [[...REST.day].reverse().find((q) => q[0] <= p), REST.day.find((q) => q[0] > p) || REST.day.at(-1)], k = a[1] + (b[1] - a[1]) * (b[0] > a[0] ? (p - a[0]) / (b[0] - a[0]) : 0);
    // People see from the beach whether there is something to eat and somebody to serve it. The better the service, the more come.
    if (this.line.length >= REST.line || this.lack() || this.groups >= Math.min(Math.floor(this.buzz), this.full) || this.waiting >= REST.busy * this.hands) { this.nextT = 2; return; }
    this.nextT = REST.cycle / (this.tables.length * (this.festival ? 1.5 : k)) * rand(0.75, 1.25);
    const n = 2 + (Math.random() < 0.45) + (Math.random() < 0.25);
    this.line.push(this.group(n, Math.random() < 0.3));
  }
  /** How many can serve: the waiters, and the player while they are here. */
  get hands() { return this.waiters.filter((h) => !h.dayOff).length + (this.f.player.x > LAND.from ? 1 : 0); }
  /** So many groups at once: some tables always stay free, so the terrace is good to look at. */
  get full() { const n = this.tables.length; return n < 4 ? n : Math.ceil(n * (this.festival ? 0.9 : REST.fill)); }
  /** Tables that ask for something right now. The others read the menu for a while longer. */
  get asking() { return this.tables.filter((t) => t.visit?.s === 'hand' || t.visit?.s === 'dishes').length; }
  get groups() { return this.line.length + this.tables.filter((t) => t.visit && t.visit.s !== 'coins').length; }
  /** Tables that need somebody. */
  get waiting() { return this.tables.filter((t) => ['come', 'hand', 'dishes'].includes(t.visit?.s)).length; }
  /** What keeps new guests away: { icon, text }, or null when all is well. One thing at a time, the most important first. */
  lack() {
    if (!this.hands) return { icon: 'tray', text: 'Needs a waiter' };
    if (this.ready(3)) return null;
    if (!this.stocked) return { icon: 'pan', text: this.waiters.length ? 'Needs a cook' : 'Needs plates' };
    const f = this.f, list = f.machines.filter((m) => m.kind === 'kitchen').flatMap((m) => m.ports.filter((p) => !p.count && !p.incoming && !f.store?.bin(p.needs)?.count).map((p) => p.needs));
    if (!list.length) return { icon: 'clock', text: 'The food is on its way' };
    return { icon: list[0], text: `The storehouse has no ${GOODS[list[0]]}` };
  }
  /** Word gets around: a well served table brings one more group sooner, a lost one fewer. */
  praise(n) { this.buzz = clamp(this.buzz + n, 1, this.tables.length + 1); }
  /** Two to four people who came together. */
  group(n, beach) {
    const boat = this.festival && this.f.unlocked.has('square') && Math.random() < 0.6;
    const x = boat ? SQUARE.x : beach ? this.f.right + 20 : REST_DOOR, y = boat ? 210 : beach ? 1046 : 1360, g = { t: 0, guests: [] };
    for (let i = 0; i < n; i++) { const p = new Guest(x + (i - n / 2) * 24, y + (i % 2) * 20, newLook()); g.guests.push(p); this.guests.push(p); }
    this.lineUp(g, this.line.length);
    if (boat) g.guests.forEach((p, i) => p.path.unshift({ x: SQUARE.x + i * 14, y: 330 }, { x: 4626 + i * 16, y: 560 }, { x: 4616 + i * 16, y: 985 }));
    return g;
  }
  lineUp(g, i) { const x = REST_DOOR + [0, -150, 150][i]; g.at = i; g.guests.forEach((p, k) => { const to = { x: x + (k - (g.guests.length - 1) / 2) * 30, y: this.bottom + 80 + (k % 2) * 16 }; p.go(p.y > 1000 && p.x < LAND.right ? [{ x: REST_DOOR + (k - 1) * 18, y: 1060 }, to] : [to]); }); }
  /** A free table: the first group in line sits down, at a table that is big enough if there is one. */
  seat() {
    const g = this.line[0], free = this.tables.filter((t) => !t.visit && t.age > 0.8);
    if (!g || !free.length || g.guests.some((p) => p.y > 1064)) return;
    const n = g.guests.length, eager = (x) => this.cheers < STORE.groups && x === this.newest, t = free.sort((a, b) => eager(b) - eager(a) || (this.seats(b) >= n) - (this.seats(a) >= n) || this.seats(a) - this.seats(b) || a.n - b.n)[0], room = this.seats(t);
    this.line.shift();
    // Two chairs and four friends: two of them go for a swim.
    g.guests.splice(room).forEach((p) => this.leave(p));
    t.visit = { s: 'come', t: 0, wait: 0, order: [], guests: g.guests, by: 0, pay: 0, tip: 0, paid: false };
    g.guests.forEach((p, i) => { const c = t.chair(i); p.seat = c; p.go([...way(p.x, p.y, c.x, c.y), c]); });
    this.line.forEach((q, i) => this.lineUp(q, i));
  }
  leave(p, wave) {
    p.seat = null; p.out = true; if (wave) p.waveT = 2.2;
    const x = REST_DOOR + rand(-26, 26);
    p.go([...(p.y < this.bottom ? way(p.x, p.y, x, this.bottom - 4) : []), { x, y: this.bottom + 46 }, { x, y: 1372 }]);
  }
  /** Everybody gets up and the table is free. */
  clear(t, wave) { for (const p of t.visit?.guests || []) this.leave(p, wave); t.visit = null; t.touch = 0; }

  /** Somebody writes down what they want. Guests only order what the kitchens can really cook. */
  takeOrder(t) {
    const v = t.visit, f = this.f, menu = this.menu(), n = v.guests.length, left = Object.fromEntries(menu);
    v.order = [];
    for (let i = 0; i < n; i++) {
      const w = (k) => (left[k] > 0 ? (1 + Math.min(left[k], 8)) * (k !== 'platter' ? 1 : this.festival ? 40 : 0.7) : 0);
      let sum = menu.reduce((a, [k]) => a + w(k), 0), type = null;
      if (sum > 0) { let r = Math.random() * sum; for (const [k] of menu) if ((r -= w(k)) <= 0) { type = k; break; } }
      type ||= pick(menu.filter(([k]) => k !== 'platter').map(([k]) => k));
      left[type]--;
      v.order.push(this.item(type));
    }
    if (this.station('cooler') && Math.random() < REST.drinks) for (let i = 0; i < Math.min(2, n); i++) v.order.push(this.item('cooler'));
    v.s = 'dishes'; v.t = 0; v.by = 0; t.touch = 0;
    f.world.mark('tookOrder');
  }
  item(type) { return { type, pay: this.price(type), by: 0, here: false, t: 0 }; }
  /** One plate lands on the table. */
  serve(t, o, a, far) {
    const f = this.f, p = a.take(o.type), i = t.visit.order.indexOf(o);
    if (!p) return;
    o.here = true; o.by = 0; o.fly = true;
    const [px, py] = this.plateAt(t, i);
    f.send(o.type, p.x, p.y, { x: px, y: py }, () => { o.fly = false; f.sfx('pop', i + 3, far ? 0.25 : 1); });
    a.xfer = 0.16;
  }
  plateAt(t, i) { const n = t.visit?.order.length || 1, row = n > 3 ? 3 : n; return [t.x + ((i % 3) - (Math.min(row, 3) - 1) / 2) * 25, t.y - 35 + Math.floor(i / 3) * 12]; }
  /** What they pay: the plates that came, and a tip for quick service. */
  bill(t) {
    const v = t.visit, f = this.f, sum = v.order.reduce((a, o) => a + (o.here ? o.pay : 0), 0);
    v.pay = sum;
    v.tip = Math.round(sum * (REST.tip * clamp((REST.slow - v.wait) / (REST.slow - REST.quick), 0, 1) + (f.count(t.id, 'candles') ? REST.candles : 0) + f.charm('tip')));
  }
  /** The coins of a table. This is the only place where the restaurant earns money. */
  book(t, to) {
    const v = t.visit, f = this.f, d = f.today, w = f.world, all = v.pay + v.tip;
    if (v.paid) return;
    v.paid = true;
    f.money += all; d.earned += all; w.lv.earned += all;
    d.tables++; d.guests += v.guests.length || v.n || 0; d.tips += v.tip; d.tablePay += all;
    for (const o of v.order) if (o.here) { d.plates++; d.sold[o.type] = (d.sold[o.type] || 0) + 1; w.lv.sold[o.type] = (w.lv.sold[o.type] || 0) + 1; }
    if (!v.late && v.wait < REST.slow && t === this.newest) this.cheers++;
    if (!v.late) this.praise(v.wait < REST.slow ? REST.praise : 0);
    if (!v.late && (!d.tableFast || v.wait < d.tableFast)) d.tableFast = Math.max(1, v.wait);
    if (to) { for (let i = 0; i < Math.min(9, 3 + all / 25); i++) f.send('coin', t.x + rand(-20, 20), t.y - 30, () => ({ x: to.x, y: to.y - 34 }), () => f.sfx('pop', i, 0.4), { dur: 0.4, h: 50, s: 0.8, delay: i * 0.04 }); }
    f.float(`+$${all}`, t.x, t.y - 70, '#2f9e55', 24); if (v.tip) f.float(`Tip $${v.tip}`, t.x, t.y - 98, '#e08a1e', 19);
    w.mark('tablePaid'); f.events.push({ type: 'money' });
  }

  updateTable(t, dt) {
    const v = t.visit, f = this.f, day = f.world.trading;
    t.age += dt;
    if (!v) return;
    v.t += dt;
    if (v.s === 'come' || v.s === 'eating') this.enjoy(t, dt);
    if (v.s === 'come') {
      if (!v.guests.every((p) => p.sit)) { v.t = 0; return; }
      if (v.t > REST.read && this.asking < REST.ask && !this.tables.some((q) => q.visit?.s === 'come' && q.visit.t > v.t)) { v.s = 'hand'; v.t = 0; v.act = null; }
    }
    else if (v.s === 'hand') { v.wait += dt; if (v.t > REST.hand * this.waits(t)) this.giveUp(t); }
    else if (v.s === 'dishes') {
      v.wait += dt;
      for (const o of v.order) if (!o.here) { o.t += dt; if (!o.by && o.t > REST.swap && this.spare(o.type) <= 0) this.offerOther(t, o); }
      if (v.order.length && v.order.every((o) => o.here && !o.fly)) { v.s = 'eating'; v.t = 0; this.bill(t); if (day) f.sfx('ding'); }
      else if (v.t > REST.dishes * this.waits(t) || !v.order.length) { v.order = v.order.filter((o) => o.here); if (v.order.length) { v.s = 'eating'; v.t = 0; v.wait = REST.slow; this.bill(t); } else this.giveUp(t); }
    } else if (v.s === 'eating') {
      if (!v.treat && v.t > REST.eat * 0.45) this.treat(t);
      if (v.t < REST.eat) return;
      if (v.paid) { this.clear(t, true); return; }          // it was closing time: they have paid already
      v.n = v.guests.length; for (const p of v.guests) this.leave(p, true);
      v.guests = []; v.s = 'coins'; v.t = 0;
    } else if (v.t > REST.coins && !v.by) { this.book(t, null); this.clear(t); }      // nobody came: the coins go into the jar on the counter
  }
  /** A happy table wants a little more. It goes on the bill, nobody has to run for it. */
  treat(t) {
    const v = t.visit;
    v.treat = 'none';
    if (v.paid || v.late || v.wait >= REST.slow || Math.random() > REST.treat) return;
    const l = Object.keys(TREATS); let r = Math.random() * l.reduce((a, k) => a + TREATS[k].often, 0);
    const k = l.find((q) => (r -= TREATS[q].often) <= 0) || l[0], n = Math.max(1, Math.round(v.pay * TREATS[k].part));
    v.treat = k; v.pay += n; v.tip += Math.round(n * REST.tip / 2);
    this.f.float(`${TREATS[k].say} +$${n}`, t.x, t.y - 84, '#e08a1e', 18);
    if (this.near(this.f.player.x)) this.f.sfx('pop', 7);
  }
  /** One table or the whole terrace claps. */
  applaud(t, s) { for (const p of t?.visit ? t.visit.guests : this.guests) if (p.sit) p.clapT = s + rand(0, 0.5); }
  /** What people do at a table while they read or eat: clink glasses, laugh, look at the sea, point at a boat. */
  enjoy(t, dt) {
    const v = t.visit;
    if (v.act && (v.act.t += dt) > v.act.len) { v.act = null; v.actT = rand(2.5, 6); }
    if (!v.act && (v.actT = (v.actT ?? rand(1, 4)) - dt) <= 0 && v.guests.length && v.guests.every((p) => p.sit)) {
      const k = pick(v.s === 'eating' ? ['clink', 'clink', 'laugh', 'laugh', 'sea', 'point'] : ['laugh', 'sea', 'point']);
      v.act = { k, t: 0, len: { clink: 1.6, laugh: 1.8, sea: 3.2, point: 2.6 }[k], who: Math.floor(Math.random() * v.guests.length) };
    }
    if (v.act && ['sea', 'point'].includes(v.act.k)) v.guests.forEach((p, i) => { if (v.act.k === 'sea' || i === v.act.who || v.act.t > 0.7) { p.fx = p.seat ? p.seat.fx * 0.35 : 0; p.fy = -1; } });
    if (v.act?.k === 'point' && v.act.t < 1.9 && v.guests[v.act.who]) v.guests[v.act.who].waveT = 0.1;
  }
  /** Something has run out: they get something else, or do without the drink. */
  offerOther(t, o) {
    const v = t.visit, best = this.menu().map(([k]) => [k, this.spare(k) - this.wanted(k)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])[0];
    if (o.type === 'cooler') { if (o.t > REST.swap * 1.4 && v.order.length > 1) v.order = v.order.filter((x) => x !== o); return; }
    if (!best) return;
    o.type = best[0]; o.pay = this.price(o.type); o.t = 0;
    this.f.puff(t.x, t.y - 90, 6, '#fff');
  }
  /** It took far too long. No fine and no angry scene: they wave and try another day. */
  giveUp(t) { this.praise(-1); this.f.today.tablesLost++; this.clear(t, true); }

  /* ------------------------------------------------------------ by hand */

  at(p) { return this.tables.find((t) => Math.abs(p.x - t.x) < 84 && p.y > t.y - 62 && p.y < t.y + 78) || null; }
  /** The player at a table or at the counter. Returns true when this took their hands. */
  player(p, dt) {
    if (!this.open || p.x < HALL) return false;
    const f = this.f, t = this.at(p), v = t?.visit;
    for (const o of this.tables) if (o !== t) o.touch = 0;
    if (v) {
      if (v.s === 'hand') { if ((t.touch += dt) > 0.4) { this.takeOrder(t); f.sfx('pop', 6); } return true; }
      if (v.s === 'coins') { if ((t.touch += dt) > 0.7) { this.book(t, p); this.clear(t); f.puff(t.x, t.y - 26, 6, '#dff6ff'); } return true; }
      if (v.s === 'dishes' && !p.xfer) { const o = v.order.find((x) => !x.here && p.stack.includes(x.type)); if (o) { this.serve(t, o, p); return true; } }
    }
    if (p.xfer) return p.y < AT_COUNTER;
    if (p.y > AT_COUNTER || !f.world.trading) return false;
    return this.gift(p) || this.putDown(p) || this.late(p, dt);
  }
  /** Plates in the player's hands or on the way there. */
  held(p, type) { return [...p.stack, ...p.air].filter((k) => k === type).length; }
  /** Where one kind of dish lies ready, and whether the player stands right in front of it. */
  place(type) { const m = this.station(type), b = m ? null : this.bin(type); return m ? { x: m.outX, y: m.outY } : b ? { x: b.inX, y: b.inY } : null; }
  front(p, type) { const q = this.place(type); return !!q && Math.abs(p.x - q.x) < REACH && Math.abs(p.y - q.y) < 62; }
  /** In front of a dish that somebody ordered it comes into the player's hands, exactly as many as the tables still
      wait for. The player goes before the waiters. Market goods in the hands never stop the plates. */
  gift(p) {
    const f = this.f, all = [...this.bins.map((b) => b.needs), ...f.machines.filter((m) => m.kind === 'drinks' || m.kind === 'platter').map((m) => m.makes)];
    if (all.reduce((n, k) => n + this.held(p, k), 0) >= Math.max(p.cap, REST.tray[1])) return false;
    for (const t of this.tables.filter((q) => q.visit?.s === 'dishes').sort((q, r) => r.visit.wait - q.visit.wait)) for (const o of t.visit.order) {
      if (o.here || o.by === ME || !this.stock(o.type) || !this.front(p, o.type)) continue;
      if (this.f.workers.some((h) => h.serve?.items?.some((q) => q.it === o && q.got))) continue;     // a waiter brings it already
      o.by = ME; (this.station(o.type) || this.bin(o.type)).give(f, p); p.xfer = 0.14; return true;
    }
    return false;
  }
  /** What no table waits for goes back to its own place, from right in front of it. */
  putDown(p) {
    const f = this.f, more = (k) => this.front(p, k) && this.held(p, k) > this.wanted(k) + this.mine(k);
    for (const b of this.bins) if (p.stack.includes(b.needs) && more(b.needs) && b.space > 0) { b.accept(f, p); p.xfer = 0.085; return true; }
    for (const m of f.machines) if ((m.kind === 'drinks' || m.kind === 'platter') && p.stack.includes(m.makes) && more(m.makes)) { p.take(m.makes); m.output++; p.xfer = 0.12; return true; }
    return false;
  }
  /** How many orders of one kind the player has taken on. */
  mine(type) { let n = 0; for (const t of this.tables) for (const o of t.visit?.order || []) if (o.type === type && !o.here && o.by === ME) n++; return n; }
  /** An ordered dish is not there yet: a word says so, instead of nothing happening. */
  late(p, dt) {
    this.lateT = (this.lateT || 0) - dt;
    if (this.lateT > 0) return false;
    const o = this.tables.flatMap((t) => (t.visit?.s === 'dishes' ? t.visit.order : [])).find((q) => !q.here && !q.by && !this.stock(q.type) && this.front(p, q.type));
    if (o) { this.lateT = 5; this.f.world.float(`${GOODS[o.type][0].toUpperCase()}${GOODS[o.type].slice(1)}: not ready yet`, p.x, p.y - 92, '#b0503a', 17); }
    return false;
  }

  /* --------------------------------------------------------- the manager's cart */

  /** Where the market has something to spare for the storehouse: { type, n, x, take }. The storehouse comes first: a shelf keeps
      a third for the shoppers, and less while a kitchen would have to wait. */
  stops() {
    const f = this.f, out = [];
    for (const b of f.store?.bins || []) {
      const type = b.needs, s = f.shelves[type], ice = f.ice?.bin(type), miss = b.space - this.cart.load.filter((k) => k === type).length;
      if (!s || miss < 1) continue;
      const keep = Math.ceil(s.cap * (b.count < 3 ? 0.15 : 0.33)), over = Math.max(0, s.count - keep), n = Math.min(miss, s.back + over + Math.max(0, (ice?.count || 0) - 4));
      if (n > 0) out.push({ type, n, x: s.x, low: 1 - b.count / b.m.cap, take: () => { if (s.back > 0) s.back--; else if (ice?.count > 4) ice.count--; else if (s.count > keep) s.count--; else return false; return true; } });
    }
    return out;
  }
  drive(dt) {
    const c = this.cart, f = this.f, store = f.store;
    c.run = false;
    if (!f.managed || !store || (c.rest -= dt) > 0) return;
    const to = c.path[0];
    if (!to) {
      if (c.load.length) {
        c.rest = 0.1;
        const i = c.load.findIndex((k) => store.bin(k).space > 0);
        if (i >= 0) { const type = c.load.splice(i, 1)[0], b = store.bin(type); b.incoming++; store.note(f, type); f.send(type, c.x + 30, c.y - 40, { x: b.inX, y: b.inY - 14 }, () => { b.incoming--; b.count++; b.bump = 1; f.sfx('pop', 3, 0.25); }); return; }
      }
      const list = this.stops(), n = list.reduce((a, s) => a + s.n, 0);
      c.idle = (c.idle || 0) + dt;
      if (c.load.length >= REST.cart / 2 || !n || (n < 5 && c.idle < 4)) { c.rest = 0.3; c.idle += 0.3; return; }
      c.idle = 0;
      // What the storehouse misses most comes first onto the cart.
      let room = REST.cart - c.load.length; const go = [];
      for (const s of list.sort((a, b) => b.low - a.low)) { s.n = Math.min(s.n, room, s.low > 0.75 ? 10 : 6); if (s.n > 0) { room -= s.n; go.push(s); } }
      go.sort((a, b) => b.x - a.x);
      c.path = [{ ...STEP }, { x: TURN, y: ROAD }, ...go.map((s) => ({ x: s.x, y: ROAD, s })), { x: TURN, y: ROAD }, { ...STEP }, { ...DOCK }];
      return;
    }
    const d = dist(c.x, c.y, to.x, to.y), v = Math.min(d, REST.drive * dt);
    if (d > 0.5) { c.run = true; if (Math.abs(to.x - c.x) > 2) c.dir = to.x > c.x ? 1 : -1; c.x += (to.x - c.x) / d * v; c.y += (to.y - c.y) / d * v; return; }
    if (to.s && c.load.length < REST.cart && (to.got = (to.got || 0) + 1) <= to.s.n && to.s.take()) { c.load.push(to.s.type); f.sfx('pop', c.load.length, 0.2); c.rest = 0.07; return; }
    c.path.shift();
  }
  /** Sunset, or somebody cleans up: the cart is home, and what it carried lies in the storehouse. */
  parkCart() {
    const c = this.cart, f = this.f;
    for (const type of c.load.splice(0)) { const b = f.store?.bin(type); if (b) { b.count++; f.store.note(f, type); } else f.putBack(type); }
    Object.assign(c, { ...DOCK, path: [], rest: 1, dir: -1, run: false });
  }

  /* --------------------------------------------------------------- waiters */

  /** The next thing a waiter does at the tables. Returns false when there is nothing, so that they have a rest. */
  work(h, dt) {
    if (h.serve) { this.step(h, dt); return true; }
    if (h.incoming) return true;
    if (h.stack.length) return this.reuse(h);
    let best = null, top = 1e9;
    if (h.restT > 0) return false;
    const mine = this.zone(h), d = (t) => Math.abs(h.x - t.x) + Math.abs(h.y - t.y - 50) + (mine.includes(t) ? 0 : 900), see = (score, job) => { if (score < top) { top = score; best = job; } };
    for (const t of this.tables) {
      const v = t.visit;
      if (!v || v.by || (!mine.includes(t) && v.t < REST.help)) continue;
      if (v.s === 'hand') see(d(t) - v.t * 14, { k: 'order', t });
      else if (v.s === 'coins' && v.t > REST.bill) see(d(t) + (this.line.length ? -120 : 160) - v.t * 8, { k: 'coins', t });
      else if (v.s === 'dishes') { const l = v.order.filter((o) => !o.here && !o.by), n = l.filter((o) => this.spare(o.type) > 0).length; if (n && (n === l.length || v.t > 16)) see(d(t) * 0.5 - 60 - v.t * 12, { k: 'bring', t }); }
    }
    if (!best) return false;
    if (best.k === 'bring') {
      best.items = [];
      // First this table, then others on the way, until the tray is full.
      for (const t of [best.t, ...this.tables.filter((x) => x !== best.t && x.visit?.s === 'dishes' && mine.includes(x)).sort((a, b) => dist(a.x, a.y, best.t.x, best.t.y) - dist(b.x, b.y, best.t.x, best.t.y))])
        for (const o of t.visit.order) if (best.items.length < this.tray && !o.here && !o.by && this.spare(o.type) - best.items.filter((q) => q.it.type === o.type).length > 0) { o.by = h.id; best.items.push({ t, it: o, got: false }); }
      if (!best.items.length) return false;
    } else best.t.visit.by = h.id;
    h.serve = best;
    return true;
  }
  /** Plates without a table: another table gets them, or they go back. */
  reuse(h) {
    const items = [];
    for (const type of h.stack) for (const t of this.tables) { const o = t.visit?.s === 'dishes' && t.visit.order.find((x) => x.type === type && !x.here && !x.by); if (o) { o.by = h.id; items.push({ t, it: o, got: true }); break; } }
    if (items.length) { h.serve = { k: 'bring', t: items[0].t, items }; return true; }
    const type = h.stack.at(-1), m = this.station(type);
    if (!m) return false;                                   // the usual way: back to the counter
    h.serve = { k: 'back', m, items: [] };
    return true;
  }
  step(h, dt) {
    const j = h.serve, f = this.f, v = j.t?.visit, end = () => { h.serve = null; h.restT = REST.rest; };
    h.idleT = 0; h.busyT += dt; h.xp.shop += dt; h.practice(f, dt);
    if (j.k === 'back') { if (h.goto(f, dt, j.m.outX, PICK) && !h.xfer) { if (h.take(j.m.makes)) { j.m.output++; h.xfer = 0.15; } else end(); } return; }
    if (j.k !== 'bring') {
      if (!v || v.by !== h.id || v.s !== (j.k === 'order' ? 'hand' : 'coins')) { end(); return; }
      if (!h.goto(f, dt, j.t.x + 4, j.t.y + 50)) return;
      h.fy = -0.4; j.time = (j.time || 0) + dt * h.rate;
      if (j.k === 'order' && j.time > 0.9) { this.takeOrder(j.t); end(); }
      if (j.k === 'coins' && j.time > 1.1) { this.book(j.t, h); this.clear(j.t); end(); }
      return;
    }
    const next = j.items.find((q) => !q.got);
    if (next) {
      if (next.it.by !== h.id || next.it.here || !next.t.visit) { j.items = j.items.filter((q) => q !== next); return; }
      const src = this.station(next.it.type) || this.bin(next.it.type), x = src.outX ?? src.inX;
      if (!h.goto(f, dt, x, PICK) || h.xfer) return;
      if ((src.output ?? src.count) > 0) { src.give(f, h); next.got = true; h.xfer = 0.2; } else { next.it.by = 0; j.items = j.items.filter((q) => q !== next); }
      return;
    }
    if (h.incoming) return;
    const o = j.items[0];
    if (!o) { end(); return; }
    if (o.it.here || o.t.visit?.s !== 'dishes' || !o.t.visit.order.includes(o.it) || !h.stack.includes(o.it.type)) { if (o.it.by === h.id) o.it.by = 0; j.items.shift(); return; }
    if (h.goto(f, dt, o.t.x + 4, o.t.y + 50) && !h.xfer) { h.fy = -0.4; this.serve(o.t, o.it, h, true); j.items.shift(); }
  }
  /** What a cook does: finished dishes go to the counter, and goods from the storehouse to the kitchens. What guests wait for comes first. */
  cook(h, add) {
    const f = this.f, store = f.store;
    for (const m of f.machines) {
      if (!m.station) continue;
      const hot = this.wanted(m.makes) > this.stock(m.makes) ? 1.4 : 0, b = m.kind === 'kitchen' ? this.bin(m.makes) : null;
      if (b && m.output > 0 && b.space > 0) add(m.makes, b, 'kitchen', 2.2 + hot + Math.min(1.2, m.output * 0.2) + (b.count ? 0 : 0.8), m);
      for (const p of m.ports) {
        const from = store?.bin(p.needs);
        if (p.space <= 2 || !from?.count) continue;
        const other = m.ports.length > 1 ? Math.min(...m.ports.filter((q) => q !== p).map((q) => q.count)) : p.count;
        add(p.needs, p, 'kitchen', 1.6 + hot + clamp((other - p.count) * 0.3, -1.6, 1.2) + (1 - Math.min(1, p.count / 8)) * 1.6, m, from);
      }
    }
  }
  /** Who is on a job is checked all the time, so nothing stays reserved for somebody who went home. */
  check() {
    const mine = new Set(), on = new Map();
    for (const h of this.f.workers) { if (h.serve && (h.job?.k !== 'waiter' || h.dayOff)) h.serve = null; if (h.serve) { on.set(h.id, h.serve.t); for (const q of h.serve.items || []) mine.add(q.it); } }
    const has = {};
    for (const t of this.tables) { const v = t.visit; if (!v) continue; if (v.by && on.get(v.by) !== t) v.by = 0; for (const o of v.order) { if (o.by === ME && !o.here && (has[o.type] ??= this.held(this.f.player, o.type)) > 0) { has[o.type]--; continue; } if (o.by && !mine.has(o)) o.by = 0; } }
  }

  /* ------------------------------------------------------------------ time */

  update(dt) {
    for (const b of this.bins) b.bump = Math.max(0, b.bump - dt * 5);
    this.pass.age += dt; this.drive(dt);
    if (this.open) {
      this.gather(); this.check(); this.arrive(dt); this.seat();
      // The sign appears only when something is missing for a moment.
      const no = this.f.world.guided ? null : this.lack();
      this.signT = no ? this.signT + dt : 0; this.sign = this.signT > 2 ? no : null;
    }
    for (const g of [...this.line]) if ((g.t += dt) > REST.queue) { this.line.splice(this.line.indexOf(g), 1); g.guests.forEach((p) => this.leave(p, true)); this.line.forEach((q, i) => this.lineUp(q, i)); }
    this.move(dt); this.spread(dt);
    this.fire(dt);
    const busy = this.tables.filter((t) => t.visit).length;
    if (busy > this.f.today.tablesFull) this.f.today.tablesFull = busy;
  }
  move(dt) {
    for (const p of this.guests) p.update(dt);
    this.guests = this.guests.filter((p) => !p.gone);
    for (const t of this.tables) this.updateTable(t, dt);
  }
  /** Two who stand in the same place make room for each other. */
  spread(dt) {
    const l = this.f.workers.filter((h) => h.crew && !h.away && h.x > HALL);
    for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) { const a = l[i], b = l[k], dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) < 26 && Math.abs(dy) < 20) { const q = (dx < 0 ? -1 : 1) * 34 * dt; if (!a.serve || b.serve) a.x -= q; if (!b.serve || a.serve) b.x += q; } }
  }
  /** Fireworks over the sea: some during the festival, and many when Rosa gives away her cap. */
  fire(dt) {
    const f = this.f, W = f.world, b = f.toys.bursts;
    if (!this.party || W.calm || (this.boomT -= dt) > 0 || b.length > 6 || (W.phase === 'morning')) return;
    this.boomT = W.show ? rand(0.25, 0.5) : W.phase === 'day' ? rand(3, 6) : rand(1.2, 2.4);
    const x = W.show ? REST_DOOR + rand(-430, 430) : rand(LAND.from + 200, f.right - 80);
    b.push({ x0: x + rand(-40, 40), y0: 190, x, y: rand(44, 110), t: 0, c: pick(['#ffd66b', '#ff8fb5', '#8fe0ff', '#a9f0a0', '#ffb07a']) });
    f.sfx('pop', Math.floor(rand(0, 12)), 0.3);
  }
  /** During the photo everybody stands still, only the rockets fly. */
  salute(dt) { const b = this.f.toys.bursts; this.boomT = Math.min(this.boomT, 0.5); this.fire(dt); let n = 0; for (const q of b) if ((q.t += dt) < 1.9) b[n++] = q; b.length = n; }
  /** Outside the market: whoever still sits there finishes, waves and walks home. */
  idle(dt) { this.pass.age += dt; this.sign = null; if (this.open) this.gather(); this.move(dt); this.fire(dt); }
  /** Closing time. Nobody is sent away: what was ordered is served from what there is, and everybody pays now, once. */
  close(quick) {
    const f = this.f, hands = [f.player, ...f.workers];
    const find = (type) => {
      for (const a of hands) if (a.stack.includes(type)) { a.take(type); return true; }
      const m = f.machines.find((x) => x.makes === type), b = this.plates[type];
      if (b?.count > 0) { b.count--; return true; }
      if (m?.output > 0) { m.output--; return true; }
      return false;
    };
    for (const h of f.workers) h.serve = null;
    for (const t of this.tables) {
      const v = t.visit;
      if (!v) continue;
      if (v.s === 'come' || v.s === 'hand') this.takeOrder(t);
      if (v.s === 'dishes') {
        for (const o of v.order) {
          o.fly = false;
          if (o.here) continue;
          if (find(o.type)) { o.here = true; continue; }
          const other = o.type !== 'cooler' && f.def.main.map((id) => f.def.machines[id].makes).find((k) => find(k));
          if (other) { o.type = other; o.pay = this.price(other); o.here = true; }
        }
        v.late = true;                                       // too easy to count as quick
        v.order = v.order.filter((o) => o.here); v.s = 'eating'; v.t = rand(0, 4);
        if (v.order.length) this.bill(t); else { this.clear(t, true); continue; }
      }
      this.book(t, null);
      if (v.s === 'coins') this.clear(t);
    }
    this.parkCart();
    for (const g of this.line.splice(0)) g.guests.forEach((p) => this.leave(p, true));
    if (quick) { for (const t of this.tables) t.visit = null; this.guests = []; }
  }

  /* --------------------------------------------------------------- the save */

  pack() {
    if (!this.open) return null;
    // What somebody carries lies on the counter after a reload.
    const plates = {}; for (const k in this.plates) { plates[k] = this.plates[k].count + this.plates[k].incoming; for (const h of [this.f.player, ...this.f.workers]) for (const q of [...h.stack, ...h.air]) if (q === k) plates[k]++; }
    return { plates, buzz: Math.round(this.buzz * 100) / 100, next: Math.round(this.nextT), cheers: this.cheers, line: this.line.map((g) => g.guests.length),
      tables: this.tables.map((t) => { const v = t.visit; return !v || v.paid ? 0 : { s: v.s, t: Math.round(v.t * 10) / 10, wait: Math.round(v.wait * 10) / 10, treat: v.treat ? 1 : 0, n: v.guests.length || v.n || 0, pay: v.pay, tip: v.tip, order: v.order.map((o) => [o.type, o.here ? 1 : 0, Math.round(o.t)]) }; }) };
  }
  unpack(s, day) {
    if (!s || typeof s !== 'object' || !this.open) return;
    const list = (v) => (Array.isArray(v) ? v : []), types = new Set([...this.menu().map(([k]) => k), 'cooler']);
    this.nextT = num(s.next, 90); this.cheers = Math.floor(num(s.cheers, 99));
    for (const b of this.bins) b.count = Math.floor(num(s.plates?.[b.needs], 200));
    this.buzz = Number.isFinite(s.buzz) ? clamp(s.buzz, 1, 11) : this.tables.length;
    if (!day) return;
    this.tables.forEach((t, i) => {
      const d = list(s.tables)[i];
      if (!d || !PACK.includes(d.s)) return;
      const n = clamp(Math.floor(num(d.n, 4)) || 2, 1, this.seats(t)), v = t.visit = { s: d.s, t: num(d.t, 200), wait: num(d.wait, 400), n, by: 0, paid: false, treat: d.treat ? 'none' : '', guests: [], pay: 0, tip: 0, order: list(d.order).slice(0, 6).filter((o) => types.has(o?.[0])).map((o) => ({ ...this.item(o[0]), here: !!o[1], t: num(o[2], 200) })) };
      if (v.s !== 'hand' && v.s !== 'come' && !v.order.length) { t.visit = null; return; }
      if (v.s === 'eating' || v.s === 'coins') { v.pay = Math.floor(num(d.pay, 2000)); v.tip = Math.floor(num(d.tip, 2000)); }
      if (v.s !== 'coins') for (let k = 0; k < n; k++) { const c = t.chair(k), p = new Guest(c.x, c.y, newLook()); p.seat = c; p.sit = true; p.age = 9; v.guests.push(p); this.guests.push(p); }
    });
    for (const n of list(s.line).slice(0, REST.line)) { const g = this.group(clamp(Math.floor(num(n, 4)) || 2, 2, 4)); g.guests.forEach((p) => { p.y = 1000; }); this.line.push(g); }
  }
  /** A dish that somebody had to put down goes back to its machine or onto the counter. */
  putBack(type) { const m = this.station(type) || this.f.machines.find((x) => x.station && x.makes === type), b = this.bin(type); if (b) b.count++; else if (m) m.output++; return !!m; }
  /** Whether somebody waits: for the dot on the phone button. */
  get calls() { return !!this.sign || this.tables.some((t) => ['hand', 'coins'].includes(t.visit?.s) || (t.visit?.s === 'dishes' && t.visit.t > 25)); }

  /* --------------------------------------------------------------- drawing */

  /** Sand, sea and boards: painted once, with the ground. */
  paint(ctx, right) {
    const { from, sea } = LAND, shore = (d) => { ctx.beginPath(); ctx.moveTo(from + 40 - d * 1.4, -300); ctx.lineTo(from + 40 - d * 1.4, 0); ctx.quadraticCurveTo(from + 34 - d, sea - 60 + d, from + 130, sea - 14 + d); for (let x = from + 130; x <= right + 200; x += 60) ctx.lineTo(x, sea - 12 + d + Math.sin(x * 0.013) * 7); ctx.lineTo(right + 200, -300); ctx.closePath(); ctx.fill(); };
    for (const [c, d] of [['#ecd596', 26], ['#dcc284', 10], ['#fff', 3], ['#8eeadf', -5], ['#5fdcd6', -22], ['#3cc6cd', -58], ['#28a9bd', -108]]) { ctx.fillStyle = c; shore(d); }
    // The kitchen yard: a path from the garden, and stones in front of the kitchens.
    ctx.fillStyle = '#e6d3a0'; rr(ctx, LAND.from - 60, 566, DECK.x - LAND.from + 60, 46, 20); ctx.fill(); rr(ctx, LAND.from - 60, 440, DECK.x - LAND.from + 40, 62, 24); ctx.fill();
    ctx.fillStyle = 'rgba(70,50,20,.2)'; rr(ctx, YARD.x - 6, YARD.y + 8, YARD.w + 12, YARD.h + 6, 16); ctx.fill();
    ctx.fillStyle = '#cbb68c'; rr(ctx, YARD.x - 4, YARD.y - 4, YARD.w + 8, YARD.h + 8, 16); ctx.fill();
    ctx.save(); rr(ctx, YARD.x, YARD.y, YARD.w, YARD.h, 13); ctx.clip();
    for (let j = 0; j * 40 < YARD.h; j++) for (let i = -1; i * 62 < YARD.w; i++) { ctx.fillStyle = ['#ead9b4', '#e2cfa6', '#f0e1c0'][(i * 5 + j * 3 + 9) % 3]; rr(ctx, YARD.x + i * 62 + (j % 2) * 31 + 2, YARD.y + j * 40 + 2, 58, 36, 7); ctx.fill(); }
    ctx.restore();
    const { x, y, w } = DECK, h = this.bottom - y, old = !this.open;
    ctx.fillStyle = 'rgba(70,50,20,.22)'; rr(ctx, x - 4, y + 12, w + 14, h + 10, 14); ctx.fill();
    ctx.save(); rr(ctx, x, y, w, h, 12); ctx.clip();
    if (old) { ctx.fillStyle = '#e4cd95'; ctx.fillRect(x, y, w, h); }
    for (let j = 0; j * 22 < h; j++) for (let i = -1; i * 174 < w; i++) {
      const bx = x + i * 174 + (j % 3) * 58, by = y + j * 22, k = (i * 7 + j * 13 + 40) % 11;
      if (old && k > 6) continue;
      ctx.fillStyle = old ? ['#b99c74', '#a98d67', '#c4aa82'][k % 3] : ['#d9ad76', '#d2a46c', '#dfb681'][k % 3]; ctx.fillRect(bx + (old ? (k - 3) * 2 : 0), by, 173, 21);
      ctx.fillStyle = 'rgba(90,55,20,.28)'; ctx.fillRect(bx, by + 20, 174, 2); ctx.beginPath(); ctx.arc(bx + 6, by + 10, 1.6, 0, TAU); ctx.arc(bx + 166, by + 10, 1.6, 0, TAU); ctx.fill();
    }
    ctx.restore();
    if (!old) { ctx.strokeStyle = '#a5753f'; ctx.lineWidth = 7; rr(ctx, x + 3, y + 3, w - 6, h - 6, 11); ctx.stroke(); }
    // Steps on the two sides where people come in.
    ctx.fillStyle = old ? '#b99c74' : '#c99a63'; rr(ctx, x - 26, 432, 30, 76, 5); ctx.fill(); rr(ctx, REST_DOOR - 58, y + h - 4, 116, 26, 5); ctx.fill();
    ctx.fillStyle = 'rgba(90,55,20,.25)'; ctx.fillRect(x - 12, 436, 3, 68); ctx.fillRect(REST_DOOR - 54, y + h + 8, 108, 3);
    if (this.f.unlocked.has('square')) {
      // The festival square: round stones, and a jetty into the sea for the boats with the lights.
      const cx = SQUARE.x, cy = SQUARE.y; for (const [c, r] of [['#d9c08a', 1.06], ['#efe3c4', 1], ['#e2d2aa', 0.8], ['#efe3c4', 0.62], ['#f2a65a', 0.2]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(cx, cy, 270 * r, 104 * r, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(20,70,110,.25)'; ctx.fillRect(cx - 60, 40, 132, cy - 120); for (let i = 0; i * 20 < cy - 110; i++) { ctx.fillStyle = i & 1 ? '#c99a63' : '#d4a771'; ctx.fillRect(cx - 66, 34 + i * 20, 132, 19); }
    }
  }
  /** Waves, and on a festival night the boats with their lights. */
  drawSea(ctx, t, view) {
    const x0 = Math.max(LAND.from + 120, view.x - 40), x1 = Math.min(this.f.right + 60, view.x + view.w + 40);
    if (x1 < x0 || view.y > LAND.sea) return;
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = Math.floor(x0 / 86); i * 86 < x1; i++) { const x = i * 86 + Math.sin(t * 0.7 + i) * 9, y = 30 + ((i * 53) % 150) + Math.sin(t + i * 2) * 3; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 11, y - 6, x + 22, y); }
    ctx.stroke();
    if (this.party) for (let i = 0; i < 6; i++) lightBoat(ctx, LAND.from + 190 + ((i * 262 + t * (9 + i * 1.6)) % (this.f.right - LAND.from - 120)), 62 + (i * 47) % 108, t + i * 2, i);
    if (this.calm === 'dolphins') for (let i = 0; i < 3; i++) dolphin(ctx, 4336 + i * 70, 128 + i * 22, (t * 0.45 + i * 0.27) % 1);
  }
  collect(add, ctx, vis) {
    const f = this.f, t = f.time, W = f.world;
    // In the evening Rosa sits at the end of her pier, and there is room next to her.
    if (W.calmTime && W.phase === 'evening' && !W.show && f.unlocked.has('grill') && vis(CALM.pier.x, CALM.pier.y, 120)) add(CALM.pier.y - 1, () => sitting(ctx, CALM.pier.x - 38, CALM.pier.y - 1, ROSA, { ...PEOPLE.rosa.look, ...(this.calm === 'pier' ? { wave: Math.sin(t * 2) * 0.3 } : {}) }, t));
    if (f.managed && vis(this.cart.x, this.cart.y, 120)) add(this.cart.y, () => foodCart(ctx, this.cart, t));
    if (f.store && !f.ready && !f.world.photoAll && vis(2720, 640, 200)) add(650, () => feedBoard(ctx, 2720, 650, f.trial));
    if (!this.land || !vis(REST_DOOR, 600, 860)) return;
    if (!this.open) { for (const [i, [x, y]] of [[3740, 420], [4350, 470], [3850, 600], [4410, 590]].entries()) add(y, () => brokenChair(ctx, x, y, i)); add(300, () => LOOKS.irrfansSign(ctx, REST_DOOR, 296, 0, t, true)); return; }
    const lit = this.lit;
    add(262, () => LOOKS.irrfansSign(ctx, REST_DOOR, 262, lit, t));
    add(COUNTER.y + 2, () => { const s = elastic(this.pass.age / 0.8); ctx.save(); ctx.translate(COUNTER.x, COUNTER.y); ctx.scale(s, s); LOOKS.pass(ctx, this.pass); ctx.restore(); });
    for (const b of this.bins) add(b.inY - 20, () => this.drawPlates(ctx, b));
    for (const [x, y] of this.posts) add(y, () => lamp(ctx, x, y, lit));
    for (const q of this.tables) this.collectTable(add, ctx, q, t);
    for (const p of this.guests) if (!p.sit) add(p.y, () => p.draw(ctx));
    // Beside the terrace, for the calm evening.
    add(CALM.umbrella.y - 26, () => parasol(ctx, CALM.umbrella.x + 40, CALM.umbrella.y - 26)); add(CALM.umbrella.y - 6, () => towel(ctx, CALM.umbrella.x, CALM.umbrella.y));
    if (f.unlocked.has('square')) this.collectSquare(add, ctx, t);
  }
  get posts() { const b = this.bottom - 8; return [DECK.x + 14, DECK.x + DECK.w - 14].flatMap((x) => [300, 520, 720, b].filter((y) => y <= b && (y === b || b - y > 60)).map((y) => [x, y])); }
  /** How bright the lanterns are, from 0 to 1. */
  get lit() { const w = this.f.world; return clamp(((w.life?.hour ?? (w.phase === 'evening' ? 1 : 0)) - LIGHT.sunset) / 0.12, 0, 1); }
  drawPlates(ctx, b) { const s = 1 + b.bump * 0.1; for (let i = 0; i < Math.min(b.count, 10); i++) { const x = b.inX - 22 + (i % 3) * 22, y = b.inY - 58 - Math.floor(i / 3) * 9; disc(ctx, '#fff', x, y + 5, 11 * s, 4.5); drawIcon(ctx, b.needs, x, y - 1, 0.72); } label(ctx, String(b.count), b.inX, b.inY - 8, 15, '#fff', '#2f7f96', 4); }
  collectTable(add, ctx, q, t) {
    const v = q.visit, s = elastic(q.age / 0.8), n = this.seats(q), { x, y } = q, talk = v?.s === 'eating', grow = (fn) => () => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(-x, -y); fn(); ctx.restore(); };
    for (let i = 0; i < n; i++) { const c = q.chair(i), p = v?.guests[i]?.sit ? v.guests[i] : null; add(c.y - 1, grow(() => chairBack(ctx, c, i))); if (p) add(c.y, () => p.draw(ctx, talk || v.act?.k === 'laugh')); add(c.y + 1, grow(() => chairSeat(ctx, c, i, !!p))); }
    if (q.opt?.shade && !this.f.world.show) add(y - 40, grow(() => parasol(ctx, x, y - 34, q.n)));
    add(y + 6, grow(() => {
      LOOKS.tableTop(ctx, x, y, q);
      if (v) v.order.forEach((o, i) => { if (!o.here || o.fly || v.s === 'coins') return; const [px, py] = this.plateAt(q, i), left = v.s === 'eating' ? 1 - v.t / REST.eat : 1; disc(ctx, '#fff', px, py + 6, 12.5, 5.2); if (left > 0.08) drawIcon(ctx, o.type, px, py - 1, 0.5 + 0.42 * left); });
      if (v?.s === 'coins') {
        // The bill stays for a moment, so everybody can read it.
        for (let i = 0; i < 4; i++) drawIcon(ctx, 'coin', x + 12 + (i % 2) * 11, y - 26 - Math.floor(i / 2) * 6, 0.62);
        ctx.save(); ctx.translate(x - 19, y - 30); ctx.rotate(-0.08); box(ctx, 'rgba(58,48,16,.22)', -20, -12, 42, 26, 3); box(ctx, '#fff', -21, -14, 42, 26, 3); label(ctx, `$${v.pay + v.tip}`, 0, 0, 15, '#2f9e55', '#fff', 0); ctx.restore();
      }
      if (v?.s === 'come' && v.guests.every((p) => p.sit)) for (const s of [-1, 1]) { ctx.save(); ctx.translate(x + s * 19, y - 33); ctx.rotate(s * 0.12); box(ctx, '#2f7f96', -9, -13, 18, 23, 2); box(ctx, '#fff6e0', -7, -11, 14, 19, 1); for (let i = 0; i < 3; i++) box(ctx, '#d8b98a', -4, -7 + i * 5, 8, 2, 1); ctx.restore(); }
      if (v?.s === 'eating' && v.treat === 'dessert') for (const s of v.guests.length > 2 ? [-1, 0, 1] : [-1, 1]) { const px = x + s * 20, py = y - 24; poly(ctx, '#bfe6f5', [[px - 6, py - 6], [px + 6, py - 6], [px, py + 4]]); disc(ctx, '#ffb7c8', px, py - 8, 6); disc(ctx, '#fff3dc', px + 2, py - 12, 4); disc(ctx, '#e8404a', px + 1, py - 16, 2); }
      if (v?.s === 'eating' && (v.treat === 'drink' || v.treat === 'round')) for (const s of v.treat === 'round' ? [-1, 0, 1] : [-1, 1]) drawIcon(ctx, 'cooler', x + s * 22, y - 26, 0.5);
      if (v?.act?.k === 'clink') { const k = Math.sin(Math.min(1, v.act.t / 0.5) * Math.PI / 2), gap = 20 * (1 - k) + 6; for (const s of [-1, 1]) { ctx.save(); ctx.translate(x + s * gap, y - 58 - k * 6); ctx.rotate(-s * 0.3 * k); box(ctx, '#e8f6fa', -5, -8, 10, 15, 3); box(ctx, s < 0 ? '#ffb84d' : '#ff8fa3', -4, -3, 8, 9, 2); ctx.restore(); } if (k > 0.95 && v.act.t < 1) for (let i = 0; i < 5; i++) { const a = -Math.PI * (0.1 + i * 0.2); line(ctx, '#ffd34d', 2.4, [[x + Math.cos(a) * 9, y - 72 + Math.sin(a) * 9], [x + Math.cos(a) * 16, y - 72 + Math.sin(a) * 16]]); } }
      if (this.f.world.phase === 'evening' || this.lit > 0.2 || q.opt?.candles) flame(ctx, x, y - 38, t + q.n, q.opt?.candles);
    }));
  }
  /** One picture for each table: hand, dishes, eating or coins. A ring shows how long they still wait. */
  drawOver(ctx) {
    const t = this.f.time;
    if (!this.open || this.f.world.show) return;
    // A ring on the boards shows where an ordered dish lies ready for the player.
    if (this.f.player.x > HALL) for (const k of new Set(this.tables.flatMap((q) => (q.visit?.s === 'dishes' ? q.visit.order : [])).filter((o) => !o.here && !o.by && this.stock(o.type)).map((o) => o.type))) {
      const q = this.place(k), s = 1 + Math.sin(t * 5) * 0.06; if (!q) continue;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(q.x, q.y + 34, 33 * s, 13 * s, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#35b35c'; ctx.lineWidth = 4; ctx.stroke();
    }
    for (const q of this.tables) {
      const v = q.visit;
      if (!v || v.s === 'come' || v.paid && v.s !== 'eating') continue;
      const x = q.x, y = q.y - (q.opt?.shade ? 152 : this.seats(q) > 2 ? 122 : 100), left = v.s === 'hand' ? 1 - v.t / (REST.hand * this.waits(q)) : v.s === 'dishes' ? 1 - v.t / (REST.dishes * this.waits(q)) : 0, col = left > 0.5 ? '#3fb565' : left > 0.25 ? '#e0a63a' : '#e8503f';
      if (v.s === 'dishes') {
        const list = v.order, w = list.length * 29 + 38;
        box(ctx, 'rgba(58,48,16,.2)', x - w / 2, y - 17, w, 39, 19); box(ctx, '#fff', x - w / 2, y - 21, w, 39, 19); poly(ctx, '#fff', [[x - 6, y + 15], [x + 6, y + 15], [x, y + 23]]);
        list.forEach((o, i) => { const px = x - w / 2 + 21 + i * 29; ctx.globalAlpha = o.here ? 0.35 : 1; drawIcon(ctx, o.type, px, y - 1, 1); ctx.globalAlpha = 1; if (o.here) line(ctx, '#3fb565', 3.4, [[px - 5, y + 1], [px - 1, y + 6], [px + 7, y - 5]]); });
        ring(ctx, x + w / 2 - 16, y - 1, 9, left, col);
        continue;
      }
      if (v.act?.k === 'laugh') { const c = q.chair(v.act.who), k = v.act.t / v.act.len; ctx.globalAlpha = Math.sin(k * Math.PI); label(ctx, 'ha ha!', c.x, c.y - 84 - k * 14, 15, '#fff', '#8a5a2d', 4); ctx.globalAlpha = 1; }
      const bob = Math.sin(t * 4 + q.n) * (v.s === 'eating' ? 1 : 3), r = v.s === 'eating' ? 14 : 24;
      disc(ctx, 'rgba(58,48,16,.2)', x, y + 3 + bob, r); disc(ctx, '#fff', x, y + bob, r);
      if (v.s === 'hand') ring(ctx, x, y + bob, r, left, col);
      drawIcon(ctx, v.s === 'hand' ? 'hand' : v.s === 'eating' ? 'smile' : 'coin', x, y + bob, v.s === 'eating' ? 0.75 : 1.28);
      if (q.touch > 0 && v.s !== 'eating') ring(ctx, x, y + bob, r + 6, q.touch / (v.s === 'hand' ? 0.4 : 0.7), '#4fa3e0');
    }
    if (this.sign && this.f.world.trading) { const { icon, text } = this.sign; ctx.font = `700 17px ${FONT}`; const w = ctx.measureText(text).width + 58, x = COUNTER.x + 40; box(ctx, 'rgba(58,48,16,.2)', x - w / 2, 199, w, 38, 19); box(ctx, '#fff', x - w / 2, 195, w, 38, 19); drawIcon(ctx, icon, x - w / 2 + 22, 214, 0.95); label(ctx, text, x + 15, 215, 17, '#b0503a', '#fff', 0); }
    for (const g of this.line) { const p = g.guests[0]; if (p && !p.path.length) { const x = REST_DOOR + [0, -150, 150][g.at], y = this.bottom; disc(ctx, '#fff', x, y, 13); drawIcon(ctx, 'clock', x, y, 0.75); ring(ctx, x, y, 13, 1 - g.t / REST.queue, '#8fb9c9'); } }
    const c = this.f.world.calmTime && !this.calm && CALM; if (c) for (const k in c) { if (k === 'pier' || !this.open) continue; const { x, y } = c[k]; ctx.globalAlpha = 0.55 + Math.sin(t * 2 + x) * 0.2; ctx.setLineDash([7, 7]); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x, y, 26, 13, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
    if (this.calm === 'gulls') for (let i = 0; i < 6; i++) { const a = t * 1.1 + i * 1.05, gx = CALM.gulls.x + Math.cos(a) * (70 + i * 7), gy = CALM.gulls.y - 78 + Math.sin(a * 1.4) * 34; bird(ctx, gx, gy, t * 9 + i, Math.cos(a + 1.57) < 0 ? -1 : 1); }
    if (this.calm === 'gulls') for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; drawIcon(ctx, 'bread', CALM.gulls.x + (i - 1) * 60 * k, CALM.gulls.y - 50 - Math.sin(k * Math.PI) * 70, 0.4); }
  }
  /** Two or four plates on a tray, for everybody to see. */
  drawTray(ctx, a) {
    if (!a.stack.length || a.stack.length > 6) return false;
    const n = a.stack.length, bob = Math.abs(Math.sin(a.walk)) * 4 * a.moveAmt, x = a.x + clamp(a.swx * 0.3, -8, 8), y = a.y - 62 - bob, w = 17 + Math.min(n, 4) * 6;
    disc(ctx, '#8b95a3', x, y + 3, w, 6); disc(ctx, '#dfe6ec', x, y + 1, w, 5.4);
    for (let i = 0; i < n; i++) { const px = x + ((i % 4) - (Math.min(n, 4) - 1) / 2) * 15, py = y - 6 - Math.floor(i / 4) * 14; disc(ctx, '#fff', px, py + 5, 8.4, 3.2); drawIcon(ctx, a.stack[i], px, py - 1, 0.76); }
    return true;
  }
  /** Long tables on the square. On a festival night they are full. */
  collectSquare(add, ctx, t) {
    const { x, y } = SQUARE, full = this.festival;
    for (const s of [-1, 1]) {
      const tx = x + s * 128, ty = y + 6;
      if (full) for (let i = 0; i < 4; i++) { const p = partyGuest(i + (s > 0 ? 4 : 0)); add(ty - 24, () => { ctx.save(); ctx.translate(tx - 63 + i * 42, ty - 24 - Math.abs(Math.sin(t * 4 + i * 2)) * 3); drawPerson(ctx, { ...p.body, age: 9 + t }, p.look, false); ctx.restore(); }); }
      add(ty, () => { shadow(ctx, tx, ty + 2, 92, 10); for (const q of [-74, 74]) box(ctx, '#8c5a2d', tx + q - 4, ty - 22, 8, 24, 2); box(ctx, '#fffaf0', tx - 88, ty - 36, 176, 24, 6); box(ctx, '#e8503f', tx - 88, ty - 17, 176, 6, 2); if (full) for (let i = 0; i < 4; i++) { const px = tx - 63 + i * 42; disc(ctx, '#fff', px, ty - 27, 15, 6); drawIcon(ctx, 'platter', px, ty - 33, 0.95); } else for (const q of [-44, 0, 44]) { box(ctx, '#2f8f9c', tx + q - 5, ty - 44, 10, 12, 3); disc(ctx, '#ffb7c8', tx + q, ty - 48, 7); } });
    }
    add(y - 78, () => { for (const s of [-1, 1]) box(ctx, '#7a5230', x + s * 214 - 4, y - 196, 8, 120, 3); garland(ctx, x - 214, y - 190, x + 214, y - 190, 40, t, full ? 1 : this.lit); });
  }
  /** Lamps for the evening light: [x, y, radius]. */
  get lamps() { const out = []; if (!this.open) return out; for (const [x, y] of this.posts) out.push([x, y - 66, 74]); out.push([REST_DOOR, 165, 190]); for (const q of this.tables) out.push([q.x, q.y - 40, q.opt?.candles ? 58 : 36]); if (this.f.unlocked.has('square')) for (const s of [-1, 0, 1]) out.push([SQUARE.x + s * 150, SQUARE.y - 150, 120]); return out; }

  /* --------------------------------------------------------- the calm evening */

  /** Sitting with Rosa, feeding gulls, lying under an umbrella, watching dolphins. They are only to enjoy. */
  rest(p) {
    const w = this.f.world;
    let on = null;
    if (w.calmTime && !w.show && p.stillT > 0.5) for (const k in CALM) if ((k === 'pier' || this.open) && dist(p.x, p.y, CALM[k].x, CALM[k].y) < 32) on = k;
    if (on && !this.calm) { w.mark(`calm-${on}`); this.f.sfx('pop', 4); }
    this.calm = on;
  }
  /** Draws the player while they have a rest. Returns false when they just stand there. */
  drawRest(ctx, p, look) {
    if (this.calm === 'umbrella') { const { x, y } = CALM.umbrella; ctx.save(); ctx.translate(x + 26, y - 6); ctx.rotate(-Math.PI / 2 + 0.05); drawPerson(ctx, { ...p, x: 0, y: 0, vx: 0, vy: 0, walk: 0, moveAmt: 0, fx: 0, fy: 0.3 }, look, false); ctx.restore(); return true; }
    if (this.calm === 'pier') { sitting(ctx, CALM.pier.x, CALM.pier.y, p, look, this.f.time); return true; }
    if (this.calm) { drawPerson(ctx, { ...p, fx: 0, fy: this.calm === 'dolphins' ? -1 : 0.4 }, this.calm === 'gulls' ? { ...look, wave: Math.sin(this.f.time * 6) } : look, false); return true; }
    return false;
  }
}
/** Where the festival is, and the four places for a calm evening. */
export const SQUARE = { x: 4866, y: 420 };
export const CALM = { pier: { x: 222, y: 802 }, gulls: { x: 3970, y: 1040 }, umbrella: { x: 3670, y: 1022 }, dolphins: { x: 4488, y: 280 } };

/* ------------------------------------------------------------- the manager */

/** She walks through the market with her list, looks at every corner, and never carries anything. */
const ROUND = [[1080, 690], [1300, 560], [1600, 640], [1560, 860], [1260, 890], [1010, 860]];
export class Manager extends Actor {
  constructor() { super(1080, 690); this.i = 1; this.t = 1; this.look = { skin: '#c98d62', hair: '#3a2a22', shirt: '#2f8f9c', band: '#ffd66b', shoes: '#3f4757', bun: true, long: false, hat: '' }; }
  update(dt, w) {
    this.vx = this.vy = 0;
    if ((this.t -= dt) <= 0) {
      const [x, y] = ROUND[this.i];
      if (this.walkTo(dt, x, y, 78)) { this.i = (this.i + 1) % ROUND.length; this.t = 3 + Math.random() * 4; }
    } else { this.fx = Math.sin(w.time * 0.7) * 0.7; this.fy = 0.5; }
    this.animate(dt);
  }
  draw(ctx, w) {
    drawPerson(ctx, this, this.look, false);
    const x = this.x + (this.fx < 0 ? -15 : 15), y = this.y - 30; box(ctx, '#8c5a2d', x - 8, y - 11, 16, 21, 2); box(ctx, '#fffaf0', x - 6, y - 8, 12, 16, 1); for (let i = 0; i < 3; i++) box(ctx, '#3fb565', x - 4, y - 5 + i * 5, 8, 2, 1);
    label(ctx, MANAGER.name, this.x, this.y - 88, 13, '#fff', '#2f7f96', 3);
  }
}

/* ---------------------------------------------------------------- pictures */

const ROSA = { phase: 1, squash: 0, age: 9 };
/** Somebody on a low box, looking at the water. */
function sitting(c, x, y, p, look, t) { shadow(c, x, y + 2, 17, 5); box(c, '#a5753f', x - 14, y - 11, 28, 12, 3); c.save(); c.beginPath(); c.rect(x - 40, y - 110, 80, 101); c.clip(); c.translate(0, -5); drawPerson(c, { ...p, x, y, vx: 0, vy: 0, walk: 0, moveAmt: 0, fx: -0.6, fy: 0.3, age: 9 + t }, look, false); c.restore(); }

/** The board in front of the storehouse: what it got so far. A tick stays. */
function feedBoard(c, x, y, { goods }) {
  shadow(c, x, y + 2, 92, 9);
  for (const s of [-78, 72]) box(c, '#7a5230', x + s, y - 40, 7, 42, 2);
  box(c, '#7a5230', x - 96, y - 122, 192, 92, 9); box(c, '#2f4a41', x - 89, y - 115, 178, 78, 5);
  goods.forEach(([t, n], i) => { const px = x - 70 + (i % 3) * 58, py = y - 98 + Math.floor(i / 3) * 25, ok = n >= STORE.each; drawIcon(c, t, px, py, 0.72); label(c, ok ? '✓' : `${n}/${STORE.each}`, px + 25, py + 1, ok ? 17 : 13, ok ? '#8ef0a0' : '#fff6e0', '#22352f', 2); });
  const n = goods.filter(([, k]) => k >= STORE.each).length;
  label(c, `${n} of ${goods.length} done`, x, y - 47, 13, n ? '#8ef0a0' : '#fff6e0', '#22352f', 2);
}
/** The manager's cart: two wheels, a striped roof and a bell. It finds its way alone. */
function foodCart(c, o, t) {
  const hop = o.run ? Math.abs(Math.sin(t * 13)) * 1.6 : 0;
  c.save(); c.translate(o.x, o.y); c.scale(o.dir, 1); shadow(c, 0, 2, 46, 8);
  for (const x of [-25, 25]) { disc(c, '#5b3a2a', x, -9, 11); disc(c, '#e0ab6d', x, -9, 7.5); const a = o.x / 11; line(c, '#5b3a2a', 2, [[x - Math.cos(a) * 7, -9 - Math.sin(a) * 7], [x + Math.cos(a) * 7, -9 + Math.sin(a) * 7]]); }
  c.translate(0, -hop); box(c, '#1f6f7c', -42, -36, 84, 24, 6); box(c, '#2f8f9c', -42, -38, 84, 20, 6); box(c, '#fff3dc', -46, -42, 92, 7, 3);
  for (const x of [-38, 35]) box(c, '#7a5230', x, -86, 4, 46, 1);
  c.scale(o.dir, 1);
  for (let i = 0; i < Math.min(o.load.length, 10); i++) { const x = -26 + (i % 5) * 13, y = -46 - Math.floor(i / 5) * 11; drawIcon(c, o.load[i], x, y - 2, 0.66); }
  for (let i = 0; i < 6; i++) box(c, i % 2 ? '#fff' : '#e8503f', -48 + i * 16, -98, 16, 15, 3);
  if (o.run) { c.fillStyle = '#ffc93d'; c.beginPath(); c.arc(0, -102, 6, Math.PI, TAU); c.fill(); }
  c.restore();
}

function ring(c, x, y, r, k, col) { c.lineCap = 'round'; c.lineWidth = 4; c.strokeStyle = 'rgba(90,80,60,.18)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); if (k <= 0) return; c.strokeStyle = col; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(k, 0.02, 1)); c.stroke(); }
function chairBack(c, { x, y }, i) { if (i < 2) { const s = i ? 1 : -1; box(c, '#2f8f9c', x + s * 15 - 3, y - 42, 6, 44, 3); box(c, '#5fb8c2', x + s * 15 - 3, y - 42, 6, 18, 3); } else { box(c, '#2f8f9c', x - 14, y - 40, 28, 26, 5); box(c, '#5fb8c2', x - 11, y - 37, 22, 9, 3); } }
function chairSeat(c, { x, y }, i, taken) { if (i > 1) return; box(c, '#2f8f9c', x - 13, y - 12, 26, 6, 3); if (!taken) box(c, '#f6e3b8', x - 12, y - 15, 24, 5, 2); for (const s of [-10, 7]) box(c, '#277884', x + s, y - 7, 3, 9, 1); }
function brokenChair(c, x, y, i) { c.save(); c.translate(x, y); c.rotate([0.5, -0.7, 1.2, -0.3][i]); box(c, '#a98d67', -14, -30, 5, 32, 2); box(c, '#b99c74', -14, -12, 28, 6, 2); box(c, '#a98d67', 9, -10, 5, 14, 2); c.restore(); if (i === 1) { c.save(); c.translate(x - 90, y + 40); c.rotate(-0.4); poly(c, '#c9b08a', [[-34, 0], [34, 0], [0, -22]]); line(c, '#a98d67', 4, [[0, 0], [0, 26]]); c.restore(); } }
function flame(c, x, y, t, big) { box(c, '#fff6e0', x - 3, y - 4, 6, big ? 11 : 8, 2); const h = (big ? 10 : 7) + Math.sin(t * 11) * 1.4; c.fillStyle = '#ffb02e'; c.beginPath(); c.moveTo(x - 3.4, y - 4); c.quadraticCurveTo(x - 3, y - 4 - h * 0.6, x, y - 4 - h); c.quadraticCurveTo(x + 3, y - 4 - h * 0.6, x + 3.4, y - 4); c.fill(); }
function lamp(c, x, y, lit) { shadow(c, x, y, 9, 3); box(c, '#7a5230', x - 3, y - 62, 6, 63, 2); box(c, '#5b3a2a', x - 9, y - 82, 18, 22, 5); box(c, lit > 0.1 ? '#ffe28a' : '#cfe3e6', x - 6, y - 79, 12, 16, 3); box(c, '#5b3a2a', x - 11, y - 85, 22, 5, 2); }
/** A sunshade with two colors. */
function parasol(c, x, y, n = 0) { const [a, b] = [['#e8503f', '#fff6e6'], ['#2f9fc4', '#fff6e6'], ['#ffc93d', '#fff6e6']][n % 3]; shadow(c, x, y + 2, 14, 4); box(c, '#a5753f', x - 2.5, y - 84, 5, 86, 2); for (let i = 0; i < 6; i++) { c.fillStyle = i & 1 ? b : a; c.beginPath(); c.moveTo(x, y - 104); c.lineTo(x - 54 + i * 18, y - 74); c.quadraticCurveTo(x - 45 + i * 18, y - 66, x - 36 + i * 18, y - 74); c.fill(); } disc(c, a, x, y - 105, 4); }
function towel(c, x, y) { box(c, 'rgba(90,70,30,.2)', x - 36, y - 24, 88, 34, 5); box(c, '#fff6e6', x - 38, y - 27, 88, 34, 5); for (let i = 0; i < 4; i++) box(c, '#4fb3c9', x - 30 + i * 21, y - 27, 9, 34, 1); }
function garland(c, x0, y0, x1, y1, sag, t, lit) { c.strokeStyle = '#6b4a30'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); c.stroke(); const n = Math.round(Math.abs(x1 - x0) / 34); for (let i = 1; i < n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k + sag * 4 * k * (1 - k), q = ['#ffd66b', '#ff9f7a', '#8fe0d0', '#ffb7d0'][i % 4]; if (lit > 0.1) { c.globalAlpha = 0.3 * lit; disc(c, q, x, y + 7, 12 + Math.sin(t * 3 + i) * 1.5); c.globalAlpha = 1; } disc(c, q, x, y + 7, 5.4, 6.4); } }
function lightBoat(c, x, y, t, i) { const b = Math.sin(t * 1.6) * 3; c.save(); c.translate(x, y + b); c.rotate(Math.sin(t * 1.1) * 0.04); disc(c, 'rgba(255,255,255,.5)', 0, 4, 48, 6); poly(c, ['#c8452f', '#2f6fae', '#2f8f6d'][i % 3], [[-44, -16], [46, -18], [32, 5], [-34, 5]]); box(c, '#fff6e6', -45, -20, 92, 6, 3); line(c, '#8c5a2d', 4, [[0, -18], [0, -78]]); garland(c, -42, -20, 0, -78, 8, t, 1); garland(c, 0, -78, 44, -20, 8, t, 1); c.restore(); }
function dolphin(c, x, y, k) { if (k > 0.55) return; const q = k / 0.55, h = Math.sin(q * Math.PI) * 62; c.save(); c.translate(x + q * 96, y - h); c.rotate(-0.9 + q * 1.8); c.fillStyle = '#5b84a3'; c.beginPath(); c.moveTo(-28, 2); c.quadraticCurveTo(-4, -18, 24, -2); c.lineTo(33, 1); c.quadraticCurveTo(4, 14, -28, 2); c.fill(); poly(c, '#5b84a3', [[-2, -9], [-10, -20], [8, -9]]); poly(c, '#5b84a3', [[-26, 2], [-39, -7], [-37, 10]]); c.fillStyle = '#dbe8f0'; c.beginPath(); c.moveTo(-18, 5); c.quadraticCurveTo(4, 11, 25, 1); c.quadraticCurveTo(4, 5, -18, 5); c.fill(); disc(c, '#22303a', 19, -3, 1.7); c.restore(); if (q < 0.12 || q > 0.88) disc(c, 'rgba(255,255,255,.8)', x + q * 96, y + 3, 22, 6); }
function bird(c, x, y, t, d) { const f = Math.sin(t) * 9; c.save(); c.translate(x, y); c.scale(d, 1); line(c, '#fff', 5, [[-15, -f], [0, 0], [15, -f]]); line(c, '#6d7583', 3, [[-17, -f - 1], [-13, -f]]); line(c, '#6d7583', 3, [[13, -f], [17, -f - 1]]); disc(c, '#fff', 3, 1, 8, 4.6); poly(c, '#f2a23a', [[10, 0], [16, 2], [10, 3]]); c.restore(); }
const party = [];
function partyGuest(i) { return (party[i] ||= { body: { x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0.6, walk: 0, moveAmt: 0, squash: 0, phase: i }, look: { skin: SKINS[i % SKINS.length], hair: HAIR[(i * 2) % HAIR.length], shirt: SHIRTS[(i * 3) % SHIRTS.length], band: '#fff', shoes: '#5a4636', long: i % 3 === 0, hat: i % 4 === 1 ? 'flower' : i % 4 === 3 ? 'party' : '' } }); }

/** The table itself. A better one has a white cloth, and candles in glasses. */
LOOKS.tableTop = (c, x, y, b) => { const four = b.lv > 0; shadow(c, x, y + 3, 38, 8); box(c, '#8c5a2d', x - 5, y - 18, 10, 20, 3); box(c, four ? '#fffaf0' : '#c98a4c', x - 36, y - 42, 72, 28, 9); if (four) { box(c, '#e9dcc0', x - 36, y - 19, 72, 7, 3); box(c, b.opt?.candles ? '#e8a0a8' : '#8fd0d6', x - 36, y - 15, 72, 3, 1); } else { box(c, '#a5753f', x - 36, y - 18, 72, 5, 2); } };
LOOKS.table = (c, b) => { const n = b.lv > 0 ? 4 : 2, at = [{ x: -57, y: -2 }, { x: 57, y: -2 }, { x: -24, y: -30 }, { x: 24, y: -30 }]; for (const i of [2, 3, 0, 1]) if (i < n) { chairBack(c, at[i], i); chairSeat(c, at[i], i); } if (b.opt?.shade) parasol(c, 0, -34, 0); LOOKS.tableTop(c, 0, 0, b); if (b.opt?.candles) for (const x of [-12, 0, 12]) flame(c, x, -38, x, true); };
/** The counter for the finished plates. */
LOOKS.pass = (c, b) => { const big = b.lv > 0; shadow(c, 0, 6, 162, 11); box(c, '#7a5230', -158, -34, 316, 42, 7); box(c, big ? '#2f8f9c' : '#b67a42', -154, -30, 308, 36, 5); for (let i = -4; i <= 4; i++) box(c, 'rgba(255,255,255,.16)', i * 33 - 12, -26, 24, 28, 3); box(c, '#fff3dc', -162, -46, 324, 15, 6); if (big) { for (const x of [-148, 148]) box(c, '#7a5230', x - 3, -104, 6, 60, 2); box(c, '#fff3dc', -156, -106, 312, 9, 4); for (const x of [-PLACE, 0, PLACE]) { line(c, '#5b3a2a', 2, [[x, -98], [x, -90]]); poly(c, '#e8503f', [[x - 13, -80], [x + 13, -80], [x + 5, -91], [x - 5, -91]]); } } };
/** Limes, coconuts and ice: the drinks machine. A second tap gives it a second glass. */
LOOKS.drinks = (c, b, t = 0) => { const lv = b.lv || 0; shadow(c, 0, 3, 54, 9); box(c, '#2f8f6d', -46, -72, 92, 76, 12); box(c, '#6fce9f', -42, -69, 84, 40, 9); box(c, 'rgba(255,255,255,.45)', -36, -64, 11, 28, 4); for (let i = 0; i < 5; i++) disc(c, i % 2 ? '#e7f7c8' : '#a9dc5a', -20 + i * 12, -44 + Math.sin(t * 3 + i * 1.7) * 6, 5.5); for (const x of lv > 1 ? [-20, 20] : [0]) { box(c, '#dfe6ec', x - 4, -30, 8, 12, 2); box(c, '#ffc93d', x - 10, -35, 20, 6, 3); drawIcon(c, 'cooler', x, -8, 0.72); } box(c, '#fff6e0', -26, -96, 52, 24, 7); drawIcon(c, 'lime', -10, -84, 0.75); drawIcon(c, 'coconut', 11, -84, 0.75); if (lv) { box(c, '#e8503f', 34, -92, 9, 24, 3); disc(c, '#ffc93d', 38, -94, 6 + Math.sin(t * 7)); } };
/** Irrfan's own place at the back: a big pan over the fire. */
LOOKS.platter = (c, b, t = 0) => { shadow(c, 0, 3, 58, 9); box(c, '#5b3a2a', -48, -34, 96, 38, 7); box(c, '#a03c1c', -44, -30, 88, 32, 5); for (let i = -1; i <= 1; i++) { const h = 11 + Math.sin(t * 12 + i * 2) * 4; poly(c, '#ffb02e', [[i * 22 - 8, -8], [i * 22 + 8, -8], [i * 22, -8 - h]]); } disc(c, '#3b3f4a', 0, -40, 46, 14); disc(c, '#5a606e', 0, -42, 41, 11); for (const [k, x, y] of [['fish', -20, -46], ['shrimp', 2, -42], ['crab', 22, -47]]) drawIcon(c, k, x, y, 0.95); box(c, '#7a5230', -44, -112, 6, 80, 2); box(c, '#7a5230', 38, -112, 6, 80, 2); for (let i = 0; i < 6; i++) poly(c, i & 1 ? '#fff6e6' : '#e8503f', [[-52 + i * 17.4, -106], [-52 + (i + 1) * 17.4, -106], [-52 + (i + 1) * 17.4, -88], [-52 + (i + 0.5) * 17.4, -82], [-52 + i * 17.4, -88]]); box(c, '#7a5230', -54, -114, 108, 9, 3); };
/** An open kitchen of the restaurant: a wide stove under a striped roof. Every more oven is one more fire. */
LOOKS.kitchen = (c, b, t = 0) => {
  const lv = b.lv || 0, [wood, wood2, roof, roof2] = b.hut || ['#7a4a34', '#a3694a', '#b9522f', '#e07a45'], fires = 1 + Math.min(2, b.opt?.more || 0), hot = b.busy;
  shadow(c, 0, 3, 66, 10);
  for (const x of [-62, 56]) box(c, wood, x, -112, 7, 114, 2);
  box(c, wood, -56, -36, 112, 40, 7); box(c, wood2, -52, -32, 104, 33, 5);
  for (let i = 0; i < 4; i++) box(c, 'rgba(60,30,15,.18)', -50 + i * 27, -30, 2, 29, 1);
  box(c, '#5a606e', -56, -46, 112, 13, 4); box(c, '#3b3f4a', -52, -44, 104, 6, 3);
  for (let i = 0; i < fires; i++) {
    const x = (i - (fires - 1) / 2) * 33;
    box(c, '#2f2b34', x - 13, -28, 26, 20, 5); box(c, hot ? '#ff8c28' : '#5c4338', x - 10, -25, 20, 14, 4);
    if (hot) { const h = 7 + Math.sin(t * 13 + i * 2) * 3; poly(c, '#ffd75e', [[x - 6, -11], [x + 6, -11], [x, -13 - h]]); }
    disc(c, '#23262e', x, -47, 14, 5); disc(c, '#6d7583', x, -49, 12, 3.6); if (b.makes) drawIcon(c, b.makes, x, -54 + (hot ? Math.sin(t * 9 + i) * 1.2 : 0), 0.66);
  }
  if (b.flames && hot) for (const s of [-1, 1]) { const h = 15 + Math.sin(t * 12 + s) * 6; poly(c, '#ff7a2e', [[s * 48 - 6, -46], [s * 48 + 6, -46], [s * 48, -48 - h]]); poly(c, '#ffd34d', [[s * 48 - 3, -46], [s * 48 + 3, -46], [s * 48, -47 - h * 0.55]]); }
  for (let i = 0; i < 7; i++) poly(c, i & 1 ? '#fff6e6' : roof2, [[-72 + i * 20.6, -118], [-72 + (i + 1) * 20.6, -118], [-72 + (i + 1) * 20.6, -94], [-72 + (i + 0.5) * 20.6, -87], [-72 + i * 20.6, -94]]);
  box(c, roof, -75, -125, 150, 10, 4); if (lv) box(c, '#ffd66b', -75, -118, 150, 3, 1);
  disc(c, roof, 0, -130, 20); disc(c, '#fff6e6', 0, -130, 17); if (b.makes) drawIcon(c, b.makes, 0, -130, 1);
  if (lv > 1) for (const x of [-48, 48]) { box(c, '#59453a', x - 4, -152, 8, 28, 2); box(c, '#7a5e50', x - 6, -155, 12, 5, 2); }
};
/** The sign with his name. `lit` is how bright it shines; before the terrace is built it hangs by one nail. */
LOOKS.irrfansSign = (c, x, y, lit, t, old) => {
  c.save(); c.translate(x, y);
  for (const s of [-1, 1]) box(c, old ? '#a98d67' : '#7a5230', s * 150 - 5, -150, 10, 152, 3);
  if (old) c.rotate(-0.09);
  box(c, 'rgba(58,40,16,.25)', -158, -152, 316, 76, 18); box(c, old ? '#a98d67' : '#7a4a22', -160, -158, 320, 76, 18); box(c, old ? '#c4aa82' : '#1f6f80', -153, -151, 306, 62, 14);
  c.font = `italic 800 46px "Snell Roundhand", "Brush Script MT", ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (old) { c.fillStyle = 'rgba(90,70,40,.35)'; c.fillText('...', 0, -124); c.restore(); return; }
  if (lit > 0) { c.shadowColor = '#ffd66b'; c.shadowBlur = 26 * lit; } c.fillStyle = lit > 0.3 ? '#fff3b8' : '#fff6e0'; c.fillText("Irrfan's", 0, -119); c.shadowBlur = 0;
  for (let i = 0; i < 20; i++) for (const q of [-157, -83]) { const on = lit > 0.1 && (i + Math.floor(t * 3)) % 3; disc(c, on ? '#fff2a8' : lit > 0.1 ? '#ffc24a' : '#d9c79c', -148 + i * 15.6, q, on ? 4 : 3); }
  garland(c, -150, -150, -330, -40, 14, t, lit); garland(c, 150, -150, 330, -40, 14, t, lit);
  c.restore();
};
