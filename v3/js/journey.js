// The journey across the map: which levels are done, their stars, Rose's gifts, and the farm
// that every level starts with. This is everything a save holds.

import { LEVELS, STATES, levelAt } from './levels.js';
import { GIFTS, STAR_FUND } from './rules.js';
import { World, readWorker } from './world.js';
import { Chest } from './chest.js';

const GAME = 'sunny-acres-3', SAVE_VERSION = 1;
const amount = (v) => (Number.isFinite(v) ? Math.min(1e9, Math.max(0, Math.floor(v))) : 0);
/** What going from `best` to `stars` stars in a level is worth for the travel fund. */
const starMoney = (l, best, stars) => STAR_FUND[l.state].reduce((a, n, i) => a + (stars >= i + 2 && best < i + 2 ? n : 0), 0);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

export class Journey {
  constructor(s) {
    s = s && s.game === GAME && s.v === SAVE_VERSION ? s : {};
    this.stars = {};                 // best result per level
    this.starts = {};                // the farm at the start of a level
    this.gifts = {};                 // the gift chosen for each state
    this.crew = {};                  // the two people who came along to each state
    this.teams = {};                 // everybody who worked in a state when it was finished
    for (const l of LEVELS) { const n = obj(s.stars)[l.key]; if (n >= 1 && n <= 3) this.stars[l.key] = Math.floor(n); const f = obj(s.starts)[l.key]; if (f && f.farm) this.starts[l.key] = f; }
    for (const st of STATES) {
      if (GIFTS[obj(s.gifts)[st.id]]) this.gifts[st.id] = s.gifts[st.id];
      for (const k of ['crew', 'teams']) if (Array.isArray(obj(s[k])[st.id])) this[k][st.id] = s[k][st.id].map(readWorker).filter(Boolean);
    }
    this.seen = new Set(Array.isArray(s.seen) ? s.seen.filter((x) => typeof x === 'string') : []);
    this.at = levelAt(s.at) ? s.at : 'iowa1';          // where the truck stands
    this.banked = {};                // farm money that already came out of each finished state
    this.used = {};                  // farm money that each level already spent on things for the journey
    for (const st of STATES) if (obj(s.banked)[st.id]) this.banked[st.id] = amount(s.banked[st.id]);
    for (const l of LEVELS) if (obj(s.used)[l.key]) this.used[l.key] = amount(s.used[l.key]);
    this.run = obj(s.run).key && levelAt(s.run.key) ? s.run : null;
    this.started = !!s.started;
    this.chest = new Chest(s.chest);
    // Version 3.0 sold bigger nets as part of the dock. Whoever had them gets the first net for free.
    // It had no travel fund either, so the stars that were already won pay into it now.
    this.welcome = 0;
    if (!s.chest) for (const l of LEVELS) this.welcome += starMoney(l, 0, this.stars[l.key] || 0);
    this.chest.fund += this.welcome;
    if (!s.chest && [this.run, ...Object.values(this.starts)].some((x) => x?.farm?.ups?.dock?.includes?.('nets'))) this.chest.own.nets = 1;
  }
  serialize(world) {
    return { game: GAME, v: SAVE_VERSION, stars: this.stars, starts: this.starts, gifts: this.gifts, crew: this.crew, teams: this.teams, seen: [...this.seen], at: this.at, started: this.started, banked: this.banked, used: this.used, chest: this.chest.pack(), run: world ? world.serialize() : this.run };
  }

  open(key) { const i = LEVELS.findIndex((l) => l.key === key); return i === 0 || !!this.stars[LEVELS[i - 1].key]; }
  get total() { return Object.values(this.stars).reduce((a, b) => a + b, 0); }
  /** The first level that is not done yet, or the last one. */
  get next() { return LEVELS.find((l) => !this.stars[l.key]) || LEVELS[LEVELS.length - 1]; }
  finished(state) { return !!this.stars[`${state.id}${state.levels?.length}`]; }
  giftsFor(level) { return STATES.slice(0, level.state + 1).map((s) => this.gifts[s.id]).filter(Boolean); }
  /** A new state asks who comes along and which gift Rose's truck holds. */
  needsSetup(key) { const l = levelAt(key), s = STATES[l.state]; return l.n === 1 && !!s.gifts && !this.gifts[s.id]; }

  /** Starts a level from its saved farm, or goes on with the one left in the middle. */
  begin(key, again) {
    const l = levelAt(key), s = STATES[l.state], o = { gifts: this.giftsFor(l), chest: this.chest };
    this.at = key; this.started = true;
    let w = null;
    this.paid = null;
    if (this.run && (again || this.run.key !== key)) { if (this.run.won) this.paid = this.settle(); else this.giveUp(this.run); }
    if (!again && this.run?.key === key) { try { w = new World(key, { ...o, save: this.run }); } catch { w = null; } }
    w ||= new World(key, { ...o, from: this.starts[key] || null, workers: l.n === 1 ? this.crew[s.id] || [] : [] });
    if (!w.resumed) w.first = !this.stars[key];
    this.run = null;
    return w;
  }
  /** A farm that is left before its goal. What it bought for the journey goes back with its money. */
  giveUp(run) { this.chest.undo(Array.isArray(run.tab) ? run.tab : []); this.run = null; }
  firstDay(state) { return new World(`${state.id}1`).farm; }
  /** The level after this one. */
  after(key) { return LEVELS[LEVELS.findIndex((l) => l.key === key) + 1]; }
  /** Writes down the stars as soon as a level is won. The farm itself stays open until the player leaves. */
  finish(world) {
    const l = world.level, stars = world.won || world.stars, best = this.stars[l.key] || 0, gift = starMoney(l, best, stars), last = l.n === world.state.levels.length;
    this.stars[l.key] = Math.max(best, stars);
    this.chest.fund += gift;
    if (last && !this.teams[world.state.id]) this.teams[world.state.id] = world.farm.workers.map((x) => x.pack());
    return { stars, best, next: this.after(l.key), gift, end: last, banked: this.banked[world.state.id] || 0, card: last && !best ? world.state : null };
  }
  /** The player leaves a farm that was won. It goes on to the next level if it is better than the one from
      last time. After the last level of a state, all the money that is left goes into Rose's travel fund.
      A second visit only adds what is more than before, so no dollar is ever paid twice. */
  settle() {
    const run = this.run, l = levelAt(run.key), s = STATES[l.state], next = this.after(l.key);
    this.run = null;
    const w = new World(l.key, { gifts: this.giftsFor(l), chest: this.chest, save: run }), worth = w.worth, snap = { ...w.snapshot(), worth };
    const first = run.first !== false, money = amount(snap.money);
    if (first) this.used[l.key] = w.tab.reduce((a, x) => a + (x.from === 'farm' ? x.cost : 0), 0);
    const used = this.used[l.key] || 0;
    if (l.n < s.levels.length) {
      // What this level already paid for a machine cannot be spent a second time.
      const less = first ? 0 : Math.min(used, money);
      snap.money = money - less; snap.worth = worth - less;
      if (!this.starts[next.key] || (this.starts[next.key].worth || 0) < snap.worth) this.starts[next.key] = snap;
      return { state: null, money, gain: 0 };
    }
    const was = this.banked[s.id] || 0, all = money + (first ? used : 0), gain = Math.max(0, all - was) - (first ? used : 0);
    this.banked[s.id] = Math.max(was, all);
    this.chest.fund += Math.max(0, gain);
    return { state: s, money, gain: Math.max(0, gain) };
  }
  /** Leaves the farm in `world`: with a won level the money is settled, otherwise the farm waits. */
  leave(world) { this.run = world.serialize(); return this.run.won ? this.settle() : null; }
}
