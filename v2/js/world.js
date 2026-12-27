// The world: up to four farms side by side, one player, one wallet. A Farm holds everything
// that lives on one plot of land and is what entities receive as `w`.

import { audio } from './audio.js';
import {
  FONT, TAU, clamp, rand, pick, dist, rr, drawIcon, drawTree, drawFenceH, paintFenceH, paintFenceV, sprite,
  Player, FarmerHelper, CashierHelper, Manager, Customer, CropPlot, House, Pen, Shelf,
  Register, CashPile, Compost, Pad, FlyItem, FloatText, Particle,
} from './entities.js';
import './goods.js';
import { FARMS, UPGRADES, FARM_UPGRADES, upgradeCost, farmCost } from './chapters.js';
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

const SAVE_VERSION = 2;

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

export class Farm {
  constructor(world, index, save) {
    this.world = world;
    this.index = index;
    this.def = FARMS[index];
    this.k = this.def.k;
    this.ox = index * FARM_W;
    this.prices = this.def.prices;
    this.unlocked = new Set();
    this.stats = { served: 0, trucks: 0, watered: 0, buses: 0 };
    this.lv = { shelves: 0, fields: 0, machines: 0, ads: 0 };
    this.goal = 0;
    this.visited = index === 0;

    this.plots = {};
    this.shelves = {};
    this.machines = [];
    this.helpers = [];
    this.customers = [];
    this.queue = [];
    this.pads = [];
    this.cashier = this.manager = this.truck = this.bus = this.well = null;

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
    if (index === 0) [590, 700, 830, 960].forEach((y, i) => this.customers.push(new Customer(this, ox + DOOR_IN + (i % 2) * 30 - 15, y)));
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
  get helperRate() { return this.world.helperRate; }
  get events() { return this.world.events; }
  get active() { return this.world.farm === this; }
  get inTutorial() { return this.index === 0 && !this.unlocked.size; }
  get dry() { return this.def.challenge === 'drought' && !this.unlocked.has('sprinkler'); }
  get doorIn() { return this.ox + DOOR_IN; }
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
    this.plots[type] = new CropPlot(type, this.ox + s.x, s.y, s.w, s.h, d.grow, g, this.lv.fields, instant);
  }
  addShelf(type, instant) {
    const s = new Shelf(type, this.ox + SHELF_X[this.def.order.indexOf(type)], SHELF_Y, instant);
    s.cap = 10 + this.lv.shelves * 5;
    this.shelves[type] = s;
    this.solids.push(s.solid);
  }
  hire(x = this.ox + 660, y = 900) { this.helpers.push(new FarmerHelper(this, x, y, this.helpers.length)); }

  build(id, instant) {
    if (this.unlocked.has(id)) return;
    this.unlocked.add(id);
    const { ox, def } = this, m = def.machines[id], reg = this.register;
    if (m) {
      const s = SLOTS[m.slot], made = new (m.kind === 'house' ? House : Pen)(id, m, ox + s.x, s.y, instant);
      this.machines.push(made);
      this.solids.push(made.solid);
      this.addShelf(m.makes, instant);
    } else if (def.plots[id]) { this.addPlot(id, instant); this.addShelf(id, instant); }
    else if (id === 'farmer') this.hire();
    else if (id === 'cashier') this.cashier = new CashierHelper(instant ? reg.x : ox + 1010, instant ? reg.y - 40 : 894);
    else if (id === 'manager') this.manager = new Manager(ox + (instant ? 850 : 1010), instant ? 830 : 894, ox + 850, 830);
    else if (id === 'dock') this.truck = new Truck(this);
    else if (id === 'monument') this.solids.push({ x: ox + SLOTS.C.x - 66, y: 440, w: 132, h: 40 });
  }

  refreshPads(instant) {
    for (const d of this.def.pads) {
      if (this.unlocked.has(d.id) || this.pads.some((p) => p.id === d.id)) continue;
      if (d.id === 'deed' && this.world.farms.length > this.index + 1) continue;
      if (d.needs.every((n) => this.unlocked.has(n))) this.pads.push(new Pad({ ...d, x: d.at[0] + this.ox, y: d.at[1] }, this.savedPaid?.[d.id] || 0, instant));
    }
  }

  unlockPad(pad) {
    this.pads.splice(this.pads.indexOf(pad), 1);
    this.build(pad.id, false);
    this.refreshPads(false);
    this.sfx('fanfare');
    this.world.shake = 1;
    this.confetti(pad.x, pad.y - 20, 46);
    this.world.ring(pad.x, pad.y);
    this.events.push({ type: 'unlock', label: pad.def.label, id: pad.id, icon: pad.def.icon });
    if (pad.id === 'deed') this.world.openFarm();
    if (pad.id === 'monument') { this.confetti(pad.x, pad.y - 80, 90); this.events.push({ type: 'ending' }); }
  }

  /** Level and price of a farm upgrade. Workers become available with the first farmer. */
  level(id) { return id === 'workers' ? this.helpers.length : this.lv[id]; }
  cost(id) { return farmCost(id, this.level(id), this.k); }
  canBuy(id) { return this.level(id) < FARM_UPGRADES[id].max && this.money >= this.cost(id) && (id !== 'workers' || this.unlocked.has('farmer')); }
  buy(id) {
    if (!this.canBuy(id)) return false;
    this.money -= this.cost(id);
    if (id === 'workers') this.hire();
    else { this.lv[id]++; this.applyLevels(); }
    this.sfx('upgrade');
    this.confetti(this.player.x, this.player.y - 30, 16);
    return true;
  }
  applyLevels() {
    for (const k in this.shelves) this.shelves[k].cap = 10 + this.lv.shelves * 5;
    for (const k in this.plots) this.plots[k].resize(this.lv.fields);
  }

  /* ------------------------------------------------------------------- goals */

  /** The current goal with its progress, or null once the chapter is finished. */
  goalState() {
    const g = this.def.goals[this.goal];
    if (!g) return null;
    const n = g.n || 1, v = g.build ? +this.unlocked.has(g.build) : g.up ? this.level(g.up) : this.stats[g.stat];
    return { ...g, n, v: Math.min(v, n), done: v >= n };
  }
  updateGoals(quiet) {
    for (let g = this.goalState(); g?.done; g = this.goalState()) {
      this.goal++;
      if (!quiet) this.events.push({ type: 'goal', text: g.text });
    }
  }

  /* ----------------------------------------------------------------- update */

  update(dt) {
    for (const k in this.plots) this.plots[k].update(dt, this);
    for (const m of this.machines) m.update(dt, this);
    for (const k in this.shelves) this.shelves[k].update(dt, this);
    for (const h of this.helpers) h.update(dt, this);
    this.cashier?.update(dt, this);
    this.manager?.update(dt, this);
    if (this.visited) { this.truck?.update(dt, this); this.bus?.update(dt, this); }
    this.well?.update(dt, this);
    this.updateCustomers(dt);
    this.register.update(dt, this);
    this.cash.update(dt, this);
    if (this.active) { this.compost.update(dt, this); for (const pad of [...this.pads]) pad.update(dt, this); }
    this.updateGoals(false);
  }

  updateCustomers(dt) {
    const shelves = Object.keys(this.shelves).length, ads = this.lv.ads;
    const cap = Math.min(12, Math.round(3 + shelves * 1.8)) + ads * 4;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = Math.max(1.3, 3.3 - shelves * 0.4) * rand(0.8, 1.2) / (1 + ads * 0.3);
      let n = 0, waiting = 0;
      for (const c of this.customers) if (!c.rush && c.state !== 'leave') { n++; if (c.state === 'browse' && c.wait > 5) waiting++; }
      // Word gets around: when shelves stay empty, fewer people set out for the market.
      if (n < cap && waiting < 6 && this.visited) this.customers.push(new Customer(this, this.doorIn + rand(-24, 24), this.inTutorial ? 1140 : 1372));
    }
    for (const c of this.customers) c.update(dt, this);
    this.customers = this.customers.filter((c) => !c.gone);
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
    if (this.plots[type]) return this.plots[type].ripeCount;
    const m = this.machines.find((k) => k.makes === type);
    return m ? m.output : 0;
  }
  /** One line about this farm's challenge for the HUD. */
  status() {
    if (this.dry && Object.values(this.plots).some((p) => p.water < 0.35)) return 'Fields are thirsty: fetch water from the well';
    return this.truck?.status() || this.bus?.status() || '';
  }

  /* ------------------------------------------------------------ persistence */

  serialize() {
    const paid = {}, shelves = {};
    for (const p of this.pads) if (p.paid) paid[p.id] = p.paid;
    for (const k in this.shelves) shelves[k] = this.shelves[k].count;
    // Cash lying on the floor or in the air is kept as well.
    return { unlocked: [...this.unlocked], farmers: this.helpers.length, lv: { ...this.lv }, stats: { ...this.stats }, paid, shelves, floor: this.cash.value, visited: this.visited };
  }
  restore(s) {
    for (const k in this.lv) this.lv[k] = num(s.lv?.[k], FARM_UPGRADES[k].max);
    for (const k in this.stats) this.stats[k] = num(s.stats?.[k]);
    const saved = Array.isArray(s.unlocked) ? s.unlocked : [];
    for (const d of this.def.pads) if (saved.includes(d.id)) this.build(d.id, true);
    while (this.unlocked.has('farmer') && this.helpers.length < num(s.farmers, FARM_UPGRADES.workers.max)) this.hire(this.ox + 548 + this.helpers.length * 40);
    this.applyLevels();
    this.savedPaid = {};
    for (const d of this.def.pads) this.savedPaid[d.id] = num(s.paid?.[d.id], d.cost - 1);
    for (const k in this.shelves) this.shelves[k].count = num(s.shelves?.[k], this.shelves[k].cap);
    const floor = num(s.floor);
    if (floor) this.cash.restore(floor, this.k);
    this.visited = this.visited || !!s.visited;
    this.updateGoals(true);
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
    if (this.unlocked.has('monument')) add(480, () => drawStatue(ctx, ox + SLOTS.C.x, 480, time));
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
    for (const a of [this.active && this.player, ...this.helpers, this.cashier, this.manager, ...this.customers]) if (a && vis(a.x, a.y, 320)) add(a.y, () => a.draw(ctx, this));
    list.sort((a, b) => a.y - b.y);
    for (const e of list) e.fn();
  }

  drawOver(ctx) {
    for (const c of this.customers) c.drawBubble(ctx, this);
    this.register.drawProgress(ctx, this);
    this.truck?.drawOverlay(ctx, this);
    if (this.dry) for (const k in this.plots) this.plots[k].drawThirst(ctx, this);
    if (this.active) this.player.drawOverlay(ctx, this);
    for (const h of this.helpers) h.drawOverlay(ctx, this);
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

const num = (v, max = 1e12) => (Number.isFinite(v) ? clamp(Math.floor(v), 0, max) : 0);

/* ------------------------------------------------------------------- world */

export class World {
  constructor(save) {
    this.time = 0;
    this.money = 0;
    this.input = { x: 0, y: 0 };
    this.up = { speed: 0, carry: 0, harvest: 0, helper: 0 };
    this.farms = [];
    this.fly = [];
    this.floats = [];
    this.particles = [];
    this.shake = 0;
    this.guideT = 0;
    this.events = [];           // { type, ... } drained by main.js for the DOM HUD
    this.letters = [];          // chapter letters already read
    this.played = 0;            // seconds, across every visit
    this.player = new Player(800, 560);

    const s = migrate(save);
    if (s) {
      this.money = num(s.money);
      for (const k in this.up) this.up[k] = num(s.up?.[k], UPGRADES[k].max);
      this.played = num(s.played);
      this.letters = Array.isArray(s.letters) ? s.letters.filter((l) => typeof l === 'string') : [];
    }
    const n = clamp(Array.isArray(s?.farms) ? s.farms.length : 1, 1, FARMS.length);
    for (let i = 0; i < n; i++) this.farms.push(new Farm(this, i, s?.farms?.[i]));
    for (const f of this.farms) if (f.index < n - 1) f.pads = f.pads.filter((p) => p.id !== 'deed');
    if (s) this.travel(num(s.at, n - 1));
    ground.tiles.clear();
  }

  get farm() { return this.farms[clamp(Math.floor(this.player.x / FARM_W), 0, this.farms.length - 1)]; }
  get width() { return this.farms.length * FARM_W; }
  get playerSpeed() { return 240 * (1 + this.up.speed * 0.09); }
  get harvestRate() { return 1 + this.up.harvest * 0.25; }
  get helperRate() { return 1 + this.up.helper * 0.14; }

  /** The next deed was bought: the fence opens onto a new farm. */
  openFarm() {
    if (this.farms.length >= FARMS.length) return;
    this.farms.push(new Farm(this, this.farms.length, null));
    ground.tiles.clear();
    this.events.push({ type: 'letter', farm: this.farms.length - 1 });
  }
  travel(i) {
    const f = this.farms[i];
    if (!f) return;
    Object.assign(this.player, { x: f.ox + 800, y: 560, vx: 0, vy: 0 });
    this.player.release();
  }

  buyUpgrade(id) {
    const l = this.up[id], cost = upgradeCost(id, l);
    if (l >= UPGRADES[id].max || this.money < cost) return false;
    this.money -= cost;
    this.up[id]++;
    audio.upgrade();
    this.confetti(this.player.x, this.player.y - 30, 16);
    return true;
  }

  update(dt) {
    this.time += dt;
    this.played += dt;
    this.guideT += dt;
    this.shake = Math.max(0, this.shake - dt * 3);
    const p = this.player, farm = this.farm;
    p.update(dt, farm);
    this.collide(p, dt, farm);
    if (!this.farm.visited) this.farm.visited = true;
    for (const f of [...this.farms]) f.update(dt);

    for (const list of [this.fly, this.floats, this.particles]) {
      let n = 0;
      // Compact in place. New entries may be appended while an item lands.
      for (let i = 0; i < list.length; i++) if (list[i].update(dt, this)) list[n++] = list[i];
      list.length = n;
    }
  }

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

  /* --------------------------------------------------------------- guidance */

  /** Where the arrow points and what the hint says, or null when no help is needed. */
  guide() {
    const f = this.farm, p = this.player;
    if (f.index === 0 && (f.inTutorial || (this.guideT < 30 && f.unlocked.size < 2))) return this.tutorial(f);
    const next = this.farms.find((k) => !k.visited);
    if (next) return { id: 'gate', x: next.ox + 40, y: PASS_Y, h: 50, text: `Walk through the gate to ${next.def.name}` };
    if (f.dry && f.stats.watered < 3) {
      const t = Object.values(f.plots).find((k) => k.water < 0.6);
      if (p.stack.includes('water') && t) return { id: 'water', x: t.x, y: t.y + 20, h: 125, text: 'Pour the water on the thirsty field' };
      if (t) return { id: 'well', x: f.well.x + 62, y: f.well.y + 16, h: 60, text: '' };
    }
    if (f.truck?.state === 'wait' && f.stats.trucks < 2) {
      const l = f.truck.lines.find((k) => k.space > 0 && p.stack.includes(k.needs));
      if (l) return { id: 'dock', x: l.inX, y: l.inY, h: 60, text: 'Load the truck before its time runs out' };
    }
    const g = f.goalState(), pad = g?.build && f.pads.find((q) => q.id === g.build && this.money >= q.remaining);
    return pad ? { id: 'pad', x: pad.x, y: pad.y, h: 70, text: '' } : null;
  }
  tutorial(f) {
    const p = this.player, reg = f.register, shelf = f.shelves.wheat, plot = f.plots.wheat;
    const pad = f.pads.find((q) => this.money >= q.remaining && q.remaining > 0) || f.pads.find((q) => q.draining && this.money > 0);
    if (pad) return { id: 'pad', x: pad.x, y: pad.y, h: 70, text: `Stand on the green pad to build the ${pad.def.label}!` };
    const front = f.queue[0]?.atSpot, wheat = p.stack.filter((t) => t === 'wheat').length;
    const cash = { id: 'cash', x: f.cash.x, y: f.cash.y + 20, h: 60, text: 'Grab the cash!' };
    if (!p.full && dist(p.x, p.y, plot.x, plot.y) < 170 && plot.ripeCount && wheat) return { id: 'harvest', x: plot.x, y: plot.y + 25, h: 125, text: 'Fill up on wheat!' };
    if (f.cash.value > 0 && (!front || f.cash.value >= 20) && !wheat) return cash;
    if (wheat && shelf.space > 0) return { id: 'shelf', x: shelf.x, y: shelf.y + 40, h: 110, text: 'Carry the wheat to the market shelf' };
    if (front && !f.cashier) return { id: 'register', x: reg.x, y: reg.y - 52, h: 60, text: 'Stand on the SELL pad to serve shoppers' };
    if (f.cash.value > 0) return cash;
    if (f.queue.length && !f.cashier) return { id: 'register', x: reg.x, y: reg.y - 52, h: 60, text: 'Shoppers are coming to the register' };
    return { id: 'harvest', x: plot.x, y: plot.y + 25, h: 125, text: 'Walk into the wheat to harvest it' };
  }

  /* ------------------------------------------------------------ persistence */

  serialize() {
    return { v: SAVE_VERSION, played: Math.floor(this.played), money: this.money, up: { ...this.up }, at: this.farm.index, letters: [...this.letters], farms: this.farms.map((f) => f.serialize()) };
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

/** Turns a save from the single-farm version into the current shape. */
export function migrate(s) {
  if (!s || typeof s !== 'object') return null;
  if (s.v === SAVE_VERSION) return s;
  if (s.v !== 1) return null;
  const old = Array.isArray(s.unlocked) ? s.unlocked : [];
  return {
    v: SAVE_VERSION, money: s.money, up: s.up, at: 0, letters: [],
    farms: [{ unlocked: old, farmers: old.filter((k) => /^farmer/.test(k)).length, stats: { served: s.served }, paid: s.paid, shelves: s.shelves, floor: s.floor, visited: true }],
  };
}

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
