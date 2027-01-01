// Rose's old photo: what is broken on the farm, who misses it, and what happens when it comes back.
// The texts and prices are at the top. The rules for repairs, the fair, the wish and the challenge book follow.
// World inherits from Story.

import { Moments } from './moments.js';
import { rand } from './entities.js';
import { STATES } from './levels.js';
import { ALONE, CARS, CHALLENGES, CROWD, FAIR, FRESH, GEAR, HOMES, PERSONAL, RETIRED, TOWN, TOYS } from './rules.js';
import { Ride } from './vehicles.js';
import { PEOPLE } from './texts.js';

/** Everything in the photo of a state. Each `id` is also the building site of that name in levels.js, which has the price.
    `main`   one of Rose's three shops. Two of them bring the fair back.
    `was` / `miss` / `brings`  what it was, who misses it, what it brings. `say` is Rose before and after.
    `ride`   who comes by when it opens: [vehicle, where it stops]. */
/*  `who` explains things here, `lead` is who the player is (see PEOPLE in texts.js), `first` is the first building and `good`
    what it makes: three of them are sold in peace before the market opens. `bus` is the building that brings the bus.
    `picture` is what the picture button shows. `back`, `oven`, `says` and `skip` are words, and hints that a state does not have. */
export const STORY = {
  iowa: {
    who: 'rose', first: 'bakery', good: 'bread', bus: 'cake', picture: 'photo', back: 'It is back!', oven: ['The oven is warm again', 'Rose\'s old bakery'],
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
  florida: {
    who: 'rosa', lead: 'irrfan', first: 'grill', good: 'grill', bus: 'coconut', picture: 'hotel', back: 'Another window lights up!', oven: ['The old grill is hot again', 'Your first kitchen'],
    site: 'square', skip: ['fair'], titles: { earn: 'Rosa\'s record' },
    says: {
      present: 'A good first day, Irrfan. Here, a little something for the pier. Put it wherever you like.',
      upgrade: 'See the little plus signs? They make a thing bigger. Start where the fish jump.',
      repairs: 'Look at the hotel. Every green square lights one more window.',
      shop: 'Rose sent her truck, all the way from Iowa! Have a look inside when you like.',
      staff: (w) => `You run like a crab at low tide. ${w.pool[0]?.name || 'Cleo'} from the beach is looking for work.`,
      express: 'Such a long line! Ring the bell, and everybody pays at once.',
      camera: 'Forty years, and I still stop for this light. Take my old camera!',
      harvest: 'So much is ready at the same time! One tap, and a whole pond or field is picked.',
      board: 'Four kinds of goods! This board shows what sells and what is missing.',
      crop: 'Did you see that? Now and then one of them turns to gold. Tap it quickly!',
      merchant: 'That is Barnaby. He buys what you have too much of. He even bought my old anchor.',
      waiter: (w) => `Irrfan, slow down! Good people like ${w.pool[0]?.name || 'Cleo'} can carry plates, too. Tap the counter.`,
      bus: 'The beach camp is coming! Fill the shelves, children swim until they are starving.',
    },
    things: [
      { id: 'lime', name: 'The lime trees', at: [660, 690], was: 'The room smells of limes. Rosa kept it for the gardener.', miss: 'The gardener', brings: 'Limes', say: ['My grill never worked without limes.', 'Limes! Now we only need a fire.'], photo: 'The lime trees' },
      { id: 'grill', name: 'Rosa\'s old grill', main: true, at: [840, 180], was: 'The cook\'s room. His hat still hangs on the door.', miss: 'The cook', brings: 'Grilled fish', say: ['It has been cold for three summers.', 'Smoke over the beach! Everybody will be here in a minute.'], photo: 'The first grilled fish' },
      { id: 'shrimp', name: 'The shrimp pond', at: [350, 420], was: 'Two sisters came every winter, only for the shrimp.', miss: 'Two sisters from Tampa', brings: 'Shrimp', say: ['The shrimp are still there. They are only shy.', 'Bubbles! That means they are happy. Or hungry. It looks the same.'], photo: 'Bubbles in the pond' },
      { id: 'field', name: 'The old garden', at: [2180, 470], was: 'The best room, with a view over the whole garden.', miss: 'A painter', brings: 'New land, and room for three more shelves', say: ['Behind the fence is my old garden. I lost the key, and then the garden.', 'There it is! I can even see my old bench. Well, half of it.'], photo: 'The garden is open' },
      { id: 'coconut', name: 'The coconut palms', at: [2250, 965], was: 'A quiet room. Only the coconuts made a noise at night.', miss: 'A retired sailor', brings: 'Coconuts', say: ['Do not stand under them. That is all I know about coconuts.', 'Plop! There goes the first one.'], photo: 'The first coconuts' },
      { id: 'crab', name: 'The crab traps', at: [285, 965], was: 'Somebody painted a crab on the wall here. It looks angry.', miss: 'A family with four children', brings: 'Crabs', say: ['My traps are still under the pier. I hope the crabs have forgotten me.', 'See how they wiggle? Mind your fingers!'], photo: 'The first crabs' },
      { id: 'ice', name: 'The ice house', at: [650, 930], was: 'Always the coldest room in the house. Nobody knows why.', miss: 'A couple from Alaska', brings: 'Everything from the sea stays fresh overnight', say: ['Without ice, my neighbors get everything at sunset. For half the price, the rascals.', 'Finally! Fish, shrimp and crabs can sleep here now.'], photo: 'The ice house' },
      { id: 'spice', name: 'The spice garden', at: [2250, 745], was: 'The pillow still smells of pepper.', miss: 'A lady who sneezes', brings: 'Spices', say: ['Red, yellow and green. I never learned which one is the hot one.', 'Achoo! Yes, that is the right place.'], photo: 'Three colors of spice' },
      { id: 'dock', name: 'Rosa\'s boat', at: [350, 780], was: 'The captain\'s room. It is the only one with a round window.', miss: 'The captain\'s crew', brings: 'Fish, shrimp and crabs from the sea, trip after trip', say: ['She has waited at the pier longer than I have.', 'There she goes! I have something in my eye. It must be salt.'], photo: 'The boat sails again' },
      { id: 'store', name: 'The storehouse', at: [2720, 380], brings: 'A place for everything that a restaurant cooks with', say: ['A restaurant eats more than a market, Irrfan. First we need a place to keep it all.', 'Now fill it! When the market feeds both, you can leave it to somebody else.'], photo: 'The storehouse' },
      { id: 'manager', name: 'Marisol, the manager', at: [2720, 560], brings: 'Somebody who runs the market while you cook', say: ['You cannot be everywhere. I tried. It is bad for the knees.', 'Marisol counts everything twice. Go and open your restaurant!'], photo: 'Marisol runs the market' },
      { id: 'terrace', name: 'Irrfan\'s', at: [4068, 560], was: 'The old restaurant below still has chairs on the tables.', miss: 'Everybody who eats standing up', brings: 'Your own restaurant, with a grill, two tables and a view', say: ['The best view in Florida, and nobody has sat there for years.', 'Look up, Irrfan. That is your name.'], photo: 'Opening night' },
      { id: 'shack', name: 'The shrimp shack', main: true, at: [3210, 250], was: 'A band used to sleep here. The walls still hum a little.', miss: 'A band with three guitars', brings: 'Coconut shrimp for your guests', say: ['Shrimp in coconut. My own recipe, from a very long rainy day.', 'You made it better than I ever did. Do not tell anybody.'], photo: 'The shrimp shack' },
      { id: 'crabhouse', name: 'The crab kitchen', main: true, at: [3470, 250], was: 'A famous singer stayed here once, and ate nothing but crab.', miss: 'A famous singer', brings: 'Spicy crab for your guests', say: ['Crab with fire. It made a mayor cry once.', 'Look at those flames! And look at those faces!'], photo: 'Flames in the crab kitchen' },
      { id: 'table6', name: 'Six tables', at: [3955, 700], was: 'A long room, big enough for a whole birthday party.', miss: 'A birthday party for grandpa', brings: 'Room for more guests, and for a festival', say: ['Two tables are a start. Six tables are a restaurant.', 'Six! I had four in my best year. Do not tell anybody.'], photo: 'Six tables' },
      { id: 'platter', name: 'Irrfan\'s platter', at: [4368, 350], was: 'A cookbook lies open here. The last page is empty.', miss: 'A lady who writes about food', brings: 'Your own recipe, only at the tables', say: ['You cook my recipes so well. What would yours be?', 'Fish, shrimp and crab on one plate! I am not crying. It is the pepper.'], photo: 'The first platter' },
      { id: 'square', name: 'The festival square', at: [4866, 420], was: 'The biggest window. From here you could see the whole festival.', miss: 'All of Florida', brings: 'The seafood festival, and room for the big rides', say: ['Boats with lights, all over the water. That was the seafood festival.', 'There it is! The festival comes with the next market.'], photo: 'The festival square' },
    ],
    // Two short lines after a big step: Irrfan writes to Rose, and she answers.
    letters: {
      grill: ['Dear Rose, I sold three grilled fish today. Nobody asked for the money back!', 'Dear Irrfan, my first bread was as hard as a brick. You are ahead of me!'],
      shrimp: ['Dear Rose, people call me by my name now. This morning I was still "the new boy".', 'Dear Irrfan, it took me two years to stop being "the girl with the wheat".'],
      field: ['Dear Rose, the pier has a garden now. I got lost in it, twice.', 'Dear Irrfan, a good garden should be a little too big. So should a good hat.'],
      shack: ['Dear Rose, two kitchens in my restaurant! I gave my borrowed apron back. I have my own.', 'Dear Irrfan, keep the first stain on it. That one brings luck.'],
      dock: ['Dear Rose, today I sent out a boat. I waved until I could not see it. It came back after ten minutes.', 'Dear Irrfan, I still wave at my cows. They never go anywhere.'],
      store: ['Dear Rose, everybody eats standing up here. If I had tables, would anybody come and sit down?', 'Dear Irrfan, I would. Keep a chair for me.'],
      crabhouse: ['Dear Rose, there are real flames in my kitchen now. The good kind.', 'Dear Irrfan, stand a little further back than you think.'],
      terrace: ['Dear Rose, tonight a sign lit up, and it had my name on it. I read it four times.', 'Dear Irrfan, read it once more for me. I have a cake in the oven.'],
      table6: ['Dear Rose, somebody asked for "the usual". I have a usual!', 'Dear Irrfan, now you are a restaurant. The rest is only chairs.'],
      platter: ['Dear Rose, I put my own dish on the menu. A man closed his eyes and said nothing for a whole minute.', 'Dear Irrfan, that is the best thing anybody can say.'],
      square: ['Dear Rose, I am planning a festival. Me! I still get lost in the garden.', 'Dear Irrfan, a festival is only dinner with more lights. You can do that.'],
      festival: ['Dear Rose, she gave me her cap. It is a little too big.', 'Dear Irrfan, so was my apron. One day you look down, and it fits.'],
    },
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

/** A farm that sold something the game no longer has: the goods and the improvements of its shelf are paid back in full. */
export function retire(s) {
  if (!s?.farm || !Object.keys(RETIRED).some((t) => s.farm.shelves?.[t])) return s;
  s = JSON.parse(JSON.stringify(s));
  const f = s.farm, n = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
  let back = 0;
  for (const t in RETIRED) {
    const key = `shelf:${t}`, cars = (Array.isArray(s.cars) ? s.cars : []).filter((c) => Array.isArray(c?.wants)), box = FRESH.length, [here, behind] = Array.isArray(f.shelves[t]) ? f.shelves[t] : [];
    let k = n(here) + n(behind) + n(f.boat?.load?.[t]);
    if (Array.isArray(f.ice)) k += n(f.ice.splice(box)[0]);
    for (const c of cars) { for (const o of c.wants) if (o?.type === t) k += n(o.got); c.wants = c.wants.filter((o) => o?.type !== t); }
    back += k * RETIRED[t] + n(f.spentOn?.[key]) + n(f.upPaid?.[key]);
    for (const o of [f.shelves, f.boat?.load, f.level, f.miss, s.lv?.sold, s.ordered, ...['today', 'yesterday'].flatMap((d) => ['want', 'sold', 'missed', 'pricey', 'made'].map((x) => f[d]?.[x]))]) if (o) delete o[t];
    for (const o of [f.ups, f.spentOn, f.upPaid, f.upPick]) if (o) delete o[key];
    const more = s.report?.more;
    if (more?.best?.type === t) more.best = null;
    if (more?.slow?.icon === t) more.slow = null;
  }
  s.money = n(s.money) + Math.round(back);
  s.paidBack = Math.round(back);
  return s;
}

/** Before 4.6 the shrimp shack and the crab kitchen stood in the market, and the restaurant shared the grill. Both kitchens are
    free in the new yard, with their improvements. Whoever has one gets the storehouse too, and an open restaurant its own grill. */
export function moveKitchens(s) {
  const have = s?.farm?.unlocked, open = Array.isArray(have) && have.includes('terrace');
  if (!Array.isArray(have) || have.includes('store') || !(open || have.includes('shack') || have.includes('crabhouse'))) return s;
  s = JSON.parse(JSON.stringify(s));
  const f = s.farm, r = f.rest, n = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  f.unlocked = [...f.unlocked.filter((id) => id !== 'terrace'), 'store', ...(open ? ['terrace'] : [])];
  // The kitchens are not empty on the first day.
  if (open) {
    f.ready = true; f.store = [10, 10, 10, 10, 10, 10];
    const old = f.machines?.platter; if (Array.isArray(old)) f.machines.platter = [n(old[0]), 6, n(old[2]), n(old[3])];
    f.machines = { ...f.machines, rgrill: [0, 6, 6] };
  }
  if (r && typeof r === 'object') {
    const p = r.plates && typeof r.plates === 'object' ? r.plates : {}, q = r.set || {};
    r.plates = { fishplate: n(p.grill) + n(q.grill), cshrimp: n(p.cshrimp) + n(q.cshrimp), scrab: n(p.scrab) + n(q.scrab) };
    delete r.set; delete r.first;
    for (const t of Array.isArray(r.tables) ? r.tables : []) for (const o of Array.isArray(t?.order) ? t.order : []) if (o?.[0] === 'grill') o[0] = 'fishplate';
  }
  s.moved = open ? 2 : 1;
  return s;
}

/** Before 4.7 a stand had steps of its own. Money in an unfinished one goes back to the player, every other step that somebody had
    begun keeps its old price, and what the storehouse got today counts on the new board. */
export function calmDown(s) {
  if (!s?.farm || s.ed >= 47) return s;
  s = JSON.parse(JSON.stringify(s));
  const f = s.farm, paid = f.upPaid && typeof f.upPaid === 'object' ? f.upPaid : {}, n = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
  let back = 0;
  f.upOld = {};
  for (const k in paid) if (k.startsWith('shelf:')) { back += n(paid[k]); delete paid[k]; } else if (n(paid[k])) f.upOld[k] = 1;
  // A site that somebody had begun keeps its old price. Where the price went down, what was paid too much goes back.
  f.padOld = {};
  for (const d of STATES.flatMap((x) => x.pads || []).filter((x) => x.was)) {
    const p = n(f.paid?.[d.id]);
    if (p && d.was > d.cost) { back += Math.max(0, p - d.cost + 1); f.paid[d.id] = Math.min(p, d.cost - 1); } else if (p) f.padOld[d.id] = 1;
  }
  f.board = { ...(f.today?.stored || {}) };
  if (String(s.story?.wish?.id).startsWith('shelf:')) s.story.wish = null;
  s.money = n(s.money) + Math.round(back);
  return s;
}

export class Story extends Moments {
  setupStory() {
    this.fairs = 0;
    this.alone = false;              // level 1 is done: the farm runs by itself
    this.passed = false;             // the next level was already open, so nobody has to show anything
    this.unseen = {};                 // what the player has not seen yet: `party` after a fair, `level` when a level is done
    this.partied = false;            // the first party was shown to the end
    this.wish = null;                // { kind, id }: the player's own next wish
    this.stars = {};                 // the challenge book: how many stars each entry has
    this.best = {};                  // and the best result so far
    this.newStars = [];              // the stars of this market
    this.mail = [];                  // big steps that Irrfan has not written about yet
    this.bookT = 0;
    this.scene = null;               // a happy moment after something came back
  }
  packStory() { const { fairs, alone, unseen, partied, wish, stars, best, newStars, mail } = this; return { fairs, alone, aims: this.aims.filter((a) => a.ok).length, unseen: { ...unseen }, partied, wish, stars, best, newStars, mail }; }
  loadStory(s = {}) {
    const n = (v, m) => (Number.isFinite(v) ? Math.min(m, Math.max(0, Math.floor(v))) : 0);
    this.fairs = n(s.fairs, 9999); this.alone = !!s.alone; this.partied = !!s.partied;
    this.unseen = { ...(s.unseen?.party ? { party: { first: !!s.unseen.party.first } } : {}), ...(s.unseen?.level ? { level: true } : {}) };
    this.wish = typeof s.wish?.kind === 'string' && s.wish.kind !== 'thing' ? { kind: s.wish.kind, id: s.wish.id } : null;
    // A star from version 4.0 was just `true`.
    for (const c of CHALLENGES) { const v = s.stars?.[c.id], b = s.best?.[c.id]; if (v) this.stars[c.id] = v === true ? 1 : n(v, 3); if (Number.isFinite(b)) this.best[c.id] = b; }
    this.mail = (Array.isArray(s.mail) ? s.mail : []).filter((id) => this.tale.letters?.[id]).slice(0, 12);
    this.newStars = (Array.isArray(s.newStars) ? s.newStars : []).filter((id) => CHALLENGES.some((c) => c.id === id)).slice(0, 60);
  }

  /* ------------------------------------------------------------- Rose's photo */

  get tale() { return STORY[this.state.id] || {}; }
  /** The entries of the challenge book that belong to this state. */
  get book() { const p = this.state.prices; return CHALLENGES.filter((c) => (!c.state || c.state === this.state.id) && (!c.type || p[c.type] || this.state.menu?.[c.type])); }
  /** How bright a window of Hotel Rosa is, from 0 to 1. */
  lit(id) { if (id === 'festival') return this.fairs ? 1 : this.whole('square') ? 0.8 : 0; if (this.farm?.unlocked.has(id)) return 1; const p = this.farm?.pads.find((x) => x.id === id); return p ? Math.min(0.95, p.paid / p.def.cost) : 0; }
  get things() { return STORY[this.state.id]?.things || []; }
  thing(id) { return this.things.find((t) => t.id === id); }
  /** Whether it stands again. */
  whole(id) { return id === 'house' ? this.chest.own.house > 0 : !!this.farm?.unlocked.has(id); }
  /** How many of Rose's three shops are open. */
  get mainDone() { return this.farm.shops; }
  get fairReady() { return this.whole(this.tale.site || 'meadow'); }
  /** The building site that is worth a look now: one with money in it, else the cheapest. */
  get nextThing() { return this.farm.pads.filter((p) => this.thing(p.id) && p.remaining > 0).sort((a, b) => (b.id === 'meadow') - (a.id === 'meadow') || ['manager', 'store', 'terrace'].reduce((n, id) => n || (b.id === id) - (a.id === id), 0) || (b.paid > 0) - (a.paid > 0) || a.remaining - b.remaining)[0] || null; }
  get storyCrowd() { return this.things.reduce((a, t) => a + (t.id === this.tale.first || t.home || !this.whole(t.id) ? 0 : CROWD.built), 0); }

  /** A site from the photo is paid for: somebody comes by who missed it. */
  cameBack(id) {
    const t = this.thing(id);
    if (!t || this.guided) return;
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
    if (kind === 'up') { const c = this.farm.building(id) && this.farm.cheapest(id); return c ? { name: (this.farm.option(id, this.farm.nextUp(id)) || this.farm.offers(id)[0]).name, cost: c + (this.farm.upPaid[id] || 0), paid: this.farm.upPaid[id] || 0 } : null; }
    if (kind === 'pad') { const p = this.farm.pads.find((x) => x.id === id); return p && p.remaining > 0 ? { name: p.def.label, cost: p.def.cost, paid: p.paid } : null; }
    return null;
  }
  get wishNow() {
    const p = this.wish && this.priceOf(this.wish);
    if (this.wish && !p) this.wish = null;
    return p ? { ...this.wish, ...p, have: Math.min(p.cost, (p.paid || 0) + (p.own ? this.wallet : this.money)) } : null;
  }
  /** What could be the next goal: building sites first, then a few other things, the cheapest first. */
  get goals() {
    const f = this.farm, near = (a, b) => a.cost - (a.paid || 0) - b.cost + (b.paid || 0), all = (l, n) => l.map(([kind, id]) => ({ kind, id, ...this.priceOf({ kind, id }) })).filter((x) => x.cost).sort(near).slice(0, n), w = this.wishNow;
    const list = [...all(f.pads.filter((p) => !f.padLock(p)).map((p) => ['pad', p.id]), 5), ...all(f.keys().map((k) => ['up', k]), 2), ...(this.has('shop') ? [...all([['house', 'house']], 1), ...all(Object.keys(TOWN[this.state.id] || {}).map((k) => ['town', k]), 1)] : [])];
    return w && !list.some((x) => x.kind === w.kind && x.id === w.id) ? [w, ...list] : list;
  }
  setWish(kind, id) { this.wish = this.wish?.kind === kind && this.wish.id === id ? null : { kind, id }; }

  /* -------------------------------------------------------------- the fair */

  /** Whether a fair can be planned now. It works at any time, also during a market, but there is only one at a time. */
  get canFair() { return this.fairReady && !this.guided && !this.fairPlanned && !this.eventOn; }
  /** The next market becomes the fair. The first one is planned by itself as soon as its place is built. */
  planFair() {
    if (!this.canFair) return false;
    this.fairDay = this.day + (this.phase === 'morning' ? 0 : 1);
    this.events.push({ type: 'fairPlan' });
    return true;
  }
  /** After the first festival Rosa's cap belongs to Irrfan. */
  wearCap() {
    if (this.tale.lead !== 'irrfan') return;
    const has = this.fairs > 0;
    Object.assign(PEOPLE.irrfan.look, { hat: has ? 'cap' : '', band: has ? '#ffffff' : PEOPLE.irrfan.look.shirt }); PEOPLE.rosa.look.hat = has ? '' : 'cap';
    if (this.player) this.player.look = { ...PEOPLE.irrfan.look };
  }
  get fairPlanned() { return this.fairDay > this.day || (this.fairDay === this.day && this.phase === 'morning'); }
  /** After the fair. It cannot fail. A good one only makes the party bigger. */
  fairNight(d) {
    if (this.fairDay !== this.day) return null;
    this.fairs++;
    if (this.fairs === 1 && this.tale.letters?.festival) this.mail.push('festival');
    this.wearCap();
    const first = this.fairs === 1, prize = first ? FAIR.prize : FAIR.again;
    this.chest.fund += prize;
    this.unseen.party = { first };
    this.events.push({ type: 'fairEnd', first, served: d.served });
    return { prize, first };
  }

  /* ------------------------------------------------------------ the levels */

  /** What a farm has to show so that the next level opens: [{ icon, text, now, ok }]. Empty where there is nothing to show. */
  get aims() {
    if (this.state.id !== 'iowa' || this.alone || this.passed || !this.farm) return [];
    const f = this.farm, d = (this.phase === 'morning' ? f.yesterday : f.today) || f.today, all = this.state.order.length, have = Object.keys(f.shelves).length;
    const moved = d.mine + d.team, team = moved ? d.team / moved : 0, came = d.served + d.lost.empty + d.lost.queue + d.lost.price, empty = came ? d.lost.empty / came : 1, pct = (v) => `${Math.round(v * 100)}%`;
    return [
      { icon: 'basket', text: `All ${all} goods are on sale`, now: `${have} of ${all}`, ok: have >= all },
      { icon: 'cash', text: 'Somebody from your team works at the register', now: '', ok: f.workers.some((w) => w.job?.k === 'till') },
      { icon: 'farmer', text: 'Your helpers bring at least 3 of 4 goods', now: moved ? pct(team) : '', ok: moved > 0 && team >= ALONE.team },
      { icon: 'smile', text: 'At most 1 in 10 shoppers leaves because a shelf is empty', now: came ? `${d.lost.empty} of ${came}` : '', ok: came > 0 && empty <= ALONE.empty },
    ];
  }
  /** Sunset: whether this market ran by itself. A market that closed early does not count. */
  levelNight(early) {
    const a = this.aims;
    if (early || !a.length || !a.every((x) => x.ok)) return;
    this.alone = true; this.unseen.level = true;
    this.events.push({ type: 'level' });
  }

  /* ----------------------------------------------------- the challenge book */

  /** The entries that can be reached on this farm. */
  get bookNow() {
    const ok = { cars: this.day >= CARS.from, bus: this.day >= 2, harvest: this.has('harvest') || this.has('express'), rides: this.farm.today.tickets > 0 || !!this.best.tickets, boat: this.whole('dock'), terrace: this.whole('terrace'), drinks: this.whole('drinks'), platter: this.whole('platter') };
    return this.book.filter((c) => this.stars[c.id] || this.best[c.id] !== undefined || ((!c.type || this.farm.shelves[c.type] || this.farm.rest?.station(c.type)) && (!c.last || this.farm.shelves[this.state.order.at(-1)]) && (!c.needs || ok[c.needs])));
  }
  /** The result of an entry in this market so far, or null when it does not count yet. */
  bookResult(c) {
    const f = this.farm, d = f.today;
    if (c.k === 'sell') return d.sold[c.type] || 0;
    if (c.k === 'dishes') return this.state.main.reduce((a, id) => a + (d.sold[this.state.machines[id].makes] || 0), 0);
    if (c.k === 'kinds') return Object.values(d.sold).filter((n) => n >= 10).length;
    if (c.k === 'nine') { const all = f.def.order.map((t) => d.sold[t] || 0); return all.length < (f.def.terrace ? 7 : 9) ? 0 : Math.min(...all); }
    if (c.k === 'lost') return d.served >= c.served ? d.lost.empty + d.lost.queue + d.lost.price : null;
    if (c.k === 'hungry') return d.tables >= c.tables ? d.tablesLost : null;
    if (c.k === 'tableFast') return d.tableFast ? Math.ceil(d.tableFast) : null;
    if (c.k === 'fast') return d.carFast ? Math.ceil(d.carFast) : null;
    return { serve: d.served, earn: d.earned, kids: d.kids || 0, powers: d.powers || 0, cars: d.carsFull, tickets: d.tickets, landed: d.landed, tables: d.tables, tips: d.tips, guests: d.guests, plates: d.plates, tablesFull: d.tablesFull, tablePay: d.tablePay, trips: this.sailed === this.day ? this.trips : 0 }[c.k] || 0;
  }
  /** Every entry counts in every market. Nobody has to choose anything. */
  watchBook(night) {
    for (const c of this.book) {
      const v = c.night && !night ? null : this.bookResult(c);
      if (!v && !(c.low && v === 0)) continue;
      const best = this.best[c.id];
      if (best === undefined || (c.low ? v < best : v > best)) this.best[c.id] = v;
      const at = this.stars[c.id] || 0, next = c.n[at];
      if (next === undefined || (c.low ? v > next : v < next)) continue;
      this.stars[c.id] = at + 1;
      this.newStars.push(c.id);
      this.toFund(c.prize * (at + 1), { x: this.farm.register.x, y: this.farm.register.y - 60 });
      this.events.push({ type: 'star', id: c.id, n: at + 1, prize: c.prize * (at + 1) });
      return;                         // one cheer at a time
    }
  }
  /** Sunset: the last entries are decided. Returns the stars of the day. */
  bookNight() { for (let i = 0; i < 60; i++) { const n = this.newStars.length; this.watchBook(true); if (this.newStars.length === n) break; } const list = this.newStars; this.newStars = []; return list; }

  updateStory(dt) { this.updateScene(dt); if (!this.fairs) this.planFair(); if (this.trading && !this.guided && (this.bookT -= dt) <= 0) { this.bookT = 0.5; this.watchBook(); } }
}
