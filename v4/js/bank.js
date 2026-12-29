// Ms. Penny's small loans. Nobody has to take one: she offers it when somebody wants something bigger than their
// money. She waits when a payment is missed, and never takes anything away. World inherits from Bank.

import { BANK } from './rules.js';

export class Bank {
  setupBills() { this.bills = []; this.loans = 0; }

  /** The loan that is still open, or null. */
  get bill() { return this.bills.find((b) => !b.paid) || null; }
  get due() { return this.bill?.amount || 0; }
  /** How many more sunsets until the payment, counted with the market that is open or comes next. */
  get marketsLeft() { return this.bill ? Math.max(1, this.bill.day - this.day + (this.phase === 'evening' ? 0 : 1)) : 0; }
  /** Wages that will be paid tonight. */
  get wagesTonight() { return this.wageBill(this.dayLen); }

  /** What she would lend now: a small share of what one market really brings. The first loan is tiny. */
  get loanOffer() {
    const m = this.perMarket, share = this.loans ? BANK.later : BANK.first;
    if (this.bill || this.eventOn || m < 60) return null;
    const get = Math.max(20, Math.floor(m * share / 10) * 10);
    return { get, back: get + Math.max(2, Math.round(get * BANK.price)), markets: BANK.markets };
  }
  borrow() {
    const o = this.loanOffer;
    if (!o) return false;
    this.loans++;
    this.money += o.get;
    this.bills = [{ day: this.day + o.markets - (this.phase === 'evening' ? 0 : 1), amount: o.back, late: false, paid: false, tries: 0 }];
    this.events.push({ type: 'loan', ...o });
    return true;
  }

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
    b.day = this.day + 1;
    if (++b.tries >= BANK.tries) { b.paid = true; this.events.push({ type: 'forgive' }); return { kind: 'forgive', amount: b.amount }; }
    const fee = b.late ? 0 : Math.max(1, Math.round(b.amount * BANK.fee));
    b.late = true; b.amount += fee;
    this.events.push({ type: 'late', fee });
    return { kind: 'late', amount: b.amount, fee };
  }
}
