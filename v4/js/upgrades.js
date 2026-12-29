// Building upgrades: every field, kitchen, pen, shelf and the register has three levels,
// and at each level the player picks one of two options. Farm inherits from Builds.

import { Market } from './market.js';
import { EFFECT, GEAR, LEVEL_COST, UPGRADES } from './rules.js';
import { GOODS } from './levels.js';
import { dress } from './looks.js';

export class Builds extends Market {
  setupBuilds() { this.ups = {}; this.spentOn = {}; }

  /** What makes `type`: a field or a machine. */
  source(type) { return this.plots[type] || this.machines.find((m) => m.makes === type); }
  keyOf(type) { return this.plots[type] ? type : this.machines.find((m) => m.makes === type)?.id; }
  kindOf(key) {
    if (key === 'till') return 'till';
    if (key.startsWith('shelf:')) return 'shelf';
    return this.plots[key] ? 'field' : this.machines.find((m) => m.id === key)?.kind;
  }
  building(key) { return key === 'till' ? this.register : key.startsWith('shelf:') ? this.shelves[key.slice(6)] : this.plots[key] || this.machines.find((m) => m.id === key); }
  /** Every key that can be upgraded. */
  keys() { return [...Object.keys(this.plots), ...this.machines.map((m) => m.id), ...Object.keys(this.shelves).map((t) => `shelf:${t}`), 'till']; }

  count(key, id) { let n = 0; for (const u of this.ups[key] || []) if (u === id) n++; return n; }
  options(key) { return UPGRADES[this.kindOf(key)].levels; }
  upLevel(key) { return (this.ups[key] || []).length; }
  upCost(key, id) {
    const u = UPGRADES[this.kindOf(key)], level = this.upLevel(key), opt = u.levels[level]?.find((x) => x.id === id);
    return opt ? Math.round(u.cost * LEVEL_COST[level] * opt.cost * this.k / 5) * 5 : 0;
  }
  /** The cheapest next improvement of a building, or null. */
  cheapest(key) { const l = this.options(key)[this.upLevel(key)]; return l ? Math.min(...l.map((x) => this.upCost(key, x.id))) : null; }
  upgrade(key, id) {
    const cost = this.upCost(key, id);
    if (!cost || this.world.money < cost) return false;
    this.world.spend(cost);
    this.spentOn[key] = (this.spentOn[key] || 0) + cost;
    const b = this.building(key);
    b.work ||= 0.001;               // the crew hammers for a moment before the new look pops up
    (this.ups[key] ||= []).push(id);
    this.applyUps(key);
    this.world.lv.up++;
    const type = this.typeOf(key);
    if (type) this.miss[type] = 0;
    this.world.mark('upgraded');
    this.startWork(key);
    return true;
  }
  typeOf(key) { return key === 'till' ? null : key.startsWith('shelf:') ? key.slice(6) : this.plots[key] ? key : this.building(key)?.makes; }
  applyUps(key) {
    const b = this.building(key), kind = this.kindOf(key), n = (id) => this.count(key, id);
    if (!b) return;
    if (!b.work) dress(b, this.ups[key]);
    if (kind === 'field') { b.crops.length = Math.min(b.crops.length, [6, 9, 12][Math.min(2, n('more'))]); b.resize(n('more')); }
    else if (kind === 'shelf') { b.cap = EFFECT.shelf + n('space') * EFFECT.space; b.count = Math.min(b.count, b.cap); b.waits = 1 + n('display') * 0.4; }
    else if (kind === 'till') { b.speed = 1 / EFFECT.scan ** n('scan'); b.waits = 1 + n('sweets') * 0.4; b.tips = n('tips') * EFFECT.tips; }
    else if (kind !== 'dock') { b.speed = EFFECT.oven[n('more')]; b.thrift = n('thrift') * EFFECT.thrift; if (kind !== 'house') b.grow(n('more')); }
  }
  growth(type, extra = 0) { return EFFECT.grow ** (this.count(type, 'fast') + extra) * this.world.gift('seeds') * (1 + this.gearBonus('sprinkler', 'grow')); }
  /** What a machine that works all the time adds, for example 0.08 for 8% faster. */
  gearBonus(kind, what) { return GEAR[kind].levels[this.world.chest.own[kind] - 1]?.[what] || 0; }
  /** Everything that makes kitchens and pens faster. */
  hurry(m) { return m.speed * this.world.gift('oven') * (m.id === 'bakery' ? this.world.ovenHelp : 1) * (this.perk('windmill') ? 1.4 : 1) * (m.kind === 'cow' ? 1 + this.gearBonus('milker', 'speed') : 1); }

  /** The most a field or machine could make in one market, now or after one more improvement. */
  capacity(type, plus) {
    const s = this.source(type), key = this.keyOf(type);
    if (!s) return 0;
    if (s.crops) return Math.round((plus === 'more' ? [9, 12, 12][Math.min(2, this.count(key, 'more'))] : s.crops.length) * this.world.dayLen / (s.grow / this.growth(type, plus === 'fast' ? 1 : 0) + 1.6));
    const now = this.count(key, 'more'), k = this.hurry(s) * (plus === 'more' ? EFFECT.oven[Math.min(2, now + 1)] / EFFECT.oven[now] : 1);
    return Math.round(this.world.dayLen / s.rate * k);
  }
  /** What an option changes, in one short line. */
  effect(key, id) {
    const type = this.typeOf(key), n = (x) => this.count(key, x), b = this.building(key);
    if (id === 'more' || id === 'fast') return `${this.capacity(type)} → ${this.capacity(type, id)} ${GOODS[type]} per market`;
    if (id === 'quality') { const a = this.price(type), z = this.price(type, undefined, 1); return a === z ? '15% more for every sale' : `Sells for $${a} → $${z}`; }
    return {
      thrift: `${n('thrift') ? 7 : 'About 1'} in ${n('thrift') ? 10 : 3} need no ${b.ports?.[0] ? GOODS[b.ports[0].needs] : 'goods'}`,
      space: `Holds ${b.cap} → ${b.cap + EFFECT.space}`, display: 'People wait 40% longer, pay 6% more', sign: '40% more people want it',
      scan: 'The line moves 40% faster', sweets: 'People wait in line 40% longer', tips: 'Every sale earns 5% more',
      engine: 'Every trip takes 18% less time', hull: 'A storm costs only half as much',
    }[id];
  }
}
