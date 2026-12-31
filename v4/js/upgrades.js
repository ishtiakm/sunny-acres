// Building upgrades: every field, kitchen, pen, shelf and the register has three levels,
// and at each level the player picks one of two options. Farm inherits from Builds.

import { Market } from './market.js';
import { WET } from './entities.js';
import { EFFECT, GEAR, ICE, HOME_LOAD, LATER, LEVEL_COST, REST, SAME_COST, STAND, STORE, UPGRADES } from './rules.js';
import { GOODS } from './levels.js';
import { dress } from './looks.js';

export class Builds extends Market {
  setupBuilds() { this.ups = {}; this.spentOn = {}; this.upPaid = {}; this.upPick = {}; this.upOld = {}; }

  /** What makes `type`: a field or a machine. */
  source(type) { return this.plots[type] || this.machines.find((m) => m.makes === type); }
  keyOf(type) { return this.plots[type] ? type : this.machines.find((m) => m.makes === type)?.id; }
  kindOf(key) {
    if (key === 'till') return 'till';
    const r = this.rest?.building(key);
    if (r) return r.kind;
    if (key.startsWith('shelf:')) return 'shelf';
    return this.plots[key] ? 'field' : this.machines.find((m) => m.id === key)?.kind;
  }
  building(key) { return key === 'till' ? this.register : this.rest?.building(key) ? this.rest.building(key) : key.startsWith('shelf:') ? this.shelves[key.slice(6)] : this.plots[key] || this.machines.find((m) => m.id === key); }
  /** Everything that can be improved. The stand of a product has no key here: it grows with its field or kitchen. */
  keys() { return [...Object.keys(this.plots), ...this.machines.map((m) => m.id), 'till', ...(this.rest?.keys || [])]; }
  /** The stand that belongs to a field or kitchen, or null. */
  stand(key) { const t = key === 'till' || key.startsWith('shelf:') ? null : this.typeOf(key); return t && this.shelves[t] && this.keyOf(t) === key ? `shelf:${t}` : null; }
  /** The stand is never behind its product. */
  growStand(key) {
    const s = this.stand(key);
    if (!s) return;
    const list = (this.ups[s] ||= []);
    while (list.length < Math.min(STAND.length, this.upLevel(key))) list.push(STAND[list.length]);
    if (!list.length) delete this.ups[s];
    this.applyUps(s);
  }

  count(key, id) { let n = 0; for (const u of this.ups[key] || []) if (u === id) n++; return n; }
  /** Which list of improvements belongs to it. A pond works like a field, but has words of its own. */
  upKind(key) { return this.def.crops[key]?.kind || this.kindOf(key); }
  options(key) { return UPGRADES[this.upKind(key)].levels; }
  upLevel(key) { return (this.ups[key] || []).length; }
  upCost(key, id) {
    const u = UPGRADES[this.upKind(key)], level = this.upLevel(key), opt = u.levels[level]?.find((x) => x.id === id);
    if (!opt) return 0;
    const old = this.upOld[key] || ['till', 'table', 'pass', 'store'].includes(this.kindOf(key)), s = old ? null : this.stand(key);
    // The price is for both: the field or kitchen, and its stand. A stand that is already that big costs nothing.
    return Math.round((u.cost * opt.cost + (s && this.upLevel(s) <= level ? UPGRADES.shelf.cost : 0)) * (old ? SAME_COST : LEVEL_COST)[level] * (old ? 1 : LATER[key] || 1) * this.k / 5) * 5;
  }
  option(key, id) { return this.options(key)[this.upLevel(key)]?.find((x) => x.id === id); }
  /** What can be chosen for the next step: one thing at first, then one of two. Empty at the top. */
  offers(key) { return (this.options(key)[this.upLevel(key)] || []).filter((x) => !x.old); }
  /** The next step, when it is clear which one: the only one, or the one that was chosen. */
  nextUp(key) { const l = this.offers(key); return l.length === 1 ? l[0].id : l.some((x) => x.id === this.upPick[key]) ? this.upPick[key] : null; }
  /** What is still to pay for the next improvement of a building, or null at the top. */
  cheapest(key) { const l = this.offers(key), id = this.nextUp(key); return l.length ? Math.max(1, Math.min(...l.filter((x) => !id || x.id === id).map((x) => this.upCost(key, x.id))) - (this.upPaid[key] || 0)) : null; }
  /** Pays for a step in one go. The game itself lets the farmer walk there instead: see spots.js. */
  upgrade(key, id) {
    const cost = this.upCost(key, id), left = Math.max(0, cost - (this.upPaid[key] || 0));
    if (!cost || this.world.money < left) return false;
    this.world.spend(left);
    return this.finishUp(key, id);
  }
  /** A step is paid for: the thing grows. */
  finishUp(key, id) {
    this.spentOn[key] = (this.spentOn[key] || 0) + this.upCost(key, id);
    delete this.upPaid[key]; delete this.upPick[key]; delete this.upOld[key];
    const b = this.building(key), had = b.crops?.length;
    b.work ||= 0.001;               // the crew hammers for a moment before the new look pops up
    (this.ups[key] ||= []).push(id);
    this.applyUps(key);
    const s = this.building(this.stand(key) || '-'); if (s) s.work = b.work;
    this.growStand(key);
    // New plants pop up one after the other.
    if (had) b.crops.slice(had).forEach((c, i) => { c.pop = -1 - i * 0.28; c.g = 0.7; });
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
    else if (kind === 'till') { b.speed = 1 / EFFECT.scan ** n('scan'); b.lanes = 1 + n('twin'); b.waits = 1 + n('sweets') * 0.4; b.tips = n('tips') * EFFECT.tips; }
    else if (kind === 'table' || kind === 'pass') return;
    else if (kind !== 'dock' && kind !== 'ice' && kind !== 'store') { b.speed = EFFECT.oven[n('more')]; b.thrift = n('thrift') * EFFECT.thrift; if (kind === 'cow' || kind === 'coop') b.grow(n('more')); }
  }
  growth(type, extra = 0) { return EFFECT.grow ** (this.count(type, 'fast') + extra) * this.world.gift('seeds') * (1 + (WET.has(type) ? 0 : this.gearBonus('sprinkler', 'grow'))) * (1 + this.charm('grow')); }
  /** Whoever sleeps well in Rose's house carries more. */
  get homeLoad() { return HOME_LOAD * (this.world.chest.own.house || 0); }
  /** What a machine that works all the time adds, for example 0.08 for 8% faster. */
  gearBonus(kind, what) { return GEAR[kind].levels[this.world.chest.own[kind] - 1]?.[what] || 0; }
  /** Everything that makes kitchens and pens faster. */
  hurry(m) { return m.speed * this.world.gift('oven') * (this.perk('windmill') ? 1.4 : 1) * (m.kind === 'cow' ? 1 + this.gearBonus('milker', 'speed') : 1); }

  /** The most a field or machine could make in one market, now or after one more improvement. */
  capacity(type, plus) {
    const s = this.source(type), key = this.keyOf(type);
    if (!s) return 0;
    if (s.crops) return Math.round((plus === 'more' ? [9, 12, 12][Math.min(2, this.count(key, 'more'))] : s.crops.length) * this.world.dayLen / (s.grow / this.growth(type, plus === 'fast' ? 1 : 0) + 1.6));
    const now = this.count(key, 'more'), k = this.hurry(s) * (plus === 'more' ? EFFECT.oven[Math.min(2, now + 1)] / EFFECT.oven[now] : 1);
    return Math.round(this.world.dayLen / s.rate * k);
  }
  /** What happens to the stand with the next step, in one short line, or ''. */
  standEffect(key) { const s = this.stand(key), n = s ? this.upLevel(s) : 0; return s && n <= this.upLevel(key) && STAND[n] ? this.effect(s, STAND[n]) : ''; }
  /** What an option changes, in one short line. */
  effect(key, id) {
    const type = this.typeOf(key), n = (x) => this.count(key, x), b = this.building(key);
    if (id === 'more' || id === 'fast') return `${this.capacity(type)} → ${this.capacity(type, id)} ${GOODS[type]} per market`;
    if (id === 'quality') { const a = this.price(type), z = this.price(type, undefined, 1); return a === z ? '20% more for every sale' : `Sells for $${a} → $${z}`; }
    return {
      thrift: `${n('thrift') ? 7 : 'About 1'} in ${n('thrift') ? 10 : 3} need no ${b.ports?.[0] ? GOODS[b.ports[0].needs] : 'goods'}`,
      space: `Holds ${b.cap} → ${b.cap + EFFECT.space}`, display: 'People wait 40% longer, pay 10% more', sign: '40% more people want it, and more of it',
      scan: 'The line moves 40% faster', twin: `${b.lanes} → ${b.lanes + 1} people pay at the same time`, sweets: 'People wait in line 40% longer', tips: 'Every sale earns 5% more',
      seats: 'Room for 2 → 4 guests', shade: `Guests wait ${Math.round((REST.shade - 1) * 100)}% longer`, candles: `Tips are ${Math.round(REST.candles * 100)}% of the bill higher`, pass: `Holds ${REST.hold[0]} → ${REST.hold[1]} plates of each kitchen. Waiters carry ${REST.tray[0]} → ${REST.tray[1]}`,
      engine: 'Every trip takes 18% less time', bait: 'Every trip brings home 20% more', room: b.kind === 'store' ? `Holds ${b.cap} → ${STORE.cap[n('room') + 1]} of each` : `Holds ${ICE.small} → ${ICE.big} pieces`,
    }[id];
  }
}
