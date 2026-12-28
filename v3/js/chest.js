// What belongs to the player and not to a farm: Rose's travel fund and what it bought.
// It rides along on the truck, so it lasts for the whole journey.

import { GEAR, HOMES, TOWN } from './rules.js';

const whole = (v, max = 1e9) => (Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);

export class Chest {
  /** What a farm bought with its own money goes back when that farm is given up before the goal,
      because the money comes back too. Later steps of the same machine are paid back to the fund. */
  undo(tab) {
    for (const x of tab) if (x.kind === 'toy' && x.from === 'farm') delete this.toys[x.id];
    for (const x of tab) if (x.kind === 'town' && x.from === 'farm') delete this.town[x.id];
    for (const kind in this.own) {
      const first = tab.find((x) => x.kind === kind && x.from === 'farm');
      if (!first || this.own[kind] < first.level) continue;
      for (const x of tab) if (x.kind === kind && x.level >= first.level && x.from === 'fund') this.fund += x.cost;
      this.own[kind] = first.level - 1;
    }
  }
  constructor(s) {
    s = s && typeof s === 'object' ? s : {};
    this.fund = whole(s.fund);
    this.own = { house: whole(s.own?.house, HOMES.length) };
    for (const k in GEAR) this.own[k] = whole(s.own?.[k], GEAR[k].levels.length);
    this.town = {};                  // gifts to the towns along the road
    for (const st in TOWN) for (const id in TOWN[st]) if (s.town?.[id] === true) this.town[id] = true;
    this.toys = {};                  // things from Rose's catalog, and where each one stands
    for (const k in s.toys || {}) if (/^[a-z]{1,12}$/.test(k) && typeof s.toys[k] === 'string') this.toys[k] = s.toys[k].slice(0, 12);
    this.gold = {};                  // the last day in each level on which a prize went into the fund
    this.finds = {};                 // rare things from the sea, and how many of each
    for (const k in s.finds || {}) if (/^[a-z]{1,12}$/.test(k)) this.finds[k] = whole(s.finds[k], 999);
    this.full = !!s.full;            // the collection was complete and paid for
    for (const k in s.gold || {}) this.gold[k] = whole(s.gold[k], 9999);
  }
  pack() { return { fund: this.fund, own: this.own, toys: this.toys, town: this.town, gold: this.gold, finds: this.finds, full: this.full }; }

  /** A prize for the fund. Each day of a level pays once, so starting again never pays twice. */
  prize(n, key, day) {
    if ((this.gold[key] || 0) >= day) return false;
    this.gold[key] = day;
    this.fund += n;
    return true;
  }
}
