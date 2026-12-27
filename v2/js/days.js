// The clock: days, evenings and mornings, and everything that happens overnight.
// World inherits from Days.

import { Bank } from './bank.js';
import { rand } from './entities.js';
import { findNews, newDay, rollNews } from './market.js';
import { candidate, fairWage } from './staff.js';
import { DAY, DIFFICULTY, MAX_STAFF, STAFF } from './rules.js';

export class Days extends Bank {
  setupDays(mode = 'normal') {
    this.mode = DIFFICULTY[mode] ? mode : 'normal';
    this.valley = 0;
    this.day = 1;
    this.t = 0;                       // seconds into the day
    this.phase = 'day';               // day, evening or morning
    this.paused = false;
    this.speed = 1;
    this.history = [];                // the last ten days
    this.report = null;
    this.news = [];
    this.pool = [];                   // today's candidates
    this.returning = [];              // staff of a farm the bank took
    this.nextId = 1;
    this.setupBank();
  }
  get rules() { return DIFFICULTY[this.mode]; }
  get running() { return this.phase === 'day' && !this.paused; }

  /* ------------------------------------------------------------------- news */

  newsFor(day) { const n = this.has('news') && this.news.find((x) => x.day === day); return n ? findNews(n.id) : null; }
  /** News for the coming days that has already reached the farm. */
  get coming() { return this.has('news') ? this.news.filter((n) => n.day > this.day && n.from <= this.day).map((n) => ({ day: n.day, news: findNews(n.id) })) : []; }

  /* ------------------------------------------------------------------ staff */

  everyone() { return this.farms.flatMap((f) => f.workers); }
  fair(w) { return Math.round(fairWage(w.skill, w.trait, this.rules.wage) * (w.manager ? STAFF.managerPay : 1)); }
  get hireFee() { return this.gift === 'hire' ? 0 : STAFF.hireFee; }
  /** Skills of applicants rise slowly with the farm's name. */
  get talent() { return Math.min(3.7, 2.3 + this.day * 0.028 + this.valley * 0.2); }
  refreshPool() { this.pool = [candidate(this, this.talent), candidate(this, this.talent - 0.2), candidate(this, this.talent + 0.1)]; }
  hire(id, farm) {
    const list = this.pool.some((c) => c.id === id) ? this.pool : this.returning, c = list.find((x) => x.id === id);
    if (!c || farm.workers.length >= MAX_STAFF || this.money < this.hireFee) return null;
    this.spend(this.hireFee, farm);
    list.splice(list.indexOf(c), 1);
    this.mark('hired');
    return farm.join(c);
  }
  farmOf(w) { return this.farms.find((f) => f.workers.includes(w)); }
  /** Letting someone go costs one more day of pay. */
  letGo(w) { const f = this.farmOf(w); if (!f) return; this.spend(Math.min(this.money, w.wage), f); f.remove(w); }
  answerRaise(w, yes) {
    if (!w.asks) return;
    if (yes) { w.wage = w.asks; w.mood = Math.min(100, w.mood + 14); w.refused = 0; w.warned = false; } else { w.mood = Math.max(0, w.mood - 14); w.refused++; }
    w.asks = 0;
  }
  promote(w) {
    const f = this.farmOf(w), old = f.workers.find((x) => x.manager);
    if (old && old !== w) this.demote(old);
    w.manager = true; w.job = w.job2 = null; w.wage = Math.round(w.wage * STAFF.managerPay); w.drop(f);
  }
  demote(w) { if (w.manager) { w.manager = false; w.wage = Math.round(w.wage / STAFF.managerPay); } }

  /* ------------------------------------------------------------------ clock */

  /** Moves the clock. Guided days wait for the player instead of ending. */
  tick(dt) {
    this.t += dt;
    if (this.t >= 132 && this.waiting()) this.t = 132;
    if (this.t >= DAY) this.endDay();
  }

  endDay() {
    this.t = DAY;
    this.landAll();
    for (const f of this.farms) f.close();
    this.landAll();
    const r = { day: this.day, earned: 0, wages: 0, spent: 0, served: 0, lost: { empty: 0, queue: 0, price: 0 }, stars: [], unpaid: 0, farms: [], pay: null };
    for (const f of this.farms) {
      f.cash.bank(f);
      const t = f.today;
      t.wages = f.workers.reduce((a, w) => a + w.wage, 0);
      for (const k of ['earned', 'wages', 'spent', 'served']) r[k] += t[k];
      for (const k in r.lost) r.lost[k] += t.lost[k];
      r.farms.push({ i: f.index, earned: t.earned, wages: t.wages, served: t.served });
    }
    // Wages come first. If there is not enough, the rest is forgiven but remembered.
    r.unpaid = Math.max(0, r.wages - this.money);
    this.money = Math.max(0, this.money - r.wages);
    if (r.unpaid) for (const w of this.everyone()) w.mood = Math.max(0, w.mood - 18);
    this.history.push({ day: this.day, earned: r.earned, wages: r.wages, spent: r.spent, served: r.served, lost: r.lost.empty + r.lost.queue + r.lost.price });
    this.history = this.history.slice(-10);
    this.phase = 'evening';
    if (this.has('bank')) r.pay = this.settle();
    r.balance = this.money;
    this.report = r;
    this.events.push({ type: 'evening' });
  }

  /** The night passes: skills, moods, moves, raises, news and new candidates. */
  morning() {
    if (this.phase !== 'evening' || this.choosing) return false;
    this.phase = 'morning';
    this.day++;
    this.t = 0;
    const notes = this.notes = [];    // what happened overnight, for the planning card
    for (const f of this.farms) {
      const cheer = f.workers.some((w) => w.trait === 'sunny' && !w.dayOff);
      for (const w of [...f.workers]) {
        for (const k of w.learn()) { notes.push({ kind: 'star', id: w.id, skill: k }); w.happyT = 3; }
        const fair = this.fair(w);
        w.sleep(f, fair, cheer);
        if (!this.has('mood')) { w.mood = Math.max(55, w.mood); continue; }
        if (w.asks) w.mood = Math.max(0, w.mood - 4);
        else if (w.days > 3 && fair > w.wage * STAFF.raiseAt && Math.random() < 0.4) w.asks = fair;
        if (w.warned && w.mood < 28) { notes.push({ kind: 'quit', name: w.name }); f.remove(w); continue; }
        w.warned = w.mood < 20 || (w.refused > 1 && w.mood < 45);
      }
      f.yesterday = f.today;
      f.today = newDay();
    }
    for (const f of this.farms) for (const w of [...f.workers]) {
      const to = w.moveTo === null ? null : this.farms[w.moveTo];
      w.moveTo = null;
      if (to && to !== f && to.workers.length < MAX_STAFF) { const d = w.pack(); f.remove(w); to.join({ ...d, job: null, job2: null }); }
    }
    this.refreshPool();
    this.unlockFeatures();
    this.news = this.news.filter((n) => n.day >= this.day);
    if (this.has('news')) {
      for (let d = this.day + 1; d <= this.day + 2; d++) if (d > (this.newsTo || 0)) { this.newsTo = d; const n = this.news.length; rollNews(this, d); if (this.news.length > n) this.news[n].from = d - (rand(0, 1) < 0.6 ? 2 : 1); }
    }
    this.events.push({ type: 'morning' });
    return true;
  }
  /** Orders extra crates for a day with news, on every farm that sells the wanted goods. */
  stockCost(day) { return this.farms.reduce((a, f) => a + (f.promo.stock >= day ? 0 : f.stockCost(day)), 0); }
  stockUp(day) {
    const cost = this.stockCost(day);
    if (!cost || this.money < cost) return false;
    for (const f of this.farms) if (f.promo.stock < day && f.stockPlan(day)) { this.spend(f.stockCost(day), f); f.promo.stock = day; }
    return true;
  }
  startDay() { if (this.phase !== 'morning') return; this.phase = 'day'; for (const f of this.farms) f.openStock(this.day); this.paused = false; this.mark('started'); }
}
