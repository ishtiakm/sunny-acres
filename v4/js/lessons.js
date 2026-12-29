// Short lessons. Each new part of the game is explained once, when it first appears.
// `say` is one bubble, `at` is what the arrow points at, `done` ends it early. No lesson needs a tap.

import { SPOT } from './sea.js';
import { YARD } from './bay.js';

const plot = (w, t) => { const p = w.farm.plots[t]; return p && { x: p.x, y: p.y, h: 85 }; };
const made = (w, id) => { const m = w.farm.machines.find((x) => x.id === id); return m && { x: m.x, y: m.y, h: 150 }; };
const shelf = (w, t) => { const s = w.farm.shelves[t]; return s && { x: s.x, y: s.y, h: 95 }; };
const pad = (w, id) => { const p = w.farm.pads.find((x) => x.id === id); return p && { x: p.x, y: p.y, h: 70 }; };
const ui = (...sel) => ({ ui: sel });
const has = (w, t) => w.player.stack.includes(t);

export const LESSONS = [
  /* Iowa 1: one step after the other, by hand. `stay` keeps it until it is done. */
  { id: 'pick', level: 1, stay: true, say: 'Walk into the wheat. You pick it by yourself.', at: (w) => plot(w, 'wheat'), done: (w) => w.player.stack.length > 4 || w.farm.shelves.wheat.count > 2 || w.farm.stats.served > 0 },
  { id: 'shelf', level: 1, stay: true, say: 'Now carry it to the wheat shelf.', at: (w) => shelf(w, 'wheat'), done: (w) => w.farm.shelves.wheat.count > 3 || w.farm.queue.length > 0 || w.farm.stats.served > 0 },
  { id: 'sell', level: 1, stay: true, say: 'People want to pay! Stand on SELL, then grab the money.', at: (w) => (w.farm.cash.value && !w.farm.queue.length ? { x: w.farm.cash.x, y: w.farm.cash.y, h: 60 } : w.farm.queue.length || !w.farm.stats.served ? { x: w.farm.register.x, y: w.farm.register.y - 60, h: 60 } : null), done: (w) => w.money > 5 || w.farm.unlocked.has('bakery') },
  { id: 'bakery', level: 1, stay: true, say: 'Earn $18 and stand on the green square. It becomes a bakery!', at: (w) => (w.money + 3 >= (w.farm.pads.find((p) => p.id === 'bakery')?.remaining || 0) ? pad(w, 'bakery') : null), done: (w) => w.farm.unlocked.has('bakery') },
  { id: 'bake', level: 1, stay: true, say: 'Bring wheat to the bakery. Then carry the bread to its shelf.', when: (w) => !w.talking, at: (w) => { const m = w.farm.machines[0]; return !m ? null : has(w, 'bread') ? shelf(w, 'bread') : m.output ? { x: m.outX, y: m.outY, h: 60 } : has(w, 'wheat') ? { x: m.ports[0].inX, y: m.ports[0].inY, h: 60 } : plot(w, 'wheat'); }, done: (w) => (w.farm.today.sold.bread || 0) + (w.lv.sold.bread || 0) > 1 },

  { id: 'upgrade', level: 2, say: 'Tap the bakery. A second oven makes twice as much bread!', when: (w) => w.money >= 85 && w.t > 5, at: (w) => made(w, 'bakery'), done: (w) => w.marks.has('upgraded') },
  { id: 'hire', level: 2, say: 'You have two hands. Hire a helper with the Staff button!', when: (w) => w.money >= w.hireFee && !w.farm.workers.length, at: () => ui('#btnStaff'), done: (w) => w.farm.workers.length > 0 },
  { id: 'job', level: 2, say: 'Tap your helper and give them a job. They keep at it all day.', when: (w) => w.farm.workers.length > 0 && w.farm.workers[0].age > 3, at: (w) => { const x = w.farm.workers[0]; return x && { x: x.x, y: x.y, h: 85 }; }, done: (w) => w.marks.has('assigned') },
  { id: 'sign', level: 2, say: 'A red sign means people leave without it. Tap the sign to fix it.', when: (w) => Object.keys(w.farm.signs).length > 0 && w.marks.has('upgraded'), at: (w) => Object.values(w.farm.signs)[0], done: () => false },
  { id: 'harvest', level: 2, say: 'The wheat button is full! Tap it for a Big Harvest.', when: (w) => w.ready('harvest') && w.t > 6, at: () => ui('#power-harvest'), done: (w) => w.marks.has('harvest') },
  { id: 'express', level: 2, say: 'Tap the cash button when the line is long. Everybody pays at once!', when: (w) => w.ready('express') && w.farm.queue.length > 2, at: () => ui('#power-express'), done: (w) => w.marks.has('express') },
  { id: 'bus', level: 2, say: 'Serve many children before the bus leaves, and you get a bonus.', when: (w) => w.surprise?.k === 'bus' && !!w.surprise.out, done: () => false },
  { id: 'gold', level: 2, say: 'Tap the glowing plant or walk through it. The prize goes into the travel fund.', when: (w) => w.surprise?.k === 'crop', at: (w) => w.surprise?.c && { x: w.surprise.c.x, y: w.surprise.c.y, h: 90 }, done: (w) => w.marks.has('gold') },
  { id: 'tomato', level: 3, say: 'Build the tomato field. Tomatoes need no kitchen.', at: (w) => pad(w, 'tomato'), done: (w) => w.farm.unlocked.has('tomato') },
  { id: 'board', level: 3, say: 'The Sales card shows what people wanted and did not get.', when: (w) => w.day > 1, at: () => ui('#btnBoard'), done: (w) => w.marks.has('openBoard') },
  { id: 'shop', level: 3, say: 'Rose\'s truck sells machines. They stay with you for the whole journey!', when: (w) => w.t > 8 && w.day > 1 && w.farm.workers.length > 0, at: () => ui('#btnShop'), done: (w) => w.marks.has('openShop') },
  { id: 'ride', level: 3, say: 'Somebody drives the tractor for you. Or walk to it and take a ride, just for fun!', when: (w) => w.farm.tractor.lv > 0 && w.farm.tractor.state === 'park' && w.t > 5, at: (w) => ({ x: w.farm.tractor.x, y: w.farm.tractor.y, h: 100 }), done: (w) => w.marks.has('rode') },
  { id: 'cow', level: 4, say: 'Cows eat wheat and give milk. Build the cow pen!', at: (w) => pad(w, 'cow'), done: (w) => w.farm.unlocked.has('cow') },
  { id: 'till', level: 4, say: 'Hire someone for the register, and you are free to walk around.', when: (w) => w.farm.unlocked.has('cow') && !w.farm.workers.some((x) => x.job?.k === 'till'), at: () => ui('#btnStaff'), done: (w) => w.farm.workers.some((x) => x.job?.k === 'till') },
  { id: 'fair', level: 5, say: 'The fair starts on day 3. Fill the shelves and make things bigger before!', when: (w) => w.t > 3, done: () => false },

  { id: 'wages', level: 6, who: 'penny', say: 'Wages are paid every evening now. People with more stars cost more.', when: (w) => w.t > 2, at: () => ui('#btnStaff'), done: () => false },
  { id: 'patience', level: 6, say: 'Look at the bar over the shoppers. When it is empty, they leave.', when: (w) => w.farm.customers.some((c) => c.pat < 0.75), done: () => false },
  { id: 'lots', level: 7, say: 'Choose a building for each empty plot. You can sell it again for half.', at: (w) => { const l = w.farm.lots[0]; return l && { x: l.x, y: l.y, h: 70 }; }, done: (w) => w.farm.unlocked.size > 1 },
  { id: 'mood', level: 8, say: 'Workers have moods. A fitting job, a day off or more pay helps.', when: (w) => w.day > 1, at: () => ui('#btnStaff'), done: () => false },
  { id: 'boat', level: 11, say: 'Pick a plan for the boat. She sails all day, and you can change it any time.', when: (w) => !w.talking, at: () => ui('#trips'), done: (w) => w.tripDay > 0 },
  { id: 'angler', level: 11, say: 'Give somebody the job "Angler". They fish from the pier all day.', when: (w) => w.sailed > 0 && w.t > 14 && w.farm.workers.length > 1 && !w.farm.workers.some((x) => x.job?.k === 'angler'), at: () => ui('#btnStaff'), done: (w) => w.farm.workers.some((x) => x.job?.k === 'angler') },
  { id: 'rod', level: 11, say: 'Fishing for fun: stand on the pier and tap when the float dips. Rare things swim here!', when: (w) => w.day > 1 && w.t > 14, at: (w) => ({ x: w.farm.ox + SPOT.x, y: SPOT.y, h: 70 }), done: (w) => w.marks.has('fished') },
  { id: 'spoil', level: 11, say: 'Fish does not keep overnight. Sell it today, or build an ice house later.', when: (w) => w.day > 1 && w.farm.yesterday?.spoiled > 0, done: () => false },
  { id: 'news', level: 12, say: 'Tomorrow is shown at the top. People pay more for what they crave.', when: (w) => w.t > 6, at: () => ui('#btnSky', '#barSky'), done: (w) => w.marks.has('openPlan') },
  { id: 'prices', level: 12, say: 'You set the prices now. Try a higher price for what sells out.', when: (w) => w.day > 1, at: () => ui('#btnPrices'), done: (w) => w.marks.has('priced') },
  { id: 'catalog', level: 4, say: 'Rose\'s catalog is in the shop now. A dog, a pond, a Ferris wheel! Shoppers love them.', when: (w) => !!w.purse(160) && w.t > 12 && w.day > 1 && !w.bill?.late && !Object.keys(w.chest.toys).length, at: () => ui('#btnShop'), done: (w) => Object.keys(w.chest.toys).length > 0 },
  { id: 'yard', level: 13, say: 'The order grows here in the loading bay. When it is full, the customer picks it up.', when: (w) => !!w.contract && w.contract.got > 0, at: () => ({ x: YARD.x, y: YARD.y, h: 120 }), done: (w) => w.lv.contracts > 0 },
  { id: 'orders', level: 13, who: 'penny', say: 'Hotels want to order from you. Promise only what you can bring!', when: (w) => w.offers.length > 0 && w.t > 2, at: () => ui('#btnOrder', '#barOrder'), done: (w) => w.marks.has('signed') },
];

/** The lesson to show now, or null. `seen` holds the ids that are over. */
export function currentLesson(w, seen) {
  if (!w.running) return null;
  for (const l of LESSONS) {
    if (seen.has(l.id) || l.level > w.level.abs || w.level.abs - l.level > 4 || Math.floor((l.level - 1) / 5) !== w.level.state) continue;
    if (l.done(w) || (l.stay && w.level.abs > l.level)) { seen.add(l.id); continue; }
    if (!l.when || l.when(w)) return l;
    if (l.stay) return null;
  }
  return null;
}
