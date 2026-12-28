// The journey across the map: which levels are done, their stars, Rose's gifts, and the farm
// that every level starts with. This is everything a save holds.

import { LEVELS, STATES, levelAt } from './levels.js';
import { GIFTS } from './rules.js';
import { World, readWorker } from './world.js';
import { Chest } from './chest.js';

const GAME = 'sunny-acres-3', SAVE_VERSION = 1;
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
    this.run = obj(s.run).key && levelAt(s.run.key) ? s.run : null;
    this.started = !!s.started;
    this.chest = new Chest(s.chest);
    // Version 3.0 sold bigger nets as part of the dock. Whoever had them gets the first net for free.
    if (!s.chest && [this.run, ...Object.values(this.starts)].some((x) => x?.farm?.ups?.dock?.includes?.('nets'))) this.chest.own.nets = 1;
  }
  serialize(world) {
    return { game: GAME, v: SAVE_VERSION, stars: this.stars, starts: this.starts, gifts: this.gifts, crew: this.crew, teams: this.teams, seen: [...this.seen], at: this.at, started: this.started, chest: this.chest.pack(), run: world ? world.serialize() : this.run };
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
    if (this.run && (again || this.run.key !== key)) this.giveUp(this.run);
    if (!again && this.run?.key === key) { try { w = new World(key, { ...o, save: this.run }); } catch { w = null; } }
    w ||= new World(key, { ...o, from: this.starts[key] || null, workers: l.n === 1 ? this.crew[s.id] || [] : [] });
    if (!w.resumed) w.first = !this.stars[key];
    this.run = null;
    return w;
  }
  /** A farm that is left before its goal. What it bought for the journey goes back with its money. */
  giveUp(run) { this.chest.undo(Array.isArray(run.tab) ? run.tab : []); this.run = null; }
  firstDay(state) { return new World(`${state.id}1`).farm; }
  /** Writes down the result. A better farm than last time goes on to the next level. */
  finish(world) {
    const l = world.level, i = LEVELS.indexOf(l), next = LEVELS[i + 1], stars = world.stars, best = this.stars[l.key] || 0, worth = world.worth;
    this.stars[l.key] = Math.max(best, stars);
    const snap = { ...world.snapshot(), worth };
    if (next && next.state === l.state) { if (!this.starts[next.key] || (this.starts[next.key].worth || 0) < worth) this.starts[next.key] = snap; }
    else if (!this.teams[world.state.id]) this.teams[world.state.id] = world.farm.workers.map((x) => x.pack());
    this.run = null;
    return { stars, best, next, card: l.n === world.state.levels.length && !best ? world.state : null };
  }
}
