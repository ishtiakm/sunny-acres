// The clock, the short night, goals and stars, and everything about pay. World inherits from Days.

import { Bank } from './bank.js';
import { clamp, rand } from './entities.js';
import { newDay } from './market.js';
import { candidate, fairWage } from './staff.js';
import { CRATES, DAY, FEATURES, MAX_STAFF, MOOD, NIGHT, PERKS, POSTERS, STAFF, SURPRISE } from './rules.js';

export class Days extends Bank {
  setupDays() {
    this.day = 1;
    this.t = 0;                       // seconds into the day
    this.phase = 'day';               // day, night or done
    this.won = 0;                     // the stars of this visit, once the goal is reached and paid
    this.wonIn = 'day';
    this.staying = false;             // the player stays a while after winning
    this.nightT = 0;
    this.paused = false;
    this.speed = 1;
    this.hold = false;                // the clock waits while somebody tells a story
    this.history = [];
    this.report = null;
    this.pool = [];
    this.returning = [];
    this.posters = 0;                 // the day on which posters hang in town
    this.ordered = {};                // crates that arrive on a certain day
    this.lv = { earned: 0, served: 0, lost: 0, event: 0, contracts: 0, failed: 0, up: 0, kids: 0, sold: {} };
  }
  has(feature) { return this.level.abs >= (FEATURES[feature] || 1); }
  get running() { return this.phase === 'day' && !this.paused && !this.show; }
  get guided() { return !!this.level.guided && !this.farm.unlocked.has('bakery'); }

  /* ------------------------------------------------------------ the big event */

  isEvent(day) { const e = this.level.event; return !!e && !this.kept && day >= e.from && (day < e.from + e.days || !this.goalMet); }
  get eventOn() { return this.isEvent(this.day); }
  get dayLen() { return this.eventOn ? DAY * this.level.event.length : DAY; }

  /* ---------------------------------------------------------- goals and stars */

  /** How far a goal has come: [now, target]. */
  progress(g) {
    if (g.k === 'sell') return [this.lv.sold[g.type] || 0, g.n];
    if (g.k === 'cash') return [this.money, g.n];
    return [this.lv[{ serve: 'served', earn: 'earned' }[g.k] || g.k] || 0, g.n];
  }
  get goalMet() { const [a, b] = this.progress(this.level.goal); return a >= b; }
  /** Whether the third star is (still) within reach. */
  get extraOk() {
    const x = this.level.extra;
    if (x.k === 'days') return this.day <= x.n;
    if (x.k === 'lost') return this.lv.lost <= x.n;
    const [a, b] = this.progress(x);
    return a >= b;
  }
  get stars() { return 1 + (this.missed ? 0 : 1) + (this.extraOk ? 1 : 0); }
  checkGoal() {
    if (this.phase === 'done' || this.won || !this.goalMet) return;
    if (!this.reached) { this.reached = true; this.events.push({ type: 'reached' }); }
    // The last customer may drive off with the goods first. It is only for show, so sunset ends it.
    if (this.bill || (this.phase === 'day' && this.pickingUp)) return;
    this.wonIn = this.phase; this.won = this.stars;
    this.phase = 'done';
    this.events.push({ type: 'won', stars: this.won });
  }
  /** The farm runs on without a goal and without payments. */
  stay() { if (this.won && !this.staying) { this.staying = true; this.phase = this.wonIn; } }

  /* ------------------------------------------------------------------ staff */

  get dailyProfit() { const h = this.history.slice(-2); return h.length ? h.reduce((a, d) => a + d.earned - d.wages, 0) / h.length : 0; }
  wageOf(w) { return this.has('wages') ? Math.round(w.wage * (this.farm.perk('bunkhouse') ? PERKS.bunkhouse.wages : 1)) : 0; }
  wageBill() { return this.farm.workers.reduce((a, w) => a + this.wageOf(w), 0); }
  fair(w) { return fairWage(w.skill, w.trait); }
  get maxStaff() { return MAX_STAFF + (this.farm.perk('bunkhouse') ? PERKS.bunkhouse.staff : 0); }
  get hireFee() { return this.has('wages') ? 40 : 40 + 25 * this.farm.workers.length; }
  /** Three new faces. Nobody shares a first name with anyone else around. */
  refreshPool() {
    this.pool = [];
    const kinds = ['field', 'kitchen', 'shop'], level = STAFF.talent[0] + STAFF.talent[1] * this.level.abs;
    for (const k of kinds) this.pool.push(candidate(this, level, k));
  }
  hire(id) {
    const c = this.pool.find((x) => x.id === id);
    if (!c || this.farm.workers.length >= this.maxStaff || this.money < this.hireFee) return null;
    this.spend(this.hireFee);
    this.pool.splice(this.pool.indexOf(c), 1);
    this.mark('hired');
    return this.farm.join(c);
  }
  letGo(w) { this.spend(Math.min(this.money, this.wageOf(w))); this.farm.remove(w); }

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
    this.t += dt;
    if (this.t >= this.dayLen) this.endDay();
  }

  endDay() {
    this.t = this.dayLen;
    const f = this.farm, d = f.today;
    this.endSurprise();
    this.landAll(); this.clearRoad(); f.close(); this.landAll();
    f.cash.bank(f);
    d.wages = this.wageBill();
    const unpaid = Math.max(0, d.wages - this.money);
    this.money -= d.wages - unpaid;
    if (unpaid) for (const w of f.workers) w.mood = Math.max(20, w.mood + MOOD.unpaid);
    this.history.push({ day: this.day, earned: d.earned, wages: d.wages, spent: d.spent, served: d.served });
    this.history = this.history.slice(-10);
    this.phase = 'night'; this.nightT = 0;
    const pay = this.settle(), posts = this.post?.() || [];
    for (const p of posts) this.chest.fund += p.n;
    this.sea?.night(this, d);
    this.contractNight();
    const more = this.review?.(d);
    this.report = { more, spent: d.spent, day: this.day, earned: d.earned, wages: d.wages, unpaid, served: d.served, lost: d.lost.empty + d.lost.queue + d.lost.price, spoiled: d.spoiled, pay, money: this.money, notes: [], posts };
    this.sleep();
    this.events.push({ type: 'night' });
    this.checkGoal();
  }

  /** Skills, moods and raises. Everything happens while the summary is on the screen. */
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

  morning() {
    if (this.phase !== 'night') return;
    const f = this.farm;
    this.phase = 'day'; this.day++; this.t = 0; this.reading = false;
    this.surpriseAt = rand(...SURPRISE.at);
    f.yesterday = f.today; f.today = newDay();
    const van = {};
    for (const t in this.ordered) if (this.ordered[t] === this.day && f.shelves[t]) { van[t] = CRATES.news; delete this.ordered[t]; }
    if (Object.keys(van).length) this.deliver(van);
    this.refreshPool();
    this.newSky();
    this.newOffers();
    this.events.push({ type: 'morning' });
  }
  night(dt) { if (this.reading) return; this.nightT += dt; if (this.nightT >= NIGHT) this.morning(); }

  get posterCost() { return Math.max(20, Math.round(Math.max(150, (this.history.at(-1)?.earned || 0)) * POSTERS.cost / 5) * 5); }
  hangPosters() {
    if (this.posters > this.day || this.money < this.posterCost) return false;
    this.spend(this.posterCost);
    this.posters = this.day + 1;
    return true;
  }
}
