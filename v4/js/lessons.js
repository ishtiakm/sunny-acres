// Short lessons. Each new part of the game is explained once, when it first appears.
// `say` is one bubble, `at` is what the arrow points at, `done` ends it early. No lesson needs a tap.

import { LAND } from './restaurant.js';
const plot = (w, t) => { const p = w.farm.plots[t]; return p && { x: p.x, y: p.y, h: 85 }; };
const shelf = (w, t) => { const s = w.farm.shelves[t]; return s && { x: s.x, y: s.y, h: 95 }; };
const pad = (w, id) => { const p = w.farm.pads.find((x) => x.id === id); return p && { x: p.x, y: p.y, h: 70 }; };
const ui = (...sel) => ({ ui: sel });
const has = (w, t) => w.player.stack.includes(t);

const sold = (w, t) => (w.farm.today.sold[t] || 0) + (w.lv.sold[t] || 0);
const port = (w, t) => { const p = w.farm.machines[0]?.ports.find((q) => q.needs === t); return p && { x: p.inX, y: p.inY, h: 60 }; };
const IOWA = [
  /* The first loaf: one step after the other, by hand. `stay` keeps it until it is done. */
  { id: 'pick', stay: true, say: 'Walk into the wheat. You pick it by yourself.', at: (w) => plot(w, 'wheat'), done: (w) => w.player.stack.length > 4 || w.farm.shelves.wheat.count > 2 || w.farm.stats.served > 0 },
  { id: 'shelf', stay: true, say: 'Now carry it to the wheat shelf.', at: (w) => shelf(w, 'wheat'), done: (w) => w.farm.shelves.wheat.count > 3 || w.farm.queue.length > 0 || w.farm.stats.served > 0 },
  { id: 'sell', stay: true, say: 'People want to pay! Stand on SELL, then grab the money.', at: (w) => (w.farm.cash.value && !w.farm.queue.length ? { x: w.farm.cash.x, y: w.farm.cash.y, h: 60 } : w.farm.queue.length || !w.farm.stats.served ? { x: w.farm.register.x, y: w.farm.register.y - 60, h: 60 } : null), done: (w) => w.money > 5 || w.farm.unlocked.has('bakery') },
  { id: 'bakery', stay: true, say: 'The oven is cold. Earn $18, stand on the green square and light it again!', at: (w) => (w.money + 3 >= (w.farm.pads.find((p) => p.id === 'bakery')?.remaining || 0) ? pad(w, 'bakery') : null), done: (w) => w.farm.unlocked.has('bakery') },
  { id: 'bake', stay: true, say: 'Bring wheat to the bakery. Then carry the bread to its shelf.', when: (w) => !w.talking, at: (w) => { const m = w.farm.machines[0]; return !m ? null : has(w, 'bread') ? shelf(w, 'bread') : m.output ? { x: m.outX, y: m.outY, h: 60 } : has(w, 'wheat') ? { x: m.ports[0].inX, y: m.ports[0].inY, h: 60 } : plot(w, 'wheat'); }, done: (w) => (w.farm.today.sold.bread || 0) + (w.lv.sold.bread || 0) > 1 },
];
/** The first dish at the pier: scoop, sell, plant limes, light the grill, sell three. */
const FLORIDA = [
  { id: 'f-pick', stay: true, say: 'Walk along the pond. You scoop the fish out by yourself.', at: (w) => plot(w, 'fish'), done: (w) => w.player.stack.length > 4 || w.farm.shelves.fish.count > 2 || w.farm.stats.served > 0 },
  { id: 'f-shelf', stay: true, say: 'Now carry them to the fish shelf.', at: (w) => shelf(w, 'fish'), done: (w) => w.farm.shelves.fish.count > 3 || w.farm.queue.length > 0 || w.farm.stats.served > 0 },
  { id: 'f-sell', stay: true, say: 'People want to pay! Stand on SELL, then grab the money.', at: (w) => (w.farm.cash.value && !w.farm.queue.length ? { x: w.farm.cash.x, y: w.farm.cash.y, h: 60 } : w.farm.queue.length || !w.farm.stats.served ? { x: w.farm.register.x, y: w.farm.register.y - 60, h: 60 } : null), done: (w) => w.money > 5 || w.farm.unlocked.has('lime') },
  { id: 'f-lime', stay: true, say: 'My grill needs limes. Earn $20 and stand on the green square!', at: (w) => (w.money + 3 >= (w.farm.pads.find((p) => p.id === 'lime')?.remaining || 0) ? pad(w, 'lime') : null), done: (w) => w.farm.unlocked.has('lime') },
  { id: 'f-grill', stay: true, say: 'People buy limes, too. When you have $45, light the grill!', at: (w) => (w.money + 3 >= (w.farm.pads.find((p) => p.id === 'grill')?.remaining || 0) ? pad(w, 'grill') : null), done: (w) => w.farm.unlocked.has('grill') },
  { id: 'f-cook', stay: true, say: 'Bring fish and limes to the grill. Then carry the dishes to their shelf.', when: (w) => !w.talking, at: (w) => { const m = w.farm.machines[0]; return !m ? null : has(w, 'grill') ? shelf(w, 'grill') : m.output ? { x: m.outX, y: m.outY, h: 60 } : has(w, 'fish') && m.ports[0].space ? port(w, 'fish') : has(w, 'lime') && m.ports[1].space ? port(w, 'lime') : plot(w, m.ports[0].count > m.ports[1].count ? 'lime' : 'fish'); }, done: (w) => sold(w, 'grill') >= 1 || w.baked },
];
/** The first table that waits for something. */
const table = (w, s) => w.farm.rest?.tables.find((t) => t.visit?.s === s) || null;
const spotOf = (t) => t && { x: t.x, y: t.y, h: 60 };
const LATER = [
  { id: 'r-hand', say: 'A hand goes up! Walk to the table, and you write down what they want.', when: (w) => table(w, 'hand') && w.player.x > LAND.from, at: (w) => spotOf(table(w, 'hand')), done: (w) => w.marks.has('tookOrder') },
  { id: 'r-fetch', say: 'Now fetch what they ordered. Walk to the green ring, right in front of the dish.', when: (w) => table(w, 'dishes') && w.player.x > LAND.from, at: (w) => { const t = table(w, 'dishes'), r = w.farm.rest, o = t?.visit.order.find((x) => !x.here), b = o && (r.bin(o.type) || r.station(o.type)); return !o ? null : o.by || w.player.stack.includes(o.type) ? spotOf(t) : b ? { x: b.inX ?? b.outX, y: b.inY ?? b.outY, h: 60 } : null; }, done: (w) => w.farm.rest?.tables.some((t) => t.visit?.order.some((o) => o.here)) || w.marks.has('tablePaid') },
  { id: 'r-coins', say: 'They have paid, with a tip! Stand at the table to pick up the coins.', when: (w) => table(w, 'coins') && w.player.x > LAND.from, at: (w) => spotOf(table(w, 'coins')), done: (w) => w.marks.has('tablePaid') },
/* After that, only what follows from something the player just got. */
  { id: 'open', calm: true, stay: true, say: 'Turn the sign when you are ready. The market opens!', when: (w) => w.baked && w.marks.has('openRose'), at: () => ui('#btnMarket'), done: (w) => w.has('market') },
  { id: 'job', say: 'Tap your helper and give them a job. They keep at it all day.', when: (w) => w.farm.workers.length > 0 && w.farm.workers[0].age > 3 && !w.farm.workers.some((x) => x.job), at: (w) => { const x = w.farm.workers[0]; return x && { x: x.x, y: x.y, h: 85 }; }, done: (w) => w.farm.workers.some((x) => x.job) },
  { id: 'hand', say: 'Somebody waves! Walk to the green ring and lend a hand. If you are busy, a helper does it.', when: (w) => w.hand?.now && !w.hand.now.on, at: (w) => { const p = w.hand?.bot(); return p && { x: p.x, y: p.y, h: 70 }; }, done: (w) => w.hand?.busy || w.marks.has('hand') },
  { id: 'ride', say: 'Somebody drives the tractor for you. Or walk to it and take a ride, just for fun!', when: (w) => w.farm.tractor.lv > 0 && w.farm.tractor.state === 'park' && w.t > 25, at: (w) => ({ x: w.farm.tractor.x, y: w.farm.tractor.y, h: 100 }), done: (w) => w.marks.has('rode') },
  { id: 'mend', calm: true, say: 'Stand still on a green square. Coins fly in, and it is built.', when: (w) => w.day >= 2 && w.phase === 'morning' && w.farm.unlocked.size < 3, at: (w) => { const p = w.nextThing; return p && { x: p.x, y: p.y, h: 60 }; }, done: (w) => w.farm.unlocked.size > 2 },
];

/** The lesson to show now, or null. `seen` holds the ids that are over. */
export function currentLesson(w, seen) {
  if (!w.running) return null;
  for (const l of [...(w.tale.picture === 'hotel' ? FLORIDA : IOWA), ...LATER]) {
    if (seen.has(l.id) || (!l.calm && w.phase !== 'day') || (l.calm && w.phase === 'day') || (w.expert && (!l.stay || w.veteran))) continue;
    if (l.done(w)) { seen.add(l.id); continue; }
    if (!l.when || l.when(w)) return l;
    if (l.stay && !l.calm) return null;
  }
  return null;
}
