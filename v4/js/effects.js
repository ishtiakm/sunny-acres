// What everything in the shop does, in real numbers. The numbers come from the farm itself: once as it is, and once
// with the thing on it. So the card always says what the game does.

import { GEAR, HOMES, LAST_CALL, PERSONAL, RUSH, TICKETS, TOWN, TOYS, TRIPS } from './rules.js';
import { isStyle, placesFor } from './toys.js';
import { WET } from './entities.js';
import { single } from './levels.js';

/** The first field of this state that is no pond. The cards use it as an example. */
const fieldOf = (w) => Object.keys(w.state.crops).find((t) => !WET.has(t));

const num = (n) => (Math.abs(n - Math.round(n)) < 0.05 || n >= 30 ? `${Math.round(n)}` : n.toFixed(1)), pc = (n) => `${Math.round(n * 1000) / 10}%`;
const FLOW = Array.from({ length: 50 }, (_, i) => RUSH.peaks.reduce((a, [at, n, w]) => a + n * Math.exp(-((((i + 0.5) / 50 - at) / w) ** 2)), RUSH.base)).reduce((a, n) => a + n, 0) / 50;

/** The farm in numbers, as it is now. */
export function measure(w) {
  const f = w.farm;
  return {
    patience: f.patience(true),
    crowd: f.arrival() / f.flow() * FLOW * (w.dayLen - LAST_CALL),
    tip: f.register.tips + f.charm('tip'),
    grow: f.growth(fieldOf(w)),
    walk: f.homeWalk * w.gift('boots'),
    ovens: f.hurry({ kind: 'house', speed: 1 }),
    cows: f.hurry({ kind: 'cow', speed: 1 }),
    team: w.maxStaff,
  };
}
/** There was often no room for one more shopper. */
const crammed = (w) => Math.max(w.farm.today.full || 0, w.farm.yesterday?.full || 0) > 20;
/** The same farm with one more thing on it. Everything is put back before anybody sees it. */
function measureWith(w, kind, id) {
  const c = w.chest, all = { toy: c.toys, gear: c.own, house: c.own, town: c.town }[kind], key = kind === 'house' ? 'house' : id, had = key in all, old = all[key];
  all[key] = kind === 'toy' ? placesFor(id)[0] || 'x' : kind === 'town' ? true : (old || 0) + 1;
  try { return measure(w); } finally { if (had) all[key] = old; else delete all[key]; }
}
const say = {
  patience: (a, b, it) => `Shoppers wait ${num(a)} seconds. ${it}: ${num(b)}.`,
  crowd: (a, b, it) => `About ${Math.round(a)} shoppers come to a market. ${it}: ${Math.round(b)}.`,
  tip: (a, b, it) => `Shoppers tip ${pc(a)}. ${it}: ${pc(b)}.`,
  grow: (a, b, it, w) => { const t = fieldOf(w), g = w.state.crops[t].grow; return `${single(t)}${t === 'wheat' ? ' grows' : 's grow'} in ${(g / a).toFixed(1)} seconds. ${it}: ${(g / b).toFixed(1)}.`; },
  cows: (a, b, it, w) => { const r = w.farm.def.machines.cow?.rate || 2; return `The cows give milk every ${(r / a).toFixed(1)} seconds. ${it}: ${(r / b).toFixed(1)}.`; },
};
const FULL = { patience: 'Your shoppers are already as patient as they can be.', crowd: 'Rides and shows already bring as many shoppers as they can.', tip: 'Tips from the garden are already as high as they can be.', grow: 'The fields are already as fast as bees can make them.' };
const WITHIT = { dog: 'With the dog', cat: 'With the cat', bench: 'With benches', pony: 'With the pony', parrot: 'With the parrot', fireworks: 'With fireworks', sunflower: 'With sunflowers', picnic: 'With picnic tables', lights: 'With the lights', pinwheels: 'With pinwheels' };

const ROOM = 'Your farm is often full now: 40 people fit. A faster register makes room for more.';

/** What a thing does: a list of short lines. `has` is for things that are on the farm already. */
export function helps(w, kind, id) {
  const f = w.farm, out = [];
  if (kind === 'toy') {
    const t = TOYS[id], k = ['patience', 'crowd', 'tip', 'grow'].find((x) => t[x]);
    if (isStyle(id) || !k) return ['Just for fun. It only changes how things look.'];
    if (w.toys[id]) out.push({ patience: `Shoppers wait ${pc(t[k])} longer.`, crowd: `${pc(t[k])} more shoppers.`, tip: `Shoppers tip ${pc(t[k])} more.`, grow: `Fields grow ${pc(t[k])} faster.` }[k]);
    else { const a = measure(w)[k], b = measureWith(w, kind, id)[k]; out.push(b - a < 1e-6 ? FULL[k] : say[k](a, b, WITHIT[id] || 'With it', w)); }
    if (t.crowd && !w.toys[id] && crammed(w)) out.push(ROOM);
    if (t.ticket) out.push(`It sells a $${t.ticket} ticket about every ${Math.round((TICKETS[0] + TICKETS[1]) / 2)} seconds.`);
  } else if (kind === 'house') {
    const n = w.chest.own.house, a = measure(w), b = HOMES[n] ? measureWith(w, kind, id) : a;
    out.push(HOMES[n] ? `Room for ${a.team} workers. With it: ${b.team}.` : `Room for ${a.team} workers.`, HOMES[n] ? `All workers walk ${Math.round((f.homeWalk - 1) * 100)}% faster. With it: ${Math.round((f.homeWalk - 1) * 100 + 4)}%.` : `All workers walk ${Math.round((f.homeWalk - 1) * 100)}% faster.`);
  } else if (kind === 'town') {
    if (w.chest.town[id]) out.push(`${pc(TOWN.crowd)} more shoppers.`); else { const a = measure(w), b = measureWith(w, kind, id); out.push(say.crowd(a.crowd, b.crowd, 'With it')); if (crammed(w)) out.push(ROOM); }
  } else if (kind === 'me') {
    const n = w.up[id], top = n >= PERSONAL[id].cost.length;
    const now = { carry: (x) => 6 + x * 2, speed: (x) => `${x * 8}%`, harvest: (x) => `${x * 20}%` }[id], word = { carry: (v) => `You carry ${v} things.`, speed: (v) => `You walk ${v} faster.`, harvest: (v) => `You pick ${v} faster.` }[id];
    out.push(word(now(n)) + (top ? '' : ` Next: ${now(n + 1)}.`));
  } else if (kind === 'gear') {
    const lv = w.chest.own[id], L = GEAR[id].levels, now = L[lv - 1], next = L[lv];
    if (!next) return out;
    if (id === 'sprinkler') out.push(say.grow(measure(w).grow, measureWith(w, kind, id).grow, 'With it', w));
    else if (id === 'milker') out.push(say.cows(measure(w).cows, measureWith(w, kind, id).cows, 'With it', w));
    else if (id === 'tractor') out.push(`Plants at once: ${now?.plants || 1} → ${next.plants}`);
    else if (id === 'belt') out.push(`Kitchens with a belt: ${now?.kitchens || 0} → ${next.kitchens > 5 ? 'all' : next.kitchens}. One piece every ${next.every} seconds.`);
    else if (id === 'donkey') out.push(`The cart carries ${now?.load || 0} → ${next.load} at a time.`);
    else if (id === 'nets') out.push(`Snapper on a short trip: ${Math.round(TRIPS.near.catch.snapper * (1 + (now?.fish || 0)))} → ${Math.round(TRIPS.near.catch.snapper * (1 + next.fish))}`);
    else if (id === 'skiff') out.push(`More fish on each trip: ${now?.fish || 0} → ${next.fish}`);
  }
  return out;
}

/** "What helps my farm": everything together, in four lines. */
export function helpLines(w) {
  const f = w.farm, m = measure(w), up = (n) => (n > 0.001 ? `+${Math.round(n * 100)}%` : ''), town = TOWN.crowd * f.meadow.gifts.length;
  return [
    { icon: 'clock', name: 'Patience', now: `Shoppers wait ${num(m.patience)} seconds`, more: up(f.charm('patience')), by: 'Animals, benches and picnic tables' },
    { icon: 'heart', name: 'Shoppers', now: `About ${Math.round(m.crowd)} come to a market`, more: up(f.charm('crowd')), by: town ? 'Rides, shows and gifts to the town' : 'Rides and shows' },
    { icon: 'coin', name: 'Tips', now: `Shoppers tip ${pc(m.tip)}`, more: up(f.charm('tip')), by: 'The garden' },
    { icon: 'boots', name: 'Speed', now: `Workers walk ${Math.round((m.walk - 1) * 100)}%, kitchens cook ${Math.round((m.ovens - 1) * 100)}%, fields grow ${Math.round((m.grow - 1) * 100)}% faster`, more: '', by: 'Rose\'s house, the windmill, the beehive and machines' },
  ];
}

/** What hurts the farm most: 'goods' (empty shelves), 'line', 'patience', or '' when all is well. */
export function trouble(w) {
  const d = w.farm.today.served > 15 ? w.farm.today : w.farm.yesterday || w.farm.today, l = d.lost, all = d.served + l.empty + l.queue + l.price;
  if (all < 12) return '';
  return l.empty > all * 0.25 ? 'goods' : l.queue > all * 0.08 || crammed(w) ? 'line' : l.empty + l.queue > all * 0.1 ? 'patience' : '';
}
