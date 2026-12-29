// What is missing and what can be done about it. A sign stands on the building that makes the
// missing product, and its card lists two or three answers with what they cost.

import { CRATES, PRICES, TRIPS } from './rules.js';
import { GOODS, single } from './levels.js';

const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

/** Everything shoppers leave for right now, worst first: { type, key, n }. */
export function problems(f) {
  if (!f.world.has('signs')) return [];
  const list = Object.keys(f.shelves).filter((t) => (f.miss[t] || 0) > (f.signs[t] ? 2 : 5) && f.shelves[t].count < 5).map((t) => ({ type: t, key: f.keyOf(t), n: f.miss[t] }));
  if (f.queue.length > (f.signs.till ? 3 : 6) && !f.cashier) list.push({ type: 'till', key: 'till', n: 9 });
  return list.sort((a, b) => b.n - a.n);
}

/** One sentence about why something is missing. */
export function reason(f, type) {
  if (type === 'till') return 'The line at the register is long.';
  const c = f.cause(type), src = f.building(c.key), name = src?.name || `${single(c.key)} field`;
  const wait = c.needs ? `It waits for ${GOODS[c.needs]}. ` : '';
  return wait + { carry: 'It is ready, but nobody carries it to the shelf.', feed: `Nobody brings the ${GOODS[c.needs]}.`, boat: 'The boat does not bring enough.', small: `The ${name.toLowerCase()} is too small.`, slow: `The ${name.toLowerCase()} works all day, but people want more.`, none: 'Nothing here makes it.' }[c.why];
}

/** Two or three ways to solve it: { act, label, info, cost, down }. */
export function answers(f, type) {
  const w = f.world, out = [];
  const crew = (key, text) => {
    const free = f.workers.filter((x) => f.jobKey(x.job) !== f.jobKey(f.jobFor(key)));
    if (free.length) out.push({ act: 'addWorker', key, label: text, info: 'The work gets done all day', cost: 0, down: 'They leave their old job' });
    if (f.workers.length < w.maxStaff) out.push({ act: 'hire', label: 'Hire someone', info: 'One more pair of hands', cost: w.hireFee, down: w.has('wages') ? 'Costs a wage every day' : '' });
  };
  if (type === 'till') {
    crew('till', 'Someone at the register');
    const id = f.options('till')[f.upLevel('till')]?.[0].id;
    if (id) out.push({ act: 'upgrade', key: 'till', id, label: f.options('till')[f.upLevel('till')][0].name, info: f.effect('till', id), cost: f.upCost('till', id), down: 'Still needs a person' });
    return out.slice(0, 3);
  }
  const c = f.cause(type), now = f.options(c.key)[f.upLevel(c.key)] || [], up = now.find((o) => ['more', 'fast', 'engine'].includes(o.id)) || now.find((o) => o.id === 'thrift');
  const bigger = () => { if (up) out.push({ act: 'upgrade', key: c.key, id: up.id, label: up.name, info: f.effect(c.key, up.id), cost: f.upCost(c.key, up.id), down: f.source(f.typeOf(c.key)).ports?.length ? `Uses more ${GOODS[f.source(f.typeOf(c.key)).ports[0].needs]}` : 'Needs more carrying' }); };
  if (c.why === 'carry' || c.why === 'feed') { if (w.has('staff')) crew(c.key, 'Give someone this job'); bigger(); } else { bigger(); if (c.why === 'boat' && w.trip !== 'deep') out.push({ act: 'trip', id: w.trip === 'near' ? 'reef' : 'deep', label: `Next trip: ${TRIPS[w.trip === 'near' ? 'reef' : 'deep'].name.toLowerCase()}`, info: 'A bigger catch', cost: 0, down: `${usd(TRIPS[w.trip === 'near' ? 'reef' : 'deep'].fuel)} fuel, and a storm hurts more` }); else if (!up && w.has('staff')) crew(c.key, 'Give someone this job'); }
  // Crates always work, so there is always an answer that can be paid for soon.
  const crates = { act: 'crates', type, label: `Buy ${CRATES.n} from neighbors`, info: 'A van brings them right away', cost: f.crateCost(type), down: 'You earn little with them' };
  const price = w.has('prices') && f.priceLevel(type) < PRICES.length - 1 && !f.craved(type) ? { act: 'price', type, label: 'Raise the price', info: `${usd(f.price(type))} → ${usd(f.price(type, f.priceLevel(type) + 1))}`, cost: 0, down: 'Some people walk away' } : null;
  const list = [...out.slice(0, price && out.length > 1 ? 1 : 2), crates];
  if (price && list.length < 3) list.push(price);
  return list.slice(0, 3);
}
