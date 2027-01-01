// Shoppers, prices, patience and what is missing. Farm inherits from Market.

import { clamp } from './entities.js';
import { CRATES, CRAVE, CROWD, EFFECT, GIFTS, HAPPY, MARKET, PERKS, POSTERS, PRICES, RUSH, STAFF, UNIT } from './rules.js';

export const newDay = () => ({ earned: 0, tickets: 0, tables: 0, guests: 0, tips: 0, plates: 0, tablePay: 0, tableFast: 0, tablesFull: 0, tablesLost: 0, full: 0, carsFull: 0, carsPart: 0, carsPay: 0, carFast: 0, carBig: 0, wages: 0, spent: 0, served: 0, mine: 0, team: 0, dropped: 0, landed: 0, half: 0, halfPay: 0, lost: { empty: 0, queue: 0, price: 0 }, stored: {}, want: {}, sold: {}, missed: {}, pricey: {}, made: {} });
const add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

export class Market {
  /** Counts who brings the goods: the player or the team. */
  brought(a) { this.today[a === this.player ? 'mine' : 'team']++; }
  setupMarket() {
    this.level = {};                 // price level per product, 1 = Normal
    this.today = newDay();
    this.yesterday = null;
    this.miss = {};                  // goods missed lately; fades within a minute
    this.diag = {};                  // what every building has been waiting for lately
  }

  /* ------------------------------------------------------------------ price */

  priceLevel(type) { return this.world.has('prices') ? this.level[type] ?? 1 : 1; }
  /** Finer crops sell for more, and lift recipes made from them a little. */
  quality(type, extra = 0) {
    const src = this.source(type), own = 1 + EFFECT.quality * (this.count(this.keyOf(type), 'quality') + extra);
    const from = src?.ports ? src.ports.reduce((a, p) => a + this.count(this.keyOf(p.needs), 'quality') * EFFECT.recipe, 0) : 0;
    return own + from + EFFECT.display * this.count(`shelf:${type}`, 'display');
  }
  price(type, lv = this.priceLevel(type), extra = 0) { return Math.max(1, Math.round((this.craved(type) ? CRAVE.pay : 1) * (this.def.prices[type] ?? this.def.menu[type]) * PRICES[lv].mult * this.quality(type, extra))); }
  /** Whether today's news or weather makes people want this. */
  craved(type, day = this.world.day) { return this.world.wanted(day).includes(type); }
  /** Chance that a shopper finds `type` too expensive. */
  refusal(type, lv = this.priceLevel(type)) { return clamp(PRICES[lv].refuse - (this.craved(type) ? CRAVE.refuse : 0), 0, 1); }
  refuses(type) { return this.world.has('prices') && Math.random() < this.refusal(type); }

  /* ---------------------------------------------------------------- shoppers */

  perk(id) { return this.unlocked.has(id); }
  /** Seconds that a shopper waits. `plain` leaves out what is only true for a moment. */
  patience(plain) {
    const w = this.world, chatty = w.has('skills') && this.workers.some((h) => h.trait === 'chatty' && !h.dayOff && (h.atTill || h.job?.k === 'stock'));
    return (!plain && w.surprise?.k === 'bus' ? 2.5 : 1) * (w.has('patience') ? MARKET.patience : MARKET.hidden) * (w.guided && !plain ? 40 : 1) * w.gift('bell') * (chatty ? 1.3 : 1) * (this.perk('ponies') ? PERKS.ponies.patience : 1) * (1 + this.charm('patience') + HAPPY.wait * this.joy());
  }
  /** Everything that makes people glad to come: the big sign, posters, rides, shows, gifts to the town. See HAPPY in rules.js. */
  joy(plain) {
    const w = this.world;
    return this.charm('crowd') + (w.gifts.includes('horn') ? GIFTS.horn.v - 1 : 0) + (this.perk('sign') ? PERKS.sign.crowd : 0) + (this.perk('billboard') ? PERKS.billboard.crowd - 1 : 0) + (!plain && w.posters === w.day && w.day ? POSTERS.crowd - 1 : 0);
  }
  /** How much fuller a basket gets, and what comes on top of the price. */
  get basket() { return HAPPY.basket * this.joy(); }
  get tips() { const c = this.cashier; return this.register.tips + this.charm('tip') + HAPPY.tip * this.joy() + (c ? STAFF.tip * c.skill.shop : 0); }
  weight(type) {
    return PRICES[this.priceLevel(type)].want * (1 + EFFECT.sign * this.count(`shelf:${type}`, 'sign')) * (this.craved(type) ? CRAVE.boost : 1);
  }
  /** People do not pile up at an empty shelf: the next ones see the crowd and do not even try. */
  blocked(type) {
    const s = this.shelves[type];
    if (!s || s.count > 0) return false;
    let n = 0;
    for (const c of this.customers) if (c.shopping && c.wants[c.at]?.type === type) n++;
    return n >= MARKET.crowd;
  }
  /** What a new shopper wants, or null when the shop has nothing for them right now. */
  makeOrder() {
    const open = Object.keys(this.shelves).filter((t) => !this.blocked(t)), types = open.length ? open : Object.keys(this.shelves);
    // From the gate they see which shelves are empty, and most of them want something else then.
    const like = (t) => this.weight(t) * (this.shelves[t].count > 1 ? 1 : MARKET.bare);
    const pickOne = (list) => { let r = Math.random() * list.reduce((a, t) => a + like(t), 0); for (const t of list) if ((r -= like(t)) <= 0) return t; return list[0]; };
    const n = (type) => { const more = (0.5 + PRICES[this.priceLevel(type)].extra) + 1.5 * this.basket + EFFECT.more * this.count(`shelf:${type}`, 'sign'); return 1 + Math.floor(more) + (Math.random() < more % 1); };
    const smell = this.world.guided && this.world.tale.good;
    if (smell && this.shelves[smell]) return [{ type: smell, n: 1, got: 0 }];   // everybody came for the smell of it
    if (this.world.guided && this.stats.served < 3) return [{ type: types[0], n: 3, got: 0 }];
    const a = pickOne(types), out = [];
    const want = (t) => { const o = { type: t, n: n(t), got: 0 }; if (this.blocked(t)) { this.wanted(o); this.missed(o, 'empty'); } else out.push(o); };
    want(a);
    // The more there is, the more kinds go into one basket.
    const left = types.filter((t) => t !== a), many = types.length;
    if (many > 1 && (!out.length || Math.random() < 0.42 + Math.max(0, many - 3) * 0.06)) { const b = pickOne(left); want(b); if (many > 4 && Math.random() < 0.08 * (many - 4)) want(pickOne(left.filter((t) => t !== b))); }
    return out.length ? out : null;
  }
  /** Two rushes in every market, and a calmer time around them. */
  flow() { const p = this.world.t / this.world.dayLen, r = this.rest?.open && this.def.rush || RUSH; return this.world.guided ? 1 : r.peaks.reduce((a, [at, n, w]) => a + n * Math.exp(-(((p - at) / w) ** 2)), r.base); }
  /** Every building and upgrade brings more people to the farm. */
  crowd() {
    const w = this.world, own = this.keys().filter((k) => !/^(table|pass)/.test(k)), ups = own.reduce((a, k) => a + this.upLevel(k), 0);   // the tables have guests of their own
    return Math.min(CROWD.most, CROWD.start + CROWD.word[Math.min(w.day, CROWD.word.length) - 1] + CROWD.building * Math.max(0, own.length - 2) + CROWD.upgrade * ups + (w.storyCrowd || 0));
  }
  /** How many shoppers have room at the same time. */
  get inside() { const I = MARKET.inside; return this.world.surprise?.k === 'bus' ? I.bus : Math.min(I.most, I.start + I.each * Math.max(0, Object.keys(this.shelves).length - I.goods)); }
  /** Three people wait in front of empty shelves: the next ones stay outside for a moment. */
  get crowded() { return this.customers.reduce((n, c) => n + (c.state === 'browse' && c.arrived && !c.shelf.count), 0) >= MARKET.crowd; }
  /** Everybody who is in the shop or on the way in. Children in the bus and people outside the gate do not count. */
  get inShop() { let n = 0; for (const c of this.customers) if (!(c.kid && !c.off) && !(c.state === 'leave' && c.y > 1096)) n++; return n; }
  /** Shoppers per second right now. */
  arrival() {
    const w = this.world, goods = Object.keys(this.shelves).length, n = MARKET.base + MARKET.perShelf * Math.min(goods, MARKET.few) + MARKET.more * Math.max(0, goods - MARKET.few);
    return n * (1 + HAPPY.come * this.joy()) * this.crowd() * w.sky.crowd * (w.wanted(w.day).length ? CRAVE.crowd : 1) * (w.eventOn ? w.state.event.crowd : 1) * this.flow() / 67;
  }

  /* --------------------------------------------------------------- bookkeeping */

  wanted(o) { add(this.today.want, o.type, o.n); }
  made(type) { add(this.today.made, type); }
  missed(o, why) {
    const n = o.n - o.got;
    add(this.today[why === 'price' ? 'pricey' : 'missed'], o.type, n);
    if (why !== 'price') add(this.miss, o.type, n);
  }
  /** A shopper left with nothing. */
  lost(c, why) {
    if (c.kid) return;
    c.mood = 'sad'; c.look.sad = true;
    this.today.lost[why]++; this.world.lv.lost++;
  }
  /** A big ride sold a ticket: the coins fly to the register. */
  ticket(n, x, y) {
    this.today.earned += n; this.today.tickets += n; this.world.lv.earned += n;
    this.cash.pay(this, n, x, y);
  }
  checkout(c) {
    const pay = Math.round(c.total * (1 + this.tips)) + (this.perk('ponies') ? PERKS.ponies.tip : 0), w = this.world;
    this.stats.served++; this.today.served++;
    this.today.earned += pay;
    w.lv.earned += pay; w.lv.served++;
    if (c.kid) { w.lv.kids++; this.today.kids = (this.today.kids || 0) + 1; if (w.surprise?.k === 'bus') w.surprise.served++; }
    w.charged(); this.toys.sold();
    for (const o of c.wants) if (o.got) { add(this.today.sold, o.type, o.got); add(w.lv.sold, o.type, o.got); }
    this.cash.pay(this, pay, c.x, c.y - 24);
    this.float(`+$${pay}`, c.x + 6, c.y - 78, '#2f9e55', 19);
  }

  /* -------------------------------------------------------- extra crates */

  crateCost(type, ahead) { return Math.max(5, Math.round((ahead ? CRATES.news * CRATES.ahead : CRATES.n * CRATES.cost) * this.def.prices[type] * this.quality(type))); }
  /** Buys goods from the neighbors: at once, or cheaper for tomorrow. */
  buyCrates(type, ahead) {
    const s = this.shelves[type], cost = this.crateCost(type, ahead), w = this.world;
    if (!s || w.money < cost || (ahead ? w.ordered[type] === w.day + 1 : s.back > 0 || w.coming(type))) return false;
    w.spend(cost);
    if (ahead) w.ordered[type] = w.day + 1; else { w.deliver({ [type]: CRATES.n }); this.miss[type] = 0; }
    return true;
  }

  /* ------------------------------------------------------ what is going wrong */

  /** Notes, a few times a second, what every building is waiting for. Old notes fade. */
  diagnose(dt) {
    const fade = Math.exp(-dt / 25), slow = Math.exp(-dt / 45);
    for (const id in this.diag) for (const k in this.diag[id]) this.diag[id][k] *= fade;
    for (const t in this.miss) this.miss[t] *= this.shelves[t]?.count > 4 ? fade * fade : slow;
    const note = (id, k) => { (this.diag[id] ||= {})[k] = (this.diag[id][k] || 0) + dt; };
    for (const t in this.plots) { const p = this.plots[t]; note(t, p.ripeCount > p.crops.length * 0.5 ? 'full' : 'run'); }
    for (const m of this.machines) {
      if (m.station || m.kind === 'store') continue;
      const starved = m.ports.find((p) => !p.count);
      note(m.makes, m.output >= Math.min(8, m.outCap - 1) ? 'full' : starved ? 'starve' : 'run');
      if (starved && m.output < 8) note(m.makes, `no:${starved.needs}`);
    }
  }
  part(type, k) { const d = this.diag[type] || {}, total = (d.full || 0) + (d.starve || 0) + (d.run || 0) || 1; return (d[k] || 0) / total; }
  /** Where a shortage of `type` really comes from: { why, key, needs }. */
  cause(type) {
    const src = this.source(type), key = this.keyOf(type);
    if (!src) return { why: 'none', key };
    if (this.part(type, 'full') > 0.4) return { why: 'carry', key };
    if (src.kind === 'dock') return { why: 'boat', key };
    if (src.ports?.length && this.part(type, 'starve') > 0.35) {
      const d = this.diag[type], needs = src.ports.map((p) => p.needs).sort((a, b) => (d[`no:${b}`] || 0) - (d[`no:${a}`] || 0))[0], up = this.cause(needs);
      return up.why === 'carry' ? { why: 'feed', key, needs } : { ...up, needs };
    }
    return { why: src.ports ? 'slow' : 'small', key };
  }
}
