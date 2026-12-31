// One farm in one state, its player and its wallet. A Farm holds everything that lives on the land
// and is what entities receive as `w`. The World adds the clock, the goal, the bank and the plans.

import { audio } from './audio.js';
import {
  FONT, LOOKS, TAU, clamp, disc, dist, fenceColors, rand, pick, rr, drawIcon, drawTree, drawFenceH, paintFenceH, paintFenceV, sprite,
  WET, Player, Customer, CropPlot, House, Pen, Shelf, Register, CashPile, Compost, Pad, FlyItem, FloatText, Particle,
} from './entities.js';
import './goods.js';
import { GROWN, drawWorks, dress } from './looks.js';
import { GOODS, STATES } from './levels.js';
import { BUILD, STORE, UNIT, GEAR, GIFTS, HOMES, FAIR_TIME, PERKS, PERSONAL, PRICES, REST, SELL_BACK, SKILLS, TEAM, TOWN, TOYS, TRAITS, TRIPS } from './rules.js';
import { newDay } from './market.js';
import { Worker } from './staff.js';
import { Builds } from './upgrades.js';
import { STILL, Spots, pour } from './spots.js';
import { route } from './walk.js';
import { ATTRACTION, Lot, Perk, drawFlags, drawSign, drawTruck } from './places.js';
import { BAY, Dock, Rod, coast, deepSea, drawAir, drawWater } from './sea.js';
import { isBig, newSite } from './site.js';
import { HOTEL, IceHouse, Storehouse, drawHotel } from './harbor.js';
import { PEOPLE } from './texts.js';
import { Chest } from './chest.js';
import { Guide } from './guide.js';
import { GATE, LOTS } from './cars.js';
import { INTO, LAND, Manager, REST_DOOR, Restaurant, STEP, Station } from './restaurant.js';
import { calmDown, modernize, moveKitchens, retire } from './story.js';
import { collectStory } from './broken.js';
import { Tractor } from './gear.js';
import { Opening } from './opening.js';
import { veil } from './life.js';
import { PATHS, SIGNS, FENCES, ROOFS, Toys, freePlaces, layPlaces, isStyle, paintWay, placesFor, teamHat, truckTint } from './toys.js';
import { MEADOW, Meadow } from './meadow.js';
import { Helpers } from './helpers.js';
import { problems, reason } from './advice.js';

/* ------------------------------------------------------------------ layout */

/** The width of the farm, and the width with Rose's back field. */
export const FARM_W = 1900, FIELD_W = 2540;
export const FARM_H = 1320;
const WAY_Y = 1640;                                   // the path through the meadow
/** Where the player's feet may go. */
const EDGE = 62, TOP = 92, BOTTOM = 1074;
const MARKET = { x: 870, y: 300, w: 976, h: 730 }, BACK = { x: 1830, y: 300, w: 576, h: 300 };
const DOOR_IN = 1580, DOOR_OUT = 1150, FENCE_Y = 1096, ROAD_Y = 1200;
/** The front fence, piece by piece. */
const front = (right, two = right > FARM_W) => { const [a, b] = GATE(LOTS[0]), [c, d] = GATE(LOTS[1]); return [[40, DOOR_OUT - 62], [DOOR_OUT + 62, DOOR_IN - 62], [DOOR_IN + 62, a], ...(!two ? [[b, right - 40]] : right > LAND.from ? [[b, c], [d, REST_DOOR - 62], [REST_DOOR + 62, right - 40]] : [[b, c], [d, right - 40]])]; };
const FRONT = (right) => front(right).map(([a, b]) => ({ x: a, y: FENCE_Y - 8, w: b - a, h: 10 }));
/** Farmhands cross between the fields, the back of the shelves and the market floor here. */
const NORTH = { x: 858, y: 352 }, SOUTH = { x: 858, y: 588 };
const NORTH2 = { x: 2412, y: 352 }, SOUTH2 = { x: 2412, y: 588 };

const SLOTS = {
  A: { x: 660, y: 420, w: 236, h: 176 }, B: { x: 660, y: 690, w: 236, h: 176 }, C: { x: 350, y: 420, w: 270, h: 200 }, D: { x: 2250, y: 965, w: 270, h: 200 },
  PEN: { x: 316, y: 690 }, COOP: { x: 316, y: 420 }, M1: { x: 840, y: 240 }, M2: { x: 1300, y: 240 }, M3: { x: 2310, y: 760 }, M4: { x: 700, y: 965 }, DOCK: { x: 455, y: 806 },
  // Florida: the spice garden, the crab traps in the bay, and the ice house.
  E: { x: 2270, y: 745, w: 270, h: 176 }, TRAPS: { x: 285, y: 966, w: 236, h: 150 }, ICE: { x: 650, y: 965 },
  STORE: { x: 2720, y: 380 }, K1: { x: 2950, y: 328 }, K2: { x: 3210, y: 328 }, K3: { x: 3470, y: 328 },      // the kitchen yard of the restaurant
  BAR: { x: 4090, y: 320 }, FIRE: { x: 4368, y: 320 },              // on the terrace
};
const SHELF_X = [970, 1135, 1300, 1465, 1630, 1782, 1960, 2125, 2290], SHELF_Y = 420;
const POND = { x: 300, y: 965, rx: 150, ry: 66 };
const BARN = { x: 330, y: 250 };
const PARKED = { x: 128, y: 1068 }, PARKED_BAY = { x: 505, y: 1070 };                    // Rose's truck
const SHOW = { x: 1590, y: 262 };                      // the attraction of a big event
const PROP_SIZE = { hay: [66, 28], crates: [92, 34], barrel: [40, 20] };
const PERK_AT = { windmill: [590, 250], sign: [1722, 1090], ice: [660, 730] };
const NOTES = { ice: { name: 'Ice house', icon: 'ice' }, sign: { name: 'Roadside sign', icon: 'news' } };

const THEMES = {
  spring: { grass: '#93d46d', check: '#8bce66', blade: '#74bb52', leaf: 0, floor: '#fbeccb', tile: '#f5e0b5', trim: '#c98f52', sign: '#d95f4c', barn: ['#d4513f', '#e36350'] },
  summer: { grass: '#d9cf7c', check: '#d2c771', blade: '#b0a24c', leaf: 3, floor: '#fdeed6', tile: '#f8dcc0', trim: '#c97f5a', sign: '#c0562e', barn: ['#d98a2e', '#eaa347'] },
  beach:  { grass: '#f4e2b4', check: '#f0dba6', blade: '#a9c777', leaf: 6, floor: '#f2f1e4', tile: '#dcebe6', trim: '#5aa6a8', sign: '#2f8f9c', barn: ['#3f9aa8', '#57b3bf'] },
};
const PROPS = {
  iowa: [
    ...[1262, 1330, 1398, 1466].map((x) => ['hay', x, 1012]), ['hay', 148, 262], ['hay', 196, 286], ['hay', 104, 288],
    ['barrel', 1816, 700], ['barrel', 1792, 724],
  ],
  texas: [['hay', 148, 262], ['hay', 196, 286], ['crates', 1690, 905, 'chili'], ['barrel', 1716, 740], ['barrel', 1690, 764], ...[1262, 1330, 1398, 1466].map((x) => ['hay', x, 1012])],
florida: [['crates', 1816, 905, 'coconut'], ['barrel', 1816, 700], ['barrel', 1792, 724], ['crates', 1330, 1012, 'lime'], ['barrel', 1420, 1010]],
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
  for (let i = 0; i < 150; i++) { const x = r() * FARM_W, y = 1330 + r() * (MEADOW.bottom - 1330); if (Math.abs(x - DOOR_IN) > 66 && Math.abs(x - DOOR_OUT) > 66 && Math.abs(y - WAY_Y) > 32) tufts.push({ x, y, k: r() < 0.4 ? 1 : 0, c: ['#fff', '#ffe27a', '#ffb3c8'][(r() * 3) | 0] }); }
  for (let y = 190; y < 1060; y += 105 + r() * 60) {
    trees.push({ x: 6 + r() * 10, y, s: 0.85 + r() * 0.3, v: (r() * 3) | 0 });
  }
  // The same for the back field. It only shows when the fence is open.
  for (let i = 0; i < 90; i++) { const x = FARM_W + r() * (FIELD_W - FARM_W), y = r() * MEADOW.bottom; if ((y > BACK.y - 24 && y < BACK.y + BACK.h + 24 && x < BACK.x + BACK.w + 20) || (y > ROAD_Y - 90 && y < ROAD_Y + 70)) continue; tufts.push({ x, y, k: r() < 0.3 ? 1 : 0, c: ['#fff', '#ffe27a', '#ffb3c8'][(r() * 3) | 0] }); }
  for (let x = FARM_W + 20; x < FIELD_W; x += 88 + r() * 40) trees.push({ x, y: 48 + r() * 16, s: 0.85 + r() * 0.35, v: (r() * 3) | 0 }, { x: x + 40, y: 1308 + r() * 10, s: 0.8 + r() * 0.3, v: (r() * 3) | 0 });
  for (let i = 0; i < 275; i++) { const x = FIELD_W + r() * 2590, y = r() * FARM_H; if (y > ROAD_Y - 90 && y < ROAD_Y + 70) continue; tufts.push({ x, y, k: r() < 0.3 ? 1 : 0, c: ['#fff', '#ffe27a', '#ffb3c8'][(r() * 3) | 0] }); }
  for (let x = FIELD_W + 20; x < 5556; x += 88 + r() * 40) trees.push({ x, y: 48 + r() * 16, s: 0.85 + r() * 0.35, v: (r() * 3) | 0 }, { x: x + 40, y: 1308 + r() * 10, s: 0.8 + r() * 0.3, v: (r() * 3) | 0 });
  for (const [x, y] of [[890, 1012], [1080, 1050], [1222, 1050], [1508, 1050], [1652, 1050]]) bushes.push({ x, y });
  return { tufts, trees, bushes };
})();
const ground = { px: 0, tiles: new Map(), other: { px: 0, tiles: new Map() } };
/** The ground is painted again, because something flat has changed. */
export function repaint() { ground.tiles.clear(); ground.other.tiles.clear(); }
const isPen = (b) => b.kind === 'cow' || b.kind === 'coop';
/* -------------------------------------------------------------------- farm */

export class Farm extends Builds {
  constructor(world, save) {
    super();
    this.world = world;
    this.def = STATES[world.level.state];
    this.k = this.def.k || 1;
    this.ox = 0;
    this.unlocked = new Set();
    this.placed = {};                // which building stands on which plot
    this.base = {};                  // what a building cost, for selling it again
    this.stats = { served: 0 };
    this.setupMarket();
    this.setupBuilds();
    Object.assign(this, { plots: {}, shelves: {}, machines: [], perks: [], workers: [], customers: [], queue: [], pads: [], lots: [], signs: {} });
    this.shorts = new Set(); this.board = {};
    this.works = [];
    this.lookT = 0;

    this.register = new Register(1010, 740);
    this.cash = new CashPile(890, 748);
    this.compost = new Compost(806, 655);
    this.props = PROPS[this.def.id].map(([kind, x, y, fill]) => ({ kind, x, y, fill }));
    this.bay = !!this.def.crops.fish;    // the sea in the west, instead of the pond
    this.water = this.bay ? deepSea(false) : [];
    this.parked = this.bay ? PARKED_BAY : PARKED;
    layPlaces(this.def.id);
    this.solids = [
      this.register.solid, this.compost.solid,
      ...this.props.map(({ kind, x, y }) => { const [w, h] = PROP_SIZE[kind]; return { x: x - w / 2, y: y - h, w, h }; }),
      ...(this.bay ? [{ x: 0, y: 0, w: HOTEL.x + 204, h: HOTEL.y + 6 }] : [{ x: BARN.x - 92, y: BARN.y - 74, w: 184, h: 74 }]), { x: this.parked.x - 62, y: this.parked.y - 34, w: 124, h: 34 },
      ...(this.bay ? this.water
        : [{ x: POND.x - POND.rx + 14, y: POND.y - POND.ry + 6, w: POND.rx * 2 - 28, h: POND.ry * 2 - 12 }]),
    ];
    this.rod = this.bay ? new Rod() : null;
    this.tractor = new Tractor();
    this.toys = new Toys(this);
    this.meadow = new Meadow(this);
    this.helpers = new Helpers(this);
    this.spots = new Spots(this);
    this.rest = this.def.terrace ? new Restaurant(this) : null;

    const first = this.def.order[0];
    this.addPlot(first, SLOTS[this.def.crops[first].slot], true, 1);
    this.addShelf(first, true);
    for (const id of this.def.start || []) this.build(id, true);
    if (save) this.restore(save);
    this.regrow(true);
    this.refreshPads(true);
    this.spawnT = 1.2;
  }

  /** How many of Rose's shops are open. */
  get shops() { return (this.def.main || []).filter((id) => this.unlocked.has(id)).length; }
  /** Rose's back field, and how far the land goes. */
  get fieldOpen() { return this.unlocked.has('field') || (!!this.world.photoAll && !!this.world.things.length); }
  get right() { return this.meadow?.beach ? this.def.beach.right : this.rest?.land ? LAND.right : this.fieldOpen ? FIELD_W : FARM_W; }
  /** All the land there can be, for choosing a place. */
  get whole() { const b = this.def.beach; return b ? { w: b.right, h: FARM_H } : { w: this.right, h: MEADOW.bottom }; }

  /* ------------------------------------------------------ shared with World */

  get time() { return this.world.time; }
  get player() { return this.world.player; }
  /** What people wear when the whole team wears the same. */
  teamLook(look) { return teamHat(this.world, look); }
  /** What the catalog and the gifts to the town add to 'crowd', 'patience' or 'tip'. */
  charm(kind) { return this.toys.charm(kind) + (kind === 'crowd' ? TOWN.crowd * this.meadow.gifts.length : 0); }
  /** The colors that the player picked for roofs. */
  tintRoofs() { const c = ROOFS[this.world.toys.roofs]; for (const m of this.machines) if (m.kind === 'house') { m.look0 ||= m.look; m.look = c ? [m.look0[0], c[0], c[1]] : m.look0; m.tint = c ? c[0] : ''; } }
  get input() { return this.world.input; }
  get up() { return this.world.up; }
  get money() { return this.world.money; }
  set money(v) { this.world.money = v; }
  get playerSpeed() { return this.world.playerSpeed; }
  get harvestRate() { return this.world.harvestRate; }
  get events() { return this.world.events; }
  get doorIn() { return DOOR_IN; }
  /** Whoever is standing at the register right now. */
  get cashier() { return this.workers.find((w) => w.atTill && w.ready); }
  send(...a) { return this.world.send(...a); }
  sfx(name, ...a) { audio[name](...a); }
  float(...a) { this.world.float(...a); }
  puff(...a) { this.world.puff(...a); }
  steam(...a) { this.world.steam(...a); }

  /* ---------------------------------------------------------------- building */

  addPlot(type, s, instant, g = 0.75) {
    this.plots[type] = new CropPlot(type, s.x, s.y, s.w || 236, s.h || 176, this.def.crops[type].grow, g, 0, instant);
  }
  addShelf(type, instant) {
    const s = new Shelf(type, SHELF_X[this.def.order.indexOf(type)], SHELF_Y, instant);
    this.shelves[type] = s;
    this.solids.push(s.solid);
  }

  /** Puts up a building, on its fixed place or on an empty plot. */
  build(id, instant, lotId) {
    if (this.unlocked.has(id)) return;
    this.unlocked.add(id);
    const { def } = this, m = def.machines[id], c = def.crops[id], lot = def.lots?.find((l) => l.id === lotId);
    if (lot) { this.placed[id] = lotId; this.lots = this.lots.filter((l) => l.id !== lotId); }
    if (m) {
      const s = lot ? { x: lot.at[0], y: lot.at[1] + (m.kind === 'house' ? 40 : 0) } : SLOTS[m.slot];
      const made = new { house: House, cow: Pen, coop: Pen, dock: Dock, ice: IceHouse, store: Storehouse, kitchen: Station, drinks: Station, platter: Station }[m.kind](id, m, s.x, s.y, instant, def.raw);
      Object.assign(made, { name: m.name, kind: m.kind });
      this.machines.push(made);
      this.solids.push(made.solid);
      if (def.prices[m.makes]) this.addShelf(m.makes, instant);
    } else if (c) {
      if (c.kind === 'traps') { this.solids = this.solids.filter((q) => !this.water.includes(q)); this.water = deepSea(true); this.solids.push(...this.water); }
      this.addPlot(id, lot ? { x: lot.at[0], y: lot.at[1] } : SLOTS[c.slot], instant); this.addShelf(id, instant);
      if (!instant) this.plots[id].crops.forEach((x, i) => { x.pop = -0.5 - i * 0.28; });
    }
    else if (id === 'terrace') { this.build('rgrill', instant); this.rest.openUp(instant); repaint(); }
    else if (id === 'manager') this.boss = new Manager();
    else if (/^table\d/.test(id)) { this.rest.addTable(+id.slice(5), instant); if (!instant && !this.ups[id]?.length) this.ups[id] = ['seats'];      // a new table comes with four seats
      repaint(); }
    else if (id === 'field' || id === 'meadow' || id === 'square') repaint();
    else {
      const [x, y] = lot ? [lot.at[0], lot.at[1] + (id === 'ponies' ? 10 : 45)] : PERK_AT[id], p = new Perk(id, PERKS[id] || NOTES[id], x, y, instant);
      this.perks.push(p);
      if (p.solid) this.solids.push(p.solid);
    }
  }
  get ice() { return this.machines.find((m) => m.kind === 'ice') || null; }
  get store() { return this.machines.find((m) => m.kind === 'store') || null; }
  /** Somebody runs the market, so that the player can be at the restaurant. */
  get managed() { return this.unlocked.has('manager'); }
  /** The board of the storehouse, all markets together: { goods: [[type, n]], n, of, fed }. A tick stays. */
  get trial() {
    const goods = (this.def.raw || []).map((t) => [t, Math.min(STORE.each, this.board[t] || 0)]), n = goods.reduce((a, [, k]) => a + k, 0), of = goods.length * STORE.each;
    return { goods, n, of, fed: n >= of };
  }
  /** One piece came into the storehouse. */
  counted(type) {
    if (this.ready) return;
    this.board[type] = (this.board[type] || 0) + 1;
    if (this.board[type] === STORE.each) { this.float('✓', 2720, 560, '#2f9e55', 34); this.sfx('ding'); }
    if (!this.trial.fed) return;
    this.ready = true; this.readyDay = this.world.day;
    this.refreshPads(false); this.world.events.push({ type: 'ready' });
  }
  /** What is in the storehouse is on the board, whoever brought it. */
  recount() { if (this.store && !this.ready) for (const b of this.store.bins) while (!this.ready && (this.board[b.needs] || 0) < Math.min(b.count, STORE.each)) this.counted(b.needs); }
  /** What the evening report says about the board. What is in the storehouse stays there. */
  storeNight() { return !this.store || (this.ready && this.readyDay !== this.world.day) ? null : { goods: this.trial.goods, ok: !!this.ready }; }
  /** Why a site cannot be paid for yet, in a few words, or ''. */
  padLock(p) {
    if (p.def.groups && !p.paid && this.rest?.open) { const n = Math.floor(this.rest.cheers); if (n < STORE.groups) return `${n} of ${STORE.groups} happy groups`; }
    if (this.site && p.remaining > 0 && isBig(p.def)) return 'The builders are busy';
    if (p.remaining <= 0 && !this.padFree(p)) return 'Paid! Waits for the manager';
    return '';
  }
  /** Whether everything is there that a paid site waits for. */
  padFree(p) { return !p.def.holds || this.unlocked.has(p.def.holds); }
  /** The manager gives work to people without a job at the start of a market. Two stay free to help wherever they can. She never spends money. */
  manage() {
    if (!this.managed) return;
    const rank = (j) => (j.k === 'till' ? 0 : j.id === 'dock' ? 1 : j.k === 'field' ? 2 : 3), open = this.jobs().filter((j) => !['stock', 'waiter', 'cook', 'tractor'].includes(j.k) && !this.team.some((h) => this.jobKey(h.job) === this.jobKey(j))).sort((a, b) => rank(a) - rank(b));
    for (const j of open) {
      const free = this.team.filter((h) => !h.job && !h.dayOff);
      if (free.length <= 2) return;
      this.assign(free.sort((a, b) => b.fit(this, j) - a.fit(this, j))[0], this.jobKey(j));
    }
  }
  /** During the market she sends somebody to every order car. */
  lead(dt) {
    if (!this.managed) return;
    this.boss.update(dt, this);
    if ((this.leadT = (this.leadT || 0) - dt) > 0) return;
    this.leadT = 3;
    for (const c of this.world.cars.list) if (c.open && !this.workers.some((h) => h.sentTo === c)) this.world.cars.call(c);
  }
  /** A catch comes ashore: first what the kitchens need, then the shelf and the ice house. What is left waits behind the shelf. */
  stow(type, x, y, delay = 0) {
    const s = this.shelves[type], b = this.ice?.bin(type), full = (q) => q.count + q.incoming, port = this.machines.filter((m) => !m.station).flatMap((m) => m.ports).filter((p) => p.needs === type && p.space > 0).sort((p, q) => full(p) - full(q))[0];
    const to = port && full(port) < 6 ? port : s && full(s) < s.cap / 2 ? s : b && b.space > 0 ? b : s && s.space > 0 ? s : port;
    if (!to) { if (s) s.back++; return; }
    to.incoming++;
    this.send(type, x, y, to === s ? { x: s.x, y: s.y - 20 } : { x: to.inX, y: to.inY - 14 }, () => { to.incoming--; to.count++; to.bump = 1; }, { delay, dur: 0.8, h: 130 });
  }
  /** Where a building stands, for the camera and the celebration. */
  spot(id) { const b = this.building(id) || this.perks.find((p) => p.id === id), t = b ? null : this.world.thing(id); if (t) return { x: t.at[0], y: t.at[1] }; const d = this.def.pads?.find((q) => q.id === id); return b ? { x: b.x, y: b.y } : d ? { x: d.at[0], y: d.at[1] } : null; }
  exists(to) { return to.car ? to.car.open : to instanceof Shelf ? this.shelves[to.type] === to : !to.m || this.machines.includes(to.m); }

  refreshPads(instant) {
    const n = this.world.level.n, { def } = this;
    for (const d of def.pads || []) {
      if (d.level > n || this.site?.id === d.id || (d.ready && !this.ready) || this.unlocked.has(d.id) || this.pads.some((p) => p.id === d.id)) continue;
      const paid = this.savedPaid?.[d.id] || 0;
      // Only the next few sites show, so that nobody has to choose between ten things. What has money in it always shows.
      if (!paid && !d.free && this.pads.filter((p) => !p.def.free).length >= (def.sites || 99)) continue;
      const recipe = def.machines[d.id]?.needs;
      if (d.needs.every((x) => this.unlocked.has(x)) && this.shops >= (d.shops || 0)) this.pads.push(new Pad({ ...d, cost: this.padOld?.[d.id] && d.was || d.cost, x: d.at[0], y: d.at[1], recipe: recipe?.length > 1 ? recipe : null }, paid, instant));
    }
    for (const l of def.lots || []) {
      if (l.level > n || Object.values(this.placed).includes(l.id) || this.lots.some((x) => x.id === l.id) || this.pads.some((p) => p.def.lot === l.id)) continue;
      const first = def.first?.[l.id];
      // The very first building of a state is fixed. Later the plot is free for anything.
      if (first && this.world.level.n === 1 && !this.unlocked.has(first)) this.pads.push(new Pad({ id: first, lot: l.id, label: def.machines[first].name, cost: def.machines[first].cost, icon: def.machines[first].makes, x: l.at[0], y: l.at[1] }, 0, instant));
      else this.lots.push(new Lot(l, l.at[0], l.at[1], instant));
    }
  }
  /** Everything that may be built on an empty plot: { id, name, icon, cost, info, down, wait }. */
  choices(lotId) {
    const { def } = this, lot = def.lots.find((l) => l.id === lotId), out = [];
    for (const id in def.machines) { const m = def.machines[id]; if (!this.unlocked.has(id) && (m.kind === 'house' ? lot.kitchen : lot.yard)) out.push({ id, name: m.name, icon: m.makes, cost: m.cost, info: m.info, down: m.needsKey && !this.unlocked.has(m.needsKey) ? 'Build the cattle pen first' : m.down, wait: !!m.needsKey && !this.unlocked.has(m.needsKey) }); }
    for (const id in def.crops) { const c = def.crops[id]; if (c.cost && !this.unlocked.has(id) && !lot.kitchen) out.push({ id, name: id === 'chili' ? 'Chili field' : id, icon: id, cost: c.cost, info: c.info, down: c.down }); }
    for (const id of def.perks) if (!this.unlocked.has(id) && !(id === 'ponies' && lot.kitchen)) out.push({ id, name: PERKS[id].name, icon: PERKS[id].icon, cost: PERKS[id].cost, info: PERKS[id].info, down: PERKS[id].down });
    return out;
  }
  buildOn(lotId, id) {
    const c = this.choices(lotId).find((x) => x.id === id), l = this.lots.find((x) => x.id === lotId);
    if (!c || !l || c.wait || this.money < c.cost) return false;
    this.world.spend(c.cost);
    this.base[id] = c.cost;
    this.build(id, false, lotId);
    this.celebrate(id, c.name);
    return true;
  }
  /** What a building brings when it is sold, or 0 when it cannot be. */
  worth(id) { return this.placed[id] ? Math.round(((this.base[id] || 0) + (this.spentOn[id] || 0)) * SELL_BACK) : 0; }
  sell(id) {
    const cash = this.worth(id), m = this.machines.find((x) => x.id === id), type = m ? m.makes : this.plots[id] ? id : null, b = m || this.perks.find((p) => p.id === id);
    if (!cash) return false;
    for (const w of this.workers) { w.release(); if (w.job && w.job.id === id) w.job = null; if (w.task && (w.task.type === type || w.task.m === m)) w.task = null; }
    this.player.release();
    if (b) this.solids = this.solids.filter((s) => s !== b.solid);
    this.machines = this.machines.filter((x) => x !== m);
    this.perks = this.perks.filter((p) => p.id !== id);
    if (type) {
      this.solids = this.solids.filter((s) => s !== this.shelves[type].solid);
      for (const c of this.customers) if (c.shelf === this.shelves[type]) c.next(this);
      delete this.shelves[type]; delete this.plots[type]; delete this.miss[type]; delete this.signs[type]; delete this.diag[type];
      if (this.world.contract?.type === type) this.world.contract = null;
      delete this.ups[`shelf:${type}`];
    }
    delete this.upPaid[id]; delete this.upPaid[`shelf:${type}`]; delete this.ups[id]; delete this.spentOn[id]; delete this.base[id]; delete this.placed[id];
    this.unlocked.delete(id);
    this.regrow(true);
    this.world.money += cash;
    this.refreshPads(false);
    return true;
  }
  unlockPad(pad) {
    const id = pad.id;
    this.pads.splice(this.pads.indexOf(pad), 1);
    this.base[id] = pad.def.cost;
    if (this.world.tale.letters?.[id]) this.world.mail.push(id);
    if (!this.world.guided && isBig(pad.def)) { this.site = newSite(pad, this.world); this.world.dust(pad.x, pad.y + 6, 12); this.sfx('hammer'); this.events.push({ type: 'begun', id }); return; }
    this.openPad(pad);
  }
  openPad(pad) {
    this.build(pad.id, false, pad.def.lot);
    this.refreshPads(false);
    this.celebrate(pad.id, pad.def.label);
    if (pad.id === 'field') this.openField();
    this.world.cameBack(pad.id);
  }
  /** The ribbon falls: the big building is there, people nearby clap, and somebody gets the first loaf. */
  openSite() {
    const s = this.site;
    if (!s) return;
    this.site = null;
    this.openPad(s.pad);
    for (const c of this.customers) if (dist(c.x, c.y, s.x, s.y) < 800 && c.state !== 'enter') c.clap(s, 3);
    s.first(this, this.typeOf(s.id) || null);
  }
  /** The old fence falls, and the land behind it wakes up. */
  openField() {
    const W = this.world;
    if (!this.meadow.beach) for (let y = 130; y < 1080; y += 95) { W.dust(FARM_W - 40, y, 6); this.send('plank', FARM_W - 40, y, { x: FARM_W + rand(60, 300), y: y + rand(-40, 60) }, () => {}, { dur: rand(0.6, 1.1), h: rand(80, 170), delay: y / 1600 }); }
    for (let i = 0; i < 5; i++) W.confetti(FARM_W + 90 + i * 110, 300 + (i % 2) * 260, 30);
  }
  /** A new building: noise, dust, confetti and cheering. */
  celebrate(id, name) {
    const at = this.spot(id);
    this.sfx('fanfare');
    this.world.shake = 1;
    this.world.dust(at.x, at.y + 6);
    this.world.confetti(at.x, at.y - 30, 46);
    this.world.ring(at.x, at.y);
    for (const w of this.workers) w.happyT = 2;
    this.events.push({ type: 'unlock', label: name, id, at });
  }
  /** An upgrade: a puff of dust and a few seconds of hammering. The farm goes on meanwhile. */
  startWork(key) {
    const b = this.building(key), p = this.player;
    this.world.dust(b.x, b.y + 6, 9);
    this.sfx('hammer');
    // Boards, bricks or seeds fly over one after the other.
    if (!b.crops) for (let i = 0; i < 5; i++) this.send(b.kind === 'house' ? 'brick' : 'plank', p.x, p.y - 40, { x: b.x + rand(-34, 34), y: b.y - rand(0, 40) }, () => this.sfx('pop', i + 2), { dur: 0.45, h: 70, delay: i * 0.13 });
    this.works.push({ key, b, t: 0, hit: 0.3 });
  }
  /** The new building pops up. */
  cheerAt(key) {
    const b = this.building(key), W = this.world;
    b.work = 0;
    dress(b, this.ups[key]);
    b.age = Math.min(b.age, 0.12);
    const s = this.stand(key); if (s) { const o = this.building(s); o.work = 0; dress(o, this.ups[s]); o.age = Math.min(o.age, 0.12); W.dust(o.x, o.y + 6, 8); W.ring(o.x, o.y - 10); }
    W.dust(b.x, b.y + 6, 14);
    W.confetti(b.x, b.y - 50, 30);
    W.ring(b.x, b.y - 10);
    this.sfx('fanfare', true);
    this.regrow();
    for (const c of this.customers) if (dist(c.x, c.y, b.x, b.y) < 700 && c.state !== 'enter') c.clap(b);
    for (const w of this.workers) if (this.jobKey(w.job) === this.jobKey(this.jobFor(key)) || dist(w.x, w.y, b.x, b.y) < 260) w.happyT = 2;
  }
  updateWorks(dt) {
    for (const o of this.works) {
      o.t += dt; o.hit -= dt;
      if (o.hit <= 0 && o.t < BUILD.step - 0.1) { o.hit = 0.45; this.sfx('hammer'); this.puff(o.b.x + rand(-60, 60), o.b.y - rand(0, 40), 4, '#efe0bd'); }
      if (o.t >= BUILD.step && o.b.work && this.building(o.key) === o.b) this.cheerAt(o.key);
    }
    this.works = this.works.filter((o) => o.t < BUILD.step);
  }
  /** The land around grows nicer with the number of upgrades. */
  regrow(quiet) {
    const n = Object.values(this.ups).reduce((a, l) => a + l.length, 0), was = this.grown || 0;
    this.grown = GROWN.filter((x) => n >= x).length;
    this.greens = LOOKS.greens(this.grown);
    if (this.grown === was) return;
    repaint();
    if (!quiet && this.grown > was) { this.events.push({ type: 'grown', n: this.grown }); for (const g of this.greens) this.puff(g.x, g.y - 20, 6, '#fff3b0'); }
  }
  /** Pays for a site in one go. The game itself lets the farmer walk there instead. */
  buyPad(id) {
    const p = this.pads.find((x) => x.id === id);
    if (!p || p.remaining <= 0 || this.money < p.remaining || this.padLock(p)) return false;
    this.world.spend(p.remaining);
    p.paid = p.def.cost;
    if (!this.padFree(p)) return true;
    this.unlockPad(p);
    return true;
  }

  /* ------------------------------------------------------------------- staff */

  /** Every place where somebody can work. */
  jobs() {
    const out = [];
    for (const t in this.plots) out.push({ k: 'field', id: t, icon: t, x: this.plots[t].x, y: this.plots[t].y });
    for (const m of this.machines) if (m.kind !== 'ice' && m.kind !== 'store' && !m.station) out.push({ k: 'machine', id: m.id, icon: m.makes, x: m.kind === 'dock' ? m.x - 90 : m.x, y: m.y - (m.kind === 'house' ? 50 : 0) });
    if (this.rest?.open) out.push({ k: 'waiter', id: '', icon: 'tray', x: 3798, y: 460 }, { k: 'cook', id: '', icon: 'pan', x: 3210, y: 460 });
    if (this.world.chest.own.tractor && Object.keys(this.plots).some((t) => !WET.has(t))) out.push({ k: 'tractor', id: '', icon: 'tractor', x: 505, y: 545 });
    out.push({ k: 'stock', id: '', icon: 'basket', x: 1300, y: 440 }, { k: 'till', id: '', icon: 'cash', x: 1010, y: 720 });
    return out;
  }
  jobKey(j) { return j ? `${j.k}:${j.id || ''}` : 'auto'; }
  jobFor(key) { return key === 'till' ? { k: 'till', id: '' } : key === 'tractor' || key === 'angler' || key === 'waiter' || key === 'cook' ? { k: key, id: '' } : key.startsWith('shelf:') ? { k: 'stock', id: '' } : key === 'pass' || /^table\d/.test(key) ? { k: 'waiter', id: '' } : this.plots[key] ? { k: 'field', id: key } : this.building(key)?.station || key === 'store' ? { k: 'cook', id: '' } : { k: 'machine', id: key }; }
  findJob(key) { return this.jobs().find((j) => this.jobKey(j) === key); }
  jobIcon(w) { return this.jobs().find((j) => this.jobKey(j) === this.jobKey(w.job))?.icon || 'auto'; }
  /** Gives a worker a job. An empty job means that they decide. */
  assign(w, key) {
    if (!this.fits(w, key)) return false;
    const j = key === 'auto' ? null : this.findJob(key), job = j && { k: j.k, id: j.id };
    if (!j && key !== 'auto') return false;
    // There is room for one person at the register, one on the tractor, one angler, and for one captain.
    if (job?.k === 'till' || job?.k === 'tractor' || job?.k === 'angler' || job?.id === 'dock') for (const x of this.workers) if (x !== w && this.jobKey(x.job) === key) x.job = null;
    w.job = job; w.crew = /^(waiter|cook)$/.test(job?.k); if (w.crew) w.cars = false;
    if (!w.load) w.task = null;
    w.release(); w.idleT = 0; w.think = 0;
    this.world.mark('assigned');
    return true;
  }
  /** The people of the restaurant and of the market never change sides. */
  fits(w, key) { const to = /^(waiter|cook):/.test(key); return to === !!w.crew; }
  /** Everybody who works for the market, without the people of the restaurant. */
  get team() { return this.workers.filter((h) => !h.crew); }
  join(d) { const w = new Worker(d, 560 + this.workers.length * 40, 812); this.workers.push(w); return w; }
  remove(w) { w.drop(this); this.workers = this.workers.filter((x) => x !== w); }
  /** Goods somebody had to put down go back to their shelf when there is room. */
  putBack(type) { const s = this.shelves[type]; if (this.rest?.putBack(type)) return; if (s) { if (s.space > 0) s.count++; else s.back++; } }

  /* ----------------------------------------------------------------- update */

  /** Outside the market everything that has to do with work and trade stands still. The farm only looks alive. */
  idle(dt) {
    for (const k in this.plots) { const p = this.plots[k]; p.age += dt; for (const c of p.crops) c.pop = Math.min(1, c.pop + dt / 0.6); }
    for (const m of this.machines) m.idle(dt, this);
    for (const k in this.shelves) { const s = this.shelves[k]; s.age += dt; s.bump = Math.max(0, s.bump - dt * 6); }
    for (const h of this.workers) h.idle(dt, this);
    for (const c of [...this.customers]) c.update(dt, this);
    this.customers = this.customers.filter((c) => !c.gone);
    this.tractor.idle(dt, this); this.rest?.idle(dt); this.boss?.update(dt, this);
    this.register.bump = Math.max(0, this.register.bump - dt * 4); this.compost.bump = 0;
    for (const l of this.lots) l.age += dt;
  }
  update(dt) {
    for (const p of this.perks) p.update(dt, this);
    this.toys.update(dt); this.meadow.update(dt);
    this.updateWorks(dt); this.spots.update(dt); this.site?.update(dt, this);
    for (const pad of [...this.pads]) pad.update(dt, this, pour, STILL);
    if (this.meadow.open !== this.wide || this.right !== this.long) {
      this.wide = this.meadow.open; this.long = this.right; repaint();
      if (this.rest) { this.solids = this.solids.filter((s) => s !== this.rest.water); if (this.rest.land) this.solids.push(this.rest.water); }
    }
    if (this.world.trading) this.trade(dt); else this.idle(dt);
  }
  /** Everything that only runs while the market is open. */
  trade(dt) {
    this.lookT -= dt;
    if (this.lookT <= 0) { this.lookT += 0.5; this.look(); this.recount(); this.diagnose(0.5); }
    for (const k in this.plots) this.plots[k].update(dt, this);
    for (const m of this.machines) m.update(dt, this);
    for (const k in this.shelves) this.shelves[k].update(dt, this);
    for (const h of this.workers) h.update(dt, this);
    this.updateCustomers(dt);
    this.register.update(dt, this);
    this.cash.update(dt, this);
    this.compost.update(dt, this);
    this.rod?.update(dt, this);
    this.tractor.update(dt, this);
    this.helpers.update(dt); this.rest?.update(dt); this.lead(dt);
    for (const k in this.signs) this.signs[k].age += dt;
    this.afterRush(dt);
    for (const l of [...this.lots]) l.update(dt, this);
  }
  /** A long line that is gone again calls for a high five. */
  afterRush(dt) {
    this.fiveT = (this.fiveT || 0) - dt;
    if (this.queue.length >= 6) this.rush = true;
    if (!this.rush || this.queue.length > 1) return;
    this.rush = false;
    if (this.fiveT > 0) return;
    const free = this.workers.filter((x) => !x.load && !x.atTill && !x.away && !x.driving && !x.dayOff && !x.crew && !['angler', 'till', 'waiter'].includes(x.job?.k));
    let best = null, near = 420;
    for (const a of free) for (const b of free) if (a !== b && dist(a.x, a.y, b.x, b.y) < near) { near = dist(a.x, a.y, b.x, b.y); best = [a, b]; }
    if (!best) return;
    this.fiveT = 40;
    const [a, b] = best[0].x < best[1].x ? best : [best[1], best[0]], at = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 6, t: 3.5 };
    a.five = { ...at, side: -1, with: b }; b.five = { ...at, side: 1, with: a };
  }
  /** Notices which goods shoppers are waiting for, and puts up warning signs. */
  look() {
    this.shorts.clear();
    for (const t in this.shelves) { const s = this.shelves[t]; if (s.count + s.incoming < Math.max(2, this.demand(t))) this.shorts.add(t); }
    const old = this.signs;
    this.signs = {};
    for (const p of problems(Object.assign(this, { signs: old })).slice(0, 2)) this.signs[p.type] = old[p.type] || { ...this.signAt(p.key), type: p.type, key: p.key, icon: p.type === 'till' ? 'clock' : p.type, age: 0 };
  }
  signAt(key) {
    if (key === 'till') return { x: this.register.x + 70, y: this.register.y - 118 };
    const p = this.plots[key];
    if (p) return { x: p.x + p.w / 2 - 14, y: p.y - p.h / 2 - 22 };
    const m = this.building(key);
    return { x: m.x + (m.kind === 'house' ? 74 : m.kind === 'dock' ? 22 : 96), y: m.y - (m.kind === 'house' ? 138 : 118) };
  }
  short(type) { return this.shorts.has(type); }

  updateCustomers(dt) {
    const W = this.world;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = rand(0.75, 1.25) / this.arrival();
      if (W.guided) this.spawnT = this.customers.length < 3 ? 1.6 : 1;
      const late = W.t > W.dayLen - W.lastCall, room = W.guided ? this.customers.reduce((n, c) => n + !(this.shelves[W.tale.good] && c.wants[0].type !== W.tale.good), 0) < 4 : this.inShop < this.inside && !this.crowded;
      if (!late && room) {
        const wants = this.makeOrder();
        if (wants) this.customers.push(new Customer(this, DOOR_IN + rand(-24, 24), W.guided && this.stats.served < 3 ? 1040 : this.meadow.open ? MEADOW.bottom - 20 : 1372, wants));
      } else if (!W.guided && !late) this.today.full++;   // no room for one more
    }
    for (const c of [...this.customers]) c.update(dt, this);
    this.customers = this.customers.filter((c) => !c.gone);
  }
  /** The first shoppers already wait at the gate when the sign turns. */
  early() {
    this.spawnT = 1;
    for (let i = 0; i < 3; i++) { const wants = this.makeOrder(); if (wants) { const c = new Customer(this, DOOR_IN + (i % 2 ? 24 : -24), 780 + i * 60, wants); c.path = [{ x: c.lane, y: 560 }]; this.customers.push(c); } }
  }
  /** Closing time: everybody in line pays, the others put their things back, and all of them walk home. */
  close(quick) {
    this.rest?.close(quick);
    for (const c of [...this.queue.splice(0), ...this.customers.filter((x) => x.state === 'stroll')]) this.checkout(c), c.exit(this);
    for (const c of this.customers) if (c.kid && !c.off) c.gone = true; else if (c.state !== 'leave') { for (const t of c.stack.splice(0)) this.putBack(t); c.exit(this); }
    if (quick) this.customers = [];
    this.tractor.park(this, quick); this.helpers.close();
    this.register.prog = 0; this.cash.sum = 0; this.cash.n = 0;
    this.signs = {};
    for (const w of this.workers) { w.away = false; w.drop(this); w.idleT = 0; w.atTill = false; if (quick) { w.x = w.homeX(this); w.y = w.homeY(this); } }
  }

  /* ---------------------------------------------------------- shared queries */

  pathOut(x) {
    const j = DOOR_OUT + rand(-22, 22);
    return [{ x: j, y: Math.min(990, 850 + Math.abs(x - j) * 0.2) }, { x: j, y: this.meadow.open ? MEADOW.bottom - 16 : 1376 }];
  }
  /** The queue snakes back and forth in rows of eight. */
  queueSpot(i) {
    const row = Math.floor(i / 8), c = i % 8;
    return { x: this.register.x + 98 + (row % 2 ? 7 - c : c) * 54, y: this.register.y + 2 + row * 52 };
  }
  /** Ways between the fields in the west, the lane behind the shelves, and the market floor with the land in the east. */
  waypoints(x0, y0, x1, y1) {
    const list = this.ways(x0, y0, x1, y1);
    // The crab traps have one way in: over the boards.
    if (this.bay) { const raft = (x, y) => x < 440 && y > 850, a = raft(x0, y0); if (a !== raft(x1, y1)) list[a ? 'unshift' : 'push']({ x: 462, y: 962 }); }
    return list;
  }
  ways(x0, y0, x1, y1) {
    // The terrace has one way in from the garden.
    if (this.rest?.land) {
      const a = x0 > LAND.from, b = x1 > LAND.from, G = STEP;
      if (a && b) return this.rest.way(x0, y0, x1, y1);
      if (a) return [...this.rest.way(x0, y0, INTO.x, INTO.y), G, ...this.ways(G.x, G.y, x1, y1)];
      if (b) return [...this.ways(x0, y0, G.x, G.y), G, ...this.rest.way(INTO.x, INTO.y, x1, y1)];
    }
    const zone = (x, y) => (x < NORTH.x ? 0 : y < 400 ? 1 : 2), a = zone(x0, y0), b = zone(x1, y1);
    if (a === b) return [];
    const N = { x: NORTH.x, y: NORTH.y }, S = { x: SOUTH.x, y: SOUTH.y };
    if (a + b === 1) return [N];
    if (a + b === 2) return [S];
    // Around the shelves on the shorter side.
    if (this.fieldOpen && NORTH2.x * 2 - x0 - x1 < x0 + x1 - NORTH.x * 2) { const n = { ...NORTH2 }, s2 = { ...SOUTH2 }; return a === 1 ? [n, s2] : [s2, n]; }
    return a === 1 ? [N, S] : [S, N];
  }
  /** Everything that takes a delivery, apart from shelves. */
  targets() { const l = this.machines.flatMap((m) => m.ports); if (this.ice) l.push(...this.ice.bins); if (this.store) l.push(...this.store.bins); if (this.rest) l.push(...this.rest.bins); if (this.world.contract && this.world.yard) l.push(this.world.yard); l.push(...this.world.cars.wants); return l; }
  /** While somebody learns a kitchen with two ingredients: hands never fill with what has no place,
      and the compost leaves what is still needed. */
  get fussy() { return this.world.guided && this.machines.some((m) => m.ports.length > 1); }
  /** How many more of `type` fit on its shelf and into the kitchens. */
  room(type) { return (this.shelves[type]?.space || 0) + this.targets().reduce((n, t) => n + (t.needs === type ? t.space : 0), 0); }
  /** One button empties the player's hands. What falls down is gone, like in the compost. */
  dropAll() {
    const p = this.player, n = p.stack.length;
    if (!n || !this.world.trading || this.world.guided) return 0;
    for (let i = 0; i < n; i++) { const q = p.take(), x = p.x + rand(-40, 40), y = p.y + rand(6, 26); this.send(q.type, q.x, q.y, { x, y }, () => this.puff(x, y, 3, '#a5dd7c'), { delay: i * 0.03, dur: 0.4, h: 30 }); }
    p.release(); p.dropped = { x: p.x, y: p.y }; this.sfx('pop', 0, 0.8);
    return n;
  }
  /** Units of `type` that shoppers still want to pick up. */
  demand(type) {
    let n = 0;
    for (const c of this.customers) if (c.shopping) for (const o of c.wants) if (o.type === type) n += o.n - o.got;
    return n;
  }
  /** Units of `type` that can be collected right now. */
  supply(type) { return this.plots[type]?.ripeCount ?? this.machines.find((k) => k.makes === type)?.output ?? 0; }

  /* ------------------------------------------------------------ persistence */

  serialize() {
    const paid = {}, shelves = {}, crops = {}, machines = {};
    for (const p of this.pads) if (p.paid) paid[p.id] = p.paid;
    // What somebody carries right now waits behind its shelf after a reload.
    const held = {}; for (const p of [this.world.player, ...this.workers, ...this.customers]) if (p.state !== 'leave') for (const t of [...p.stack, ...p.air]) held[t] = (held[t] || 0) + 1;
    for (const k in this.shelves) shelves[k] = [this.shelves[k].count, this.shelves[k].back + this.shelves[k].incoming + (held[k] || 0) + (this.shelves[k].coming || 0) + (this.tractor.cargo[k] || 0) + this.helpers.cargo(k) + this.world.coming(k) + (this.rest ? this.rest.cart.load.filter((t) => t === k).length : 0)];
    for (const k in this.plots) crops[k] = this.plots[k].crops.map((c) => Math.round(c.g * 100) / 100);
    for (const m of this.machines) machines[m.id] = [m.output + (this.rest?.station(m.makes) ? held[m.makes] || 0 : 0), ...m.ports.map((p) => p.count + p.incoming)];
    return {
      unlocked: [...this.unlocked, ...(this.site ? [this.site.id] : [])], placed: { ...this.placed }, base: { ...this.base }, spentOn: { ...this.spentOn }, served: this.stats.served, paid, shelves, crops, machines,
      boat: this.machines.find((m) => m.kind === 'dock')?.pack() || null, ice: this.ice?.pack() || null, rest: this.rest?.pack() || undefined, haul: this.helpers.pack(), store: this.store?.pack() || undefined, ready: this.ready || undefined, readyDay: this.readyDay, board: { ...this.board },
      floor: this.cash.value,            // cash on the floor or in the air is kept as well
      ups: JSON.parse(JSON.stringify(this.ups)), upPaid: { ...this.upPaid }, upPick: { ...this.upPick }, upOld: { ...this.upOld }, padOld: { ...this.padOld }, level: { ...this.level }, miss: { ...this.miss },
      workers: this.workers.map((w) => w.pack()), today: this.today, yesterday: this.yesterday,
    };
  }
  restore(s) {
    const { def } = this;
    this.stats.served = num(s.served);
    const lots = (def.lots || []).map((l) => l.id), used = new Set(), price = (id) => num(s.base?.[id], 5000);
    for (const id of arr(s.unlocked)) {
      if (typeof id !== 'string' || this.unlocked.has(id)) continue;
      if (def.pads?.some((d) => d.id === id)) { this.build(id, true); this.base[id] = price(id); continue; }
      const lot = s.placed?.[id];
      if (!lots.includes(lot) || used.has(lot) || !(def.machines[id] || def.crops[id]?.cost || def.perks?.includes(id))) continue;
      used.add(lot); this.build(id, true, lot); this.base[id] = price(id);
    }
    for (const key of [...this.keys(), ...Object.keys(this.shelves).map((t) => `shelf:${t}`)]) {
      const list = arr(s.ups?.[key]).slice(0, 3), ok = this.options(key);
      if (list.length && list.every((id, i) => ok[i].some((x) => x.id === id))) { this.ups[key] = list; this.applyUps(key); this.spentOn[key] = num(s.spentOn?.[key], 5000); }
    }
    for (const key of this.keys()) { this.growStand(key); if (s.upOld?.[key]) this.upOld[key] = 1; const n = num(s.upPaid?.[key], 5000); if (n && this.offers(key).length) this.upPaid[key] = n; if (this.offers(key).some((x) => x.id === s.upPick?.[key])) this.upPick[key] = s.upPick[key]; }
    this.savedPaid = {}; this.padOld = { ...s.padOld }; this.ready = !!s.ready; this.readyDay = num(s.readyDay); this.board = {}; for (const t of def.raw || []) this.board[t] = num(s.board?.[t], 9999);
    for (const d of def.pads || []) this.savedPaid[d.id] = num(s.paid?.[d.id], d.holds ? d.cost : (s.padOld?.[d.id] && d.was || d.cost) - 1);
    for (const k in this.shelves) { const [n, b] = arr(s.shelves?.[k]); this.shelves[k].count = num(n, this.shelves[k].cap); this.shelves[k].back = num(b, 600); if (s.level?.[k] !== undefined) this.level[k] = num(s.level[k], PRICES.length - 1); this.miss[k] = num(s.miss?.[k], 99); }
    for (const k in this.plots) this.plots[k].crops.forEach((c, i) => { const g = arr(s.crops?.[k])[i]; if (Number.isFinite(g)) c.g = clamp(g, 0, 1); });
    for (const m of this.machines) { const [o, ...p] = arr(s.machines?.[m.id]); m.output = num(o, m.outCap && m.outCap + 12); m.ports.forEach((q, i) => { q.count = num(p[i], m.inCap); }); }
    for (const d of arr(s.workers).map(readWorker).filter(Boolean).slice(0, TEAM.saved)) { const w = this.join(d); if (w.job && !this.findJob(this.jobKey(w.job))) w.job = null; }
    this.machines.find((m) => m.kind === 'dock')?.unpack(s.boat, this);
    this.helpers.unpack(s.haul); this.ice?.unpack(s.ice); this.store?.unpack(s.store);
    this.rest?.unpack(s.rest, this.world.savedPhase === 'day');
    for (const h of this.workers) { const q = h.place(this); h.x = q.x; h.y = q.y; }      // everybody is where they work
    this.today = readDay(s.today) || this.today;
    this.yesterday = readDay(s.yesterday);
    const floor = num(s.floor);
    if (floor) this.cash.restore(floor, this.k);
  }

  /* ---------------------------------------------------------------- drawing */

  draw(ctx, view) {
    const { time } = this, th = THEMES[this.def.theme], party = this.world.eventOn;
    fenceColors(FENCES[this.world.toys.fences]); this.tintRoofs();
    const vis = (x, y, m) => x > view.x - m && x < view.x + view.w + m && y > view.y - m && y < view.y + view.h + m;

    if (this.bay) { drawWater(ctx, this); if (this.rest?.land) this.rest.drawSea(ctx, time, view); } else this.drawPond(ctx);
    for (const k in this.plots) this.plots[k].drawSoil(ctx);
    for (const m of this.machines) m.drawFloor(ctx, this);
    this.register.drawFloor(ctx, this);
    this.cash.drawFloor(ctx);
    this.world.yard?.drawFloor(ctx);
    for (const c of this.world.cars.list) c.drawFloor(ctx);
    if (!this.world.photoAll) { for (const l of this.lots) l.draw(ctx, this); this.spots.draw(ctx); }
    this.rod?.draw(ctx, this);

    // Painter's algorithm: anything standing up is sorted by the y of its feet.
    const list = [];
    const add = (y, fn) => list.push({ y, fn });
    for (const t of decor.trees) if (t.x < this.right && vis(t.x, t.y, 120) && !(this.bay && (t.x < 60 && t.y > 280 && t.y < 1100 || (t.x < 560 || t.x > LAND.from - 40 && this.rest?.land) && t.y < 120))) add(t.y, () => drawTree(ctx, t.x, t.y, t.s, t.v + th.leaf, time));
    for (const b of decor.bushes) if (vis(b.x, b.y, 60)) add(b.y, () => sprite(ctx, 'planter', b.x, b.y, -22, -52, 44, 62, (c) => drawPlanter(c, 0, 0)));
    for (const o of this.props) if (vis(o.x, o.y, 110)) add(o.y, () => sprite(ctx, `prop|${o.kind}|${o.fill}`, o.x, o.y, -56, -96, 116, 108, (c) => PROP_ART[o.kind](c, o.fill)));
    if (this.bay) add(HOTEL.y, () => { const W = this.world, eve = W.phase === 'evening' ? 1 : 0; drawHotel(ctx, HOTEL.x, HOTEL.y, (id) => W.lit(id), time, eve); });
    else add(BARN.y, () => sprite(ctx, `barn|${this.def.id}`, BARN.x, BARN.y, -112, -150, 234, 172, (c) => drawBarn(c, 0, 0, this.def.order[0], ...th.barn)));
    add(this.parked.y, () => drawTruck(ctx, this.parked.x, this.parked.y, 1, 0, 1, truckTint(this.world)));
    this.toys.collect(add, ctx, vis); this.meadow.collect(add, ctx, vis); this.rest?.collect(add, ctx, vis); this.site?.collect(add, ctx, time); collectStory(add, ctx, this.world); this.helpers.collect(add, ctx);
    if (!this.world.photoAll) for (const pad of this.pads) add(pad.y - 41, () => pad.draw(ctx, this));
    add(FENCE_Y, () => this.drawFrontFence(ctx, th));
    if (party) add(SHOW.y, () => ATTRACTION[this.def.id](ctx, SHOW.x, SHOW.y, time));
    this.greens.forEach((g) => { if (vis(g.x, g.y, 90)) add(g.y, () => sprite(ctx, `green|${g.k}|${g.v}|${g.gold}`, g.x, g.y, -24, -82, 48, 90, (c) => LOOKS.green(c, g))); });
    for (const o of this.works) { const f = o.b.w && o.b.h; add(o.b.y + (f ? o.b.h / 2 : isPen(o.b) ? 88 : 28), () => drawWorks(ctx, o.b.x, o.b.y + (f ? o.b.h / 2 : isPen(o.b) ? 80 : 4), f ? o.b.w : isPen(o.b) ? 230 : 150, o.t)); }
    for (const k in this.plots) this.plots[k].collect(add, ctx, this);
    for (const m of this.machines) m.collect(add, ctx, this);
    for (const p of this.perks) p.collect(add, ctx, this);
    for (const k in this.shelves) { const s = this.shelves[k]; add(s.y + 25, () => s.draw(ctx, this)); }
    add(this.register.y + 27, () => this.register.draw(ctx, this));
    this.world.yard?.collect(add, ctx);
    this.cash.collect(add, ctx);
    this.tractor.collect(add, ctx, this);
    add(this.compost.y, () => this.compost.draw(ctx));
    for (const c of this.world.cars.list) add(c.y, () => c.draw(ctx, this));
    for (const r of this.world.rides) if (vis(r.x, r.y, 330)) add(r.y, () => r.draw(ctx, this));
    this.world.life?.collect(add, ctx, vis);
    if (this.world.show) this.world.show.collect(add, ctx);
    else for (const a of [this.player, ...this.workers, ...this.customers, ...(this.boss ? [this.boss] : [])]) if (vis(a.x, a.y, 320)) add(a.y, () => a.draw(ctx, this));
    list.sort((a, b) => a.y - b.y);
    for (const e of list) e.fn();
    for (const c of this.world.cars.list) c.drawOver(ctx, time);
    if (party) { drawFlags(ctx, 880, 560, 1320, 540, time); drawFlags(ctx, 1320, 540, 1750, 560, time + 1); drawFlags(ctx, 890, 1016, 1150, 1004, time); drawFlags(ctx, 1580, 1004, 1750, 1016, time); }
  }

  drawOver(ctx) {
    if (this.bay) drawAir(ctx, this);
    this.rest?.drawOver(ctx);
    this.toys.drawOver(ctx);
    this.world.life?.drawOver(ctx);
    if (this.world.show) return;
    for (const c of this.customers) c.drawBubble(ctx, this);
    this.register.drawProgress(ctx, this);
    this.player.drawOverlay(ctx, this);
    for (const h of this.workers) h.drawOverlay(ctx, this);
    // At most two red signs at the same time, the most important ones.
    this.machines.filter((m) => m.lacks && !m.station).sort((a, b) => b.lackT - a.lackT).slice(0, Math.max(0, 2 - Object.keys(this.signs).length)).forEach((m) => m.drawLack(ctx, this));
    for (const m of this.machines) if (m.station) m.drawLack(ctx, this);
    for (const k in this.signs) drawSign(ctx, this.signs[k], this.time);
  }

  drawPond(ctx) {
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const wx = POND.x - 84 + i * 50 + Math.sin(this.time * 0.8 + i) * 7, wy = POND.y - 20 + (i % 2) * 38;
      ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 9, wy - 5, wx + 18, wy); ctx.stroke();
    }
  }

  drawFrontFence(ctx, th) {
    const name = this.def.name.toUpperCase(), W = name.length * 15 + 46;
    for (const [a, b] of front(this.right, this.fieldOpen)) drawFenceH(ctx, a, b, FENCE_Y);
    const x = (DOOR_IN + DOOR_OUT) / 2;
    const tint = SIGNS[this.world.toys.signs];
    sprite(ctx, `sign|${this.def.id}|${tint}`, x, FENCE_Y, -W / 2 - 4, -88, W + 8, 94, (c) => {
      const post = (px) => { c.fillStyle = '#a86f3b'; rr(c, px, -62, 11, 64, 4); c.fill(); };
      post(-W / 2 + 20); post(W / 2 - 31);
      c.fillStyle = '#8c5a2d'; rr(c, -W / 2, -84, W, 48, 14); c.fill();
      c.fillStyle = tint || th.sign; rr(c, -W / 2 + 5, -84, W - 10, 42, 12); c.fill();
      c.fillStyle = '#fff6e0'; c.font = `800 22px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(name, 0, -62);
    });
    if (tint) for (let i = 0, n = Math.round(W / 13); i <= n; i++) for (const y of [-84, -40]) disc(ctx, (i + Math.floor(this.time * 4)) % 3 ? '#ffb01f' : '#fff8c8', x - W / 2 + 4 + (W - 8) * i / n, FENCE_Y + y, (i + Math.floor(this.time * 4)) % 3 ? 2.6 : 4);
  }

  /** Paints this farm's ground in its own coordinates (used for the cached tiles). */
  paintGround(ctx, v) {
    const T = 76, th = THEMES[this.def.theme], way = PATHS[this.world.toys.paths] && this.world.toys.paths;
    fenceColors(FENCES[this.world.toys.fences]);
    ctx.fillStyle = th.grass; ctx.fillRect(v.x, v.y, v.w, v.h);
    ctx.fillStyle = th.check;
    for (let j = Math.floor(v.y / T); j * T < v.y + v.h; j++) for (let i = Math.floor(v.x / T); i * T < v.x + v.w; i++) if ((i + j) & 1) ctx.fillRect(i * T, j * T, T, T);

    // Worn dirt paths linking the fields, the market and the neighbouring farms.
    LOOKS.paths(ctx, this.grown);

    const near = (t) => t.x > v.x - 10 && t.x < v.x + v.w + 10 && t.y > v.y - 10 && t.y < v.y + v.h + 10;
    ctx.lineWidth = 2.2; ctx.strokeStyle = th.blade;
    ctx.beginPath();
    for (const t of decor.tufts) if (!t.k && t.x < this.right && near(t)) { ctx.moveTo(t.x - 5, t.y - 6); ctx.lineTo(t.x - 1, t.y); ctx.moveTo(t.x, t.y - 9); ctx.lineTo(t.x, t.y); ctx.moveTo(t.x + 5, t.y - 6); ctx.lineTo(t.x + 1, t.y); }
    ctx.stroke();
    for (const t of decor.tufts) {
      if (!t.k || t.x > this.right || !near(t)) continue;
      ctx.fillStyle = t.c;
      ctx.beginPath();
      for (let a = 0; a < 5; a++) { const q = a / 5 * TAU; ctx.moveTo(t.x + Math.cos(q) * 3.4 + 2.6, t.y + Math.sin(q) * 3.4); ctx.arc(t.x + Math.cos(q) * 3.4, t.y + Math.sin(q) * 3.4, 2.6, 0, TAU); }
      ctx.fill();
      ctx.fillStyle = '#f5a623'; ctx.beginPath(); ctx.arc(t.x, t.y, 2.2, 0, TAU); ctx.fill();
    }

    if (this.bay) { this.paintBay(ctx); if (this.rest?.land && v.x + v.w > LAND.from - 40) this.rest.paint(ctx, this.right); } else this.paintPond(ctx);

    // Market floor, and its second part in the back field.
    const m = MARKET, right = this.right, parts = this.fieldOpen ? [m, BACK] : [m], shape = (d, dy = 0, r = 18) => { ctx.beginPath(); for (const q of parts) ctx.roundRect(q.x - d, q.y - d + dy, q.w + d * 2, q.h + d * 2, r); };
    ctx.fillStyle = 'rgba(70,60,20,.16)'; shape(10, 12, 28); ctx.fill();
    ctx.fillStyle = th.trim; shape(10, 0, 26); ctx.fill();
    ctx.save();
    shape(0); ctx.clip();
    ctx.fillStyle = th.floor; ctx.fillRect(m.x, m.y, 1700, m.h);
    ctx.fillStyle = th.tile;
    for (let j = 0; j * 58 < m.h; j++) for (let i = 0; i * 58 < 1700; i++) if ((i + j) & 1) ctx.fillRect(m.x + i * 58, m.y + j * 58, 58, 58);
    ctx.fillStyle = 'rgba(214,92,76,.2)'; rr(ctx, 1082, 716, 442, 50, 16); ctx.fill();
    ctx.restore();

    // Paths to the road, the road, and a crossing at each door.
    ctx.fillStyle = '#efdfb4'; const doors = this.rest?.land ? [DOOR_IN, DOOR_OUT, REST_DOOR] : [DOOR_IN, DOOR_OUT];
    if (this.rest?.land) ctx.fillRect(REST_DOOR - 56, this.rest.bottom + 22, 112, 1604 - this.rest.bottom);
    for (const x of [DOOR_IN, DOOR_OUT]) { const y = m.y + m.h + 8, h = MEADOW.bottom + 1400 - y; if (way && x + 56 > v.x && x - 56 < v.x + v.w) paintWay(ctx, x - 56, y, 112, h, way); else ctx.fillRect(x - 56, y, 112, h); }
    if (this.meadow.open) { if (way && v.y + v.h > WAY_Y - 30) paintWay(ctx, 40, WAY_Y - 26, right - 80, 52, way); else { rr(ctx, 40, WAY_Y - 24, right - 80, 48, 20); ctx.fill(); } }
    ctx.fillStyle = '#ddd2bb'; ctx.fillRect(v.x, ROAD_Y - 82, v.w, 40);
    ctx.fillStyle = '#c8bca2'; ctx.fillRect(v.x, ROAD_Y - 45, v.w, 6);
    ctx.fillStyle = '#7d8590'; ctx.fillRect(v.x, ROAD_Y - 39, v.w, 90);
    ctx.fillStyle = '#c8bca2'; ctx.fillRect(v.x, ROAD_Y + 50, v.w, 7);
    ctx.fillStyle = '#f3ecd6';
    for (let x = 20; x < right; x += 76) if (doors.every((d) => Math.abs(x + 21 - d) > 90)) { rr(ctx, x, ROAD_Y + 3, 42, 6, 3); ctx.fill(); }
    for (const x of doors) for (let i = -2; i <= 2; i++) { rr(ctx, x + i * 23 - 7, ROAD_Y - 33, 14, 78, 3); ctx.fill(); }

    // The loading place, and the way to it from the road.
    if (this.world.things.length && !this.world.photoAll) for (const { x, y } of this.fieldOpen ? LOTS : LOTS.slice(0, 1)) {
      ctx.fillStyle = '#b9b2a4'; rr(ctx, x - 70, y + 30, 140, ROAD_Y - y - 66, 14); ctx.fill();
      ctx.fillStyle = '#a59d8d'; rr(ctx, x - 92, y - 62, 184, 124, 20); ctx.fill(); ctx.fillStyle = '#c4bdaf'; rr(ctx, x - 86, y - 60, 172, 112, 16); ctx.fill();
      ctx.strokeStyle = '#f3ecd6'; ctx.lineWidth = 5; ctx.setLineDash([16, 12]); rr(ctx, x - 78, y - 52, 156, 96, 12); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = `800 17px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ORDERS', x, y + 27);
    }
    for (const [x, text, c] of [[DOOR_IN, 'IN', '#46a861'], [DOOR_OUT, 'OUT', '#d8604e']]) {
      ctx.fillStyle = c; rr(ctx, x - 42, 990, 84, 32, 9); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `800 17px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, x, 1007);
    }

    const land = this.rest?.land;
    paintFenceH(ctx, this.bay ? 560 : 40, land ? LAND.from - 20 : right - 40, 82);
    if (!this.bay) paintFenceV(ctx, 40, 82, FENCE_Y);
    paintFenceV(ctx, right - 40, land ? LAND.sea + 28 : 82, FENCE_Y);
  }
  paintPond(ctx) {
    const blob = (c, x, y, a, b) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, TAU); ctx.fill(); };
    blob('#d9c78c', POND.x, POND.y, POND.rx + 9, POND.ry + 8); blob('#63c1e8', POND.x, POND.y, POND.rx, POND.ry); blob('#7fd0f0', POND.x, POND.y + 6, POND.rx - 14, POND.ry - 13);
    ctx.fillStyle = '#58b368';
    for (const [lx, ly] of [[-62, 14], [58, -20], [84, 14]]) { ctx.beginPath(); ctx.moveTo(POND.x + lx, POND.y + ly); ctx.ellipse(POND.x + lx, POND.y + ly, 15, 9, 0, 0.4, TAU - 0.1); ctx.fill(); }
  }
  /** Sand, sea and the pier. */
  paintBay(ctx) {
    const { w, pier, end } = BAY;
    const shore = (d) => { coast(ctx, d); ctx.fill(); };
    ctx.fillStyle = '#ecd596'; shore(30); ctx.fillStyle = '#dcc284'; shore(11); ctx.fillStyle = '#fff'; shore(3); ctx.fillStyle = '#8eeadf'; shore(-5); ctx.fillStyle = '#5fdcd6'; shore(-24); ctx.fillStyle = '#3cc6cd'; shore(-58); ctx.fillStyle = '#28a9bd'; shore(-104);
    ctx.fillStyle = 'rgba(20,70,110,.25)'; ctx.fillRect(end, pier + 26, w + 40 - end, 12);
    for (let i = end; i < w + 34; i += 24) { ctx.fillStyle = (i / 24) & 1 ? '#c99a63' : '#d4a771'; ctx.fillRect(i, pier - 30, 23, 58); ctx.fillStyle = '#a5753f'; ctx.fillRect(i, pier + 24, 23, 6); }
    for (let i = end + 6; i < w; i += 96) for (const o of [-34, 26]) { ctx.fillStyle = '#8c5a2d'; rr(ctx, i, pier + o - 6, 12, 18, 4); ctx.fill(); ctx.fillStyle = '#e0ab6d'; rr(ctx, i, pier + o - 8, 12, 7, 3); ctx.fill(); }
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
  const l = d.look || {}, j = d.job;
  return {
    id: num(d.id), name: d.name.slice(0, 14).replace(/[^\p{L} .'-]/gu, ''), skill, trait: d.trait, wage: Math.max(1, num(d.wage, 5000)), mood: Number.isFinite(d.mood) ? clamp(d.mood, 0, 100) : 60,
    look: { skin: color(l.skin, '#f3c398'), hair: color(l.hair, '#6b4226'), shirt: color(l.shirt, '#5aa7e8'), band: color(l.band, '#5aa7e8'), apron: color(l.apron, '#7a5638'), shoes: '#4e3527', bun: !!l.bun, long: !!l.long, hat: l.hat === 'straw' ? 'straw' : '' },
    job: j && typeof j.k === 'string' ? { k: j.k, id: typeof j.id === 'string' ? j.id : '' } : null, asks: num(d.asks, 5000), denied: num(d.denied, 5000), warned: !!d.warned, dayOff: !!d.dayOff, days: num(d.days), cars: !!d.cars, crew: !!d.crew,
    // Saves from before 3.2 know no ranks: whoever is good at something has worked for a while.
    exp: Number.isFinite(d.exp) ? clamp(d.exp, 0, 1e5) : Math.max(0, Math.max(...Object.values(skill)) - 3) * 2.6 * UNIT,
  };
}
const numbers = (a) => Object.fromEntries(Object.entries(a || {}).filter(([, v]) => Number.isFinite(v)));
function readDay(d) {
  if (!d || typeof d !== 'object') return null;
  const out = newDay();
  for (const k in out) if (typeof out[k] === 'number') out[k] = num(d[k]);
  for (const k in out.lost) out.lost[k] = num(d.lost?.[k]);
  for (const k of ['stored', 'want', 'sold', 'missed', 'pricey', 'made']) out[k] = numbers(d[k]);
  return out;
}

/* ------------------------------------------------------------------- world */

/** The whole farm as a small picture, painted straight away. */
export function paintFarm(ctx, farm, w, h) {
  const s = Math.max(w / FARM_W, h / FARM_H) * 1.12;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip(); ctx.translate((w - FARM_W * s) / 2, (h - FARM_H * s) * 0.4); ctx.scale(s, s);
  const v = { x: 0, y: 0, w: FARM_W, h: FARM_H, px: 1 };
  farm.paintGround(ctx, v); farm.draw(ctx, v);
  ctx.restore();
}
/** A photo of the part `v` of the farm, w x h pixels, with everything that moves. */
export function paintPhoto(ctx, world, v, w, h) {
  const s = Math.min(w / v.w, h / v.h); v = { x: v.x - (w / s - v.w) / 2, y: v.y - (h / s - v.h) / 2, w: w / s, h: h / s, px: s };
  ctx.fillStyle = THEMES[world.farm.def.theme].grass; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.scale(s, s); ctx.translate(-v.x, -v.y);
  world.farm.paintGround(ctx, v); world.farm.draw(ctx, v);
  for (const q of world.particles) q.draw(ctx);
  world.farm.toys.drawOver(ctx); world.life?.drawOver(ctx); world.show?.drawOver(ctx);
  for (const c of world.life ? veil(world) : []) { ctx.fillStyle = c; ctx.fillRect(v.x, v.y, v.w, v.h); }
  world.life?.shine(ctx); if (world.farm.rest?.party) world.farm.toys.drawBursts(ctx);
  ctx.restore();
}

export class World extends Guide {
  /** What the evening card tells when it is tapped: the best seller, what slowed the farm down most, and who worked hardest. */
  review(d) {
    const f = this.farm, top = (o) => Object.entries(o).filter(([t, n]) => n > 0 && GOODS[t]).sort((a, b) => b[1] - a[1])[0], best = top(d.sold), out = top(d.missed);
    const dear = Object.values(d.pricey).reduce((a, n) => a + n, 0), worst = Math.max(out?.[1] || 0, d.lost.queue * 2, dear);
    const slow = worst < 2 ? null : worst === out?.[1] ? { icon: out[0], n: out[1], why: f.shelves[out[0]] ? reason(f, out[0]) : '' } : worst === dear ? { icon: 'tag', n: dear, kind: 'price' } : { icon: 'register', n: d.lost.queue, kind: 'queue' };
    const w = [...f.workers].sort((a, b) => b.busyT - a.busyT)[0];
    return { best: best && { type: best[0], n: best[1] }, slow, star: w && w.busyT > 5 ? { name: w.name, id: w.id, part: clamp(w.busyT / Math.max(w.workT, w.busyT), 0, 1) } : null };
  }
  /** Plays the level `key`. `from` is the farm as it was at its start, `gifts` are Rose's gifts,
      `save` is a level somebody left in the middle. */
  constructor(key, { from = null, gifts = [], workers = [], save = null, chest = null, post = null, expert = false } = {}) {
    super();
    save = calmDown(moveKitchens(retire(modernize(save)))); from = calmDown(moveKitchens(retire(modernize(from))));
    this.chest = chest || new Chest();
    this.post = post;           // asks the journey for postcards from the other farms
    this.show = null;           // the grand opening, while it runs
    this.toys = this.chest.toys;    // where the things from the catalog stand here
    this.state = STATES.find((x) => x.id === key);
    this.level = { key, state: STATES.indexOf(this.state), n: 9 };
    this.gifts = arr(gifts).filter((g) => GIFTS[g]);
    Object.assign(this, { time: 0, money: 0, input: { x: 0, y: 0 }, up: { speed: 0, carry: 0, harvest: 0 }, fly: [], floats: [], particles: [], shake: 0, calm: false });
    this.events = [];           // { type, ... } drained by main.js for the page
    this.played = 0;            // seconds in this level
    this.marks = new Set();     // things the player has done at least once in this level
    this.nextId = 1;
    this.errand = null;         // where the farmer walks alone
    this.talking = false;       // somebody is telling a story
    this.player = new Player(800, 560);
    this.wearCap();
    if (this.tale?.lead) this.player.look = { ...PEOPLE[this.tale.lead].look };       // who the player is in this state
    this.setupDays();
    this.setupPlans();
    this.setupMoments();
    this.setupStory();
    this.setupGuide();
    this.expert = expert;
    const s = save || from;
    this.money = s ? num(s.money) : this.state.money;
    this.setupBills();
    for (const k in this.up) this.up[k] = num(s?.up?.[k], PERSONAL[k].cost.length);
    this.farm = null;
    this.nextId = 1 + Math.max(0, ...arr(s?.farm?.workers).map((w) => num(w?.id)), ...workers.map((w) => num(w.id)));
    this.savedPhase = save && !['morning', 'evening'].includes(save.phase) ? 'day' : '';
    this.farm = new Farm(this, s?.farm);
    if (s?.refund) this.events.push({ type: 'toast', text: `Repairs are gone. You get $${s.refund.toLocaleString('en-US')} back` });
    if (s?.paidBack) this.events.push({ type: 'toast', text: `Some goods left the market. You get $${s.paidBack.toLocaleString('en-US')} back` });
    if (s?.moved) this.events.push({ type: 'moved', open: s.moved > 1 });
    if (save) this.load(save);
    else {
      this.farm.today = newDay(); this.farm.yesterday = null; this.farm.miss = {};
      this.farm.cash.bank(this.farm);
      for (const d of workers.map(readWorker).filter(Boolean)) { const w = this.farm.join({ ...d, id: this.nextId++, job: null, asks: 0, denied: 0, mood: Math.max(70, d.mood) }); if (!this.has('mood')) w.wage = this.fair(w); }
      this.refreshPool();
      this.newSky();
      this.newOffers();
    }
    repaint();
  }

  get width() { return this.farm?.right || FARM_W; }
  get playerSpeed() { return (this.errand ? 330 : 240) * (1 + this.up.speed * 0.08) * (this.farm?.tractor.rider ? 1 + this.farm.tractor.lv * 0.12 : 1); }
  get harvestRate() { return 1 + this.up.harvest * 0.2; }
  mark(name) { this.marks.add(name); }
  /** How strong one of Rose's gifts is, or 1 without it. */
  gift(id) { return this.gifts.includes(id) ? GIFTS[id].v : 1; }
  spend(cost) { this.money -= cost; this.farm.today.spent += cost; }
  buyPersonal(id) {
    const cost = PERSONAL[id].cost[this.up[id]];
    if (cost === undefined || this.money < cost) return false;
    this.spend(cost);
    this.up[id]++;
    return true;
  }

  /* ------------------------------------------------------------- machines */

  /** Machines that are useful on this farm as it is now. */
  get gearHere() { const kinds = this.farm.machines.map((m) => m.kind), ok = { fields: true, boat: kinds.includes('dock'), rest: !!this.farm.rest?.open, cow: kinds.includes('cow'), house: kinds.includes('house'), pen: kinds.some((k) => ['cow', 'coop', 'house'].includes(k)) }; return Object.keys(GEAR).filter((k) => ok[GEAR[k].needs]); }
  /** Things that travel along have one price. The travel fund pays first, the farm pays the rest. */
  get wallet() { return this.chest.fund + this.money; }
  /** How a price would be split: { fund, farm }, or null when there is not enough money. */
  split(cost) { const fund = Math.min(this.chest.fund, cost); return cost <= this.wallet ? { fund, farm: cost - fund } : null; }
  pay(cost) { const p = this.split(cost); if (!p) return false; this.chest.fund -= p.fund; if (p.farm) this.spend(p.farm); this.paidWith = p; return true; }
  /** Whether something from the catalog was bought. It may be put away. */
  owns(id) { return this.chest.toys[id] !== undefined; }
  buyToy(id) {
    if (!TOYS[id] || this.owns(id) || !this.pay(TOYS[id].cost)) return false;
    // Bought once, it is there for every farm. On a kept farm it takes a place of its own.
    this.chest.toys[id] = freePlaces(this.chest.toys, id)[0] || '';
    if (isStyle(id)) repaint();
    this.farm.toys.pop(id);
    return true;
  }
  /** Puts a thing on a place, or away when `at` is ''. If something else that also fits stands there, the two change places. */
  moveToy(id, at) {
    if (!this.owns(id) || (at && !placesFor(id).includes(at))) return false;
    const old = this.toys[id] || '', other = at && !isStyle(id) && Object.keys(this.toys).find((o) => o !== id && this.toys[o] === at);
    if (other) this.toys[other] = old && placesFor(other).includes(old) ? old : '';
    this.toys[id] = at; this.farm.toys.pop(id);
    if (isStyle(id)) repaint();
    return true;
  }
  /** The next step of Rose's farmhouse. */
  buyHouse() {
    const { own } = this.chest, next = HOMES[own.house];
    if (!next || !this.pay(next.cost)) return false;
    own.house++; this.farm.meadow.pop('house'); this.farm.sfx('fanfare');
    return true;
  }
  /** A gift to the town of this state. */
  buyTown(id) {
    const p = TOWN[this.state.id][id];
    if (!p || this.chest.town[id] || !this.pay(p.cost)) return false;
    this.chest.town[id] = true; this.farm.meadow.pop(id); this.farm.sfx('fanfare');
    return true;
  }
  buyGear(kind) {
    const { own } = this.chest, f = this.farm, next = GEAR[kind]?.levels[own[kind]];
    if (!next || !this.pay(next.cost)) return false;
    own[kind]++;
   
    this.mark('gear');
    if (kind === 'tractor') {
      const t = f.tractor;
      t.lv = own.tractor; t.age = 0;
      if (!f.workers.some((x) => !x.job || x.job.k === 'tractor')) { const x = f.workers.filter((h) => h.job.k !== 'till' && h.job.id !== 'dock').sort((a, b) => (b.job.k === 'field') - (a.job.k === 'field') || b.skill.field - a.skill.field)[0]; if (x) f.assign(x, 'tractor:'); }
      this.dust(t.x, t.y); this.confetti(t.x, t.y - 40, 40); this.ring(t.x, t.y);
    } else { const d = f.machines.find((m) => m.kind === 'dock'); if (d) this.confetti(d.x - 150, d.y, 40); }
    f.sfx('fanfare');
    this.events.push({ type: 'gear', kind, name: next.name });
    return true;
  }

  /* ----------------------------------------------------------- "Build it" */

  /** Sends the farmer to a building site (`pad`) or to the plus sign of a building (`up`, with the chosen option).
      They walk there alone, and it fills up like always. Any key or touch of the player ends it. */
  sendFarmer(kind, key, id) {
    const f = this.farm;
    if (kind === 'up') { if (id && f.offers(key).some((x) => x.id === id)) f.upPick[key] = id; f.spots.sort(); }
    this.errand = { kind, key, path: null, t: 0, stuck: 0 };
  }
  errandAt() { const e = this.errand, f = this.farm; if (e.kind === 'pad') { const p = f.pads.find((x) => x.id === e.key); return p && !f.padLock(p) && { x: p.x, y: p.y + 8, p }; } return f.offers(e.key).length && !f.building(e.key).work ? (([x, y]) => ({ x, y }))(f.spots.place(e.key)) : null; }
  runErrand(dt) {
    const e = this.errand, p = this.player, at = this.errandAt();
    this.input.x = this.input.y = 0;
    if (!at || (e.t += dt) > 25 || (e.there && this.money <= 0)) { this.errand = null; if (e.there && at) this.events.push({ type: 'toast', text: 'What you paid stays in. The rest can wait.' }); return; }
    if (at.p) at.p.armed = true;
    if (Math.hypot(at.x - p.x, at.y - p.y) < 13) { e.there = true; return; }
    if (e.there) return;
    // Look for a way at the start, and again when something is in the way.
    e.stuck = Math.hypot(p.vx, p.vy) < 30 ? e.stuck + dt : 0;
    if (!e.path || e.stuck > 0.6) { const wide = this.farm.meadow.open; e.stuck = 0; e.path = route(wide ? [...this.farm.solids, ...FRONT(this.width), ...this.farm.meadow.solids] : this.farm.meadow.beach ? [...this.farm.solids, ...this.farm.meadow.solids] : this.farm.solids, { l: EDGE, t: TOP, r: this.width - EDGE, b: wide ? MEADOW.bottom - 40 : BOTTOM }, p.x, p.y, at.x, at.y); }
    const q = e.path[0], d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < 16 && e.path.length > 1) { e.path.shift(); return; }
    const k = Math.min(1, d / 40); this.input.x = (q.x - p.x) / d * k; this.input.y = (q.y - p.y) / d * k;
  }

  /* ----------------------------------------------------------------- update */

  /** The part of the land that belongs on a photo of the whole farm. */
  get area() { return { x: 0, y: 0, w: this.width, h: this.bottom }; }
  /** The south end of the land. The meadow across the road opens when something stands there. */
  get bottom() { return this.farm?.meadow.open ? MEADOW.bottom : FARM_H; }
  /** Rose cuts a ribbon. `look` is what she looks like. */
  startParty(look) { this.landAll(); this.show = new Opening(this, look); }

  update(dt) {
    this.time += dt;
    if (this.show && !this.show.update(dt, this)) { this.show = null; this.events.push({ type: 'showEnd' }); }
    this.shake = this.calm ? 0 : Math.max(0, this.shake - dt * 3);
    if (this.running) {
      this.played += dt;
      if (this.errand) this.runErrand(dt);
      this.player.update(dt, this.farm);
      this.collide(this.player, dt);
      this.farm.update(dt);
      if (this.trading) this.updateMoments(dt); else this.idleMoments(dt);
    } else if (this.show) this.farm.rest?.salute(dt);
    for (const list of [this.fly, this.floats, this.particles]) {
      let n = 0;
      // Compact in place. New entries may be appended while an item lands.
      for (let i = 0; i < list.length; i++) if (list[i].update(dt, this)) list[n++] = list[i];
      list.length = n;
    }
    if (this.running) { this.updateStory(dt); this.updateGuide(dt); }
    if (this.trading) this.tick(dt);
  }
  /** Everything in the air arrives at once, for closing time. */
  landAll() { for (let i = 0; i < this.fly.length; i++) this.fly[i].onLand(); this.fly.length = 0; }

  /** Circle vs. rectangles, plus the outer edge. */
  collide(c, dt) {
    const wide = this.farm.meadow.open;
    for (const s of wide ? [...this.farm.solids, ...FRONT(this.width), ...this.farm.meadow.solids] : this.farm.meadow.beach ? [...this.farm.solids, ...this.farm.meadow.solids] : this.farm.solids) {
      const nx = clamp(c.x, s.x, s.x + s.w), ny = clamp(c.y, s.y, s.y + s.h);
      const dx = c.x - nx, dy = c.y - ny, d2 = dx * dx + dy * dy;
      if (d2 >= c.r * c.r) continue;
      if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (c.r - d) / d; c.x += dx * k; c.y += dy * k; continue; }
      // A building popped up around the player: slide out through the closest side.
      const sides = [[c.x - s.x, -1, 0], [s.x + s.w - c.x, 1, 0], [c.y - s.y, 0, -1], [s.y + s.h - c.y, 0, 1]];
      const [, ux, uy] = sides.reduce((a, b) => (b[0] < a[0] ? b : a));
      c.x += ux * 620 * dt;
      c.y += uy * 620 * dt;
    }
    c.x = clamp(c.x, EDGE, this.width - EDGE);
    c.y = clamp(c.y, TOP, wide ? MEADOW.bottom - 40 : BOTTOM);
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
    for (let i = 0; i < (this.calm ? n / 5 : n); i++) {
      const a = rand(0, TAU), v = rand(110, 380);
      this.particles.push(new Particle(x, y, { color: pick(cols), kind: 'confetti', vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 170, size: rand(5, 9), life: rand(0.7, 1.4), g: 560 }));
    }
  }
  ring(x, y) { this.particles.push(new Particle(x, y, { color: '#fff', kind: 'ring', vx: 0, vy: 0, size: 160, life: 0.6, g: 0 })); }
  dust(x, y, n = 16) {
    for (let i = 0; i < (this.calm ? 0 : n); i++) { const a = i / n * TAU; this.particles.push(new Particle(x + Math.cos(a) * 60, y + Math.sin(a) * 14, { color: '#e9d9b4', kind: 'steam', vx: Math.cos(a) * rand(60, 130), vy: Math.sin(a) * 30 - rand(4, 26), size: rand(8, 15), life: rand(0.45, 0.8), g: 0 })); }
  }
  coins(x, y, n = 14) {
    for (let i = 0; i < (this.calm ? 3 : n); i++) this.send('coin', x, y, { x: x + rand(-120, 120), y: y + rand(10, 70) }, () => {}, { dur: rand(0.5, 0.9), h: rand(50, 110), s: 1, delay: i * 0.02 });
  }

  /* ------------------------------------------------------------ persistence */

  /** The farm as it is now, to start the next level with. */
  snapshot() {
    this.landAll(); this.farm.close(true); this.landAll(); this.farm.cash.bank(this.farm);
    const days = this.history.slice(-2), pace = days.reduce((a, d) => a + d.earned - d.wages, 0) / (days.length || 1);
    return { money: this.money, pace: Math.max(0, Math.round(pace)), up: { ...this.up }, farm: this.farm.serialize() };
  }
  /** Roughly what a farm is worth, to compare two of them. */
  get worth() { const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0); return this.money + sum(this.farm.base) + sum(this.farm.spentOn) + this.farm.workers.length * 60; }
  serialize() {
    return {
      ed: 47, key: this.level.key, gifts: [...this.gifts], money: this.money, up: { ...this.up }, day: this.day, t: this.t, len: this.len, phase: this.phase, open: this.open, unlocks: [...this.unlocks], fairDay: this.fairDay, played: Math.floor(this.played), marks: [...this.marks],
      bills: this.bills, loans: this.loans, lv: this.lv, history: this.history, report: this.report, pool: this.pool, posters: this.posters, ordered: this.ordered,
      skies: this.skies, news: this.news, trip: this.trip, tripDay: this.tripDay, sailed: this.sailed, trips: this.trips, offers: this.offers, contract: this.contract, nextId: this.nextId, fun: this.packMoments(), cars: this.cars.pack(), story: this.packStory(), guide: this.packGuide(), farm: this.farm.serialize(),
    };
  }
  load(s) {
    this.day = Math.max(1, num(s.day, 999));
    this.resumed = true; this.open = num(s.open); this.fairDay = num(s.fairDay, 9999);
    this.unlocks = new Set(arr(s.unlocks).filter((x) => typeof x === 'string'));
    this.t = Number.isFinite(s.t) ? clamp(s.t, 0, FAIR_TIME) : 0; this.len = num(s.len, FAIR_TIME);
    this.played = num(s.played);
    this.marks = new Set(arr(s.marks).filter((x) => typeof x === 'string'));
    this.loans = num(s.loans, 999);
    this.bills = arr(s.bills).filter((b) => b && Number.isFinite(b.amount)).slice(0, 1).map((b) => ({ day: num(b.day, 9999), amount: num(b.amount), late: !!b.late, paid: !!b.paid, tries: num(b.tries, 9) }));
    for (const k in this.lv) this.lv[k] = k === 'sold' ? numbers(s.lv?.sold) : num(s.lv?.[k]);
    this.history = arr(s.history).filter((h) => h && Number.isFinite(h.earned) && Number.isFinite(h.wages)).slice(-10);
    this.pool = arr(s.pool).map(readWorker).filter(Boolean).slice(0, 3);
    this.posters = num(s.posters); this.ordered = numbers(s.ordered);
    for (const d in s.skies || {}) if (typeof s.skies[d] === 'string') this.skies[+d] = s.skies[d];
    for (const d in s.news || {}) if (typeof s.news[d] === 'string') this.news[+d] = s.news[d];
    this.trip = TRIPS[s.trip] ? s.trip : 'near'; this.tripDay = num(s.tripDay); this.sailed = num(s.sailed); this.trips = num(s.trips ?? 1, 9);
    const order = (c) => c && typeof c.who === 'string' && this.farm.shelves[c.type] && Number.isFinite(c.n) && Number.isFinite(c.pay);
    this.offers = arr(s.offers).filter(order).slice(0, 3);
    this.contract = order(s.contract) ? s.contract : null;
    this.nextId = Math.max(this.nextId, num(s.nextId));
    this.report = s.report && typeof s.report === 'object' && Array.isArray(s.report.notes) ? s.report : null;
    // The game goes on in the same part of the day: in the evening it is still the same evening.
    this.phase = ['morning', 'evening'].includes(s.phase) ? s.phase : 'day';
    if (!this.pool.length) this.refreshPool();
    this.newSky();
    this.loadMoments(s.fun);
    if (this.phase === 'day') this.cars.load(s.cars);
    this.loadStory(s.story); this.wearCap();
    this.loadGuide(s.guide);
  }

  /* ---------------------------------------------------------------- drawing */

  draw(ctx, view) {
    this.drawGround(ctx, view);
    this.farm.draw(ctx, view);
    const vis = (e) => e.x > view.x - 60 && e.x < view.x + view.w + 60;
    for (const f of this.fly) if (vis(f)) f.draw(ctx);
    for (const q of this.particles) if (vis(q)) q.draw(ctx);
    this.farm.drawOver(ctx);
    if (this.show) this.show.drawOver(ctx); else this.drawMoments(ctx);
    for (const f of this.floats) if (vis(f)) f.draw(ctx);
  }

  /** Blits the ground from cached tiles, painting any that are missing. */
  drawGround(ctx, v) {
    // Tiles for the wide and for the close view are both kept.
    if (ground.px !== v.px) { const { px, tiles, other } = ground; ground.other = { px, tiles }; ground.px = v.px; ground.tiles = other.px === v.px ? other.tiles : new Map(); }
    const size = 768 / v.px;       // each tile is 768 device pixels square
    const i0 = Math.floor(v.x / size), i1 = Math.floor((v.x + v.w) / size), j0 = Math.floor(v.y / size), j1 = Math.floor((v.y + v.h) / size);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const key = `${i},${j}`;
      let c = ground.tiles.get(key);
      if (!c) {
        c = document.createElement('canvas'); c.width = c.height = 768;
        const g = c.getContext('2d', { alpha: false }), x = i * size, y = j * size;
                g.setTransform(v.px, 0, 0, v.px, -i * 768, -j * 768);
        this.farm.paintGround(g, { x, y, w: size, h: size });
      } else ground.tiles.delete(key);
      ground.tiles.set(key, c);    // most recently used goes last
      ctx.drawImage(c, i * size, j * size, size + (v.glide ? 1 : 0), size + (v.glide ? 1 : 0));
    }
    const keep = (i1 - i0 + 2) * (j1 - j0 + 2) + 6;
    for (const k of ground.tiles.keys()) { if (ground.tiles.size <= keep) break; ground.tiles.delete(k); }
  }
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
