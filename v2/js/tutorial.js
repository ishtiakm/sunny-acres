// The guided first week. Every step names what Grandma Rose says, where the arrow points and
// how the game knows that it is done. Steps never use a timer. A target is either a place on
// the farm { x, y, h } or a list of page elements { ui }, of which the first visible one counts.

/** The day on which each part of the game appears. */
export const FEATURES = { staff: 2, stars: 4, board: 5, bank: 6, news: 7, loans: 8, mood: 9 };

const START = '#btnStart';
const ui = (...s) => ({ ui: s });
const wheat = (f) => ({ x: f.plots[f.def.order[0]].x, y: f.plots[f.def.order[0]].y + 25, h: 125 });
const shelf = (f) => { const s = f.shelves[f.def.order[0]]; return { x: s.x, y: s.y + 52, h: 120 }; };
const sell = (f) => ({ x: f.register.x, y: f.register.y - 52, h: 60 });
const cash = (f) => ({ x: f.cash.x, y: f.cash.y + 20, h: 70 });
const hiring = ui('#sheet [data-best] .btn', '#sheet [data-tab="hire"]', '#btnStaff');

/** The next useful thing to do by hand: used while earning the first money. */
function byHand(w, f) {
  const p = w.player, pad = f.pads[0], held = p.stack.filter((t) => t === f.def.order[0]).length;
  if (pad && w.money >= pad.remaining) return { x: pad.x, y: pad.y, h: 75 };
  if (f.cash.value > 0 && !held && !f.queue[0]?.atSpot) return cash(f);
  if (f.queue[0]?.atSpot && held < 4) return sell(f);
  if (held > 2 && shelf(f) && f.shelves[f.def.order[0]].space > 0) return shelf(f);
  if (f.cash.value > 0) return cash(f);
  return wheat(f);
}

export const STEPS = [
  /* Day 1: the basics. */
  { id: 'harvest', day: 1, goal: 'Pick some wheat', say: 'Welcome to your farm, dear! Walk into the wheat to pick it.', at: (w, f) => wheat(f), done: (w, f) => w.player.stack.length >= 4 || f.stats.served > 0 },
  { id: 'stock', day: 1, goal: 'Bring wheat to the shelf', say: 'Lovely. Carry it to the shelf in the shop.', at: (w, f) => shelf(f), done: (w, f) => f.shelves[f.def.order[0]].count >= 2 || f.stats.served > 0 || f.queue.length > 0 },
  { id: 'serve', day: 1, goal: 'Serve a shopper', say: 'Someone wants to pay! Stand on the blue SELL spot.', at: (w, f) => sell(f), done: (w, f) => f.stats.served > 0 },
  { id: 'cash', day: 1, goal: 'Pick up the money', say: 'Your first sale! Walk over the money to pick it up.', at: (w, f) => cash(f), done: (w, f) => w.money > 0 || f.unlocked.size > 0 },
  { id: 'bakery', day: 1, goal: 'Earn money and build the bakery', say: 'Sell more wheat. Then stand on the green spot to build a bakery.', at: byHand, done: (w, f) => f.unlocked.size > 0 },
  { id: 'feed', day: 1, goal: 'Bring wheat to the bakery', say: 'It smells good already! Bring wheat to the bakery.', at: (w, f) => { const p = f.machines[0].ports[0]; return w.player.stack.includes(p.needs) ? { x: p.inX, y: p.inY, h: 80 } : wheat(f); }, done: (w, f) => f.machines.some((m) => m.output || m.t || m.ports.some((p) => p.count)) || !f.machines.length },
  { id: 'bread', day: 1, goal: 'Bring bread to its shelf', say: 'Bread sells for more than wheat. Carry it to its shelf.',
    at: (w, f) => { const m = f.machines[0], s = f.shelves[m.makes]; return w.player.stack.includes(m.makes) ? { x: s.x, y: s.y + 52, h: 120 } : { x: m.outX, y: m.outY, h: 80 }; },
    done: (w, f) => !f.machines[0] || f.shelves[f.machines[0].makes].count > 0 || !!f.today.sold[f.machines[0].makes] || w.day > 1 },

  /* Day 2: the first worker. */
  { id: 'hire1', day: 2, goal: 'Hire your first worker', gift: 'hire', say: 'You need a helper. More stars mean better work: find a good picker.', at: () => hiring, done: (w) => w.everyone().length > 0 },
  { id: 'job1', day: 2, goal: 'Give your worker the wheat field', say: 'Now give a job. The happiest face shows where they fit.', at: () => ui('.spot[data-key^="field:"]', '#sheet [data-act="assign"]', '#sheet [data-act="worker"]', '#btnStaff'), done: (w) => w.everyone().some((x) => x.job?.k === 'field') },
  { id: 'watch1', day: 2, goal: 'Watch your worker pick wheat', say: 'Look at that! Your worker picks, and you earn.', at: (w, f) => (w.phase === 'day' ? (f.workers[0] ? { x: f.workers[0].x, y: f.workers[0].y, h: 110 } : wheat(f)) : ui(START)), done: (w, f) => f.workers.some((x) => x.picked > 5) || !f.workers.length },

  /* Day 3: the right job. */
  { id: 'hire2', day: 3, goal: 'Hire someone for the shop', gift: 'hire', say: 'Let us find someone for the register. Look for Shop stars.', at: () => hiring, done: (w) => w.everyone().length > 1 },
  { id: 'job2', day: 3, goal: 'Put someone on the register', say: 'Compare the faces: people do best where they are skilled. Pick the register.', at: () => ui('.spot[data-key="till:"]', '#sheet [data-act="assign"]', '#sheet [data-act="worker"][data-free]', '#sheet [data-act="worker"]', '#btnStaff'), done: (w) => w.everyone().some((x) => x.job?.k === 'till') },
  { id: 'watch2', day: 3, goal: 'Let the register run by itself', say: 'You can change any job at any time. Now watch the register.', at: (w, f) => (w.phase === 'day' ? sell(f) : ui(START)), done: (w, f) => f.workers.some((x) => x.atTill && x.ready) && f.today.served > 1 },

  /* Day 4: happy shoppers. */
  { id: 'patience', day: 4, goal: 'Serve 5 shoppers before they leave', say: 'The bar above a shopper is patience. Serve them before it runs out.', at: (w, f) => { if (w.phase !== 'day') return ui(START); const c = f.customers.filter((x) => x.state === 'browse' || x.state === 'queue').sort((a, b) => a.pat - b.pat)[0]; return c ? { x: c.x, y: c.y, h: 125 } : sell(f); }, done: (w, f) => f.today.served >= 5 || w.day > 4 },
  { id: 'stars', day: 4, goal: 'Look at your stars', say: 'Happy shoppers earn you stars. Tap your stars to see how.', at: () => ui('#btnStars'), done: (w) => w.marks.has('openStars') },
  { id: 'price', day: 4, goal: 'Choose a price', say: 'You choose the prices. Pick one: people with few stars stay cheap.', at: () => ui('#sheet .prow', '#sheet [data-tab="prices"]', '#btnStars'), done: (w) => w.marks.has('priced') },

  /* Day 5: make more of one thing. */
  { id: 'board', day: 5, goal: 'Open the sales board', say: 'What was missing yesterday? The board knows.', at: () => ui('#btnBoard'), done: (w) => w.marks.has('openBoard') },
  { id: 'upgrade', day: 5, goal: 'Choose your first upgrade', gift: 'upgrade', say: 'Make more of what people want. Tap it, then choose one of two ways.', at: () => ui('#sheet [data-act="upgrade"]:not(:disabled)', '#sheet [data-act="building"][data-short]', '#sheet [data-act="building"]', '#btnBoard'), done: (w) => w.marks.has('upgraded') },

  /* Week 2: the bank. */
  { id: 'bank', day: 6, who: 'penny', goal: 'Look at your weekly payment', say: 'I am Ms. Penny from the bank. Tap here to see your weekly payment.', at: () => ui('#btnBank'), done: (w) => w.marks.has('openBank') },
];

/** Shown once, the first time something appears, until the player closes them. */
export const TIPS = {
  missed: { who: 'penny', feature: 'bank', say: 'Miss a payment and there is a small fee. Miss two in a row and I must lock a building.' },
  news: { who: 'rose', feature: 'news', say: 'News tells you what people will want soon. Get ready the day before.' },
  loans: { who: 'penny', feature: 'loans', say: 'You could open a second farm now. Tap the bank to compare two loans.' },
  mood: { who: 'rose', feature: 'mood', say: 'Look at the faces of your workers. Fair pay, the right job and a day off keep them happy.' },
};

/** The step the player is on, or null when there is nothing to teach right now. */
export function currentStep(w) {
  if (w.tut.skipped) return null;
  const s = STEPS[w.tut.i];
  return s && s.day <= w.day && w.phase !== 'evening' ? s : null;
}
export function advanceTutorial(w) {
  if (w.tut.skipped) return;
  for (let s = currentStep(w); s && s.done(w, w.farms[0]); s = currentStep(w)) {
    w.tut.i++;
    w.events.push({ type: 'step', id: s.id });
  }
}
/** The first tip that has not been seen yet. */
export function currentTip(w) {
  if (currentStep(w) || w.phase === 'evening') return null;
  for (const id in TIPS) if (!w.seen.has(id) && w.has(TIPS[id].feature)) return { id, ...TIPS[id] };
  return null;
}
