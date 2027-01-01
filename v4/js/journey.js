// The journey across the map: one farm in every state, and what rides along on the truck.
// This is everything a save holds. A farm is never finished and never starts again.

import { STATES } from './levels.js';
import { World } from './world.js';
import { Chest } from './chest.js';
import { KEEP } from './rules.js';

const GAME = 'sunny-acres-4', SAVE_VERSION = 1;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
/** States that can be played in this version. */
export const playable = (s) => !!s && !s.soon && !s.next;
/** Whether a state is open now. The rule itself stands in levels.js. */
export const isOpen = (s, farms) => playable(s) && (!s.opens || !!s.opens(farms) || !!farms[s.id]);

export class Journey {
  constructor(s) {
    s = s && s.game === GAME && s.v === SAVE_VERSION ? s : {};
    this.farms = {};                 // the farm in every state, just as it was left
    for (const st of STATES) if (playable(st) && obj(obj(s.farms)[st.id]).farm) this.farms[st.id] = s.farms[st.id];
    // Before 4.8 both farms were open from the start. Whoever went to Florida or held the fair keeps that.
    const home = this.farms.iowa?.story;
    if (home && s.levels !== 1 && (this.farms.florida || home.fairs > 0)) home.alone = true;
    this.at = playable(STATES.find((x) => x.id === s.at)) ? s.at : 'iowa';      // where the truck stands
    this.seen = new Set(Array.isArray(s.seen) ? s.seen.filter((x) => typeof x === 'string') : []);
    this.started = !!s.started;
    this.expert = !!s.expert;        // "I know this game": no hints, every button as soon as there is a use for it
    this.chest = new Chest(s.chest);
  }
  serialize(world) {
    this.hold(world);
    return { game: GAME, v: SAVE_VERSION, levels: 1, farms: this.farms, at: this.at, seen: [...this.seen], started: this.started, expert: this.expert, chest: this.chest.pack() };
  }
  /** Remembers the farm in `world`. */
  hold(world) { if (world) this.farms[world.state.id] = world.serialize(); }
  /** The player has seen a few markets somewhere else. */
  knows(id) { return Object.entries(this.farms).some(([k, f]) => k !== id && f.day >= 3); }
  /** After a market in Florida, the farm in Iowa sends a little money for the travel fund. `part` is how long the market was. */
  postcards(id, part) {
    const f = this.farms.iowa, h = (Array.isArray(f?.history) ? f.history : []).slice(-KEEP.days).filter((d) => Number.isFinite(d?.earned));
    if (id !== 'florida' || !h.length) return [];
    const n = Math.round(Math.min(KEEP.most, h.reduce((a, d) => a + d.earned, 0) / h.length * KEEP.share) * Math.min(1, part) / 5) * 5;
    return n > 0 ? [{ n, from: 'Iowa' }] : [];
  }
  /** Goes to the farm in this state, or starts it. */
  begin(id) {
    // Whoever knows one state gets no beginner's hints in the next one.
    const o = { chest: this.chest, expert: this.expert || this.knows(id), post: (part) => this.postcards(id, part) };
    this.at = id; this.started = true;
    let w = null;
    if (this.farms[id]) { try { w = new World(id, { ...o, save: this.farms[id] }); } catch (e) { console.error(e); w = null; } }
    w ||= new World(id, o);
    w.passed = id === 'iowa' && !!this.farms.florida;
    w.veteran = this.knows(id);      // no first steps either
    return w;
  }
}
