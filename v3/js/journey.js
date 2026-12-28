// The journey across the map: which levels are done, their stars, Rose's gifts, and the farm
// that every level starts with. This is everything a save holds.

import { LEVELS, STATES, levelAt } from './levels.js';
import { GIFTS, KEEP, STAR_FUND } from './rules.js';
import { World, readWorker } from './world.js';
import { rankOf } from './staff.js';
import { Chest } from './chest.js';

const GAME = 'sunny-acres-3', SAVE_VERSION = 1;
const amount = (v) => (Number.isFinite(v) ? Math.min(1e9, Math.max(0, Math.floor(v))) : 0);
/** What going from `best` to `stars` stars in a level is worth for the travel fund. */
const starMoney = (l, best, stars) => STAR_FUND[l.state].reduce((a, n, i) => a + (stars >= i + 2 && best < i + 2 ? n : 0), 0);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const mean = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
/** The last level of a state. */
const lastKey = (s) => `${s.id}${s.levels.length}`;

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
    // A new level that waits while the player plays an older one again for stars.
    this.aside = obj(s.aside).key && levelAt(s.aside.key) && s.aside.key !== this.run?.key ? s.aside : null;
    this.started = !!s.started;
    this.chest = new Chest(s.chest);
    // Version 3.0 sold bigger nets as part of the dock. Whoever had them gets the first net for free.
    // It had no travel fund either, so the stars that were already won pay into it now.
    this.welcome = 0;
    if (!s.chest) for (const l of LEVELS) this.welcome += starMoney(l, 0, this.stars[l.key] || 0);
    this.chest.fund += this.welcome;
    if (!s.chest && [this.run, ...Object.values(this.starts)].some((x) => x?.farm?.ups?.dock?.includes?.('nets'))) this.chest.own.nets = 1;
    // The farms of finished states. Each one is kept as it was left: { run, toys, manager, usual }.
    this.farms = {};
    this.opened = {};                // states that had their grand opening
    for (const st of STATES) {
      if (st.soon) continue;
      if (obj(s.opened)[st.id]) this.opened[st.id] = true;
      const k = obj(obj(s.farms)[st.id]);
      if (k.run?.farm) this.farms[st.id] = { run: k.run, toys: readToys(k.toys), manager: amount(k.manager), usual: amount(k.usual) };
      else if (this.finished(st) && !(this.run?.won && this.run.key === lastKey(st))) this.recall(st);
    }
  }
  /** Versions before 3.2 did not keep a finished farm. It is built again from the last thing the save knows about it. */
  recall(s) {
    const from = this.starts[lastKey(s)];
    if (!from) return;
    try {
      const w = new World(lastKey(s), { gifts: this.giftsFor(levelAt(lastKey(s))), chest: this.chest, from });
      if (this.teams[s.id]?.length) { w.farm.workers = []; for (const d of this.teams[s.id]) w.farm.join({ ...d, id: w.nextId++, job: d.job && w.farm.findJob(w.farm.jobKey(d.job)) ? d.job : null }); }
      const gone = (this.crew[STATES[STATES.indexOf(s) + 1]?.id] || []).map((x) => x.name);
      w.farm.workers = w.farm.workers.filter((x) => !gone.includes(x.name));
      w.won = Math.min(3, this.stars[lastKey(s)]);
      this.keep(s, w, amount(from.pace) * 1.15);
    } catch { /* the save knows too little about this farm */ }
  }
  /** Puts the farm in `w` away as the one that the player keeps in this state. */
  keep(s, w, usual) {
    w.history = w.history.filter((d) => !w.isEvent(d.day));
    w.money = 0; w.reached = true; w.staying = true; if (w.phase === 'done') w.phase = w.wonIn;
    for (const b of w.bills) b.paid = true;
    this.farms[s.id] = { run: w.serialize(), toys: { ...this.chest.toys }, manager: 0, usual: Math.round(usual ?? 0) };
    this.measure(s.id);
  }
  /** What a usual day on a kept farm brings, and who looks after it. */
  measure(id) {
    const k = this.farms[id], team = k.run.farm.workers || [], days = (k.run.history || []).slice(-KEEP.days);
    if (days.length) k.usual = Math.round(mean(days.map((d) => d.earned)));
    if (!team.some((x) => x.id === k.manager)) k.manager = [...team].sort((a, b) => (b.exp || 0) - (a.exp || 0) || b.skill.shop - a.skill.shop)[0]?.id || 0;
  }
  /** The team of a kept farm, checked. */
  team(id) { return (this.farms[id]?.run.farm.workers || []).map(readWorker).filter(Boolean); }
  /** Who writes the postcards from this state. Without any worker Rose looks after it herself. */
  manager(id) { return this.team(id).find((x) => x.id === this.farms[id].manager) || null; }
  setManager(id, worker) { if (this.team(id).some((x) => x.id === worker)) this.farms[id].manager = worker; }
  income(id) { const k = this.farms[id], m = this.manager(id); return k ? Math.min(KEEP.most, Math.round(k.usual * (KEEP.share + KEEP.rank * (m ? rankOf(m) : 0)))) : 0; }
  /** The postcards that arrive while a day is played somewhere else. */
  posts(here) { return STATES.filter((s) => this.farms[s.id] && s.id !== here).map((s) => ({ state: s.name, name: this.manager(s.id)?.name || 'Rose', n: this.income(s.id) })).filter((p) => p.n > 0); }

  serialize(world) {
    this.hold(world, true);
    return { game: GAME, v: SAVE_VERSION, stars: this.stars, starts: this.starts, gifts: this.gifts, crew: this.crew, teams: this.teams, seen: [...this.seen], at: this.at, started: this.started, banked: this.banked, used: this.used, chest: this.chest.pack(), farms: this.farms, opened: this.opened, aside: this.aside, run: world && !world.kept ? world.serialize() : this.run };
  }
  /** Remembers the farm in `world`: a kept farm in its own place, any other one as the level in the middle. */
  hold(world, quick) {
    if (world?.kept) { this.farms[world.state.id].run = world.serialize(); if (!quick) this.measure(world.state.id); }
    else if (world && !quick) this.run = world.serialize();
  }
  /** What every world of this journey knows. */
  common(l) { return { gifts: this.giftsFor(l), chest: this.chest, post: () => this.posts(STATES[l.state].id), canOpen: () => l.n === STATES[l.state].levels.length && !this.opened[STATES[l.state].id] }; }
  /** Goes back to a farm that is kept. A level that waits in the middle is not touched. */
  visit(id) {
    const k = this.farms[id], s = STATES.find((x) => x.id === id);
    return new World(lastKey(s), { ...this.common(levelAt(lastKey(s))), save: k.run, kept: k });
  }

  /** The level that was left in the middle and goes on when it is picked. */
  waiting(key) { return this.run?.key === key || this.aside?.key === key; }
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
    const l = levelAt(key), s = STATES[l.state], o = this.common(l);
    this.at = key; this.started = true;
    let w = null;
    this.paid = null;
    if (this.run && (again || this.run.key !== key)) { if (this.run.won) this.paid = this.settle(); else if (!again && this.stars[key] && !this.stars[this.run.key]) { this.aside = this.run; this.run = null; } else this.giveUp(this.run); }
    if (this.aside?.key === key) { this.run = this.aside; this.aside = null; }
    if (!again && this.run?.key === key) { try { w = new World(key, { ...o, save: this.run }); } catch { w = null; } }
    w ||= new World(key, { ...o, from: this.starts[key] || null, workers: l.n === 1 ? this.crew[s.id] || [] : [] });
    if (!w.resumed) w.first = !this.stars[key];
    this.run = null;
    return w;
  }
  /** A state that was won but not left yet is settled now, so that its team can be asked who comes along. */
  closeRun() { if (this.run?.won) this.paid = this.settle(); return this.paid; }
  /** The people in `crew` drive on to the state of level `key`. They do not stay behind. */
  moveOn(key, crew, gift, manager) {
    const s = STATES[levelAt(key).state], from = STATES[levelAt(key).state - 1], k = this.farms[from?.id];
    this.gifts[s.id] = gift;
    this.crew[s.id] = (k ? this.team(from.id) : this.teams[from?.id] || []).filter((x) => crew.includes(x.id));
    if (!k) return;
    k.run.farm.workers = k.run.farm.workers.filter((x) => !crew.includes(x.id));
    if (manager) k.manager = manager;
    this.measure(from.id);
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
      last time. After the last level of a state, all the money that is left goes into Rose's travel fund, and the
      first farm that was finished there is kept for good. Playing the level again never changes it.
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
    if (!this.farms[s.id]) this.keep(s, w, snap.pace * 1.15);
    this.banked[s.id] = Math.max(was, all);
    this.chest.fund += Math.max(0, gain);
    return { state: s, money, gain: Math.max(0, gain) };
  }
  /** Leaves the farm in `world`: with a won level the money is settled, otherwise the farm waits. */
  leave(world) { this.hold(world); return !world.kept && this.run.won ? this.settle() : null; }
}
/** Where the things from the catalog stand on a kept farm. The farm itself puts unknown places right. */
function readToys(t) { const out = {}; for (const k in obj(t)) if (/^[a-z]{1,12}$/.test(k) && typeof t[k] === 'string') out[k] = t[k].slice(0, 12); return out; }
