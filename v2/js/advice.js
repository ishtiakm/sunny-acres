// Works out what is going wrong or could go better, in one plain sentence each, always with
// the fix attached. Used by the goal box, the morning card, the evening tip and building cards.

import { clamp } from './entities.js';
import { GOODS, single } from './chapters.js';
import { MAX_STAFF, STAFF } from './rules.js';

const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const plural = (t) => /s$/.test(GOODS[t]);
const wait = (t) => `${cap(GOODS[t])} ${plural(t) ? 'are' : 'is'}`;
const best = (list, fn) => list.reduce((a, b) => (a === null || fn(b) > fn(a) ? b : a), null);

/** The money that should stay in the wallet for the next payment. */
/** Is this a sensible moment to spend `cost` on making more? Small fixes pay for themselves within days. */
export function canSpend(w, cost) { return cost <= w.money && (cost <= w.money - reserve(w) || (w.has('bank') && w.daysLeft >= 2 && cost <= w.money * 0.45)); }
export function reserve(w) {
  if (!w.has('bank') || !w.due) return w.wagesOwed;
  // With days to go, investing earns more than saving, so count on a modest day's profit at least.
  const left = Math.max(0, w.daysLeft), day = Math.max(w.dailyProfit * 0.7, left > 2 ? 420 * w.farms.length : 0);
  return Math.max(0, w.due - left * day) + w.wagesOwed;
}

/** The option of a building that helps most when more of it is needed. */
export function moreOption(f, key) {
  const lv = f.upLevel(key), opts = f.options(key)[lv];
  if (!opts) return null;
  const o = opts.find((x) => ['more', 'fast', 'scan', 'space'].includes(x.id)) || opts[0];
  return { level: lv, id: o.id, name: o.name, cost: f.upCost(key, lv, o.id) };
}

/** What a shortage of `type` comes from, and how to fix it. */
export function shortage(f, type) {
  const h = f.holdBack(type), src = f.source(type), key = f.keyOf(type), w = f.world;
  if (!src) return null;
  const name = src.name || `${single(type)} field`, spot = { x: src.x, y: src.y, h: 130 };
  if (h.why === 'locked') return { why: `the bank has locked it`, fix: { label: 'Go to the bank', act: 'bank' }, spot };
  if (h.why === 'carry' || h.why === 'feed') {
    const helpers = f.workers.filter((x) => f.jobKey(x.job) === f.jobKey(f.jobFor(key)));
    if (w.has('staff') && helpers.length < 2) return { why: h.why === 'carry' ? 'nobody carries it to the shelf fast enough' : `nobody brings enough ${GOODS[h.needs]} to it`, fix: { label: 'Add worker', act: 'addWorker', key }, spot };
    return { why: 'the workers cannot keep up', fix: { label: 'Hire someone', act: 'hire' }, spot };
  }
  const at = h.why === 'short' ? h.needs : type, k = f.keyOf(at), up = w.has('board') && moreOption(f, k);
  const why = at !== type ? `there is not enough ${GOODS[at]}` : f.plots[type] ? 'the field is too small' : `the ${src.name.toLowerCase()} is too slow`;
  return { why, fix: up ? { label: 'Upgrade', act: 'building', key: k, cost: up.cost } : null, spot: { x: f.source(at).x, y: f.source(at).y, h: 130 }, key: k, name };
}

/** The product that shoppers missed most, with numbers. */
export function mostMissed(f, day = f.yesterday || f.today) {
  const t = best(Object.keys(day.missed), (k) => day.missed[k] * f.price(k));
  return t && day.missed[t] >= 4 ? { type: t, n: day.missed[t] } : null;
}

/** Everything worth saying right now, most important first. */
export function advice(w) {
  const out = [], add = (rank, id, icon, text, o = {}) => out.push({ rank, id, icon, text, farm: w.farm.index, ...o });
  const keep = reserve(w), spare = w.money - keep;
  if (w.arrears > 0) add(95, 'arrears', 'bank', `You still owe ${usd(w.arrears)} from a missed payment`, { fix: { label: 'Go to the bank', act: 'bank' } });
  if (w.has('bank') && w.daysLeft <= 2 && w.track === 'short') add(88, 'payment', 'bank', `The payment of ${usd(w.due)} is close. Save your money`, { fix: { label: 'See payment', act: 'bank' } });

  for (const f of w.farms) {
    const day = f.yesterday, me = { farm: f.index }, where = w.farms.length > 1 ? ` (${f.def.name})` : '';
    if (w.has('staff')) {
      if (w.has('mood')) for (const x of f.workers) {
        if (x.asks) add(92, `raise${x.id}`, 'heart', `${x.name} asks for ${usd(x.asks)} a day`, { ...me, fix: { label: 'Answer', act: 'worker', id: x.id } });
        else if (x.warned) add(91, `warn${x.id}`, 'frown', `${x.name} may leave soon`, { ...me, fix: { label: 'Help', act: 'worker', id: x.id } });
        else if (x.mood < 33 && !x.dayOff) add(66, `sad${x.id}`, 'frown', `${x.name} is unhappy. Try a day off or a better job`, { ...me, fix: { label: 'Help', act: 'worker', id: x.id } });
      }
      const hands = f.workers.filter((x) => !x.manager);
      if (hands.length > 1 && w.day > 3 && !hands.some((x) => x.job?.k === 'till')) add(82, `till${f.index}`, 'cash', `Nobody runs the register${where}`, { ...me, fix: { label: 'Add worker', act: 'addWorker', key: 'till' }, spot: { x: f.register.x, y: f.register.y - 40, h: 70 } });
      if (!hands.length && f.index) add(86, `empty${f.index}`, 'farmer', `${f.def.name} has no workers`, { ...me, fix: { label: 'Hire someone', act: 'hire' } });
      for (const x of hands) if (w.phase === 'day' && x.idleT > 14 && !x.dayOff && x.job?.k !== 'till' && w.t > 25) add(62, `idle${x.id}`, 'zzz', `${x.name} has nothing to do`, { ...me, fix: { label: 'Change job', act: 'worker', id: x.id } });
      if (hands.length > 2 && !hands.some((x) => !x.job || x.job2)) for (const m of f.machines) {
        if (m.locked || hands.some((x) => x.job?.k === 'machine' && x.job.id === m.id)) continue;
        if (hands.some((x) => x.job?.k === 'field' && m.ports.some((p) => p.needs === x.job.id)) && hands.some((x) => x.job?.k === 'stock')) continue;
        add(78, `none${m.id}`, m.makes, `The ${m.name.toLowerCase()} has no worker`, { ...me, fix: { label: 'Add worker', act: 'addWorker', key: m.id }, spot: { x: m.x, y: m.y, h: 130 } });
      }
    }
    const pad = best(f.pads, (p) => -p.remaining);
    if (pad && w.day > 1) {
      const text = `${w.money >= pad.remaining ? 'Build' : 'Save for'} the ${pad.def.label.toLowerCase()}${where}`;
      if (spare >= pad.remaining) add(74, `pad${pad.id}`, pad.def.icon, text, { ...me, fix: { label: `Build ${usd(pad.remaining)}`, act: 'pad', key: pad.id }, spot: { x: pad.x, y: pad.y, h: 75 } });
      else add(12, `pad${pad.id}`, pad.def.icon, text, { ...me, n: Math.max(0, Math.min(spare, pad.remaining)), of: pad.remaining, spot: { x: pad.x, y: pad.y, h: 75 } });
    }
    if (w.has('board') && day) {
      const m = mostMissed(f, day), s = m && shortage(f, m.type);
      if (s?.fix && (!s.fix.cost || canSpend(w, s.fix.cost))) add(58 + Math.min(9, m.n / 4), `short${f.index}`, m.type, `${m.n} ${GOODS[m.type]} missing yesterday: ${s.why}`, { ...me, fix: s.fix, spot: s.spot });
      if (day.lost.queue > 3) {
        const up = moreOption(f, 'till');
        if (up && up.cost <= spare) add(60, `queue${f.index}`, 'clock', `${day.lost.queue} shoppers left a long line`, { ...me, fix: { label: 'Upgrade', act: 'building', key: 'till' }, spot: { x: f.register.x, y: f.register.y, h: 80 } });
      }
    }
    if (w.has('stars') && day) {
      const pricey = best(Object.keys(day.pricey), (k) => day.pricey[k]), n = day.pricey[pricey] || 0;
      if (n > 5 && n > (day.want[pricey] || 1) * 0.28 && f.priceLevel(pricey) > 1) add(57, `cheap${f.index}`, 'tag', `${wait(pricey)} too expensive for ${f.rep.toFixed(1)} stars`, { ...me, fix: { label: 'Prices', act: 'prices' } });
      const low = Object.keys(f.shelves).find((t) => f.priceLevel(t) < 2 && f.refusal(t, 2) < 0.12);
      if (low && w.day > 4) add(50, `dear${f.index}`, 'tag', `With ${f.rep.toFixed(1)} stars, ${GOODS[low]} can cost more`, { ...me, fix: { label: 'Prices', act: 'prices' } });
      if (f.rep < 2) add(56, `rep${f.index}`, 'star', `Few stars${where}. Win shoppers back`, { ...me, fix: { label: 'See how', act: 'stars' } });
    }
    if (w.has('staff') && f.workers.length < Math.min(MAX_STAFF, 2 + Object.keys(f.shelves).length) && f.workers.every((x) => x.idleT < 5) && spare > 200 && w.day > 3) add(45, `hire${f.index}`, 'farmer', `Everyone is busy${where}. One more worker helps`, { ...me, fix: { label: 'Hire someone', act: 'hire' } });
  }
  const now = w.newsFor(w.day);
  if (now?.types.length && w.phase !== 'evening') {
    const f = w.farms.find((x) => now.types.some((t) => x.shelves[t] && x.priceLevel(t) < 3 && x.refusal(t, x.priceLevel(t) + 1) < 0.12)), t = f && now.types.find((x) => f.shelves[x] && f.priceLevel(x) < 3 && f.refusal(x, f.priceLevel(x) + 1) < 0.12);
    if (t) add(47, `raise${w.day}`, 'tag', `People pay more for ${GOODS[t]} today`, { farm: f.index, fix: { label: 'Set the price', act: 'prices' } });
  }
  for (const n of w.coming) if (n.day === w.day + 1 && n.news.types.length) {
    const f = w.farms.find((x) => n.news.types.some((t) => x.shelves[t])), t = f && n.news.types.find((x) => f.shelves[x]);
    if (t) add(40, `news${n.day}`, 'news', `Tomorrow people want ${GOODS[t]}`, { farm: f.index, fix: w.stockCost(n.day) && canSpend(w, w.stockCost(n.day)) ? { label: 'Extra crates', act: 'stockUp', id: n.day } : null, spot: { x: f.shelves[t].x, y: f.shelves[t].y + 40, h: 120 } });
  }
  if (w.has('loans') && w.nextFarm !== null && !w.arrears) {
    const o = w.offer('large'), ready = w.farms.every((f) => !f.pads.length || f.pads.every((p) => p.id === 'sprinkler')), can = spare - o.down > 350 + w.due * 0.3;
    if (ready && can && w.track === 'ok') add(64, 'farm', 'deed', 'You can afford a new farm', { fix: { label: 'See loans', act: 'loans' } });
    else add(10, 'farm', 'deed', 'Save money for a new farm', { n: Math.min(w.money, o.down + 350), of: o.down + 350, fix: { label: 'See loans', act: 'loans' } });
  } else if (w.has('bank') && w.loans.length) add(9, 'debt', 'bank', `Pay off all farms: ${usd(w.debt)} to go`, { fix: { label: 'Go to the bank', act: 'bank' } });
  if (w.won) add(1, 'free', 'trophy', 'Every farm is yours. Enjoy the valley!');
  if (!out.length) add(0, 'sell', w.farm.def.order[0], 'Keep the shelves full', { spot: { x: w.farm.ox + 1300, y: 440, h: 130 } });
  return out.sort((a, b) => b.rank - a.rank);
}

/** One useful sentence for the evening report. */
export function eveningTip(w) {
  const f = best(w.farms, (x) => x.today.lost.empty + x.today.lost.queue + x.today.lost.price), l = f.today.lost;
  const miss = mostMissed(f, f.today), sum = l.empty + l.queue + l.price;
  if (w.report?.unpaid) return { icon: 'frown', text: 'There was not enough money for all wages. Your workers are unhappy about it.' };
  if (!w.has('stars') || sum < 3) return miss ? { icon: miss.type, text: `Shoppers wanted ${miss.n} more ${GOODS[miss.type]}.` } : { icon: 'heart', text: 'Almost everyone went home happy. Well done!' };
  if (l.queue >= l.empty && l.queue >= l.price) return { icon: 'clock', text: `${l.queue} shoppers left because the line was too long.` };
  if (l.price > l.empty) return { icon: 'tag', text: `${l.price} shoppers found something too expensive.` };
  return { icon: miss ? miss.type : 'noshelf', text: `${l.empty} shoppers left because ${miss ? GOODS[miss.type] : 'a shelf'} ran out.` };
}

/** Honest forecast for a new farm: what it must earn and how long until it does. */
export function forecast(w, o) {
  const wages = 4 * 80 * w.rules.wage, need = Math.round(o.weekly / 5 + wages);
  return { need, days: o.back ? 3 : Math.round(clamp(4 + o.weekly / 320, 4, 12)), start: Math.round((350 + 4 * STAFF.hireFee) / 50) * 50 };
}
