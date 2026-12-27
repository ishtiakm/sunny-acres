// Prices, reputation, patience, news and what shoppers want. Farm inherits from Market.

import { clamp, rand } from './entities.js';
import { CLOSING, DAY, EFFECT, MARKET, NEWS, NEWS_CHANCE, NEWS_WANT, PRICES, PROMOS, REFUSE, STOCK } from './rules.js';

export const newDay = () => ({ earned: 0, wages: 0, spent: 0, served: 0, dropped: 0, lost: { empty: 0, queue: 0, price: 0 }, want: {}, sold: {}, missed: {}, pricey: {}, made: {}, diag: {} });
const add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

export class Market {
  setupMarket() {
    this.rep = MARKET.startRep;
    this.level = {};                 // price level per product, 1 = Normal
    this.promo = { discount: 0, samples: 0, posters: 0, stock: 0 };   // last day each one runs
    this.today = newDay();
    this.yesterday = null;
  }

  /* ------------------------------------------------------------------ price */

  promoOn(id) { return this.promo[id] >= this.world.day; }
  priceLevel(type) { return this.level[type] ?? 1; }
  /** Finer crops sell for more, and lift recipes made from them a little. */
  quality(type) {
    const src = this.source(type), own = 1 + EFFECT.quality * this.count(this.keyOf(type), 'quality');
    const from = src?.ports ? src.ports.reduce((a, p) => a + this.count(this.keyOf(p.needs), 'quality') * EFFECT.recipe, 0) : 0;
    return own + from + EFFECT.display * this.count(`shelf:${type}`, 'display');
  }
  price(type, lv = this.priceLevel(type)) {
    return Math.max(1, Math.round(this.def.prices[type] * this.k * PRICES[lv].mult * this.quality(type) * (this.news?.types.includes(type) ? NEWS_WANT.price : 1) * (this.promoOn('discount') ? 0.8 : 1)));
  }
  /** Extra stars' worth of goodwill towards a price, thanks to the news. */
  craving(type) { const n = this.news; return !n ? 0 : n.types.includes(type) ? NEWS_WANT.star : !n.types.length && n.crowd > 1 ? NEWS_WANT.crowd : 0; }
  /** Chance that a shopper finds `type` too expensive. */
  refusal(type, lv = this.priceLevel(type)) {
    const star = clamp(this.rep + this.craving(type) + (this.promoOn('discount') ? 1 : 0), 1, 5) - 1, i = Math.min(3, Math.floor(star)), r = REFUSE[lv];
    return r[i] + (r[i + 1] - r[i]) * (star - i);
  }
  refuses(type) { return this.world.has('stars') && Math.random() < this.refusal(type); }

  /* ---------------------------------------------------------------- shoppers */

  get news() { return this.world.newsFor(this.world.day); }
  patience(rush) {
    if (!this.world.has('stars')) return 90;
    const chatty = this.workers.some((w) => w.trait === 'chatty' && !w.dayOff && (w.atTill || w.job?.k === 'stock' || w.manager));
    return MARKET.patience * this.world.rules.patience * (rush ? 0.75 : 1) * (chatty ? 1.3 : 1);
  }
  weight(type) {
    return PRICES[this.priceLevel(type)].want * (1 + EFFECT.sign * this.count(`shelf:${type}`, 'sign')) * (this.news?.types.includes(type) ? this.news.boost : 1);
  }
  makeOrder() {
    const all = Object.keys(this.shelves), open = all.filter((t) => this.shelves[t].count || this.canMake(t)), types = open.length ? open : all;
    const pickOne = (skip) => { const list = types.filter((t) => t !== skip); let r = Math.random() * list.reduce((a, t) => a + this.weight(t), 0); for (const t of list) if ((r -= this.weight(t)) <= 0) return t; return list[0]; };
    const n = (type) => 1 + (Math.random() < clamp(0.45 + PRICES[this.priceLevel(type)].extra, 0, 1));
    if (this.world.day === 1 && this.stats.served < 4) return [{ type: types[0], n: 2, got: 0 }];
    const a = pickOne(), out = [{ type: a, n: n(a), got: 0 }];
    if (types.length > 1 && Math.random() < 0.42) { const b = pickOne(a); out.push({ type: b, n: n(b), got: 0 }); }
    return out;
  }
  /** Shoppers per second right now. */
  arrival() {
    const shelves = Object.keys(this.shelves).length;
    const crowd = (0.55 + 0.15 * this.rep) * (0.42 + 0.116 * shelves) * (this.news?.crowd ?? 1) * (this.promoOn('posters') ? 1.3 : 1) * (this.promoOn('discount') ? 1.4 : 1);
    return MARKET.shoppers * crowd / (CLOSING - 4);
  }

  /* --------------------------------------------------------------- bookkeeping */

  wanted(o) { add(this.today.want, o.type, o.n); }
  sold(type) { add(this.today.sold, type); }
  made(type) { add(this.today.made, type); }
  missed(o, why) { add(this.today[why === 'price' ? 'pricey' : 'missed'], o.type, o.n - o.got); }
  /** A shopper left with nothing. */
  lost(c, why) {
    c.mood = 'sad'; c.look.sad = true;
    this.today.lost[why]++;
    this.rate(MARKET.lose[why] * (why === 'empty' && c.wants.some((o) => this.priceLevel(o.type) === 0) ? MARKET.forgive : 1));
    if (c.rush) this.bus?.result(this, false);
  }
  checkout(c) {
    const pay = Math.round(c.total * (c.rush ? 1.3 : 1) * (1 + this.register.tips));
    this.stats.served++; this.today.served++;
    this.today.earned += pay;
    const cheap = c.wants.some((o) => o.got && this.priceLevel(o.type) === 0) ? MARKET.bargain : 1;
    this.rate(c.why ? MARKET.partial : (c.waited < 5 ? MARKET.gainQuick : MARKET.gain) * cheap);
    if (c.rush) this.bus?.result(this, true);
    this.cash.pay(this, pay, c.x, c.y - 24);
  }
  /** Reputation moves less the closer it already is to the end of the scale. */
  rate(v) {
    if (!this.world.has('stars')) return;
    if (v > 0) v *= clamp((5.15 - this.rep) / 2.4, 0.06, 1.4) * (this.promoOn('samples') ? 2 : 1); else v *= clamp((this.rep - 0.7) / 2.3, 0.15, 1.5);
    // While the lessons last, nothing can go badly wrong.
    this.rep = clamp(this.rep + v, this.world.day < 6 && !this.world.tut.skipped ? 2 : 1, 5);
  }
  startPromo(id) {
    const cost = this.promoCost(id), day = this.world.phase === 'morning' ? this.world.day : this.world.day + 1;
    if (this.promo[id] >= day || this.world.money < cost) return false;
    this.world.spend(cost, this);
    this.promo[id] = day + (id === 'posters' ? 1 : 0);
    return true;
  }
  promoCost(id) { return Math.round(PROMOS[id].cost * this.k / 5) * 5; }

  /** Extra goods worth ordering for a day with news: { type: number }, or null. */
  stockPlan(day) {
    const n = this.world.newsFor(day);
    if (!n || (!n.types.length && n.crowd <= 1)) return null;
    const types = Object.keys(this.shelves).filter((t) => !n.types.length || n.types.includes(t)), out = {};
    for (const t of types) out[t] = Math.min(STOCK.each, Math.round(STOCK.items / types.length));
    return types.length ? out : null;
  }
  stockCost(day) { const p = this.stockPlan(day); return p ? Math.round(Object.keys(p).reduce((a, t) => a + p[t] * this.def.prices[t], 0) * this.k * STOCK.cost / 5) * 5 : 0; }
  /** The crates arrive when the shop opens. */
  openStock(day) { const p = this.promo.stock >= day && this.stockPlan(day); for (const t in p || {}) this.shelves[t].back = p[t]; }

  /** Notes, a few times a second, what every building is waiting for. */
  diagnose(dt) {
    const d = this.today.diag, note = (id, k) => { (d[id] ||= {})[k] = (d[id][k] || 0) + dt; };
    for (const t in this.plots) { const p = this.plots[t]; note(t, p.ripeCount > p.crops.length * 0.45 ? 'full' : 'run'); }
    for (const m of this.machines) {
      const starved = m.ports.find((p) => !p.count);
      note(m.makes, m.output >= m.outCap - 1 ? 'full' : starved ? 'starve' : 'run');
      if (starved && m.output < m.outCap - 1) note(m.makes, `no:${starved.needs}`);
    }
    for (const t in this.shelves) { const s = this.shelves[t]; note(`shelf:${t}`, s.space < 2 ? 'full' : s.count ? 'run' : 'starve'); }
    note('till', !this.queue.length ? 'free' : this.queue.length > 5 ? 'full' : 'run');
  }
  /** Why a building does not produce more, from a day's notes. */
  holdBack(type, day = this.yesterday || this.today) {
    const d = day.diag[type] || {}, total = Object.keys(d).reduce((a, k) => a + (k.startsWith('no:') ? 0 : d[k]), 0) || 1, src = this.source(type);
    const part = (k) => (d[k] || 0) / total;
    if (!src) return { why: 'none' };
    if (src.locked) return { why: 'locked' };
    if (part('full') > 0.4) return { why: 'carry' };
    if (src.ports && part('starve') > 0.33) {
      const needs = src.ports.map((p) => p.needs).sort((a, b) => (d[`no:${b}`] || 0) - (d[`no:${a}`] || 0))[0], up = this.holdBack(needs, day);
      return { why: up.why === 'carry' ? 'feed' : 'short', needs };
    }
    return { why: src.ports ? 'slow' : 'small' };
  }
}

/* -------------------------------------------------------------------- news */

export const findNews = (id) => NEWS.find((n) => n.id === id);
/** Picks tomorrow-but-one's news, or nothing. Only news that concerns goods you sell. */
export function rollNews(world, day) {
  if (Math.random() > NEWS_CHANCE + (world.valley ? 0.2 : 0)) return;
  const goods = new Set(world.farms.flatMap((f) => Object.keys(f.shelves))), recent = world.news.slice(-3).map((n) => n.id);
  const list = NEWS.filter((n) => !recent.includes(n.id) && (n.set !== 2 || world.valley) && (!n.types.length || n.types.filter((t) => goods.has(t)).length >= 1));
  if (list.length) world.news.push({ day, id: list[Math.floor(rand(0, list.length))].id });
}
