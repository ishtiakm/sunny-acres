// Rose's old photo: what is broken on the farm, who misses it, and what happens when it comes back.
// The texts and prices are at the top. The rules for repairs, the fair, the wish, orders and the challenge book follow.
// World inherits from Story.

import { Moments } from './moments.js';
import { rand } from './entities.js';
import { CHALLENGES, CROWD, FAIR, GEAR, HOMES, ORDER, PERSONAL, TOWN, TOYS } from './rules.js';
import { Ride } from './vehicles.js';

/** Everything in the photo of a state.
    `main`   one of the three things Rose misses most. Two of them bring the fair back.
    `steps`  the repairs. `cost` is money, nothing else is ever needed. `spot` is what the camera looks at.
    `was` / `miss` / `brings`  what it was, who misses it, what it brings. `say` is Rose before and after. */
export const STORY = {
  iowa: {
    things: [
      { id: 'bakery', name: 'Rose\'s old bakery', at: [840, 180], was: 'The first warm oven in the county.', miss: 'Rose', brings: 'Bread', steps: [{ name: 'Light the oven', cost: 18 }] },
      { id: 'school', name: 'Bread for the school children', short: 'the school oven', main: true, at: [1300, 210], sign: [1450, 262], icon: 'bread',
        was: 'They ate warm bread here every morning. Then the oven cracked.', miss: 'The school children', brings: 'More bread, and the school bus',
        steps: [{ name: 'Mend the cracked oven', cost: 240 }, { name: 'Bring back the children\'s bench', cost: 340 }, { name: 'A new coat of paint', cost: 1100 }],
        say: ['The whole class used to sit right here, with butter on their noses.', 'Listen! That is the school bus. They remember!'], photo: 'The first class photo' },
      { id: 'garden', name: 'Rose\'s garden', short: 'Rose\'s garden', main: true, at: [660, 690], sign: [780, 792], icon: 'tomato',
        was: 'Rose\'s ribbon tomatoes grew here. Now it is full of weeds.', miss: 'Rose and the neighbors', brings: 'Tomatoes to sell',
        steps: [{ name: 'Mend the fence', cost: 220 }, { name: 'Pull out the weeds', cost: 320 }, { name: 'Plant the first tomatoes', cost: 1000 }],
        say: ['My tomatoes won a ribbon once. The weeds have won everything since.', 'Old Walter took one bite and tore up his MegaMart card!'], photo: 'Walter and the first tomato' },
      { id: 'milk', name: 'Milk from the red barn', short: 'the red barn', main: true, at: [316, 690], sign: [440, 795], icon: 'milk',
        was: 'The whole town got its milk here. Now rain comes through the roof.', miss: 'The whole town', brings: 'Cows and milk to sell',
        steps: [{ name: 'Close the hole in the roof', cost: 320, at: [330, 230] }, { name: 'Hang the gate again', cost: 420 }, { name: 'Bring the cows home', cost: 1400 }],
        say: ['I can still hear the milk cans. The cows are at my cousin\'s, and she wants her kitchen back.', 'The milk cart! It has not been through that gate for twenty years.'], photo: 'The milk cart rolls again' },
      { id: 'orchard', name: 'The bridge to the orchard', short: 'the orchard', at: [350, 420], sign: [520, 505], icon: 'apple',
        was: 'Apple pie started on the other side of this bridge.', miss: 'Everybody who likes pie', brings: 'Apples to sell',
        steps: [{ name: 'Build the bridge again', cost: 900 }, { name: 'Wake up the apple trees', cost: 1400 }],
        say: ['Mind the gap, dear. I lost a good shoe in there.', 'Apples! Now I have no excuse not to bake.'], photo: 'Over the bridge again' },
      { id: 'windmill', name: 'The windmill', short: 'the windmill', at: [590, 210], sign: [668, 262], icon: 'wheat',
        was: 'It turned the big wheel in every kitchen.', miss: 'The bakery', brings: 'Kitchens and cows work faster',
        steps: [{ name: 'Give it new sails', cost: 1300 }],
        say: ['It only ever stopped for lunch. And then for twenty years.', 'Round and round! I am dizzy with joy.'], photo: 'The windmill turns' },
      { id: 'house', name: 'A light in Rose\'s farmhouse', short: 'Rose\'s house', home: true, icon: 'house', was: 'Rose lived here. The light went out when she left.', miss: 'Rose', brings: 'Rose comes home', steps: [],
        say: ['I left the kettle on the stove. It must be ready by now.', 'Home. And you even found my kettle.'], photo: 'Rose is home' },
      { id: 'meadow', name: 'The old fair meadow', short: 'the meadow', icon: 'flag', across: true, at: [1150, 1390], sign: [1330, 1420],
        was: 'The county fair stood here every summer.', miss: 'All of Iowa', brings: 'Room for rides, and for the fair',
        steps: [{ name: 'Clear the meadow', cost: 1500 }, { name: 'Put up the fair entrance', cost: 4200 }],
        say: ['The Ferris wheel stood right there. I was never sick on it. Hardly ever.', 'It is standing again! Now we only need a fair.'], photo: 'The old fair entrance' },
    ],
    fair: { name: 'The fair', say: ['When you are ready, dear. The fair has waited for twenty years, it can wait for one more market.', 'I had one blue ribbon. Now there are two.'] },
  },
};

/** How close the player has to stand to a sign. */
export const NEAR = 84;
/** Where the sign of a broken thing stands. The one for the meadow waits at the farm gate until the way is free. */
export const signOf = (w, t) => (t.id === 'meadow' && !w.stepsDone('meadow') ? [1300, 1030] : t.sign);
/** The broken thing whose sign is near a point, or null. */
export function thingAt(w, x, y, r) { return !w.has('repairs') ? null : w.things.find((t) => t.sign && w.mayRepair(t.id) && Math.hypot(x - signOf(w, t)[0], y - signOf(w, t)[1] + 20) < r) || null; }

export class Story extends Moments {
  setupStory() {
    this.repairs = {};               // how many repairs are done in each project
    this.fairs = 0;
    this.wish = null;                // { kind, id }: the player's own next wish
    this.order = null;               // an accepted offer for this market
    this.orderAt = 0;
    this.challenge = null;           // the entry of the challenge book that runs in the next market
    this.stars = {};                 // entries that were done
    this.scene = null;               // a happy moment after the last repair of a project
  }
  packStory() { const { repairs, fairs, wish, order, challenge, stars } = this; return { repairs, fairs, wish, order, challenge, stars }; }
  loadStory(s = {}) {
    const n = (v, m) => (Number.isFinite(v) ? Math.min(m, Math.max(0, Math.floor(v))) : 0);
    for (const t of this.things) this.repairs[t.id] = n(s.repairs?.[t.id], t.steps.length);
    this.fairs = n(s.fairs, 9999);
    this.wish = typeof s.wish?.kind === 'string' ? { kind: s.wish.kind, id: s.wish.id } : null;
    const o = s.order; this.order = o && this.farm.shelves[o.type] && Number.isFinite(o.n) && Number.isFinite(o.pay) ? { ...o } : null;
    this.challenge = CHALLENGES.some((c) => c.id === s.challenge?.id) ? { ...s.challenge } : null;
    for (const c of CHALLENGES) if (s.stars?.[c.id]) this.stars[c.id] = true;
  }

  /* --------------------------------------------------------------- repairs */

  get things() { return STORY[this.state.id]?.things || []; }
  thing(id) { return this.things.find((t) => t.id === id); }
  stepsDone(id) { return id === 'house' ? this.chest.own.house : id === 'bakery' ? +this.farm.unlocked.has('bakery') : this.repairs[id] || 0; }
  whole(id) { const t = this.thing(id); return id === 'house' ? this.chest.own.house > 0 : !!t && this.stepsDone(id) >= t.steps.length; }
  /** The next repair of a project, or null. */
  repair(id) { const t = this.thing(id); return t && !t.home ? t.steps[this.stepsDone(id)] || null : null; }
  get mainDone() { return this.things.filter((t) => t.main && this.whole(t.id)).length; }
  /** The meadow can be cleared when two of the three things Rose misses most are back. */
  mayRepair(id) { return !!this.repair(id) && id !== 'bakery' && (id !== 'meadow' || this.mainDone >= 2); }
  get fairReady() { return this.whole('meadow'); }
  /** The project that is worth a look now: one that was begun, else the cheapest next step. */
  get nextThing() {
    const open = this.things.filter((t) => this.mayRepair(t.id));
    return open.sort((a, b) => (b.id === 'meadow') - (a.id === 'meadow') || (this.stepsDone(b.id) > 0) - (this.stepsDone(a.id) > 0) || !!b.main - !!a.main || this.repair(a.id).cost - this.repair(b.id).cost)[0] || null;
  }
  get storyCrowd() { return this.things.reduce((a, t) => a + (t.id === 'bakery' || t.home ? 0 : this.stepsDone(t.id) * CROWD.repair + (this.whole(t.id) ? CROWD.project : 0)), 0); }

  /** Pays for one repair. The place changes at once. */
  fix(id) {
    if (!this.mayRepair(id)) return false;
    const t = this.thing(id), s = this.repair(id), f = this.farm;
    if (this.money < s.cost) return false;
    this.spend(s.cost);
    this.repairs[id] = this.stepsDone(id) + 1;
    const last = this.whole(id), [x, y] = s.at || t.at;
    if (last && f.def.pads?.some((p) => p.story === id)) { const p = f.def.pads.find((q) => q.story === id); f.base[p.id] = s.cost; f.build(p.id, false); f.refreshPads(false); }
    if (last && id === 'windmill') f.build('windmill', false);
    this.dust(x, y + 6); this.confetti(x, y - 30, last ? 60 : 26); this.ring(x, y);
    f.sfx(last ? 'fanfare' : 'upgrade');
    for (const w of f.workers) w.happyT = 2;
    this.events.push({ type: 'fixed', id, step: this.stepsDone(id), last, at: { x, y } });
    if (last) this.playScene(id);
    return true;
  }
  /** The happy moment when a project is done: somebody comes by who missed it. */
  playScene(id) {
    const ride = { school: ['bus', 1365], milk: ['wagon', 480], meadow: ['wagon', 980] }[id];
    this.scene = { id, t: 0, ride: ride && !this.surprise ? new Ride(...ride) : null };
    if (this.scene.ride) { this.rides.push(this.scene.ride); this.farm.sfx('horn'); }
  }
  updateScene(dt) {
    const s = this.scene;
    if (!s) return;
    s.t += dt;
    if (Math.random() < dt * 1.6) { const t = this.thing(s.id); if (t.at) this.float('♥', t.at[0] + rand(-90, 90), t.at[1] - rand(20, 70), '#f0607f', 26); }
    if (s.t < 7) return;
    if (s.ride) s.ride.leave(1);
    this.scene = null;
  }
  /** How strong a repaired thing helps: the second oven makes the bakery faster. */
  get ovenHelp() { return 1 + 0.2 * (this.stepsDone('school') > 0) + 0.15 * this.whole('school'); }

  /* -------------------------------------------------------------- the wish */

  /** What the player pinned with a heart: { name, cost, have, own }. `own` things are paid by the travel fund too. */
  priceOf({ kind, id }) {
    const o = this.chest.own;
    if (kind === 'toy') return TOYS[id] && !this.owns(id) ? { name: TOYS[id].name, cost: TOYS[id].cost, own: true } : null;
    if (kind === 'gear') { const l = GEAR[id]?.levels[o[id]]; return l ? { name: l.name, cost: l.cost, own: true, lv: o[id] + 1 } : null; }
    if (kind === 'house') { const h = HOMES[o.house]; return h ? { name: h.name, cost: h.cost, own: true } : null; }
    if (kind === 'town') { const t = TOWN[this.state.id]?.[id]; return t && !this.chest.town[id] ? { name: t.name, cost: t.cost, own: true } : null; }
    if (kind === 'me') { const c = PERSONAL[id]?.cost[this.up[id]]; return c ? { name: PERSONAL[id].name, cost: c } : null; }
    if (kind === 'thing') { const s = this.repair(id); return s ? { name: s.name, cost: s.cost, icon: this.thing(id).icon } : null; }
    if (kind === 'up') { const c = this.farm.building(id) && this.farm.cheapest(id); return c ? { name: (this.farm.option(id, this.farm.nextUp(id)) || this.farm.offers(id)[0]).name, cost: c } : null; }
    if (kind === 'pad') { const p = this.farm.pads.find((x) => x.id === id); return p ? { name: p.def.label, cost: p.remaining } : null; }
    return null;
  }
  get wishNow() {
    const p = this.wish && this.priceOf(this.wish);
    if (this.wish && !p) this.wish = null;
    return p ? { ...this.wish, ...p, have: Math.min(p.cost, p.own ? this.wallet : this.money) } : null;
  }
  setWish(kind, id) { this.wish = this.wish?.kind === kind && this.wish.id === id ? null : { kind, id }; }

  /* -------------------------------------------------------------- the fair */

  /** The player picks the day. The next market on the farm becomes the fair. */
  planFair() {
    if (!this.fairReady || this.phase === 'day' || this.fairPlanned) return false;
    this.fairDay = this.day + (this.phase === 'evening' ? 1 : 0);
    this.events.push({ type: 'fairPlan' });
    return true;
  }
  get fairPlanned() { return this.fairDay > this.day || (this.fairDay === this.day && this.phase === 'morning'); }
  /** After the fair. It cannot fail. A good one only makes the party bigger. */
  fairNight(d) {
    if (this.fairDay !== this.day) return null;
    this.fairs++;
    const first = this.fairs === 1, prize = first ? FAIR.prize : FAIR.again;
    this.chest.fund += prize;
    this.events.push({ type: 'fairEnd', first, served: d.served });
    return { prize, first };
  }

  /* ---------------------------------------------- an order before sunset */

  /** A restaurant asks for goods before sunset. Saying no, or being too late, costs nothing. */
  offerOrder() {
    const f = this.farm, left = this.dayLen - this.t;
    if (this.order || this.eventOn || left < 90) return null;
    const list = Object.keys(f.shelves).map((t) => ({ t, made: (f.today.sold[t] || 0) / Math.max(20, this.t) * left })).filter((x) => x.made > 8).sort(() => Math.random() - 0.5);
    if (!list.length) return null;
    const { t, made } = list[0], n = Math.max(8, Math.round(made * rand(...ORDER.size) / 2) * 2);
    return { who: ORDER.who[Math.floor(rand(0, ORDER.who.length))], type: t, n, got: 0, pay: Math.max(10, Math.round(n * f.def.prices[t] * ORDER.pay / 5) * 5) };
  }
  takeOrder(o) { if (this.order || this.phase !== 'day') return false; this.order = { ...o, from: this.farm.today.sold[o.type] || 0 }; return true; }
  watchOrder() {
    const o = this.order;
    if (!o) return;
    o.got = Math.min(o.n, (this.farm.today.sold[o.type] || 0) - o.from);
    if (o.got < o.n) return;
    this.order = null;
    this.bonus(o.pay);
    const r = this.farm.register; this.coins(r.x, r.y - 40, 16); this.confetti(r.x, r.y - 60, 34);
    this.events.push({ type: 'orderDone', who: o.who, pay: o.pay });
  }
  offerNight() { const o = this.order; this.order = null; return o ? { who: o.who, got: o.got, n: o.n } : null; }

  /* ----------------------------------------------------- the challenge book */

  /** Starts an entry for the next market. It can be tried as often as the player likes. */
  tryChallenge(id) {
    if (this.phase === 'day') return false;
    this.challenge = this.challenge?.id === id ? null : { id, got: 0 };
    return true;
  }
  challengeNow(c) {
    const f = this.farm, d = f.today;
    if (c.k === 'sell') return d.sold[c.type] || 0;
    if (c.k === 'kinds') return Object.values(d.sold).filter((n) => n >= 10).length;
    return { serve: d.served, earn: d.earned, kids: d.kids || 0, powers: d.powers || 0, lost: d.served }[c.k] || 0;
  }
  watchChallenge() {
    const a = this.challenge, c = a && CHALLENGES.find((x) => x.id === a.id);
    if (!c) return;
    a.got = Math.min(c.n, this.challengeNow(c));
    if (c.k === 'lost' && this.farm.today.lost.empty + this.farm.today.lost.queue > c.max) { this.challenge = null; this.events.push({ type: 'bookEnd', id: c.id, ok: false }); return; }
    if (a.got >= c.n) this.endChallenge(c, true);
  }
  endChallenge(c, ok) {
    this.challenge = null;
    if (ok) { const first = !this.stars[c.id]; this.stars[c.id] = true; this.toFund(first ? c.prize : Math.round(c.prize / 5), { x: this.farm.register.x, y: this.farm.register.y - 60 }); }
    this.events.push({ type: 'bookEnd', id: c.id, ok });
  }
  bookNight() { const a = this.challenge, c = a && CHALLENGES.find((x) => x.id === a.id); if (c) this.endChallenge(c, false); }

  updateStory(dt) { this.updateScene(dt); if (this.trading) { this.watchOrder(); this.watchChallenge(); } }
}
