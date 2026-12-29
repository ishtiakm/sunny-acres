// What belongs to the player and not to a farm: Rose's travel fund and what it bought.
// It rides along on the truck, so it lasts for the whole journey.

import { GEAR, HOMES, TOWN } from './rules.js';

const whole = (v, max = 1e9) => (Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);

export class Chest {
  constructor(s) {
    s = s && typeof s === 'object' ? s : {};
    this.fund = whole(s.fund);
    this.own = { house: whole(s.own?.house, HOMES.length) };
    for (const k in GEAR) this.own[k] = whole(s.own?.[k], GEAR[k].levels.length);
    this.town = {};                  // gifts to the towns along the road
    for (const st in TOWN) for (const id in TOWN[st]) if (s.town?.[id] === true) this.town[id] = true;
    this.toys = {};                  // things from Rose's catalog, and where each one stands
    for (const k in s.toys || {}) if (/^[a-z]{1,12}$/.test(k) && typeof s.toys[k] === 'string') this.toys[k] = s.toys[k].slice(0, 12);
    this.finds = {};                 // rare things from the sea, and how many of each
    for (const k in s.finds || {}) if (/^[a-z]{1,12}$/.test(k)) this.finds[k] = whole(s.finds[k], 999);
    this.full = !!s.full;            // the collection was complete and paid for
  }
  pack() { return { fund: this.fund, own: this.own, toys: this.toys, town: this.town, finds: this.finds, full: this.full }; }
}
