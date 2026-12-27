// Building upgrades: every field, machine, pen, shelf and the register has three levels,
// and at each level the player picks one of two options. Farm inherits from Builds.

import { Market } from './market.js';
import { DAY, EFFECT, LEVEL_COST, SWAP_COST, UPGRADES } from './rules.js';

export class Builds extends Market {
  setupBuilds() { this.ups = {}; }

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
  upCost(key, level, id) {
    const u = UPGRADES[this.kindOf(key)], opt = u.levels[level].find((x) => x.id === id), have = this.ups[key]?.[level];
    const full = u.cost * LEVEL_COST[level] * opt.cost * this.k, cost = Math.round(full * (have ? SWAP_COST : 1) / 5) * 5;
    // Grandma Rose makes sure the very first upgrade is affordable.
    return this.world.gift === 'upgrade' ? Math.min(cost, Math.floor(this.world.money * 0.5)) : cost;
  }
  /** Buys an option for the next level, or swaps an earlier choice. */
  upgrade(key, level, id) {
    const list = this.ups[key] || [], opts = this.options(key)[level];
    if (!opts?.some((x) => x.id === id) || level > list.length || list[level] === id || this.building(key).locked) return false;
    const cost = this.upCost(key, level, id);
    if (this.world.money < cost) return false;
    this.world.spend(cost, this);
    this.ups[key] = list;
    list[level] = id;
    this.applyUps(key);
    this.world.mark('upgraded');
    return true;
  }
  applyUps(key) {
    const b = this.building(key), kind = this.kindOf(key), n = (id) => this.count(key, id);
    if (!b) return;
    if (kind === 'field') { b.crops.length = Math.min(b.crops.length, 6 + n('more') * 3); b.resize(n('more')); }
    else if (kind === 'shelf') { b.cap = EFFECT.shelf + n('space') * EFFECT.space; b.count = Math.min(b.count, b.cap); b.waits = 1 + n('display') * 0.4; }
    else if (kind === 'till') { b.speed = 1 / 0.75 ** n('scan'); b.waits = 1 + n('sweets') * 0.4; b.tips = n('tips') * 0.04; }
    else { b.speed = 1 + n('more') * 0.45; b.thrift = n('thrift') * EFFECT.thrift; b.outCap = n('store') ? 20 : 10; if (kind !== 'house') b.grow(n('more')); }
  }
  growth(type) { return 1.3 ** this.count(type, 'fast'); }

  /** The most a field or machine could make in one day. */
  capacity(type) {
    const s = this.source(type);
    if (!s) return 0;
    return Math.round(s.crops ? s.crops.length * DAY / (s.grow / this.growth(type) + 5) : DAY / s.rate * s.speed);
  }
}
