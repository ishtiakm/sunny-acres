// The world: up to four farms side by side, one player, one wallet. A Farm holds everything
// that lives on one plot of land and is what entities receive as `w`.

import { audio } from './audio.js';
import {
  FONT, TAU, clamp, rand, pick, rr, drawIcon, drawTree, drawFenceH, paintFenceH, paintFenceV, sprite,
  Player, Customer, CropPlot, House, Pen, Shelf, Register, CashPile, Compost, Pad, FlyItem, FloatText, Particle,
} from './entities.js';
import './goods.js';
import { FARMS } from './chapters.js';
import { CLOSING, FARM_K, LANDS, MAX_STAFF, PERSONAL, PRICES, TRAITS, SKILLS, UPGRADES } from './rules.js';
import { newDay, findNews } from './market.js';
import { Worker, candidate } from './staff.js';
import { Builds } from './upgrades.js';
import { Days } from './days.js';
import { FEATURES, STEPS, advanceTutorial, currentStep } from './tutorial.js';
import { Truck, Bus, Well, drawWindmill, drawStatue } from './challenges.js';

/* ------------------------------------------------------------------ layout */

/** Size of one farm. */
export const FARM_W = 1900;
export const FARM_H = 1320;
/** Where the player's feet may go. */
const EDGE = 62, TOP = 92, BOTTOM = 1074;
const MARKET = { x: 870, y: 300, w: 890, h: 730 };
const DOOR_IN = 1580, DOOR_OUT = 1150, FENCE_Y = 1096, ROAD_Y = 1200;
/** The gap in the fence between neighbouring farms. */
const PASS_Y = 566, PASS_H = 44;
/** Farmhands cross between the fields, the back of the shelves and the market floor here. */
const NORTH = { x: 858, y: 352 }, SOUTH = { x: 858, y: 588 };

const SLOTS = {
  A: { x: 660, y: 420, w: 236, h: 176 }, B: { x: 660, y: 690, w: 236, h: 176 }, C: { x: 350, y: 420, w: 270, h: 200 },
  PEN: { x: 316, y: 690 }, M1: { x: 840, y: 240 }, M2: { x: 1300, y: 240 },
};
const SHELF_X = [970, 1135, 1300, 1465, 1630], SHELF_Y = 420;
const POND = { x: 300, y: 965, rx: 150, ry: 66 };
const BARN = { x: 330, y: 250 };
const PROP_SIZE = { hay: [66, 28], crates: [92, 34], barrel: [40, 20] };

const THEMES = {
  spring: { grass: '#93d46d', check: '#8bce66', blade: '#74bb52', leaf: 0, floor: '#fbeccb', tile: '#f5e0b5', trim: '#c98f52', sign: '#d95f4c', barn: ['#d4513f', '#e36350'] },
  summer: { grass: '#b4d767', check: '#abd05e', blade: '#8dba45', leaf: 3, floor: '#fdeed6', tile: '#f8dcc0', trim: '#c97f5a', sign: '#e08a2e', barn: ['#d98a2e', '#eaa347'] },
  lush:   { grass: '#7fcf8c', check: '#76c783', blade: '#58ad6b', leaf: 6, floor: '#f4ecf4', tile: '#e9dcec', trim: '#9c7ab0', sign: '#a04b8c', barn: ['#8e5ba6', '#a873c0'] },
  autumn: { grass: '#d3c562', check: '#cbbc59', blade: '#ab9a3e', leaf: 9, floor: '#fbe9cf', tile: '#f3d5ab', trim: '#a86a3c', sign: '#b5533d', barn: ['#a8452f', '#c25a3f'] },
};
const PROPS = {
  home: [
    ...[1262, 1330, 1398, 1466].map((x) => ['hay', x, 1012]), ['hay', 148, 262], ['hay', 196, 286], ['hay', 104, 288],
    ['hay', 484, 1040], ['hay', 552, 1040], ['hay', 620, 1040], ['crates', 1690, 905, 'apple'], ['crates', 1100, 236, 'tomato'],
    ['barrel', 1172, 236], ['barrel', 1716, 700], ['barrel', 1692, 728],
  ],
  ranch: [['hay', 148, 262], ['hay', 196, 286], ['hay', 160, 470], ['hay', 184, 500], ['crates', 1690, 905, 'egg'], ['crates', 1690, 236, 'corn'], ['barrel', 1716, 740], ['hay', 484, 1040], ['hay', 552, 1040]],
  berry: [['crates', 148, 262, 'strawberry'], ['crates', 1690, 905, 'orange'], ['barrel', 1710, 236], ['barrel', 1670, 236], ['barrel', 1716, 740], ['crates', 540, 1040, 'grape'], ...[1262, 1330, 1398, 1466].map((x) => ['hay', x, 1012])],
  valley: [['hay', 148, 262], ['hay', 196, 286], ['crates', 1690, 905, 'pumpkin'], ['crates', 1690, 236, 'coffee'], ['barrel', 1716, 740], ['hay', 484, 1040], ['hay', 552, 1040], ['crates', 640, 1040, 'pumpkin']],
};

/* ------------------------------------------------------------ static decor */

const decor = (() => {
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const tufts = [], trees = [], bushes = [];
  for (let i = 0; i < 330; i++) {
    const x = r() * FARM_W, y = r() * FARM_H;
    if (x > MARKET.x - 30 && x < MARKET.x + MARKET.w + 30 && y > MARKET.y - 30 && y < MARKET.y + MARKET.h + 60) continue;
    if (y > ROAD_Y - 70 && y < ROAD_Y + 70) continue;
    tufts.push({ x, y, k: r() < 0.25 ? 1 : 0, c: ['#fff', '#ffe27a', '#ffb3c8'][(r() * 3) | 0] });
  }
  for (let x = 30; x < FARM_W; x += 88 + r() * 40) trees.push({ x, y: 48 + r() * 16, s: 0.85 + r() * 0.35, v: (r() * 3) | 0 });
  for (let x = 40; x < FARM_W; x += 120 + r() * 90) if (Math.abs(x - DOOR_IN) > 75 && Math.abs(x - DOOR_OUT) > 75) trees.push({ x, y: 1308 + r() * 10, s: 0.8 + r() * 0.3, v: (r() * 3) | 0 });
  for (let y = 190; y < 1060; y += 105 + r() * 60) {
    if (y > PASS_Y - 60 && y < PASS_Y + 160) continue;     // keep the passage between farms visible
    trees.push({ x: 6 + r() * 10, y, s: 0.85 + r() * 0.3, v: (r() * 3) | 0 });
  }
  for (const [x, y] of [[890, 1012], [1735, 1012], [1735, 330], [1080, 1050], [1222, 1050], [1508, 1050], [1652, 1050]]) bushes.push({ x, y });
  return { tufts, trees, bushes };
})();
const ground = { px: 0, tiles: new Map() };
/* -------------------------------------------------------------------- farm */

export class Farm extends Builds {
  constructor(world, index, save) {
    super();
    this.world = world;
    this.index = index;
    this.def = FARMS[LANDS[world.valley % LANDS.length][index]];
    this.k = FARM_K[index];
    this.ox = index * FARM_W;
    this.unlocked = new Set();
    this.stats = { served: 0, trucks: 0, watered: 0, buses: 0 };
    this.setupMarket();
    this.setupBuilds();

    this.plots = {};
    this.shelves = {};
    this.machines = [];
    this.workers = [];
    this.customers = [];
    this.queue = [];
    this.pads = [];
    this.truck = this.bus = this.well = null;
    this.shorts = new Set();
    this.lookT = 0;

    const ox = this.ox;
    this.register = new Register(ox + 1010, 740);
    this.cash = new CashPile(ox + 890, 748);
    this.compost = new Compost(ox + 806, 655);
    this.props = PROPS[this.def.id].map(([kind, x, y, fill]) => ({ kind, x: x + ox, y, fill }));
    this.solids = [
      this.register.solid, this.compost.solid,
      ...this.props.map(({ kind, x, y }) => { const [w, h] = PROP_SIZE[kind]; return { x: x - w / 2, y: y - h, w, h }; }),
      { x: ox + POND.x - POND.rx + 14, y: POND.y - POND.ry + 6, w: POND.rx * 2 - 28, h: POND.ry * 2 - 12 },
      { x: ox + BARN.x - 92, y: BARN.y - 74, w: 184, h: 74 },
    ];
    if (this.def.id === 'ranch') this.solids.push({ x: ox + 312, y: 450, w: 76, h: 30 });
    if (this.def.well) { this.well = new Well(ox + SLOTS.PEN.x, SLOTS.PEN.y); this.solids.push(this.well.solid); }
    if (this.def.challenge === 'buses') this.bus = new Bus(this);

    const first = this.def.order[0];
    this.addPlot(first, true, 1);
    this.addShelf(first, true);
    if (save) this.restore(save);
    this.refreshPads(!!save);
    this.spawnT = 2;
  }

  /* ------------------------------------------------------ shared with World */

  get time() { return this.world.time; }
  get player() { return this.world.player; }
  get input() { return this.world.input; }
  get up() { return this.world.up; }
  get money() { return this.world.money; }
  set money(v) { this.world.money = v; }
  get playerSpeed() { return this.world.playerSpeed; }
  get harvestRate() { return this.world.harvestRate; }
  get events() { return this.world.events; }
  get active() { return this.world.farm === this; }
  get dry() { return this.def.challenge === 'drought' && !this.unlocked.has('sprinkler'); }
  get doorIn() { return this.ox + DOOR_IN; }
  /** Whoever is standing at the register right now. */
  get cashier() { return this.workers.find((w) => w.atTill && w.ready); }
  get manager() { return this.workers.find((w) => w.manager && !w.dayOff); }
  /** How smoothly people work here: best with you or a capable manager around. */
  get order() {
    if (this.steady === undefined) { const m = this.manager; this.steady = m ? 0.88 + 0.035 * (m.skill.field + m.skill.kitchen + m.skill.shop) / 3 * m.moodFactor : 0.84; }
    return this.active ? Math.max(1, this.steady) : this.steady;
  }
  send(...a) { return this.world.send(...a); }
  sfx(name, ...a) { if (this.active) audio[name](...a); }
  toast(text) { if (this.active) this.events.push({ type: 'toast', text }); }
  float(...a) { if (this.active) this.world.float(...a); }
  puff(...a) { if (this.active) this.world.puff(...a); }
  steam(...a) { if (this.active) this.world.steam(...a); }
  confetti(...a) { if (this.active) this.world.confetti(...a); }

  /* ---------------------------------------------------------------- building */

  addPlot(type, instant, g = 0.75) {
    const d = this.def.plots[type], s = SLOTS[d.slot];
    this.plots[type] = new CropPlot(type, this.ox + s.x, s.y, s.w, s.h, d.grow, g, 0, instant);
  }
  addShelf(type, instant) {
    const s = new Shelf(type, this.ox + SHELF_X[this.def.order.indexOf(type)], SHELF_Y, instant);
    this.shelves[type] = s;
    this.solids.push(s.solid);
  }

  build(id, instant) {
    if (this.unlocked.has(id)) return;
    this.unlocked.add(id);
    const { ox, def } = this, m = def.machines[id];
    if (m) {
      const s = SLOTS[m.slot], made = new (m.kind === 'house' ? House : Pen)(id, m, ox + s.x, s.y, instant);
      Object.assign(made, { name: m.name, kind: m.kind });
      this.machines.push(made);
      this.solids.push(made.solid);
      this.addShelf(m.makes, instant);
    } else if (def.plots[id]) { this.addPlot(id, instant); this.addShelf(id, instant); }
    else if (id === 'dock') this.truck = new Truck(this);
  }
  padCost(d) { return this.k === 1 ? d.cost : Math.round(d.cost * this.k / 10) * 10; }
  refreshPads(instant) {
    for (const d of this.def.pads) {
      if (this.unlocked.has(d.id) || this.pads.some((p) => p.id === d.id)) continue;
      if (d.needs.every((n) => this.unlocked.has(n))) this.pads.push(new Pad({ ...d, cost: this.padCost(d), x: d.at[0] + this.ox, y: d.at[1] }, this.savedPaid?.[d.id] || 0, instant));
    }
  }
  unlockPad(pad) {
    const still = !this.world.running;     // built from its card while time stands still
    this.pads.splice(this.pads.indexOf(pad), 1);
    this.today.spent += pad.def.cost;
    this.build(pad.id, still);
    this.refreshPads(still);
    this.sfx('fanfare');
    this.world.shake = 1;
    this.confetti(pad.x, pad.y - 20, 46);
    this.world.ring(pad.x, pad.y);
    this.events.push({ type: 'unlock', label: pad.def.label, id: pad.id, icon: pad.def.icon });
  }
  /** Pays for a pad from its card. */
  buyPad(id) {
    const p = this.pads.find((x) => x.id === id);
    if (!p || this.money < p.remaining) return false;
    this.money -= p.remaining;
    p.paid = p.def.cost;
    this.unlockPad(p);
    return true;
  }
  unlockAll() { for (const m of this.machines) m.locked = false; for (const k in this.plots) this.plots[k].locked = false; }

  /* ------------------------------------------------------------------- staff */

  /** Every place where somebody can work. */
  jobs() {
    const { ox } = this, out = [];
    for (const t in this.plots) out.push({ k: 'field', id: t, icon: t, x: this.plots[t].x, y: this.plots[t].y });
    for (const m of this.machines) out.push({ k: 'machine', id: m.id, icon: m.makes, x: m.x, y: m.y - (m.kind === 'house' ? 50 : 0) });
    out.push({ k: 'stock', id: '', icon: 'basket', x: ox + 1300, y: 440 }, { k: 'till', id: '', icon: 'cash', x: ox + 1010, y: 720 });
    if (this.truck) out.push({ k: 'dock', id: '', icon: 'truck', x: ox + 1365, y: 1010 });
    if (this.dry) out.push({ k: 'water', id: '', icon: 'water', x: this.well.x, y: this.well.y - 30 });
    return out;
  }
  jobKey(j) { return j ? `${j.k}:${j.id || ''}` : 'auto'; }
  jobFor(key) { return key === 'till' ? { k: 'till', id: '' } : key.startsWith('shelf:') ? { k: 'stock', id: '' } : this.plots[key] ? { k: 'field', id: key } : { k: 'machine', id: key }; }
  findJob(key) { return this.jobs().find((j) => this.jobKey(j) === key); }
  jobIcon(w) { return w.manager ? 'manager' : this.jobs().find((j) => this.jobKey(j) === this.jobKey(w.job))?.icon || 'auto'; }
  /** Gives a worker a main or second job. An empty job means that they decide. */
  assign(w, key, second = false) {
    const j = key === 'auto' ? null : this.findJob(key), job = j && { k: j.k, id: j.id };
    if (!j && key !== 'auto') return false;
    this.world.demote(w);
    if (second) w.job2 = this.jobKey(w.job) === key ? null : job;
    else {
      // There is room for one person at the register.
      if (job?.k === 'till') for (const x of this.workers) if (x !== w && x.job?.k === 'till') x.job = null;
      w.job = job;
      if (this.jobKey(w.job2) === key) w.job2 = null;
    }
    if (!w.load) w.task = null;
    w.release(); w.idleT = 0; w.think = 0;
    this.world.mark('assigned');
    return true;
  }
  join(d) { const w = new Worker(d, this.ox + 560 + this.workers.length * 40, 812); this.workers.push(w); this.steady = undefined; return w; }
  remove(w) { w.drop(this); this.workers = this.workers.filter((x) => x !== w); this.steady = undefined; }
  /** Goods somebody had to put down go back to their shelf when there is room. */
  putBack(type) { const s = this.shelves[type]; if (s && s.space > 0) s.count++; }

  /* ----------------------------------------------------------------- update */

  update(dt) {
    this.steady = undefined;
    this.lookT -= dt;
    if (this.lookT <= 0) { this.lookT += 0.5; this.look(); this.diagnose(0.5); }
    for (const k in this.plots) this.plots[k].update(dt, this);
    for (const m of this.machines) m.update(dt, this);
    for (const k in this.shelves) this.shelves[k].update(dt, this);
    for (const h of this.workers) h.update(dt, this);
    this.truck?.update(dt, this);
    this.bus?.update(dt, this);
    this.well?.update(dt, this);
    this.updateCustomers(dt);
    this.register.update(dt, this);
    this.cash.update(dt, this);
    if (this.active) { this.compost.update(dt, this); for (const pad of [...this.pads]) pad.update(dt, this); }
  }
  /** Notices which goods shoppers are waiting for. */
  look() {
    this.shorts.clear();
    for (const t in this.shelves) { const s = this.shelves[t]; if (s.count + s.incoming < Math.max(2, this.demand(t))) this.shorts.add(t); }
  }
  short(type) { return this.shorts.has(type); }

  updateCustomers(dt) {
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = rand(0.75, 1.25) / this.arrival();
      if (this.world.t < CLOSING && this.customers.length < 34) this.customers.push(new Customer(this, this.doorIn + rand(-24, 24), this.world.day === 1 && this.stats.served < 2 ? 1140 : 1372));
    }
    for (const c of [...this.customers]) c.update(dt, this);
    this.customers = this.customers.filter((c) => !c.gone);
  }
  /** Closing time: the line is still served, everyone else heads home. */
  close() {
    for (const c of this.queue.splice(0)) this.checkout(c);
    this.customers = [];
    this.bus?.reset();
    for (const t in this.shelves) this.shelves[t].back = 0;       // extra crates do not keep
    this.register.prog = 0;
    for (const w of this.workers) { w.drop(this); w.x = w.homeX(this); w.y = w.homeY(this); w.idleT = 0; w.atTill = false; }
  }

  /* ---------------------------------------------------------- shared queries */

  pathOut(x) {
    const j = this.ox + DOOR_OUT + rand(-22, 22);
    return [{ x: j, y: Math.min(990, 850 + Math.abs(x - j) * 0.2) }, { x: j, y: 1376 }];
  }
  /** The queue snakes back and forth in rows of eight. */
  queueSpot(i) {
    const row = Math.floor(i / 8), c = i % 8;
    return { x: this.register.x + 98 + (row % 2 ? 7 - c : c) * 54, y: this.register.y + 2 + row * 52 };
  }
  waypoints(x0, y0, x1, y1) {
    const zone = (x, y) => (x < this.ox + NORTH.x ? 0 : y < 400 ? 1 : 2), a = zone(x0, y0), b = zone(x1, y1);
    if (a === b) return [];
    const N = { x: this.ox + NORTH.x, y: NORTH.y }, S = { x: this.ox + SOUTH.x, y: SOUTH.y };
    if (a + b === 1) return [N];
    if (a + b === 2) return [S];
    return a === 1 ? [N, S] : [S, N];
  }
  /** Everything that takes a delivery, apart from shelves. */
  targets() {
    const t = this.machines.flatMap((m) => m.ports);
    if (this.truck) t.push(...this.truck.lines);
    if (this.dry) t.push(...Object.values(this.plots));
    return t;
  }
  /** Units of `type` that shoppers still want to pick up. */
  demand(type) {
    let n = 0;
    for (const c of this.customers) if (c.shopping) for (const o of c.wants) if (o.type === type) n += o.n - o.got;
    return n;
  }
  /** Units of `type` that can be collected right now. */
  supply(type) {
    if (this.plots[type]) return this.plots[type].locked ? 0 : this.plots[type].ripeCount;
    const m = this.machines.find((k) => k.makes === type);
    return m && !m.locked ? m.output : 0;
  }
  /** False for goods whose building the bank has locked. */
  canMake(type) {
    const s = this.source(type);
    return !!s && !s.locked && (!s.ports || s.ports.every((p) => this.canMake(p.needs)));
  }
  /** One line about this farm's challenge for the HUD. */
  status() {
    if (this.world.phase !== 'day') return '';
    if (this.dry && Object.values(this.plots).some((p) => p.water < 0.3)) return 'Fields are thirsty: fetch water from the well';
    return this.truck?.status() || this.bus?.status() || '';
  }

  /* ------------------------------------------------------------ persistence */

  serialize() {
    const paid = {}, shelves = {}, crops = {}, machines = {}, locked = [];
    for (const p of this.pads) if (p.paid) paid[p.id] = p.paid;
    for (const k in this.shelves) shelves[k] = this.shelves[k].count;
    for (const k in this.plots) { const p = this.plots[k]; crops[k] = [Math.round(p.water * 100) / 100, ...p.crops.map((c) => Math.round(c.g * 100) / 100)]; if (p.locked) locked.push(k); }
    for (const m of this.machines) { machines[m.id] = [m.output, ...m.ports.map((p) => p.count)]; if (m.locked) locked.push(m.id); }
    return {
      unlocked: [...this.unlocked], stats: { ...this.stats }, paid, shelves, back: Object.fromEntries(Object.entries(this.shelves).filter(([, s]) => s.back).map(([k, s]) => [k, s.back])), crops, machines, locked,
      floor: this.cash.value,            // cash on the floor or in the air is kept as well
      ups: JSON.parse(JSON.stringify(this.ups)), rep: this.rep, level: { ...this.level }, promo: { ...this.promo },
      workers: this.workers.map((w) => w.pack()), today: this.today, yesterday: this.yesterday,
    };
  }
  restore(s) {
    const { def } = this;
    for (const k in this.stats) this.stats[k] = num(s.stats?.[k]);
    const saved = arr(s.unlocked);
    for (const d of def.pads) if (saved.includes(d.id)) this.build(d.id, true);
    for (const key of this.keys()) {
      const list = arr(s.ups?.[key]).slice(0, 3), ok = UPGRADES[this.kindOf(key)].levels;
      const good = list.filter((id, i) => ok[i].some((x) => x.id === id));
      if (good.length && good.length === list.length) { this.ups[key] = good; this.applyUps(key); }
    }
    this.savedPaid = {};
    for (const d of def.pads) this.savedPaid[d.id] = num(s.paid?.[d.id], this.padCost(d) - 1);
    for (const k in this.shelves) { this.shelves[k].count = num(s.shelves?.[k], this.shelves[k].cap); this.shelves[k].back = num(s.back?.[k], 60); if (s.level?.[k] !== undefined) this.level[k] = num(s.level[k], PRICES.length - 1); }
    for (const k in this.plots) { const [w, ...g] = arr(s.crops?.[k]); if (Number.isFinite(w)) this.plots[k].water = clamp(w, 0, 1); this.plots[k].crops.forEach((c, i) => { if (Number.isFinite(g[i])) c.g = clamp(g[i], 0, 1); }); }
    for (const m of this.machines) { const [o, ...p] = arr(s.machines?.[m.id]); m.output = num(o, m.outCap); m.ports.forEach((q, i) => { q.count = num(p[i], m.inCap); }); }
    for (const k of arr(s.locked)) { const b = typeof k === 'string' && k !== def.order[0] && (this.plots[k] || this.machines.find((m) => m.id === k)); if (b) b.locked = true; }
    if (Number.isFinite(s.rep)) this.rep = clamp(s.rep, 1, 5);
    for (const k in this.promo) this.promo[k] = num(s.promo?.[k]);
    for (const d of arr(s.workers).map(readWorker).filter(Boolean).slice(0, MAX_STAFF)) {
      const w = this.join(d);
      if (w.job && !this.findJob(this.jobKey(w.job))) w.job = null;
      if (w.job2 && !this.findJob(this.jobKey(w.job2))) w.job2 = null;
    }
    this.today = readDay(s.today) || this.today;
    this.yesterday = readDay(s.yesterday);
    const floor = num(s.floor);
    if (floor) this.cash.restore(floor, this.k);
  }

  /* ---------------------------------------------------------------- drawing */

  draw(ctx, view) {
    const { ox, time } = this, th = THEMES[this.def.theme];
    const vis = (x, y, m) => x > view.x - m && x < view.x + view.w + m && y > view.y - m && y < view.y + view.h + m;

    this.drawPond(ctx);
    for (const k in this.plots) this.plots[k].drawSoil(ctx);
    for (const m of this.machines) m.drawFloor(ctx, this);
    this.register.drawFloor(ctx, this);
    this.cash.drawFloor(ctx);
    this.truck?.drawFloor(ctx, this);
    this.bus?.drawFloor(ctx, this);
    for (const pad of this.pads) pad.draw(ctx, this);

    // Painter's algorithm: anything standing up is sorted by the y of its feet.
    const list = [];
    const add = (y, fn) => list.push({ y, fn });
    for (const t of decor.trees) if (vis(t.x + ox, t.y, 120)) add(t.y, () => drawTree(ctx, t.x + ox, t.y, t.s, t.v + th.leaf, time));
    for (const b of decor.bushes) if (vis(b.x + ox, b.y, 60)) add(b.y, () => sprite(ctx, 'planter', b.x + ox, b.y, -22, -52, 44, 62, (c) => drawPlanter(c, 0, 0)));
    for (const o of this.props) if (vis(o.x, o.y, 110)) add(o.y, () => sprite(ctx, `prop|${o.kind}|${o.fill}`, o.x, o.y, -56, -96, 116, 108, (c) => PROP_ART[o.kind](c, o.fill)));
    add(BARN.y, () => sprite(ctx, `barn|${this.index}`, ox + BARN.x, BARN.y, -112, -150, 234, 172, (c) => drawBarn(c, 0, 0, this.def.order[0], ...th.barn)));
    if (this.def.id === 'ranch') add(480, () => drawWindmill(ctx, ox + 350, 480, time));
    if (this.world.won && this.def.id === 'valley') add(480, () => drawStatue(ctx, ox + SLOTS.C.x, 480, time));
    if (this.well) add(this.well.y, () => this.well.draw(ctx, this));
    add(FENCE_Y, () => this.drawFrontFence(ctx, th));
    for (const k in this.plots) this.plots[k].collect(add, ctx, this);
    for (const m of this.machines) m.collect(add, ctx, this);
    for (const k in this.shelves) { const s = this.shelves[k]; add(s.y + 25, () => s.draw(ctx, this)); }
    add(this.register.y + 27, () => this.register.draw(ctx, this));
    this.cash.collect(add, ctx);
    add(this.compost.y, () => this.compost.draw(ctx));
    this.truck?.collect(add, ctx);
    this.bus?.collect(add, ctx);
    for (const a of [this.active && this.player, ...this.workers, ...this.customers]) if (a && vis(a.x, a.y, 320)) add(a.y, () => a.draw(ctx, this));
    list.sort((a, b) => a.y - b.y);
    for (const e of list) e.fn();
  }

  drawOver(ctx) {
    for (const c of this.customers) c.drawBubble(ctx, this);
    this.register.drawProgress(ctx, this);
    this.truck?.drawOverlay(ctx, this);
    if (this.dry) for (const k in this.plots) this.plots[k].drawThirst(ctx, this);
    if (this.active) this.player.drawOverlay(ctx, this);
    for (const h of this.workers) h.drawOverlay(ctx, this);
    for (const k in this.plots) this.plots[k].drawLocked(ctx);
  }

  drawPond(ctx) {
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const wx = this.ox + POND.x - 84 + i * 50 + Math.sin(this.time * 0.8 + i) * 7, wy = POND.y - 20 + (i % 2) * 38;
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 9, wy - 5, wx + 18, wy); ctx.stroke();
    }
  }

  drawFrontFence(ctx, th) {
    const { ox } = this, name = this.def.name.toUpperCase(), W = name.length * 15 + 46;
    drawFenceH(ctx, ox + 40, ox + DOOR_OUT - 62, FENCE_Y);
    drawFenceH(ctx, ox + DOOR_OUT + 62, ox + DOOR_IN - 62, FENCE_Y);
    drawFenceH(ctx, ox + DOOR_IN + 62, ox + FARM_W - 40, FENCE_Y);
    // The name sign moves aside where the middle of the fence is needed for vehicles.
    const x = ox + (this.def.challenge === 'trucks' || this.def.challenge === 'buses' ? 800 : (DOOR_IN + DOOR_OUT) / 2);
    sprite(ctx, `sign|${this.index}`, x, FENCE_Y, -W / 2 - 4, -88, W + 8, 94, (c) => {
      const post = (px) => { c.fillStyle = '#a86f3b'; rr(c, px, -62, 11, 64, 4); c.fill(); };
      post(-W / 2 + 20); post(W / 2 - 31);
      c.fillStyle = '#8c5a2d'; rr(c, -W / 2, -84, W, 48, 14); c.fill();
      c.fillStyle = th.sign; rr(c, -W / 2 + 5, -84, W - 10, 42, 12); c.fill();
      c.fillStyle = '#fff6e0'; c.font = `800 22px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(name, 0, -62);
    });
  }

  /** Paints this farm's ground in its own coordinates (used for the cached tiles). */
  paintGround(ctx, v) {
    const T = 76, th = THEMES[this.def.theme], first = this.index === 0, last = this.world.farms.length === this.index + 1;
    ctx.fillStyle = th.grass; ctx.fillRect(v.x, v.y, v.w, v.h);
    ctx.fillStyle = th.check;
    for (let j = Math.floor(v.y / T); j * T < v.y + v.h; j++) for (let i = Math.floor(v.x / T); i * T < v.x + v.w; i++) if ((i + j) & 1) ctx.fillRect(i * T, j * T, T, T);

    // Worn dirt paths linking the fields, the market and the neighbouring farms.
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(880, 555); ctx.lineTo(515, 555); ctx.lineTo(515, 818); ctx.lineTo(880, 818);
    ctx.moveTo(515, 555); ctx.lineTo(515, 300); ctx.lineTo(890, 300);
    if (!first) { ctx.moveTo(-60, 560); ctx.lineTo(515, 560); }
    if (!last) { ctx.moveTo(1740, 560); ctx.lineTo(FARM_W + 60, 560); }
    ctx.strokeStyle = '#e3cf94'; ctx.lineWidth = 54; ctx.stroke();
    ctx.strokeStyle = '#ecdba8'; ctx.lineWidth = 40; ctx.stroke();

    const near = (t) => t.x > v.x - 10 && t.x < v.x + v.w + 10 && t.y > v.y - 10 && t.y < v.y + v.h + 10;
    ctx.lineWidth = 2.2; ctx.strokeStyle = th.blade;
    ctx.beginPath();
    for (const t of decor.tufts) if (!t.k && near(t)) { ctx.moveTo(t.x - 5, t.y - 6); ctx.lineTo(t.x - 1, t.y); ctx.moveTo(t.x, t.y - 9); ctx.lineTo(t.x, t.y); ctx.moveTo(t.x + 5, t.y - 6); ctx.lineTo(t.x + 1, t.y); }
    ctx.stroke();
    for (const t of decor.tufts) {
      if (!t.k || !near(t)) continue;
      ctx.fillStyle = t.c;
      ctx.beginPath();
      for (let a = 0; a < 5; a++) { const q = a / 5 * TAU; ctx.moveTo(t.x + Math.cos(q) * 3.4 + 2.6, t.y + Math.sin(q) * 3.4); ctx.arc(t.x + Math.cos(q) * 3.4, t.y + Math.sin(q) * 3.4, 2.6, 0, TAU); }
      ctx.fill();
      ctx.fillStyle = '#f5a623'; ctx.beginPath(); ctx.arc(t.x, t.y, 2.2, 0, TAU); ctx.fill();
    }

    // Pond.
    const blob = (c, x, y, a, b) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, TAU); ctx.fill(); };
    blob('#d9c78c', POND.x, POND.y, POND.rx + 9, POND.ry + 8); blob('#63c1e8', POND.x, POND.y, POND.rx, POND.ry); blob('#7fd0f0', POND.x, POND.y + 6, POND.rx - 14, POND.ry - 13);
    ctx.fillStyle = '#58b368';
    for (const [lx, ly] of [[-62, 14], [58, -20], [84, 14]]) { ctx.beginPath(); ctx.moveTo(POND.x + lx, POND.y + ly); ctx.ellipse(POND.x + lx, POND.y + ly, 15, 9, 0, 0.4, TAU - 0.1); ctx.fill(); }

    // Market floor.
    const m = MARKET;
    ctx.fillStyle = 'rgba(70,60,20,.16)'; rr(ctx, m.x - 10, m.y - 4, m.w + 20, m.h + 22, 28); ctx.fill();
    ctx.fillStyle = th.trim; rr(ctx, m.x - 10, m.y - 10, m.w + 20, m.h + 20, 26); ctx.fill();
    ctx.save();
    rr(ctx, m.x, m.y, m.w, m.h, 18); ctx.clip();
    ctx.fillStyle = th.floor; ctx.fillRect(m.x, m.y, m.w, m.h);
    ctx.fillStyle = th.tile;
    for (let j = 0; j * 58 < m.h; j++) for (let i = 0; i * 58 < m.w; i++) if ((i + j) & 1) ctx.fillRect(m.x + i * 58, m.y + j * 58, 58, 58);
    ctx.fillStyle = 'rgba(214,92,76,.2)'; rr(ctx, 1082, 716, 442, 50, 16); ctx.fill();
    ctx.restore();

    // Paths to the road, the road, and a crossing at each door.
    ctx.fillStyle = '#efdfb4';
    for (const x of [DOOR_IN, DOOR_OUT]) ctx.fillRect(x - 56, m.y + m.h + 8, 112, FARM_H - m.y - m.h);
    ctx.fillStyle = '#ddd2bb'; ctx.fillRect(v.x, ROAD_Y - 82, v.w, 40);
    ctx.fillStyle = '#c8bca2'; ctx.fillRect(v.x, ROAD_Y - 45, v.w, 6);
    ctx.fillStyle = '#7d8590'; ctx.fillRect(v.x, ROAD_Y - 39, v.w, 90);
    ctx.fillStyle = '#c8bca2'; ctx.fillRect(v.x, ROAD_Y + 50, v.w, 7);
    ctx.fillStyle = '#f3ecd6';
    for (let x = 20; x < FARM_W; x += 76) if (Math.abs(x + 21 - DOOR_IN) > 90 && Math.abs(x + 21 - DOOR_OUT) > 90) { rr(ctx, x, ROAD_Y + 3, 42, 6, 3); ctx.fill(); }
    for (const x of [DOOR_IN, DOOR_OUT]) for (let i = -2; i <= 2; i++) { rr(ctx, x + i * 23 - 7, ROAD_Y - 33, 14, 78, 3); ctx.fill(); }

    for (const [x, text, c] of [[DOOR_IN, 'IN', '#46a861'], [DOOR_OUT, 'OUT', '#d8604e']]) {
      ctx.fillStyle = c; rr(ctx, x - 42, 990, 84, 32, 9); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `800 17px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, x, 1007);
    }

    paintFenceH(ctx, first ? 40 : 0, last ? FARM_W - 40 : FARM_W, 82);
    if (first) paintFenceV(ctx, 40, 82, FENCE_Y);
    else { paintFenceV(ctx, 0, 82, PASS_Y - PASS_H); paintFenceV(ctx, 0, PASS_Y + PASS_H + 26, FENCE_Y); }
    if (last) paintFenceV(ctx, FARM_W - 40, 82, FENCE_Y);
    else { paintFenceV(ctx, FARM_W, 82, PASS_Y - PASS_H); paintFenceV(ctx, FARM_W, PASS_Y + PASS_H + 26, FENCE_Y); }
  }
}
/* A save comes from outside, so nothing in it is trusted. */
const num = (v, max = 1e12) => (Number.isFinite(v) ? clamp(Math.floor(v), 0, max) : 0);
const arr = (v) => (Array.isArray(v) ? v : []);
const color = (c, d) => (typeof c === 'string' && /^#[0-9a-f]{3,6}$/i.test(c) ? c : d);
/** Checks one saved worker or candidate; returns null when it makes no sense. */
export function readWorker(d) {
  if (!d || typeof d !== 'object' || typeof d.name !== 'string' || !d.skill || !TRAITS[d.trait]) return null;
  const skill = {};
  for (const k in SKILLS) { if (!Number.isFinite(d.skill[k])) return null; skill[k] = clamp(d.skill[k], 1, 5); }
  const l = d.look || {}, job = (j) => (j && typeof j.k === 'string' ? { k: j.k, id: typeof j.id === 'string' ? j.id : '' } : null);
  return {
    id: num(d.id), name: d.name.slice(0, 14).replace(/[^\p{L} .'-]/gu, ''), skill, trait: d.trait, wage: Math.max(1, num(d.wage, 5000)), mood: Number.isFinite(d.mood) ? clamp(d.mood, 0, 100) : 60,
    look: { skin: color(l.skin, '#f3c398'), hair: color(l.hair, '#6b4226'), shirt: color(l.shirt, '#5aa7e8'), band: color(l.band, '#5aa7e8'), apron: color(l.apron, '#7a5638'), shoes: '#4e3527', bun: !!l.bun, long: !!l.long, hat: l.hat === 'straw' ? 'straw' : '' },
    job: job(d.job), job2: job(d.job2), manager: !!d.manager, asks: num(d.asks, 5000), refused: num(d.refused, 9), warned: !!d.warned, dayOff: !!d.dayOff, moveTo: Number.isInteger(d.moveTo) ? clamp(d.moveTo, 0, 3) : null, days: num(d.days),
  };
}
function readDay(d) {
  if (!d || typeof d !== 'object') return null;
  const out = newDay(), numbers = (a) => Object.fromEntries(Object.entries(a || {}).filter(([, v]) => Number.isFinite(v)));
  for (const k in out) if (typeof out[k] === 'number') out[k] = num(d[k]);
  for (const k in out.lost) out.lost[k] = num(d.lost?.[k]);
  for (const k of ['want', 'sold', 'missed', 'pricey', 'made']) out[k] = numbers(d[k]);
  for (const k in d.diag || {}) out.diag[k] = numbers(d.diag[k]);
  return out;
}

/* ------------------------------------------------------------------- world */

const GAME = 'sunny-acres-2', SAVE_VERSION = 1;

export class World extends Days {
  /** `start` describes a new game: { mode, valley, worker, skip }. */
  constructor(save, start = {}) {
    super();
    this.time = 0;
    this.money = 0;
    this.input = { x: 0, y: 0 };
    this.up = { speed: 0, carry: 0, harvest: 0 };
    this.farms = [];
    this.fly = [];
    this.floats = [];
    this.particles = [];
    this.shake = 0;
    this.events = [];           // { type, ... } drained by main.js for the page
    this.letters = [];          // letters already read
    this.played = 0;            // seconds, across every visit
    this.marks = new Set();     // things the player has done at least once
    this.seen = new Set();      // tips already shown
    this.tut = { i: 0, skipped: false };
    this.won = 0;
    this.player = new Player(800, 560);

    const s = readable(save) ? save : null;
    this.setupDays(s ? s.mode : start.mode);
    this.valley = s ? num(s.valley, 99) : start.valley || 0;
    if (s) this.load(s);
    else {
      this.farms.push(new Farm(this, 0, null));
      this.firstLoan();
      this.refreshPool();
      if (start.skip || this.valley) this.skipTutorial();
      if (start.worker) this.farms[0].join({ ...start.worker, id: this.nextId++, job: null, job2: null, manager: false, asks: 0, moveTo: null });
    }
    this.landChanged();
  }

  get farm() { return this.farms[clamp(Math.floor(this.player.x / FARM_W), 0, this.farms.length - 1)]; }
  get width() { return this.farms.length * FARM_W; }
  get playerSpeed() { return 240 * (1 + this.up.speed * 0.08); }
  get harvestRate() { return 1 + this.up.harvest * 0.15; }

  /* ---------------------------------------------------------------- teaching */

  has(feature) { return this.tut.skipped || this.day >= (FEATURES[feature] || 1); }
  mark(name) { this.marks.add(name); }
  get gift() { return currentStep(this)?.gift || ''; }
  /** Guided days wait until their lessons are done. */
  waiting() { const s = currentStep(this); return !!s; }
  skipTutorial() {
    if (this.tut.skipped) return;
    this.tut.skipped = true;
    if (this.day < 6) this.money += this.valley ? 350 : 200;       // instead of the gifts along the way
    for (const t of ['news', 'loans', 'mood', 'missed']) this.seen.add(t);
  }
  /** Candidates of the guided days are chosen so that one is an obvious good fit. */
  refreshPool() {
    super.refreshPool();
    const s = STEPS[this.tut.i], who = !this.tut.skipped && this.day < 4 && { 2: 'field', 3: 'shop' }[this.day];
    if (!who || !s) return;
    const make = (want, stars, trait, wage) => { const c = candidate(this, 3, want); for (const k in SKILLS) c.skill[k] = k === want ? stars : 1; return Object.assign(c, { trait, wage }); };
    const others = Object.keys(SKILLS).filter((k) => k !== who);
    this.pool = [make(others[0], 2, 'learner', 58), make(who, 4, 'learner', 62), make(others[1], 2, 'clumsy', 44)];
  }
  unlockFeatures() { advanceTutorial(this); }

  /* ------------------------------------------------------------------- farms */

  addFarm(save) {
    const f = new Farm(this, this.farms.length, save ? { ...save, workers: [] } : null);
    this.farms.push(f);
    this.landChanged();
    return f;
  }
  landChanged() { ground.tiles.clear(); }
  travel(i) {
    const f = this.farms[i];
    if (!f) return;
    Object.assign(this.player, { x: f.ox + 800, y: 560, vx: 0, vy: 0 });
    this.player.release();
  }
  spend(cost, farm = this.farm) { this.money -= cost; farm.today.spent += cost; }
  buyPersonal(id) {
    const cost = PERSONAL[id].cost[this.up[id]];
    if (cost === undefined || this.money < cost) return false;
    this.spend(cost);
    this.up[id]++;
    return true;
  }

  /* ----------------------------------------------------------------- update */

  update(dt) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 3);
    if (this.running) {
      this.played += dt;
      const p = this.player, farm = this.farm;
      p.update(dt, farm);
      this.collide(p, dt, farm);
      for (const f of [...this.farms]) f.update(dt);
    }
    for (const list of [this.fly, this.floats, this.particles]) {
      let n = 0;
      // Compact in place. New entries may be appended while an item lands.
      for (let i = 0; i < list.length; i++) if (list[i].update(dt, this)) list[n++] = list[i];
      list.length = n;
    }
    advanceTutorial(this);
    if (this.running) this.tick(dt);
  }
  /** Everything in the air arrives at once, for closing time. */
  landAll() { for (let i = 0; i < this.fly.length; i++) this.fly[i].onLand(); this.fly.length = 0; }

  /** Circle vs. rectangles, plus the outer edge and the fences between farms. */
  collide(c, dt, farm) {
    const L = farm.ox, R = L + FARM_W, wall = (x) => [{ x: x - 16, y: 0, w: 32, h: PASS_Y - PASS_H }, { x: x - 16, y: PASS_Y + PASS_H, w: 32, h: FARM_H }];
    const solids = [...farm.solids, ...(farm.index ? wall(L) : []), ...(R < this.width ? wall(R) : [])];
    for (const s of solids) {
      const nx = clamp(c.x, s.x, s.x + s.w), ny = clamp(c.y, s.y, s.y + s.h);
      const dx = c.x - nx, dy = c.y - ny, d2 = dx * dx + dy * dy;
      if (d2 >= c.r * c.r) continue;
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2), k = (c.r - d) / d;
        c.x += dx * k;
        c.y += dy * k;
      } else {
        // A station popped up around the player: slide out through the closest side.
        const sides = [[c.x - s.x, -1, 0], [s.x + s.w - c.x, 1, 0], [c.y - s.y, 0, -1], [s.y + s.h - c.y, 0, 1]];
        const [, ux, uy] = sides.reduce((a, b) => (b[0] < a[0] ? b : a));
        c.x += ux * 620 * dt;
        c.y += uy * 620 * dt;
      }
    }
    c.x = clamp(c.x, EDGE, this.width - EDGE);
    c.y = clamp(c.y, TOP, BOTTOM);
  }

  /* ---------------------------------------------------------------- effects */

  send(type, x, y, to, onLand, opts) {
    const f = new FlyItem(type, x, y, to, onLand, opts);
    this.fly.push(f);
    return f;
  }
  float(text, x, y, color, size) { this.floats.push(new FloatText(text, x, y, color, size)); }
  puff(x, y, n = 5, color = '#fff') {
    for (let i = 0; i < n; i++) this.particles.push(new Particle(x, y, { color, vx: rand(-55, 55), vy: rand(-80, -10), size: rand(2, 4.5), life: rand(0.25, 0.5), g: 120 }));
  }
  steam(x, y) {
    this.particles.push(new Particle(x, y, { color: '#fff', kind: 'steam', vx: rand(-6, 12), vy: rand(-46, -30), size: rand(6, 10), life: rand(0.8, 1.3), g: 0 }));
  }
  confetti(x, y, n) {
    const cols = ['#ff6b5e', '#ffc93d', '#4fc3f7', '#7ed957', '#ff8fc7', '#fff'];
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = rand(110, 380);
      this.particles.push(new Particle(x, y, { color: pick(cols), kind: 'confetti', vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 170, size: rand(5, 9), life: rand(0.7, 1.4), g: 560 }));
    }
  }
  ring(x, y) { this.particles.push(new Particle(x, y, { color: '#fff', kind: 'ring', vx: 0, vy: 0, size: 160, life: 0.6, g: 0 })); }

  /* ------------------------------------------------------------ persistence */

  serialize() {
    return {
      game: GAME, v: SAVE_VERSION, mode: this.mode, valley: this.valley, day: this.day, t: this.t, phase: this.phase, played: Math.floor(this.played),
      money: this.money, up: { ...this.up }, at: this.farm.index, letters: [...this.letters], marks: [...this.marks], seen: [...this.seen], tut: { ...this.tut }, won: this.won,
      loans: this.loans.map((l) => ({ ...l })), arrears: this.arrears, misses: this.misses, missed: this.missed, choosing: this.choosing, lost: this.lost,
      news: this.news, newsTo: this.newsTo || 0, history: this.history, report: this.report, notes: this.notes || [], nextId: this.nextId,
      pool: this.pool, returning: this.returning, farms: this.farms.map((f) => f.serialize()),
    };
  }
  load(s) {
    this.money = num(s.money);
    this.day = Math.max(1, num(s.day, 1e5));
    this.t = Number.isFinite(s.t) ? clamp(s.t, 0, 150) : 0;
    this.phase = ['day', 'evening', 'morning'].includes(s.phase) ? s.phase : 'day';
    this.played = num(s.played);
    for (const k in this.up) this.up[k] = num(s.up?.[k], PERSONAL[k].cost.length);
    const words = (v) => arr(v).filter((x) => typeof x === 'string');
    this.letters = words(s.letters); this.marks = new Set(words(s.marks)); this.seen = new Set(words(s.seen));
    this.tut = { i: num(s.tut?.i, STEPS.length), skipped: !!s.tut?.skipped };
    this.won = num(s.won);
    this.loans = arr(s.loans).filter((l) => l && l.owed > 0 && Number.isFinite(l.owed)).map((l) => ({ farm: num(l.farm, 3), owed: num(l.owed), weeks: Math.max(1, num(l.weeks, 99)), from: num(l.from, 1e5) }));
    this.arrears = num(s.arrears); this.misses = num(s.misses, 3); this.missed = num(s.missed);
    this.news = arr(s.news).filter((n) => n && Number.isFinite(n.day) && findNews(n.id)).map((n) => ({ day: num(n.day), id: n.id, from: num(n.from) }));
    this.newsTo = num(s.newsTo);
    this.history = arr(s.history).filter((h) => h && Number.isFinite(h.earned) && Number.isFinite(h.wages)).slice(-10);
    this.notes = arr(s.notes).filter((n) => n && typeof n.kind === 'string');
    this.nextId = Math.max(1, num(s.nextId));
    this.pool = arr(s.pool).map(readWorker).filter(Boolean).slice(0, 3);
    this.returning = arr(s.returning).map(readWorker).filter(Boolean).slice(0, MAX_STAFF);
    this.lost = s.lost && typeof s.lost === 'object' ? s.lost : null;
    const n = clamp(arr(s.farms).length || 1, 1, FARMS.length);
    for (let i = 0; i < n; i++) this.farms.push(new Farm(this, i, s.farms?.[i]));
    this.choosing = !!s.choosing && this.lockable().length > 0;
    this.report = s.report && Array.isArray(s.report.farms) && s.report.lost ? s.report : null;
    if (this.phase === 'evening' && !this.report) this.phase = 'day';
    this.travel(num(s.at, n - 1));
  }

  /* ---------------------------------------------------------------- drawing */

  draw(ctx, view) {
    this.drawGround(ctx, view);
    const seen = this.farms.filter((f) => f.ox < view.x + view.w + 120 && f.ox + FARM_W > view.x - 120);
    for (const f of seen) f.draw(ctx, view);
    const vis = (e) => e.x > view.x - 60 && e.x < view.x + view.w + 60;
    for (const f of this.fly) if (vis(f)) f.draw(ctx);
    for (const q of this.particles) if (vis(q)) q.draw(ctx);
    for (const f of seen) f.drawOver(ctx);
    for (const f of this.floats) if (vis(f)) f.draw(ctx);
  }

  /** Blits the ground from cached tiles, painting any that are missing. */
  drawGround(ctx, v) {
    if (ground.px !== v.px) { ground.px = v.px; ground.tiles.clear(); }
    const size = 768 / v.px;       // each tile is 768 device pixels square
    const i0 = Math.floor(v.x / size), i1 = Math.floor((v.x + v.w) / size), j0 = Math.floor(v.y / size), j1 = Math.floor((v.y + v.h) / size);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const key = `${i},${j}`;
      let c = ground.tiles.get(key);
      if (!c) {
        c = document.createElement('canvas'); c.width = c.height = 768;
        const g = c.getContext('2d', { alpha: false }), x = i * size, y = j * size;
        g.fillStyle = '#8fd16a'; g.fillRect(0, 0, 768, 768);
        for (const f of this.farms) {
          if (f.ox >= x + size || f.ox + FARM_W <= x) continue;
          g.save();
          g.setTransform(v.px, 0, 0, v.px, f.ox * v.px - i * 768, -j * 768);
          g.beginPath(); g.rect(0, -600, FARM_W, FARM_H + 800); g.clip();
          f.paintGround(g, { x: x - f.ox, y, w: size, h: size });
          g.restore();
        }
      } else ground.tiles.delete(key);
      ground.tiles.set(key, c);    // most recently used goes last
      ctx.drawImage(c, i * size, j * size, size, size);
    }
    const keep = (i1 - i0 + 2) * (j1 - j0 + 2) + 6;
    for (const k of ground.tiles.keys()) { if (ground.tiles.size <= keep) break; ground.tiles.delete(k); }
  }
}

/** Whether this looks like a version 2 save at all. */
export const readable = (s) => !!s && typeof s === 'object' && s.game === GAME && s.v === SAVE_VERSION && Array.isArray(s.farms);

/* --------------------------------------------------------------------- art */

function drawPlanter(ctx, x, y) {
  ctx.fillStyle = 'rgba(60,50,20,.2)'; ctx.beginPath(); ctx.ellipse(x, y, 20, 7, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c9704a'; rr(ctx, x - 14, y - 20, 28, 21, 6); ctx.fill();
  ctx.fillStyle = '#dd8459'; rr(ctx, x - 16, y - 23, 32, 8, 4); ctx.fill();
  ctx.fillStyle = '#4fa556'; ctx.beginPath(); ctx.arc(x - 8, y - 30, 11, 0, TAU); ctx.arc(x + 8, y - 30, 11, 0, TAU); ctx.arc(x, y - 38, 12, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffd0dd';
  for (const [a, b] of [[-9, -33], [7, -29], [1, -41]]) { ctx.beginPath(); ctx.arc(x + a, y + b, 3.4, 0, TAU); ctx.fill(); }
}

function drawBarn(ctx, x, y, icon, wall, light) {
  ctx.fillStyle = 'rgba(60,50,20,.2)'; ctx.beginPath(); ctx.ellipse(x + 6, y + 1, 112, 17, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = wall; rr(ctx, x - 90, y - 78, 180, 80, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(60,20,10,.22)'; ctx.lineWidth = 2;
  ctx.beginPath(); for (let i = -72; i < 90; i += 18) { ctx.moveTo(x + i, y - 76); ctx.lineTo(x + i, y); } ctx.stroke();
  // Gambrel roof.
  ctx.fillStyle = '#7b4a35'; ctx.beginPath(); ctx.moveTo(x - 104, y - 70); ctx.lineTo(x - 72, y - 116); ctx.lineTo(x, y - 146); ctx.lineTo(x + 72, y - 116); ctx.lineTo(x + 104, y - 70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = light; ctx.beginPath(); ctx.moveTo(x - 82, y - 70); ctx.lineTo(x - 62, y - 106); ctx.lineTo(x, y - 131); ctx.lineTo(x + 62, y - 106); ctx.lineTo(x + 82, y - 70); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3dc'; rr(ctx, x - 17, y - 112, 34, 28, 6); ctx.fill();
  ctx.fillStyle = '#5b3a2a'; rr(ctx, x - 13, y - 108, 26, 20, 4); ctx.fill();
  drawIcon(ctx, icon, x, y - 97, 0.8);
  ctx.fillStyle = '#fff3dc'; rr(ctx, x - 36, y - 57, 72, 59, 5); ctx.fill();
  ctx.fillStyle = wall; ctx.fillRect(x - 31, y - 52, 29, 53); ctx.fillRect(x + 2, y - 52, 29, 53);
  ctx.strokeStyle = '#fff3dc'; ctx.lineWidth = 4;
  ctx.beginPath();
  for (const o of [-31, 2]) { ctx.moveTo(x + o, y - 52); ctx.lineTo(x + o + 29, y); ctx.moveTo(x + o + 29, y - 52); ctx.lineTo(x + o, y); }
  ctx.stroke();
}

/* Props are painted around (0, 0), the middle of their front edge. */
const fillRR = (c, color, x, y, w, h, r) => { c.fillStyle = color; rr(c, x, y, w, h, r); c.fill(); };
const PROP_ART = {
  hay(c) {
    c.fillStyle = 'rgba(58,48,16,.2)'; c.beginPath(); c.ellipse(3, 0, 38, 9, 0, 0, TAU); c.fill();
    fillRR(c, '#c98a1f', -34, -40, 68, 41, 12); fillRR(c, '#eeb23a', -34, -42, 68, 36, 12); fillRR(c, '#ffd261', -31, -42, 62, 18, 9);
    c.lineCap = 'round'; c.lineWidth = 2; c.strokeStyle = '#d39a28'; c.beginPath();
    for (const [x, y] of [[-26, -18], [-8, -15], [10, -19], [22, -13], [-18, -9]]) { c.moveTo(x, y); c.lineTo(x + 9, y - 2); }
    c.stroke();
    c.strokeStyle = '#ffe493'; c.beginPath();
    for (const [x, y] of [[-23, -35], [-2, -32], [17, -36]]) { c.moveTo(x, y); c.lineTo(x + 10, y + 2); }
    c.stroke();
    c.strokeStyle = '#eeb23a'; c.lineWidth = 3; c.beginPath();
    for (const [x, y, a, b] of [[-32, -30, -39, -34], [33, -26, 40, -30], [-14, -41, -17, -47], [14, -41, 18, -47]]) { c.moveTo(x, y); c.lineTo(a, b); }
    c.stroke();
    c.strokeStyle = '#a8562f'; c.lineWidth = 3.2; c.beginPath(); for (const x of [-15, 15]) { c.moveTo(x, -41); c.lineTo(x, -1); } c.stroke();
  },
  crate(c, x, y, fill) {
    if (fill) for (let i = 0; i < 6; i++) drawIcon(c, fill, x - 13 + (i % 3) * 13, y - 39 + Math.floor(i / 3) * 7, 0.72);
    else { fillRR(c, '#d99a4e', x - 23, y - 43, 46, 14, 4); c.fillStyle = '#b97a37'; c.fillRect(x - 19, y - 37, 38, 2.5); }
    fillRR(c, '#8f5a27', x - 23, y - 33, 46, 34, 4); fillRR(c, '#c98a43', x - 20, y - 30, 40, 28, 2);
    c.strokeStyle = '#a86f33'; c.lineWidth = 6; c.beginPath(); c.moveTo(x - 17, y - 5); c.lineTo(x + 17, y - 27); c.stroke();
    fillRR(c, '#e2a75c', x - 23, y - 34, 46, 7, 3); fillRR(c, '#e2a75c', x - 23, y - 6, 46, 7, 3);
    fillRR(c, '#d99a4e', x - 23, y - 33, 6, 33, 3); fillRR(c, '#d99a4e', x + 17, y - 33, 6, 33, 3);
  },
  crates(c, fill) {
    c.fillStyle = 'rgba(58,48,16,.2)'; c.beginPath(); c.ellipse(3, 0, 54, 10, 0, 0, TAU); c.fill();
    PROP_ART.crate(c, -24, 0); PROP_ART.crate(c, 25, 0, fill); PROP_ART.crate(c, -20, -36, fill);
  },
  barrel(c) {
    c.fillStyle = 'rgba(58,48,16,.2)'; c.beginPath(); c.ellipse(2, 0, 25, 8, 0, 0, TAU); c.fill();
    fillRR(c, '#8f5a27', -20, -44, 40, 46, 13); fillRR(c, '#b97a3a', -17, -44, 34, 44, 11); fillRR(c, '#cf9150', -10, -42, 9, 40, 4);
    fillRR(c, '#e9dfcd', -20.5, -33, 41, 6, 3); fillRR(c, '#e9dfcd', -20.5, -13, 41, 6, 3);
    c.fillStyle = '#7a4a22'; c.beginPath(); c.ellipse(0, -43, 16, 6, 0, 0, TAU); c.fill();
    c.fillStyle = '#d99a4e'; c.beginPath(); c.ellipse(0, -44, 13, 4.4, 0, 0, TAU); c.fill();
  },
};
