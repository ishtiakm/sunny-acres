// The journey across the map: one farm in every state, and what rides along on the truck.
// This is everything a save holds. A farm is never finished and never starts again.

import { STATES } from './levels.js';
import { World } from './world.js';
import { Chest } from './chest.js';

const GAME = 'sunny-acres-4', SAVE_VERSION = 1;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
/** States that can be played in this version. */
export const playable = (s) => !!s && !s.soon && !s.next;

export class Journey {
  constructor(s) {
    s = s && s.game === GAME && s.v === SAVE_VERSION ? s : {};
    this.farms = {};                 // the farm in every state, just as it was left
    for (const st of STATES) if (playable(st) && obj(obj(s.farms)[st.id]).farm) this.farms[st.id] = s.farms[st.id];
    this.at = playable(STATES.find((x) => x.id === s.at)) ? s.at : 'iowa';      // where the truck stands
    this.seen = new Set(Array.isArray(s.seen) ? s.seen.filter((x) => typeof x === 'string') : []);
    this.started = !!s.started;
    this.expert = !!s.expert;        // "I know this game": no hints, every button as soon as there is a use for it
    this.chest = new Chest(s.chest);
  }
  serialize(world) {
    this.hold(world);
    return { game: GAME, v: SAVE_VERSION, farms: this.farms, at: this.at, seen: [...this.seen], started: this.started, expert: this.expert, chest: this.chest.pack() };
  }
  /** Remembers the farm in `world`. */
  hold(world) { if (world) this.farms[world.state.id] = world.serialize(); }
  /** Goes to the farm in this state, or starts it. */
  begin(id) {
    const o = { chest: this.chest, expert: this.expert };
    this.at = id; this.started = true;
    let w = null;
    if (this.farms[id]) { try { w = new World(id, { ...o, save: this.farms[id] }); } catch (e) { console.error(e); w = null; } }
    return w || new World(id, o);
  }
}
