// Ms. Penny's payments. Each level lists what is due and when. World inherits from Bank.
// Nobody gets stuck: after a miss there is one more day, and in the end she lets it go.

import { BANK } from './rules.js';

export class Bank {
  /** The level says what is due at least. From Texas on, a farm that does well pays its loan back
      faster: every payment is a fixed share (smaller in the first two levels of a state) of the money the farm can have by then. `pace` is what it
      earned per day in the level before. */
  setupBills(level, money = 0, pace = 0) {
    let gone = 0;
    this.bills = level.pay.map(([day, least]) => {
      const have = money + pace * day - gone, amount = level.abs > 5 && pace ? Math.max(least, Math.round(have * BANK.share[level.n > 2 ? 1 : 0] / 10) * 10) : least;
      gone += amount;
      return { day, amount, late: false, paid: false, tries: 0 };
    });
  }

  /** The payment that comes next, or null when everything is paid. */
  get bill() { return this.bills.find((b) => !b.paid) || null; }
  get due() { return this.bill?.amount || 0; }
  get daysLeft() { return this.bill ? Math.max(0, this.bill.day - this.day) : 0; }
  /** Seconds until the payment is taken. */
  get dueIn() { return this.bill ? Math.max(0, this.dayLen - this.t) + this.daysLeft * this.dayLen : 0; }
  /** Wages that will be paid tonight. */
  get wagesTonight() { return this.wageBill(); }
  /** 'ok', 'tight' or 'short', assuming the next days go like the last ones. */
  get track() {
    if (!this.bill) return 'ok';
    const day = this.dailyProfit, have = this.money + this.farm.cash.value - this.wagesTonight, v = have + day * (this.daysLeft + 1 - this.t / this.dayLen) * 0.8;
    return have >= this.due ? 'ok' : v >= this.due * 1.1 ? 'ok' : v >= this.due * 0.8 ? 'tight' : 'short';
  }
  get missed() { return this.bills.some((b) => b.late); }

  /** Paying early is always possible. */
  payNow() {
    const b = this.bill;
    if (!b || this.money < b.amount) return false;
    this.money -= b.amount;
    this.cleared(b);
    return true;
  }
  cleared(b) { b.paid = true; this.events.push({ type: 'paid', amount: b.amount, late: b.late }); }

  /** Sunset. Returns what happened, for the summary, or null when nothing was due. */
  settle() {
    const b = this.bill;
    if (!b || b.day > this.day) return null;
    if (this.money >= b.amount) { this.money -= b.amount; this.cleared(b); return { kind: 'paid', amount: b.amount }; }
    if (!b.late) {
      const fee = Math.max(2, Math.round(b.amount * BANK.fee));
      b.late = true; b.amount += fee; b.day = this.day + 1;
      this.events.push({ type: 'late', fee });
      return { kind: 'late', amount: b.amount, fee };
    }
    // Still short: she takes what can be spared, and after a few tries she tears the bill up.
    const part = Math.max(0, this.money - BANK.keep);
    this.money -= part; b.amount -= part; b.day = this.day + 1;
    if (++b.tries >= BANK.tries) { b.paid = true; this.events.push({ type: 'forgive' }); return { kind: 'forgive', amount: part }; }
    this.events.push({ type: 'part' });
    return { kind: 'part', amount: part };
  }
}
