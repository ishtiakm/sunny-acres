// The three parts of a day, the clock of the market, and everything about pay. World inherits from Days.
//
// morning  the player walks, builds and shops. Nothing else happens.
// day      the market is open and everything runs. It ends at sunset, or when the player closes early.
// evening  the same calm as in the morning, with the lamps on, for as long as the player likes.

import { Bank } from './bank.js';
import { clamp } from './entities.js';
import { newDay } from './market.js';
import { candidate, fairWage } from './staff.js';
import { HIRE, CRATES, FAIR_TIME, GROWING, MANAGER, MARKET_TIME, MOOD, PERKS, POSTERS, QUIET, STAFF, STORE, TEAM, UNIT } from './rules.js';

/** Parts of the game that cost money are never locked. Rose only waits with the explanation. */
const FREE = {
  upgrade: (w) => !w.guided, staff: (w) => !w.guided, repairs: (w) => !w.guided,
  shop: (w) => !w.guided && (w.day > 1 || w.phase === 'evening'),
  signs: (w) => w.day >= 2, loan: (w) => w.day >= 3, merchant: (w) => w.day >= 5,
};

export class Days extends Bank {
  setupDays() {
    this.day = 1;
    this.t = 0;                       // seconds since the market opened
    this.phase = 'day';               // morning, day (the market is open) or evening
    this.len = 0;                     // how long this market is, fixed when it opens
    this.open = 0;                    // seconds that all markets together were open
    this.moon = false;                // the player looks at the farm by night
    this.unlocks = new Set();         // what this player has met so far on the journey
    this.fairDay = 0;                 // the day of the next (or last) fair
    this.paused = false;
    this.speed = 1;
    this.hold = false;                // the clock waits while somebody tells a story
    this.history = [];
    this.report = null;
    this.pool = [];
    this.returning = [];
    this.posters = 0;                 // the day on which posters hang in town
    this.ordered = {};                // crates that arrive on a certain day
    this.lv = { earned: 0, served: 0, lost: 0, kids: 0, sold: {} };   // everything since the first day
  }
  /** Whether the player already knows a part of the game. */
  has(part) { return this.unlocks.has(part) || !!FREE[part]?.(this); }
  unlock(part) { if (this.unlocks.has(part)) return false; this.unlocks.add(part); this.events.push({ type: 'new', part }); return true; }
  /** People walk, lamps glow and animals play, in every part of the day. */
  get running() { return !this.paused && !this.show; }
  /** Shoppers come, crops grow and workers work: only while the market is open. */
  get trading() { return this.phase === 'day' && this.running; }
  get calmTime() { return this.phase !== 'day'; }
  /** The very first loaves have no clock. */
  get guided() { return !this.unlocks.has('market'); }
  get eventOn() { return this.fairDay === this.day && this.phase !== 'evening'; }
  /** The market that is open now, or else the next one. */
  get dayLen() { return this.phase === 'day' && this.len ? this.len : this.lengthOf(this.day + (this.phase === 'evening')); }
  /** The quiet end of the market, in seconds, and the moment from which nobody new arrives. */
  get quietLen() { return this.eventOn ? 8 : Math.min(QUIET.time, this.dayLen * QUIET.part); }
  get lastCall() { return this.quietLen + QUIET.before; }
  get quiet() { return this.phase === 'day' && !this.guided && this.t > this.dayLen - this.quietLen; }
  lengthOf(day) { return this.fairDay === day ? FAIR_TIME : day === 1 ? GROWING.market[0] : Math.max(GROWING.market[day - 1] || MARKET_TIME, GROWING.goods[this.farm ? Object.keys(this.farm.shelves).length : 1] || MARKET_TIME); }

  /* ------------------------------------------------------------------ staff */

  get dailyProfit() { const h = this.history.slice(-2); return h.length ? h.reduce((a, d) => a + d.earned - d.wages, 0) / h.length : 0; }
  /** What the next whole market will bring if sales go on like this, also when the last ones were short. */
  get perMarket() { const h = this.history.slice(-3), s = h.reduce((a, d) => a + (d.open || GROWING.market[0]), 0); return s > 20 ? h.reduce((a, d) => a + d.earned, 0) / s * this.dayLen : 0; }
  wageOf(w) { return this.has('wages') ? Math.round(w.wage * (this.farm.perk('bunkhouse') ? PERKS.bunkhouse.wages : 1)) : 0; }
  /** Wages are for the minutes that the market was really open. */
  wageBill(open = this.t) { return Math.round((this.farm.workers.reduce((a, w) => a + this.wageOf(w), 0) + (this.farm.managed && this.has('wages') ? MANAGER.wage : 0)) * open / UNIT); }
  fair(w) { return fairWage(w.skill, w.trait); }
  /** More goods need more hands, the storehouse needs two more, and every step of Rose's house has one more bed. */
  get maxStaff() { return Math.min(TEAM.ever, Math.min(TEAM.most, TEAM.start + Math.max(0, Object.keys(this.farm.shelves).length - TEAM.goods) + (this.farm.store ? STORE.team : 0)) + (this.chest?.own.house || 0) + (this.farm.perk('bunkhouse') ? PERKS.bunkhouse.staff : 0)); }
  get hireFee() { return HIRE[0] + (this.has('wages') ? 0 : HIRE[1] * this.farm.team.length); }
  /** Three new faces. Nobody shares a first name with anyone else around. */
  refreshPool() {
    this.pool = [];
    for (const k of ['field', 'kitchen', 'shop']) this.pool.push(this.newFace(k));
  }
  newFace(kind) { return candidate(this, STAFF.talent[0] + STAFF.talent[1] * this.fame, kind); }
  /** Better people hear about a farm that has been open for a while. */
  get fame() { return Math.min(5, 2 + this.day / 5); }
  /** Hires somebody for the market, or with `rest` for the restaurant. */
  hire(id, rest) {
    const c = this.pool.find((x) => x.id === id);
    const r = rest && this.farm.rest, fee = r ? r.fee : this.hireFee;
    if (!c || (r ? r.free < 1 : this.farm.team.length >= this.maxStaff) || this.money < fee) return null;
    this.spend(fee);
    const at = this.pool.indexOf(c), best = Object.keys(c.skill).sort((a, b) => c.skill[b] - c.skill[a])[0], x = this.farm.join(c);
    if (r) r.welcome(x);
    this.mark('hired');
    // The next applicant is already waiting at the gate.
    this.pool.splice(at, 1); this.pool.splice(at, 0, this.newFace(best));
    return x;
  }
  letGo(w) { this.spend(Math.min(this.money, Math.round(this.wageOf(w) * this.t / UNIT) * (this.phase === 'day'))); this.farm.remove(w); }

  /* -------------------------------------------------------------------- pay */

  /** Sets a new wage. An earlier "No" is forgotten at once, also when they meet in the middle. */
  setPay(w, wage) {
    wage = Math.round(wage);
    const up = wage > w.wage, made = w.denied || w.asks;
    if (!up) return false;
    w.mood = clamp(made ? Math.max(w.mood + MOOD.yes, wage >= made ? 72 : 60) : w.mood + Math.min(MOOD.yes, 4 + (wage / w.wage - 1) * 80), 0, 100);
    w.wage = wage; w.asks = 0; w.denied = 0; w.warned = false; w.happyT = 3;
    return true;
  }
  refuse(w) { if (!w.asks) return; w.denied = w.asks; w.asks = 0; w.mood = Math.max(0, w.mood + MOOD.no); }

  /* ------------------------------------------------------------------ clock */

  tick(dt) {
    if (this.guided || this.hold) return;
    this.t += dt; this.open += dt;
    if (this.t >= this.dayLen) this.sunset();
  }

  /** Closing time, at sunset or when the player closes early. Everything about this market is settled here, once. */
  sunset(early) {
    if (this.phase !== 'day' || this.guided) return false;
    const f = this.farm, d = f.today, open = this.t;
    this.dayLenAt = this.dayLen;
    f.openSite();                    // what is being built counts as finished
    this.phase = 'evening'; this.moon = false;
    this.endSurprise(); this.wave = null; this.express = null;
    this.cars.close(); this.landAll(); this.clearRoad(); f.close(); this.landAll();
    f.cash.bank(f);
    d.wages = this.wageBill(open);
    const unpaid = Math.max(0, d.wages - this.money);
    this.money -= d.wages - unpaid;
    if (unpaid) for (const w of f.workers) w.mood = Math.max(20, w.mood + MOOD.unpaid);
    this.history.push({ day: this.day, earned: d.earned, wages: d.wages, spent: d.spent, served: d.served, open: Math.round(open) });
    this.history = this.history.slice(-10);
    const posts = this.post?.(open / MARKET_TIME) || [];
    for (const p of posts) this.chest.fund += p.n;
    this.sea?.night(this, d);
    const trial = f.storeNight();
    this.contractNight();
    const stars = this.bookNight();
    this.levelNight(early);
    const fair = this.fairNight(d), pay = this.settle(), more = this.review?.(d);
    this.report = { more, fair, stars, tickets: d.tickets, cars: { full: d.carsFull, part: d.carsPart, pay: d.carsPay }, tables: d.tables, tips: d.tips, tablePay: d.tablePay, early: !!early, spent: d.spent, day: this.day, earned: d.earned, wages: d.wages, unpaid, served: d.served, lost: d.lost.empty + d.lost.queue + d.lost.price, half: d.half, halfPay: d.halfPay, trial, pay, money: this.money, notes: [], posts };
    this.sleep();
    this.events.push({ type: 'sunset' });
    return true;
  }

  /** Skills, moods and raises. */
  sleep() {
    const f = this.farm, notes = this.report.notes, cheer = this.has('skills') && f.workers.some((w) => w.trait === 'sunny' && !w.dayOff);
    for (const w of [...f.workers]) {
      const won = w.learn();
      if (won.length && this.has('skills')) { notes.push({ kind: 'star', name: w.name, skill: won[0], n: w.stars(won[0]) }); w.happyT = 3; }
      const fair = this.fair(w);
      if (!this.has('mood')) { w.wage = w.wage || fair; w.dayOff = false; w.busyT = w.workT = 0; w.days++; continue; }
      w.sleep(f, fair, cheer);
      if (w.warned && w.mood < MOOD.leaves) { notes.push({ kind: 'quit', name: w.name }); f.remove(w); continue; }
      w.warned = w.mood < 24;
    }
    // At most one person asks for a raise at a time.
    if (this.has('mood') && !f.workers.some((w) => w.asks)) {
      const w = f.workers.find((x) => !x.denied && x.days > 1 && this.fair(x) > x.wage * STAFF.raiseAt);
      if (w) { w.asks = this.fair(w); w.days = 0; }
    }
  }

  /** From the evening into the light of the next morning. */
  morning() {
    if (this.phase !== 'evening') return false;
    const f = this.farm;
    this.phase = 'morning'; this.moon = false; this.day++; this.t = 0;
    f.yesterday = f.today; f.today = newDay();
    const van = {};
    for (const t in this.ordered) if (this.ordered[t] <= this.day && f.shelves[t]) { van[t] = CRATES.news; delete this.ordered[t]; }
    if (Object.keys(van).length) this.deliver(van);
    this.refreshPool();
    this.newSky();
    this.newOffers();
    this.events.push({ type: 'morning' });
    return true;
  }
  /** Turns the sign from CLOSED to OPEN. From the evening this is one step into the next day. */
  openMarket() {
    if (this.phase === 'day') return false;
    if (this.phase === 'evening') this.morning();
    this.len = this.lengthOf(this.day);
    this.phase = 'day'; this.t = 0; this.moon = false;
    this.unlock('market');
    this.farm.early(); this.farm.manage();
    this.events.push({ type: 'open' });
    return true;
  }

  get posterCost() { return Math.max(20, Math.round(Math.max(150, (this.history.at(-1)?.earned || 0)) * POSTERS.cost / 5) * 5); }
  hangPosters() {
    if (this.posters > this.day || this.money < this.posterCost) return false;
    this.spend(this.posterCost);
    this.posters = this.day + 1;
    return true;
  }
}
