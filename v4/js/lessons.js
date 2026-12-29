// Short lessons. Each new part of the game is explained once, when it first appears.
// `say` is one bubble, `at` is what the arrow points at, `done` ends it early. No lesson needs a tap.

const plot = (w, t) => { const p = w.farm.plots[t]; return p && { x: p.x, y: p.y, h: 85 }; };
const shelf = (w, t) => { const s = w.farm.shelves[t]; return s && { x: s.x, y: s.y, h: 95 }; };
const pad = (w, id) => { const p = w.farm.pads.find((x) => x.id === id); return p && { x: p.x, y: p.y, h: 70 }; };
const ui = (...sel) => ({ ui: sel });
const has = (w, t) => w.player.stack.includes(t);

export const LESSONS = [
  /* The first loaf: one step after the other, by hand. `stay` keeps it until it is done. */
  { id: 'pick', stay: true, say: 'Walk into the wheat. You pick it by yourself.', at: (w) => plot(w, 'wheat'), done: (w) => w.player.stack.length > 4 || w.farm.shelves.wheat.count > 2 || w.farm.stats.served > 0 },
  { id: 'shelf', stay: true, say: 'Now carry it to the wheat shelf.', at: (w) => shelf(w, 'wheat'), done: (w) => w.farm.shelves.wheat.count > 3 || w.farm.queue.length > 0 || w.farm.stats.served > 0 },
  { id: 'sell', stay: true, say: 'People want to pay! Stand on SELL, then grab the money.', at: (w) => (w.farm.cash.value && !w.farm.queue.length ? { x: w.farm.cash.x, y: w.farm.cash.y, h: 60 } : w.farm.queue.length || !w.farm.stats.served ? { x: w.farm.register.x, y: w.farm.register.y - 60, h: 60 } : null), done: (w) => w.money > 5 || w.farm.unlocked.has('bakery') },
  { id: 'bakery', stay: true, say: 'The oven is cold. Earn $18, stand on the green square and light it again!', at: (w) => (w.money + 3 >= (w.farm.pads.find((p) => p.id === 'bakery')?.remaining || 0) ? pad(w, 'bakery') : null), done: (w) => w.farm.unlocked.has('bakery') },
  { id: 'bake', stay: true, say: 'Bring wheat to the bakery. Then carry the bread to its shelf.', when: (w) => !w.talking, at: (w) => { const m = w.farm.machines[0]; return !m ? null : has(w, 'bread') ? shelf(w, 'bread') : m.output ? { x: m.outX, y: m.outY, h: 60 } : has(w, 'wheat') ? { x: m.ports[0].inX, y: m.ports[0].inY, h: 60 } : plot(w, 'wheat'); }, done: (w) => (w.farm.today.sold.bread || 0) + (w.lv.sold.bread || 0) > 1 },


  /* After that, only what follows from something the player just got. */
  { id: 'open', calm: true, stay: true, say: 'Turn the sign when you are ready. The market opens!', when: (w) => w.baked && w.marks.has('openRose'), at: () => ui('#btnMarket'), done: (w) => w.has('market') },
  { id: 'job', say: 'Tap your helper and give them a job. They keep at it all day.', when: (w) => w.farm.workers.length > 0 && w.farm.workers[0].age > 3 && !w.farm.workers.some((x) => x.job), at: (w) => { const x = w.farm.workers[0]; return x && { x: x.x, y: x.y, h: 85 }; }, done: (w) => w.farm.workers.some((x) => x.job) },
  { id: 'ride', say: 'Somebody drives the tractor for you. Or walk to it and take a ride, just for fun!', when: (w) => w.farm.tractor.lv > 0 && w.farm.tractor.state === 'park' && w.t > 25, at: (w) => ({ x: w.farm.tractor.x, y: w.farm.tractor.y, h: 100 }), done: (w) => w.marks.has('rode') },
  { id: 'mend', calm: true, say: 'Walk up to a sign, or tap it. It tells you what is broken.', when: (w) => w.has('repairs') && w.phase === 'morning' && !w.marks.has('openThing'), at: (w) => { const t = w.things.find((x) => x.main && !w.whole(x.id)); return t && { x: t.sign[0], y: t.sign[1], h: 80 }; }, done: (w) => w.marks.has('openThing') },
];

/** The lesson to show now, or null. `seen` holds the ids that are over. */
export function currentLesson(w, seen) {
  if (!w.running) return null;
  for (const l of LESSONS) {
    if (seen.has(l.id) || (!l.calm && w.phase !== 'day') || (l.calm && w.phase === 'day') || (w.expert && !l.stay)) continue;
    if (l.done(w)) { seen.add(l.id); continue; }
    if (!l.when || l.when(w)) return l;
    if (l.stay && !l.calm) return null;
  }
  return null;
}
