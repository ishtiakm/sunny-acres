// Loans, weekly payments and what happens when one is missed. World inherits from Bank.
// A loan is simply what is still owed and over how many weeks: the weekly payment follows.

import { BANK, DAY, FIRST_DUE, VALLEY_PAY, WEEK } from './rules.js';

export class Bank {
  setupBank() {
    this.loans = [];
    this.arrears = 0;                 // missed payments and late fees
    this.misses = 0;                  // in a row
    this.missed = 0;                  // ever
    this.choosing = false;            // the player still has to pick a building to lock
    this.lost = null;                 // a farm the bank took, kept as it was
  }
  get payRate() { return this.rules.pay * (1 + this.valley * VALLEY_PAY); }
  firstLoan() { this.loans.push({ farm: 0, owed: Math.round(BANK.start.owed * this.payRate / 10) * 10, weeks: BANK.start.weeks, from: 2 }); }

  /* -------------------------------------------------------------- questions */

  week(day = this.day) { return Math.ceil(day / WEEK); }
  /** The day on whose evening the next payment falls. */
  get dueDay() { return Math.max(FIRST_DUE, this.week() * WEEK); }
  get daysLeft() { return this.dueDay - this.day; }
  weeklyOf(l) { return Math.ceil(l.owed / Math.max(1, l.weeks)); }
  /** Everything to be paid on the next due day. */
  get due() { const w = this.week(this.dueDay); return this.arrears + this.loans.reduce((a, l) => a + (l.from <= w ? this.weeklyOf(l) : 0), 0); }
  get debt() { return this.arrears + this.loans.reduce((a, l) => a + l.owed, 0); }
  /** Profit per day lately, before building anything. */
  get dailyProfit() { const h = this.history.slice(-3); return h.length ? h.reduce((a, d) => a + d.earned - d.wages, 0) / h.length : 0; }
  /** Tonight's wages for the part of the day that is already worked, so nobody counts that money twice. */
  get wagesOwed() { return this.phase === 'day' ? Math.round(this.farms.reduce((a, f) => a + f.workers.reduce((b, w) => b + w.wage, 0), 0) * Math.min(1, this.t / DAY)) : 0; }
  /** 'ok', 'tight' or 'short', assuming the next days go like the last ones. */
  get track() {
    const left = Math.max(0, this.daysLeft + (this.phase === 'evening' ? 0 : 1 - this.t / DAY)), have = this.money - this.wagesOwed, v = have + left * this.dailyProfit * 0.95;
    return have >= this.due || v >= this.due * 1.15 ? 'ok' : v >= this.due * 0.9 ? 'tight' : 'short';
  }

  /* --------------------------------------------------------------- payments */

  /** Extra money for the bank: first what was missed, then a loan. Early money saves a little. */
  payExtra(amount, farm) {
    amount = Math.min(Math.floor(amount), this.money);
    if (amount <= 0) return 0;
    if (this.arrears > 0) {
      const a = Math.min(amount, this.arrears);
      this.arrears -= a; this.money -= a;
      if (!this.arrears) this.caughtUp();
      return a;
    }
    const l = this.loans.find((x) => x.farm === farm) || this.loans[0];
    if (!l) return 0;
    const a = Math.min(amount, Math.ceil(l.owed / BANK.early));
    this.money -= a;
    l.owed = Math.max(0, l.owed - Math.floor(a * BANK.early));
    if (l.owed < 1) this.paidOff(l);
    return a;
  }
  caughtUp(quiet) {
    this.misses = 0; this.choosing = false;
    for (const f of this.farms) f.unlockAll();
    if (!quiet) this.events.push({ type: 'caughtUp' });
  }
  paidOff(l) {
    this.loans.splice(this.loans.indexOf(l), 1);
    this.events.push({ type: 'paidOff', farm: l.farm });
    if (!this.loans.length && !this.arrears && this.farms.length === 4 && !this.won) { this.won = this.day; this.events.push({ type: 'ending' }); }
  }

  /** The evening of a due day. Returns what happened, for the report. */
  settle() {
    const due = this.due, wk = this.week();
    if (this.day < FIRST_DUE || this.day % WEEK || !due) return null;
    const run = this.loans.filter((l) => l.from <= wk);
    if (this.money >= due) {
      const late = this.arrears;
      this.money -= due; this.arrears = 0;
      for (const l of [...run]) { l.owed -= this.weeklyOf(l); l.weeks--; if (l.owed < 1) this.paidOff(l); }
      if (this.misses || late) this.caughtUp();
      return { kind: 'paid', due };
    }
    this.misses++; this.missed++;
    if (!this.rules.harsh) {
      // Cozy: nothing is ever taken. The second miss simply stretches the loan.
      this.carry(run, due, 0);
      if (this.misses > 1) { this.stretch(); return { kind: 'longer', due }; }
      return { kind: 'late', due, fee: 0 };
    }
    const fee = Math.round(due * BANK.lateFee);
    this.carry(run, due, fee);
    if (this.misses === 1) return { kind: 'late', due, fee };
    if (this.misses === 2) { this.choosing = this.lockable().length > 0; return { kind: 'lock', due, fee }; }
    if (this.farms.length > 1) { const f = this.takeFarm(); return { kind: 'taken', due, farm: f }; }
    this.stretch();
    return { kind: 'longer', due };
  }
  carry(run, due, fee) { for (const l of run) { l.owed -= this.weeklyOf(l); l.weeks--; } this.loans = this.loans.filter((l) => l.owed >= 1); this.arrears = due + fee; }
  /** A longer loan with smaller payments, with everything missed folded into it. */
  stretch() {
    let l = this.loans.find((x) => x.farm === 0) || this.loans[0];
    if (!l) this.loans.push(l = { farm: 0, owed: 0, weeks: 0, from: 2 });
    l.owed += this.arrears; l.weeks += BANK.longer;
    this.arrears = 0;
    this.caughtUp(true);
  }

  /** Buildings the bank may lock: anything except a farm's first field. */
  lockable() { return this.farms.flatMap((f) => [...Object.keys(f.plots).filter((t) => t !== f.def.order[0]), ...f.machines.map((m) => m.id)].filter((k) => !f.building(k).locked).map((key) => ({ farm: f, key }))); }
  lock(farm, key) {
    if (!this.choosing || !this.lockable().some((x) => x.farm === farm && x.key === key)) return false;
    farm.building(key).locked = true;
    this.choosing = false;
    return true;
  }
  /** Third miss: the newest farm goes back to the bank, together with its loan. */
  takeFarm() {
    const f = this.farms[this.farms.length - 1];
    for (const w of [...f.workers]) { f.remove(w); this.returning.push(w.pack()); }
    if (this.farm === f) this.travel(this.farms.length - 2);
    f.unlockAll();
    this.lostName = f.def.name;
    this.lost = f.serialize();
    this.farms.pop();
    this.loans = this.loans.filter((l) => l.farm !== f.index);
    this.arrears = 0;
    this.caughtUp(true);
    this.landChanged();
    return f.index;
  }

  /* -------------------------------------------------------------- new farms */

  /** The next farm that could be bought, or null. */
  get nextFarm() { return this.farms.length < 4 ? this.farms.length : null; }
  offer(kind) {
    const i = this.nextFarm, o = BANK[kind];
    if (i === null) return null;
    const price = Math.round(BANK.farms[i] * this.payRate * (this.lost ? BANK.buyBack : 1) / 50) * 50, down = Math.round(price * o.down / 10) * 10;
    const owed = Math.round((price - down) * (1 + o.fee) / 10) * 10;
    return { farm: i, kind, name: o.name, price, down, owed, weeks: o.weeks, weekly: Math.ceil(owed / o.weeks), back: !!this.lost };
  }
  openFarm(kind) {
    const o = this.offer(kind);
    if (!o || this.money < o.down || this.arrears) return false;
    this.money -= o.down;
    this.farms[0].today.spent += o.down;
    // The first payment for a new farm falls at the end of the following week.
    this.loans.push({ farm: o.farm, owed: o.owed, weeks: o.weeks, from: this.week() + 1 });
    const save = this.lost;
    this.lost = null;
    this.addFarm(save);
    this.events.push({ type: 'newFarm', farm: o.farm, back: o.back });
    return true;
  }
}
