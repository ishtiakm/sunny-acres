// Rose's old photo: what is broken on the farm, who misses it, and what happens when it comes back.
// The texts and prices are at the top. The rules for repairs, the fair, the wish, orders and the challenge book follow.
// World inherits from Story.

import { Moments } from './moments.js';
import { rand } from './entities.js';
import { CHALLENGES, CROWD, FAIR, GEAR, HOMES, ORDER, PERSONAL, TOWN, TOYS } from './rules.js';
import { Ride } from './vehicles.js';

/** Everything in the photo of a state. Each `id` is also the building site of that name in levels.js, which has the price.
    `main`   one of Rose's three shops. Two of them bring the fair back.
    `was` / `miss` / `brings`  what it was, who misses it, what it brings. `say` is Rose before and after.
    `ride`   who comes by when it opens: [vehicle, where it stops]. */
export const STORY = {
  iowa: {
    things: [
      { id: 'bakery', name: 'Rose\'s old bakery', at: [840, 180], was: 'The first warm oven in the county.', miss: 'Rose', brings: 'Bread', say: ['', ''] },
      { id: 'tomato', name: 'Rose\'s tomato field', at: [660, 690], was: 'Rose\'s ribbon tomatoes grew here.', miss: 'Rose and the neighbors', brings: 'Tomatoes',
        say: ['My tomatoes won a ribbon once. The weeds have won everything since.', 'Red ones! I can smell the summer.'], photo: 'The first tomatoes' },
      { id: 'coop', name: 'The chicken coop', at: [316, 420], was: 'Twelve hens lived here, and one very loud rooster.', miss: 'The early birds', brings: 'Eggs',
        say: ['The hens moved in with my cousin. She wants her sofa back.', 'Listen to them gossip! They have a lot to catch up on.'], photo: 'The hens are home' },
      { id: 'cow', name: 'Cows in the red barn', at: [316, 690], was: 'The whole town got its milk here.', miss: 'The whole town', brings: 'Milk', ride: ['wagon', 480],
        say: ['I can still hear the milk cans.', 'The milk cart! It has not come by for twenty years.'], photo: 'The milk cart rolls again' },
      { id: 'pizza', name: 'Rose\'s pizza oven', main: true, at: [1300, 200], was: 'Friday was pizza day, for the whole town.', miss: 'Old Walter', brings: 'Pizza',
        say: ['Old Walter still asks me about Friday pizza.', 'Walter took one bite and tore up his MegaMart card!'], photo: 'Walter and the first pizza' },
      { id: 'field', name: 'Rose\'s back field', at: [2180, 470], was: 'My orchard and my pie shop stood behind that fence.', miss: 'Rose', brings: 'New land, and room for three more shelves',
        say: ['There is so much more behind that fence, dear.', 'Look how big it is! I had forgotten the view.'], photo: 'The fence is open' },
      { id: 'windmill', name: 'The windmill', at: [590, 210], was: 'It turned the big wheel in every kitchen.', miss: 'Every kitchen', brings: 'All kitchens run 40% faster',
        say: ['It only ever stopped for lunch. And then for twenty years.', 'Round and round! I am dizzy with joy.'], photo: 'The windmill turns' },
      { id: 'apple', name: 'The apple orchard', at: [2250, 965], was: 'The best climbing trees in Iowa.', miss: 'Everybody who likes pie', brings: 'Apples',
        say: ['I know every branch. I fell off most of them.', 'Apples! Now I have no excuse not to bake.'], photo: 'The orchard wakes up' },
      { id: 'pie', name: 'Rose\'s pie shop', main: true, at: [2310, 700], was: 'People drove two hours for a slice.', miss: 'Everybody who likes pie', brings: 'Pie',
        say: ['The recipe? It never left my apron.', 'The first pie from my recipe. It tastes like home.'], photo: 'The first pie' },
      { id: 'cake', name: 'Rose\'s cake shop', main: true, at: [700, 900], was: 'Every birthday in town began here.', miss: 'The school children', brings: 'Cake, and the school bus', ride: ['bus', 1365],
        say: ['The whole class sat right here, with cream on their noses.', 'Listen! That is the school bus. They remember!'], photo: 'The first class photo' },
      { id: 'house', name: 'A light in Rose\'s farmhouse', short: 'Rose\'s house', home: true, icon: 'house', was: 'Rose lived here. The light went out when she left.', miss: 'Rose', brings: 'Rose comes home',
        say: ['I left the kettle on the stove. It must be ready by now.', 'Home. And you even found my kettle.'], photo: 'Rose is home' },
      { id: 'meadow', name: 'The fair entrance', across: true, at: [1150, 1390], was: 'The county fair stood here every summer.', miss: 'All of Iowa', brings: 'The fair, and room for the big rides', ride: ['wagon', 980],
        say: ['The Ferris wheel stood right there. I was never sick on it. Hardly ever.', 'It is standing again! Now we only need a fair.'], photo: 'The old fair entrance' },
    ],
    fair: { name: 'The fair', say: ['When you are ready, dear. The fair has waited for twenty years, it can wait for one more market.', 'I had one blue ribbon. Now there are two.'] },
  },
};

/* What the repairs of version 4.0 cost, and which buildings a finished one became. */
const OLD = { school: [240, 340, 1100], garden: [220, 320, 1000], milk: [320, 420, 1400], orchard: [900, 1400], windmill: [1300], meadow: [1500, 4200] };
const NOW = { school: ['tomato', 'pizza'], garden: ['tomato'], milk: ['cow'], orchard: ['field', 'apple'], windmill: ['windmill'], meadow: ['meadow'] };
/** A farm from version 4.0: finished repairs become buildings, and money in unfinished ones goes back to the player. */
export function modernize(s) {
  const old = s?.story?.repairs;
  if (!old || !s.farm) return s;
  s = JSON.parse(JSON.stringify(s));
  const have = new Set(Array.isArray(s.farm.unlocked) ? s.farm.unlocked : []);
  let back = 0;
  for (const id in OLD) {
    const n = Number.isFinite(old[id]) ? Math.max(0, Math.min(OLD[id].length, Math.floor(old[id]))) : 0;
    if (n === OLD[id].length) for (const b of NOW[id]) have.add(b); else for (let i = 0; i < n; i++) back += OLD[id][i];
  }
  if (have.has('apple')) have.add('field');
  delete s.story.repairs;
  s.farm.unlocked = [...have];
  s.money = (Number.isFinite(s.money) ? s.money : 0) + back;
  s.refund = back;
  return s;
}

export class Story extends Moments {
  setupStory() {
    this.fairs = 0;
    this.wish = null;                // { kind, id }: the player's own next wish
    this.order = null;               // an accepted offer for this market
    this.orderAt = 0;
    this.challenge = null;           // the entry of the challenge book that runs in the next market
    this.stars = {};                 // entries that were done
    this.scene = null;               // a happy moment after something came back
  }
  packStory() { const { fairs, wish, order, challenge, stars } = this; return { fairs, wish, order, challenge, stars }; }
  loadStory(s = {}) {
    const n = (v, m) => (Number.isFinite(v) ? Math.min(m, Math.max(0, Math.floor(v))) : 0);
    this.fairs = n(s.fairs, 9999);
    this.wish = typeof s.wish?.kind === 'string' && s.wish.kind !== 'thing' ? { kind: s.wish.kind, id: s.wish.id } : null;
    const o = s.order; this.order = o && this.farm.shelves[o.type] && Number.isFinite(o.n) && Number.isFinite(o.pay) ? { ...o } : null;
    this.challenge = CHALLENGES.some((c) => c.id === s.challenge?.id) ? { ...s.challenge } : null;
    for (const c of CHALLENGES) if (s.stars?.[c.id]) this.stars[c.id] = true;
  }

  /* ------------------------------------------------------------- Rose's photo */

  get things() { return STORY[this.state.id]?.things || []; }
  thing(id) { return this.things.find((t) => t.id === id); }
  /** Whether it stands again. */
  whole(id) { return id === 'house' ? this.chest.own.house > 0 : !!this.farm?.unlocked.has(id); }
  /** How many of Rose's three shops are open. */
  get mainDone() { return this.farm.shops; }
  get fairReady() { return this.whole('meadow'); }
  /** The building site that is worth a look now: one with money in it, else the cheapest. */
  get nextThing() { return this.farm.pads.filter((p) => this.thing(p.id)).sort((a, b) => (b.id === 'meadow') - (a.id === 'meadow') || (b.paid > 0) - (a.paid > 0) || a.remaining - b.remaining)[0] || null; }
  get storyCrowd() { return this.things.reduce((a, t) => a + (t.id === 'bakery' || t.home || !this.whole(t.id) ? 0 : CROWD.built), 0); }

  /** A site from the photo is paid for: somebody comes by who missed it. */
  cameBack(id) {
    const t = this.thing(id);
    if (!t || id === 'bakery') return;
    this.scene = { id, t: 0, ride: t.ride && !this.surprise ? new Ride(...t.ride) : null };
    if (this.scene.ride) { this.rides.push(this.scene.ride); this.farm.sfx('horn'); }
    this.events.push({ type: 'fixed', id, at: { x: t.at[0], y: t.at[1] } });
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

  /* -------------------------------------------------------------- the wish */

  /** What the player pinned with a heart: { name, cost, have, own }. `own` things are paid by the travel fund too. */
  priceOf({ kind, id }) {
    const o = this.chest.own;
    if (kind === 'toy') return TOYS[id] && !this.owns(id) ? { name: TOYS[id].name, cost: TOYS[id].cost, own: true } : null;
    if (kind === 'gear') { const l = GEAR[id]?.levels[o[id]]; return l ? { name: l.name, cost: l.cost, own: true, lv: o[id] + 1 } : null; }
    if (kind === 'house') { const h = HOMES[o.house]; return h ? { name: h.name, cost: h.cost, own: true } : null; }
    if (kind === 'town') { const t = TOWN[this.state.id]?.[id]; return t && !this.chest.town[id] ? { name: t.name, cost: t.cost, own: true } : null; }
    if (kind === 'me') { const c = PERSONAL[id]?.cost[this.up[id]]; return c ? { name: PERSONAL[id].name, cost: c } : null; }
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
