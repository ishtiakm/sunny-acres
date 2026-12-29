// One new thing at a time. Every part of the game appears when there is a reason to want it.
// At most one appears during a market and one in the calm time after it. World inherits from Guide.

import { Story } from './story.js';

const share = (f, t) => (f.shelves[t] ? f.shelves[t].count / f.shelves[t].cap : 1);
/** `when`: market, evening, morning or calm (both). `need`: the reason. `late`: the day on which it comes anyway, in the evening.
    `gives`: the parts of the game it opens. `say`: what Rose says. */
export const INTROS = [
  { id: 'present', when: 'evening', gives: ['decorate'], late: 1, need: () => true, say: 'A little present, dear: a bench for tired feet. Put it wherever you like.' },
  { id: 'repairs', when: 'morning', gives: ['repairs'], late: 3, need: (w) => w.day >= 2, say: 'Look around in the daylight. I put a little sign at the three things I miss most.' },
  { id: 'shop', when: 'evening', gives: ['shop'], late: 4, need: (w) => w.day >= 2 && w.money >= 100, say: 'My truck is here, and it is full! Have a look at the shop when you like.' },
  { id: 'staff', when: 'market', gives: ['staff'], late: 3, need: (w) => w.emptyT > 14, say: (w) => `You run and run, dear. ${w.pool[0]?.name || 'Cleo'} next door is looking for work.` },
  { id: 'upgrade', when: 'market', gives: ['upgrade', 'signs'], late: 3, need: (w) => w.day >= 2 && w.slowT > 9, say: (w) => `The ${w.farm.plots[w.slowKey] ? 'field' : 'bakery'} cannot keep up. Tap it, and make it better.` },
  { id: 'express', when: 'market', gives: ['express'], late: 5, need: (w) => w.farm.queue.length >= 6, rush: true, say: 'Such a long line! Ring the bell, and everybody pays at once.' },
  { id: 'fair', when: 'evening', gives: ['fair'], late: 99, need: (w) => w.mainDone > 0, say: 'The county wrote! If two of my three old places are back, the fair wants to come home.' },
  { id: 'camera', when: 'evening', gives: ['camera'], late: 6, need: (w) => w.day >= 3, say: 'What a pretty evening. Here is my old camera, take a picture!' },
  { id: 'harvest', when: 'market', gives: ['harvest'], late: 7, need: (w) => Object.keys(w.farm.plots).length > 1 && w.t > 60, say: 'Two fields now! Try this: one tap, and a whole field is picked.' },
  { id: 'board', when: 'evening', gives: ['board'], late: 9, need: (w) => Object.keys(w.farm.shelves).length > 3, say: 'Four kinds of goods! This board shows what sells and what is missing.' },
  { id: 'crop', when: 'market', gives: ['crop'], late: 6, need: (w) => w.day >= 4 && w.t > 110, say: 'Did you see that? Now and then a plant turns to gold. Tap it quickly!' },
  { id: 'merchant', when: 'market', gives: ['merchant'], late: 7, need: (w) => w.day >= 5 && w.t > 100, say: 'That is Barnaby, an old friend. He buys what you have too much of.' },
  { id: 'bus', when: 'market', gives: ['bus'], late: 7, need: (w) => w.whole('school') && w.t > 25, say: 'Children on the way! Fill the shelves, they are quick and hungry.' },
  { id: 'loan', when: 'calm', gives: ['loan'], late: 99, need: (w) => w.day >= 3 && !!w.loanOffer && w.money < w.perMarket * 0.35 && w.has('repairs'), say: 'Ms. Penny from the bank says hello. If you ever want a small loan, ask her. You do not have to.' },
  { id: 'book', when: 'calm', gives: ['book'], late: 6, need: (w) => w.day >= 5, say: 'My old challenge book! Only for fun, and only when you feel like it.' },
  { id: 'order', when: 'market', gives: ['order'], late: 8, need: (w) => w.day >= 5 && w.t > 90, say: 'The diner in town may ask for help now and then. You can always say no.' },
];
/** What a player who knows the game gets at once. */
const EXPERT = INTROS.filter((i) => !['fair', 'harvest', 'board', 'bus'].includes(i.id)).flatMap((i) => i.gives);

export class Guide extends Story {
  setupGuide() { this.expert = false; this.emptyT = 0; this.slowT = 0; this.taught = { market: 0, calm: 0 }; this.guideT = 0; this.baked = false; }
  packGuide() { return { taught: this.taught, baked: this.baked }; }
  loadGuide(s = {}) { for (const k in this.taught) if (Number.isFinite(s.taught?.[k])) this.taught[k] = s.taught[k]; this.baked = !!s.baked; }
  /** Shows one new part of the game. */
  introduce(i) {
    for (const p of i.gives) this.unlock(p);
    this.taught[this.phase === 'day' ? 'market' : 'calm'] = this.phase === 'morning' ? this.day - 1 : this.day;
    this.events.push({ type: 'intro', id: i.id, say: typeof i.say === 'function' ? i.say(this) : i.say });
    if (['crop', 'merchant', 'bus'].includes(i.id) && !this.surprise) this.start(i.id);
  }
  known(i) { return i.gives.every((p) => this.has(p)); }
  /** Whether the second morning still has something to show, so that nobody walks past it. */
  get morningDue() { return !this.expert && this.has('market') && INTROS.some((i) => i.when === 'morning' && !this.known(i) && this.day + (this.phase === 'evening') >= 2); }

  updateGuide(dt) {
    const f = this.farm, market = this.phase === 'day';
    // The first bread was baked and sold in peace. Now the story can begin.
    if (this.guided) { if (!this.baked && this.phase === 'day' && (this.lv.sold.bread || 0) >= 3) { this.baked = true; this.landAll(); this.farm.close(); this.landAll(); this.farm.cash.bank(this.farm); this.phase = 'morning'; this.unlock('photo'); this.events.push({ type: 'baked' }); } return; }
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
      for (const i of INTROS) if (!this.known(i) && ['fair', 'harvest', 'board', 'bus'].includes(i.id) && i.need(this)) for (const p of i.gives) this.unlock(p);
      return;
    }
    if (this.hushed || this.paused || this.surprise || this.scene) return;
    // A morning belongs to the evening before it: together they are one calm time.
    const slot = market ? 'market' : 'calm', now = this.phase === 'morning' ? this.day - 1 : this.day;
    if (this.taught[slot] >= now && !(this.phase === 'morning' && !this.has('repairs') && this.day >= 2)) return;
    if (market && (this.t < 12 || this.t > this.dayLen - 35)) return;
    const ok = (i) => !this.known(i) && (market ? i.when === 'market' && i.need(this) && (i.rush || f.queue.length < 7)
      : i.when === this.phase || i.when === 'calm' ? i.need(this) || this.day >= i.late : i.when === 'market' && this.phase === 'evening' && this.day >= i.late && !['crop', 'merchant', 'bus'].includes(i.id));
    const i = INTROS.find(ok);         // the list is in order of importance
    if (i) this.introduce(i);
  }
}
