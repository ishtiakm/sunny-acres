// One new thing at a time. Every part of the game appears when there is a reason to want it.
// At most one appears during a market and one in the calm time after it. World inherits from Guide.

import { Story } from './story.js';

const share = (f, t) => (f.shelves[t] ? f.shelves[t].count / f.shelves[t].cap : 1);
/** `when`: market, evening, morning or calm (both). `need`: the reason. `late`: the day on which it comes anyway, in the evening.
    `gives`: parts of the game that it opens. Nothing that costs money may stand there: that is open from the start (FREE in days.js).
    `found`: the player has already found it alone, so nobody explains it again. `say`: what Rose says. */
export const INTROS = [
  { id: 'present', when: 'evening', gives: ['decorate'], late: 1, need: () => true, say: 'A little present, dear: a bench for tired feet. Put it wherever you like.' },
  { id: 'upgrade', when: 'market', late: 2, need: (w) => w.t > 14, found: (w) => w.marks.has('upgraded'), say: 'See the little plus signs? They make a thing bigger. Try the one you like.' },
  { id: 'repairs', when: 'morning', late: 3, need: (w) => w.day >= 2, found: (w) => w.marks.has('openThing'), say: 'Look around in the daylight. The green squares are places from my photo.' },
  { id: 'shop', when: 'evening', late: 2, need: (w) => w.day >= 2, found: (w) => w.marks.has('openShop'), say: 'My truck is here, and it is full! Have a look at the shop when you like.' },
  { id: 'staff', when: 'market', late: 3, need: (w) => w.emptyT > 14 || w.day >= 2, found: (w) => w.farm.workers.length > 0, say: (w) => `You run and run, dear. ${w.pool[0]?.name || 'Cleo'} next door is looking for work.` },
  { id: 'express', when: 'market', gives: ['express'], late: 5, need: (w) => w.farm.queue.length >= 6, rush: true, say: 'Such a long line! Ring the bell, and everybody pays at once.' },
  { id: 'fair', when: 'evening', gives: ['fair'], late: 99, need: (w) => w.mainDone > 0, say: 'The county wrote! When two of my three shops are open, the fair wants to come home.' },
  { id: 'camera', when: 'evening', gives: ['camera'], late: 6, need: (w) => w.day >= 3, say: 'What a pretty evening. Here is my old camera, take a picture!' },
  { id: 'harvest', when: 'market', gives: ['harvest'], late: 7, need: (w) => Object.keys(w.farm.plots).length > 1 && w.day >= 2 && w.t > 60, say: 'Two fields now! Try this: one tap, and a whole field is picked.' },
  { id: 'board', when: 'evening', gives: ['board'], late: 9, need: (w) => Object.keys(w.farm.shelves).length > 3, say: 'Four kinds of goods! This board shows what sells and what is missing.' },
  { id: 'crop', when: 'market', gives: ['crop'], late: 6, need: (w) => w.day >= 4 && w.t > 110, say: 'Did you see that? Now and then a plant turns to gold. Tap it quickly!' },
  { id: 'merchant', when: 'market', late: 7, need: (w) => w.day >= 5 && w.t > 100, found: (w) => w.marks.has('merchant'), say: 'That is Barnaby, an old friend. He buys what you have too much of.' },
  { id: 'bus', when: 'market', gives: ['bus'], late: 7, need: (w) => w.whole(w.tale.bus) && w.t > 25, say: 'Children on the way! Fill the shelves, they are quick and hungry.' },
  { id: 'loan', when: 'calm', late: 99, need: (w) => w.day >= 3 && !!w.loanOffer && w.money < w.perMarket * 0.35, found: (w) => w.loans > 0, say: 'Ms. Penny from the bank says hello. If you ever want a small loan, ask her. You do not have to.' },
  { id: 'car', when: 'market', need: (w) => !!w.cars.waiting, found: (w) => w.marks.has('carDone'), say: 'A car! Bring it the goods in its bubble. Or tap it to send a helper.' },
  { id: 'waiter', when: 'market', late: 99, need: (w) => !!w.farm.rest?.open && w.farm.today.tables + w.farm.today.tablesLost > 1 && w.farm.rest.calls, rush: true, found: (w) => !!w.farm.rest?.crew.length, say: 'So many plates! The restaurant has places for a waiter and a cook. Tap the counter.' },
];
/** What a player who knows the game gets at once. */
const EXPERT = INTROS.filter((i) => !['fair', 'harvest', 'board', 'bus', 'waiter'].includes(i.id)).flatMap((i) => i.gives || [i.id]);

export class Guide extends Story {
  setupGuide() { this.expert = false; this.emptyT = 0; this.slowT = 0; this.taught = { market: 0, calm: 0 }; this.guideT = 0; this.baked = false; }
  packGuide() { return { taught: this.taught, baked: this.baked }; }
  loadGuide(s = {}) { for (const k in this.taught) if (Number.isFinite(s.taught?.[k])) this.taught[k] = s.taught[k]; this.baked = !!s.baked; }
  /** Shows one new part of the game. */
  introduce(i) {
    for (const p of i.gives || [i.id]) this.unlock(p);
    this.taught[this.phase === 'day' ? 'market' : 'calm'] = this.phase === 'morning' ? this.day - 1 : this.day;
    this.events.push({ type: 'intro', id: i.id, say: this.sayOf(i) });
    if (['crop', 'merchant', 'bus'].includes(i.id) && !this.surprise) this.start(i.id);
  }
  /** What is said about a new part of the game. Every state may have words of its own, see `says` in story.js. */
  sayOf(i) { const say = this.tale.says?.[i.id] || i.say; return typeof say === 'function' ? say(this) : say; }
  known(i) { return (i.gives || [i.id]).every((p) => this.unlocks.has(p)) || !!i.found?.(this); }

  updateGuide(dt) {
    const f = this.farm, market = this.phase === 'day';
    // The first dishes were made and sold in peace. Now the story can begin.
    if (this.guided) { if (!this.baked && this.phase === 'day' && (this.lv.sold[this.tale.good] || 0) >= 3) { this.baked = true; this.landAll(); this.farm.close(); this.landAll(); this.farm.cash.bank(this.farm); this.phase = 'morning'; this.unlock('photo'); this.events.push({ type: 'baked' }); } return; }
    if (this.trading) {
      const empty = Object.keys(f.shelves).some((t) => share(f, t) < 0.05 && f.demand(t) > 1); // someone is always waiting for the same field or kitchen
      const slow = Object.values(f.signs).find((s) => s.key !== 'till' && !s.key.startsWith('shelf') && f.building(s.key));
      if (slow) this.slowKey = slow.key;
      this.emptyT = empty ? this.emptyT + dt : Math.max(0, this.emptyT - dt * 0.4);
      this.slowT = slow ? this.slowT + dt : Math.max(0, this.slowT - dt * 0.2);
    }
    if ((this.guideT -= dt) > 0) return;
    this.guideT = 0.5;
    if (this.expert) {
      for (const p of EXPERT) this.unlock(p);
      for (const i of INTROS) if (!this.tale.skip?.includes(i.id) && !this.known(i) && ['fair', 'harvest', 'board', 'bus'].includes(i.id) && i.need(this)) for (const p of i.gives || [i.id]) this.unlock(p);
      return;
    }
    if (this.hushed || this.paused || this.surprise || this.scene) return;
    // A morning belongs to the evening before it: together they are one calm time.
    const slot = market ? 'market' : 'calm', now = this.phase === 'morning' ? this.day - 1 : this.day;
    if (this.taught[slot] >= now) return;
    if (market && (this.t < 12 || this.t > this.dayLen - 35)) return;
    const ok = (i) => !this.tale.skip?.includes(i.id) && !this.known(i) && (market ? i.when === 'market' && i.need(this) && (i.rush || f.queue.length < 7)
      : i.when === this.phase || i.when === 'calm' ? i.need(this) || this.day >= i.late : i.when === 'market' && this.phase === 'evening' && this.day >= i.late && !['crop', 'merchant', 'bus'].includes(i.id));
    const i = INTROS.find(ok);         // the list is in order of importance
    if (i) this.introduce(i);
  }
}
