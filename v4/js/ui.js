// All cards: people, buildings, plots, problems, prices, plans, orders, the bank, help and results.
// A card is a function that returns { title, icon, html }. Buttons carry data-act, and
// ACTIONS says what each one does. main.js passes in `app`, the few things cards may ask for.

import { audio } from './audio.js';
import { ICONS, LOOKS, clamp, drawPerson, setPixelScale } from './entities.js';
import { GOODS, STATES, single } from './levels.js';
import { COLLECTION, CRATES, CRAVE, FINDS, GEAR, HAPPY, HOMES, MANAGER, PERKS, PERSONAL, POSTERS, PRICES, RANKS, REST, SKILLS, STORE, TEAM, TOWN, TOYS, TRAITS, TRIPS, VERSION } from './rules.js';
import { BOOK, EVENING, HELP, PEOPLE } from './texts.js';
import { STORY } from './story.js';
import { rankLook, rankOf, rankPart } from './staff.js';
import { answers, reason } from './advice.js';
import { paintCard } from './map.js';
import { ROSE_VIEW, TAPS, colorOf, paintRose } from './photo.js';
import { HOTEL_VIEW, WINDOWS, paintHotel, windowSpot } from './harbor.js';
import { model } from './broken.js';
import { paintGear } from './gear.js';
import { helpLines, helps, trouble } from './effects.js';
import { isStyle, paintToy, placesFor, styleName } from './toys.js';
import { paintHouse, paintProject } from './meadow.js';

const $ = (id) => document.getElementById(id);
export const usd = (n) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/* ----------------------------------------------------------------- pictures */

export function iconCanvas(type, size) {
  const c = document.createElement('canvas'), k = Math.max(2, devicePixelRatio || 1);
  c.width = c.height = size * k; c.style.width = c.style.height = `${size}px`; c.className = 'ic';
  const g = c.getContext('2d');
  g.setTransform(size * k / 30, 0, 0, size * k / 30, size * k / 2, size * k / 2);
  ICONS[type](g);
  return c;
}
/** Head and shoulders of a person. */
export function faceCanvas(look, size, sad = false) {
  const c = document.createElement('canvas'), k = Math.max(2, devicePixelRatio || 1), z = size * k / 50;
  c.width = c.height = size * k; c.style.width = c.style.height = `${size}px`; c.className = 'face';
  const g = c.getContext('2d');
  g.setTransform(z, 0, 0, z, size * k / 2, size * k * 1.27);
  drawPerson(g, { x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0.4, walk: 0, moveAmt: 0, squash: 0, age: 9, phase: 1 }, { ...look, sad }, false);
  return c;
}
/** A building as it is now, or as it would be with the upgrades in `list`. */
export function lookCanvas(farm, key, list, w, h) {
  const c = document.createElement('canvas'), k = Math.max(2, devicePixelRatio || 1);
  c.width = w * k; c.height = h * k; c.style.width = `${w}px`; c.style.height = `${h}px`; c.className = 'look';
  const g = c.getContext('2d');
  g.scale(k, k);
  LOOKS.preview(g, farm.building(key), farm.kindOf(key), list, w, h);
  return c;
}
export function cardCanvas(state, got, width) {
  const c = document.createElement('canvas'), k = Math.max(2, devicePixelRatio || 1);
  c.width = width * k; c.height = width * k * 0.625; c.className = 'postcard';
  const g = c.getContext('2d');
  g.scale(width * k / 320, width * k / 320);
  paintCard(g, state, got);
  return c;
}
/** What an entry of the challenge book is called in this state. */
export function bookName(w, id) { return w.tale.titles?.[id] || BOOK[id][0]; }
/** Any small picture for a card. */
function artCanvas(w, h, fn) { const c = document.createElement('canvas'), d = Math.min(3, devicePixelRatio || 1); c.width = w * d; c.height = h * d; c.className = 'look'; c.style.width = `${w}px`; c.style.height = `${h}px`; const g = c.getContext('2d'); g.scale(d, d); fn(g); return c; }
/** A machine at one of its sizes; size 0 is how the work is done without it. */
function gearCanvas(kind, lv, w, h) {
  const c = document.createElement('canvas'), k = Math.max(2, devicePixelRatio || 1);
  c.width = w * k; c.height = h * k; c.style.width = `${w}px`; c.style.height = `${h}px`; c.className = 'look';
  const g = c.getContext('2d');
  g.scale(k, k); paintGear(g, kind, lv, w, h);
  return c;
}
/** Something from Rose's catalog. */
export function toyCanvas(id, at, w, h) {
  const c = document.createElement('canvas'), k = Math.max(2, devicePixelRatio || 1);
  c.width = w * k; c.height = h * k; c.style.width = `${w}px`; c.style.height = `${h}px`; c.className = 'look';
  const g = c.getContext('2d');
  g.scale(k, k); paintToy(g, id, at, w, h);
  return c;
}
const ico = (type, size = 26) => `<i data-ic="${type}" data-sz="${size}"></i>`;
const face = (w, size = 46) => `<i data-face="${w.id}" data-sz="${size}"></i>`;
const starRow = (n, tip) => `<span class="stars" data-tip="${esc(tip)}" aria-label="${esc(tip)}">${'★'.repeat(n)}<s>${'★'.repeat(5 - n)}</s></span>`;
const fitIcon = (fit) => (fit >= 3 ? 'smile' : fit >= 1.95 ? 'meh' : 'frown');
const fitWord = (fit) => (fit >= 3 ? 'Great fit' : fit >= 1.95 ? 'Can do it' : 'Poor fit');
const btn = (act, label, data = {}, cls = '') => `<button type="button" class="btn ${cls}" data-act="${act}"${Object.entries(data).map(([k, v]) => (v === false || v === undefined ? '' : k === 'disabled' ? ' disabled' : ` data-${k}="${esc(v)}"`)).join('')}>${label}</button>`;

/** The picture of a wish, as big as an icon. */
export function wishCanvas(h, size) {
  if (h.kind === 'toy') return toyCanvas(h.id, '', size, size);
  if (h.kind === 'gear') return gearCanvas(h.id, h.lv || 1, size, size);
  return iconCanvas({ house: 'house', town: 'heart', thing: h.icon, up: 'board', pad: 'plot', me: PERSONAL[h.id]?.icon }[h.kind] || 'heart', size);
}

export function createUI(app) {
  const sheet = $('sheet'), card = $('sheetCard');
  let stack = [], lastFocus = null;
  const W = () => app.world, F = () => app.world.farm;
  const person = (id) => (W() ? [...F().workers, ...W().pool] : []).concat(app.choosable?.() || []).find((x) => x.id === +id);

  /* -------------------------------------------------------------- small parts */

  const cropName = (f, t) => f.def.crops[t]?.name || `${single(t)} field`;
  const jobName = (f, j) => (!j ? 'Helps anywhere' : j.k === 'field' ? cropName(f, j.id) : j.k === 'machine' ? (j.id === 'dock' ? 'Boat captain' : f.machines.find((m) => m.id === j.id)?.name || 'Kitchen') : { stock: 'Shelves', till: 'Register', tractor: 'Tractor driver', waiter: 'Waiter', cook: 'Cook' }[j.k]);
  const keyName = (f, key) => (key === 'till' ? 'Register' : key.startsWith('shelf:') ? `${single(key.slice(6))} shelf` : f.plots[key] ? cropName(f, key) : f.building(key)?.name || f.perks.find((p) => p.id === key)?.name);
  const keyIcon = (f, key) => (key === 'till' ? 'cash' : key === 'pass' ? 'tray' : key.startsWith('table') ? 'table' : f.typeOf(key) || f.perks.find((p) => p.id === key)?.icon);
  const skillKeys = Object.keys(SKILLS);
  const skills = (w, bars) => (W() && !W().has('skills') ? '' : `<div class="skills">${skillKeys.map((k) => { const s = SKILLS[k], n = Math.floor(w.skill[k]); return `<div data-tip="${s.name}: ${s.info}">${ico(s.icon, 22)}<b>${s.name}</b>${starRow(n, `${s.name}: ${n} of 5 stars`)}${bars && n < 5 ? `<span class="grow" data-tip="Practice until the next star"><i style="width:${Math.round((w.skill[k] - n) * 100)}%"></i></span>` : ''}</div>`; }).join('')}</div>`);
  const bestSkill = (w) => skillKeys.reduce((a, b) => (w.skill[b] > w.skill[a] ? b : a));
  let faces = [];
  const faceOf = (x, sz) => `<i data-face2="${faces.push(x) - 1}" data-sz="${sz}"></i>`;
  const wall = () => (app.photos.length ? `<h3>Your photos</h3><div class="photo-wall">${[...app.photos].reverse().map((p) => `<button type="button" data-act="photo" data-id="${p.id}"><img src="${p.img}" alt="">${esc(p.text)}</button>`).join('')}</div>` : '');
  const rankTag = (x) => `<span class="rank r${rankOf(x)}" data-tip="${RANKS.slice(1, rankOf(x) + 1).map((r) => r.info).join('. ') || RANKS[0].info}">${RANKS[rankOf(x)].name}</span>`;
  const moodText = (m) => (m > 66 ? 'Happy' : m > 33 ? 'Fine' : m > 20 ? 'Unhappy' : 'Very unhappy');
  const tabs = (list, on) => `<div class="tabs">${list.map(([id, name, act]) => `<button type="button" data-act="${act}" class="${id === on ? 'on' : ''}">${name}</button>`).join('')}</div>`;
  /** "Team 7 of 9. One more with every new product." */
  const teamLine = () => { const w = W(), n = Object.keys(F().shelves).length, more = n < F().def.order.length && n < TEAM.goods + TEAM.most - TEAM.start; return `<p class="teamline">${ico('farmer', 26)}<span><b>Team ${F().team.length} of ${Math.max(F().team.length, w.maxStaff)}.</b> ${more ? 'One more with every new product.' : w.chest.own.house < HOMES.length ? 'One more with every step of Rose\'s house.' : 'That is everybody!'}</span></p>`; };
  const people = () => tabs([['team', `Team ${F().team.length}/${Math.max(F().team.length, W().maxStaff)}`, 'staff'], ['hire', 'Hire', 'hire'], ...(F().rest?.open ? [['rest', `Restaurant ${F().rest.crew.length}/${F().rest.places}`, 'hireRest']] : [])], stack.at(-1).name === 'hire' ? (stack.at(-1).args?.rest ? 'rest' : 'hire') : 'team');
  /** Asks for a raise, or remembers what happened last time. */
  const payRow = (x) => {
    const w = W(), fair = w.fair(x), bit = Math.max(x.wage + 1, Math.round(x.wage * 1.08)), target = x.asks || x.denied, mid = target > x.wage + 1 ? Math.round((x.wage + target) / 2) : 0;
    const pays = [...new Set([mid || bit, target || (fair > x.wage ? fair : 0)])].filter((n) => n > x.wage).slice(0, 2);
    const say = x.asks ? `Asks for <b>${usd(x.asks)}</b> a day.` : x.denied ? `Asked for <b>${usd(x.denied)}</b>, you said no.` : fair > x.wage ? `A fair wage is ${usd(fair)}.` : 'This is a fair wage.';
    return `<div class="payline ${x.asks ? 'asks' : ''}">${ico('coin', 28)}<span><b>Pay: ${usd(x.wage)} a day</b><small>${say}</small></span><span class="paybtns">${pays.map((n) => btn('pay', usd(n), { id: x.id, n }, `small ${n === target ? 'go' : ''}`)).join('')}${x.asks ? btn('payNo', 'No', { id: x.id }, 'small') : ''}</span></div>`;
  };

  /* -------------------------------------------------------------------- cards */

  /* ---------------------------------------------------------- what is for sale */

  const tiny = (w) => Object.keys(w.toys).length;
  /** The eight tiles of the shop front. `art` is the lively picture on it. */
  const TILES = {
    build: { name: 'Buildings', icon: 'board', art: (w) => ({ kind: 'up', id: w.farm.unlocked.has(w.tale.first) ? w.tale.first : w.state.order[0] }), count: (w) => `${itemsOf(w, 'build').filter((x) => x.done !== undefined).length} on the farm` },
    gear: { name: 'Machines', icon: 'tractor', art: () => ({ kind: 'gear', id: 'tractor', lv: 1 }) },
    animals: { name: 'Animals', icon: 'heart', group: 'Animals', art: () => ({ kind: 'toy', id: 'dog' }) },
    rides: { name: 'Rides and shows', icon: 'flag', group: 'Rides and shows', art: () => ({ kind: 'toy', id: 'ferris' }) },
    garden: { name: 'Garden', icon: 'tomato', group: 'Garden', art: () => ({ kind: 'toy', id: 'fountain' }) },
    styles: { name: 'Colors and styles', icon: 'heart', group: 'Colors and styles', art: () => ({ kind: 'toy', id: 'paint', at: 'blue' }) },
    home: { name: 'House and town', icon: 'house', art: () => ({ kind: 'house', id: 'house', lv: 3 }) },
    you: { name: 'You', icon: 'boots', art: () => ({ kind: 'me', id: 'speed' }), count: (w) => `${Object.values(w.up).reduce((a, n) => a + n, 0)} of ${Object.values(PERSONAL).reduce((a, p) => a + p.cost.length, 0)}` },
  };
  const NEED = { cow: 'Needs cows', rest: 'Needs the restaurant, in Florida', pen: 'Needs a kitchen', house: 'Needs a kitchen', boat: 'Needs a boat, in Florida', fields: 'Needs a field' };
  /** Every item is { kind, id, name, cost, info, own, done, wait, fund }. `fund`: the travel fund pays too. */
  function findItem(w, kind, id) {
    const f = w.farm, o = w.chest.own;
    if (kind === 'toy') { const t = TOYS[id]; if (!t) return null; const own = w.owns(id); return { kind, id, name: t.name, cost: t.cost, info: `${t.info}.`, own, done: own, note: isStyle(id) ? 'Yours' : w.toys[id] ? 'On the farm' : 'Put away', fund: true, icon: 'heart', wait: own ? '' : t.rare ? 'Only Barnaby has it. He visits the market sometimes' : t.ticket && !w.fairReady ? w.tale.site === 'square' ? 'Needs the festival square' : 'Needs the fair entrance' : '' }; }
    if (kind === 'gear') { const g = GEAR[id], lv = o[id], n = g.levels[lv], top = !n; return { kind, id, lv: top ? lv : lv + 1, name: (n || g.levels[lv - 1]).name, cost: n?.cost || 0, info: `${(n || g.levels[lv - 1]).info}.`, own: lv > 0, done: top, note: top ? 'The best' : '', fund: true, icon: g.icon, wait: top || w.gearHere.includes(id) ? '' : NEED[g.needs], step: lv && !top ? `You have: ${g.levels[lv - 1].name}` : '' }; }
    if (kind === 'house') { const n = HOMES[o.house], x = n || HOMES[o.house - 1]; return { kind, id: 'house', lv: n ? o.house + 1 : o.house, name: `Rose's ${x.name.toLowerCase()}`, cost: n?.cost || 0, info: `${x.info}.`, own: o.house > 0, done: !n, fund: true, icon: 'house' }; }
    if (kind === 'town') { const p = TOWN[w.state.id]?.[id]; return p && { kind, id, name: p.name, cost: p.cost, info: `${p.info}.`, own: !!w.chest.town[id], done: !!w.chest.town[id], fund: true, icon: 'heart', verb: 'Give' }; }
    if (kind === 'me') { const p = PERSONAL[id], l = w.up[id], c = p?.cost[l]; return p && { kind, id, name: p.name, cost: c || 0, info: `${p.info}.`, own: l > 0, done: c === undefined, note: 'The best', icon: p.icon, step: `${l} of ${p.cost.length}` }; }
    if (kind === 'pad') { const p = f.pads.find((x) => x.id === id); return p && { kind, id, name: p.def.label, cost: p.remaining, icon: p.def.icon }; }
    if (kind === 'up') { const c = f.cheapest(id); return f.building(id) && { kind, id, name: keyName(f, id), cost: c || 0, own: false, done: !c, note: 'The best' }; }
    return null;
  }
  function itemsOf(w, tile) {
    const f = w.farm, t = TILES[tile], out = [];
    if (tile === 'build') { for (const k of [...Object.keys(f.plots), ...f.machines.map((m) => m.id), 'till']) out.push(['up', k]); for (const p of f.pads) out.push(['pad', p.id]); }
    else if (tile === 'gear') out.push(...Object.keys(GEAR).map((k) => ['gear', k]));
    else if (tile === 'home') out.push(['house', 'house'], ...Object.keys(TOWN[w.state.id] || {}).map((k) => ['town', k]));
    else if (tile === 'you') out.push(...Object.keys(PERSONAL).map((k) => ['me', k]));
    else out.push(...Object.keys(TOYS).filter((k) => TOYS[k].group === t.group).map((k) => ['toy', k]));
    const rank = (x) => (x.wait ? 2 : x.done ? 1 : 0);
    return out.map(([k, id]) => findItem(w, k, id)).filter(Boolean).sort((a, b) => rank(a) - rank(b) || a.cost - b.cost);
  }
  /** At most three things that can be paid for. What solves today's problem comes first. */
  function niceNow(w) {
    const f = w.farm, bad = trouble(w), out = [], can = (x) => x && !x.wait && !x.done && x.cost > 0 && x.cost <= (x.fund ? w.wallet : w.money), add = (x, why) => { if (can(x) && out.length < 3 && !out.some((y) => y.kind === x.kind && y.id === x.id)) out.push({ ...x, why }); };
    const hire = (why) => { if (f.team.length < w.maxStaff) add({ kind: 'hire', id: 'hire', name: 'One more helper', cost: w.hireFee, icon: 'farmer' }, why); };
    const toy = (k, why) => add(Object.keys(TOYS).filter((id) => TOYS[id][k]).map((id) => findItem(w, 'toy', id)).filter(can).sort((a, b) => TOYS[b.id][k] / b.cost ** 0.5 - TOYS[a.id][k] / a.cost ** 0.5)[0], why);
    // An empty shelf needs goods and hands. More shoppers would only make it worse.
    if (bad === 'goods') { for (const s of Object.values(f.signs)) if (f.building(s.key)) add(findItem(w, 'up', s.key), 'Shelves run empty'); const t = Object.keys(f.shelves).sort((a, b) => (f.today.missed[b] || f.yesterday?.missed[b] || 0) - (f.today.missed[a] || f.yesterday?.missed[a] || 0))[0]; if (t) add(findItem(w, 'up', f.cause(t).key), `People want more ${GOODS[t]}`); hire('More hands fill the shelves'); }
    if (bad === 'line') { if (!f.cashier) hire('The line is long'); add(findItem(w, 'up', 'till'), 'The line is long'); toy('patience', 'People leave the line'); }
    if (bad === 'patience') toy('patience', 'People leave too early');
    if (w.nextThing) add(findItem(w, 'pad', w.nextThing.id), 'Something new to sell');
    if (f.team.length < Object.keys(f.shelves).length) hire('More goods need more hands');
    const gear = itemsOf(w, 'gear').filter(can)[0]; if (gear && (gear.id !== 'tractor' || Object.keys(f.plots).length > 1 || w.expert)) add(gear, 'Saves a lot of walking');
    if (bad !== 'goods') toy('crowd', 'Makes shoppers happy');
    toy('tip', 'Shoppers tip more'); add(itemsOf(w, 'you')[0], 'For you');
    return out;
  }
  const isWish = (w, x) => w.wish?.kind === x.kind && w.wish.id === x.id;
  const heart = (w, x) => `<button type="button" class="btn small heartb ${isWish(w, x) ? 'on' : ''}" data-act="heart" data-kind="${x.kind}" data-id="${esc(x.id)}" aria-pressed="${isWish(w, x)}">${ico('heart', 22)} ${isWish(w, x) ? 'My next wish' : 'Make it my next wish'}</button>`;
  /** A picture of anything that can be bought. `live` ones move. */
  const artOf = (x, w, h, live) => `<i data-art="${x.kind}" data-id="${esc(x.id)}" data-lv="${x.lv ?? ''}" data-at="${x.at || ''}" data-w="${w}" data-h="${h}"${live ? ' data-live="1"' : ''}></i>`;

  /** What the storehouse still needs before somebody else can run the market. A list with ticks. */
  const feedList = (q) => `<div class="feed">${q.goods.map(([t, n]) => `<span class="${n >= STORE.each ? 'ok' : ''}">${ico(t, 28)}<b>${n >= STORE.each ? '✓' : `${n}/${STORE.each}`}</b></span>`).join('')}</div>`;

  const VIEWS = {
    /* -------------------------------------------------------------- people */

    staff() {
      const f = F(), w = W(), team = f.team, crew = f.rest?.crew || [], open = f.jobs().filter((j) => !['stock', 'waiter', 'cook'].includes(j.k) && !team.some((x) => f.jobKey(x.job) === f.jobKey(j)));
      const row = (x) => `<button type="button" class="person" data-act="worker" data-id="${x.id}">${face(x)}<span class="who"><b>${esc(x.name)}</b>${rankTag(x)}${w.has('skills') ? `<small>${skillKeys.map((k) => `<span data-tip="${SKILLS[k].name}">${ico(SKILLS[k].icon, 16)}${Math.floor(x.skill[k])}</span>`).join('')}</small>` : ''}</span>${w.has('mood') ? `<span data-tip="${x.asks ? 'Asks for more pay' : moodText(x.mood)}">${ico(x.asks ? 'coin' : x.warned ? 'frown' : x.moodIcon, 24)}</span>` : ''}<span class="jobchip ${x.idleT > 60 ? 'idle' : ''}">${ico(f.jobIcon(x), 22)}<span>${x.dayOff ? 'Day off' : x.idleT > 60 ? 'Has a rest' : esc(jobName(f, x.job))}</span></span></button>`;
      return {
        title: 'Your team', icon: 'farmer', topic: 'jobs',
        html: `${people()}${team.length ? teamLine() : '<p>Nobody works here yet.</p>'}
          <div class="people">${team.map(row).join('')}</div>${f.rest?.open ? `<h3>At the restaurant: ${crew.length} of ${f.rest.places}</h3><p class="soft">One waiter for every two tables, and up to three cooks. They work only there.</p><div class="people">${crew.map(row).join('')}</div><div class="row">${btn('hireRest', 'Hire for the restaurant', { disabled: !f.rest.free || undefined }, 'go small')}</div>` : ''}
          ${team.length && open.length ? `<h3>Jobs without a worker</h3><div class="chips">${open.map((j) => `<button type="button" class="chip" data-act="addWorker" data-key="${f.jobKey(j)}">${ico(j.icon, 22)}<span>${jobName(f, j)}</span><b>+</b></button>`).join('')}</div>` : ''}`,
      };
    },
    hire({ rest } = {}) {
      const f = F(), w = W(), r = rest && f.rest?.open ? f.rest : null, full = r ? r.free < 1 : f.team.length >= w.maxStaff, fee = r ? r.fee : w.hireFee;
      const one = (c) => { const b = bestSkill(c); return `<div class="cand"><div class="candtop">${face(c, 58)}<span><b>${esc(c.name)}</b>${w.has('skills') ? `<small><em>${TRAITS[c.trait].name}.</em> ${TRAITS[c.trait].info}</small>` : `<small>${ico(SKILLS[b].icon, 20)} ${SKILLS[b].good}</small>`}</span></div>${skills(c)}<div class="candend"><span>${w.has('wages') ? `<b>${usd(w.wageOf(c))}</b> a day` : ''}</span>${btn('hireOne', `Hire ${usd(fee)}`, { id: c.id, rest: r ? 1 : undefined, disabled: full || w.money < fee || undefined }, 'go')}</div></div>`; };
      return {
        title: r ? 'Hire' : 'Hire someone', icon: r ? 'table' : 'farmer', topic: r ? 'waiter' : w.has('skills') ? 'pay' : 'jobs', wide: true,
        html: `${people()}${r ? `<p class="teamline">${ico('tray', 26)}<span><b>Restaurant ${r.crew.length} of ${r.places}.</b> ${r.free ? `The next one will be a ${r.next}. You can change that.` : r.places < REST.most ? 'One more waiter with every second table.' : 'That is everybody!'}</span></p>` : teamLine()}${w.pool.length ? `<div class="cands">${w.pool.map(one).join('')}</div>` : '<p>Nobody else today.</p>'}<p class="soft">New people come every morning, and right after you hire someone.</p>`,
      };
    },
    worker({ id }) {
      const w = W(), f = F(), x = person(id);
      if (!x || !f.workers.includes(x)) return VIEWS.staff();
      const fit = x.job ? x.fit(f, x.job) : 0, why = x.wage < w.fair(x) * 0.85 ? 'Wants fairer pay' : x.job && fit < 1.95 ? 'The job does not suit them' : x.mood < 40 ? 'Needs a rest' : x.job && fit >= 3.5 ? 'Loves this job' : '';
      return {
        title: esc(x.name), pic: face(x, 52), topic: w.has('wages') ? 'pay' : 'jobs',
        html: `${w.has('skills') ? `<p class="trait"><b>${TRAITS[x.trait].name}.</b> ${TRAITS[x.trait].info}.</p>` : `<p class="trait">${SKILLS[bestSkill(x)].good}.</p>`}
          ${x.crew ? `<p class="soft">${x.job?.k === 'cook' ? 'Carries goods from the storehouse to the kitchens, and dishes to the counter.' : 'Takes orders, brings plates and picks up the coins.'}</p>` : ''}${w.has('wages') ? payRow(x) : ''}${skills(x, true)}
          <div class="rankline">${rankTag(x)}<span class="grow"><i style="width:${Math.round(rankPart(x) * 100)}%"></i></span><small>${rankOf(x) < 3 ? `Next: <b>${RANKS[rankOf(x) + 1].name}</b>. ${RANKS[rankOf(x) + 1].info}` : 'The best there is!'}</small></div>
          <div class="facts">${w.has('mood') ? `<div>${ico(x.moodIcon, 28)}<span><b>${moodText(x.mood)}</b><small>${x.warned ? 'Thinks about leaving!' : why}</small></span>${btn('dayOff', x.dayOff ? 'Work today' : 'Day off', { id }, 'small')}</div>` : ''}
            <div>${ico(f.jobIcon(x), 28)}<span><b>${esc(jobName(f, x.job))}</b><small>${x.job ? fitWord(fit) : 'A fixed job needs shorter breaks'}</small></span>${x.crew ? btn('crewJob', x.job?.k === 'cook' ? 'Be a waiter' : 'Be a cook', { id }, 'small') : ''}${x.crew ? '' : btn('assign', 'Give a job', { id }, 'go small')}</div>
            ${x.canLoad && !w.guided ? `<div>${ico('truck', 28)}<span><b>Also loads order cars</b><small>${x.cars ? x.job?.k === 'till' ? 'The register has to wait meanwhile' : 'A waiting car comes first, then the usual job' : 'A second job, only when a car waits'}</small></span>${btn('carJob', x.cars ? 'On' : 'Off', { id }, `small${x.cars ? ' go' : ''}`)}</div>` : ''}</div>
          <div class="row wrap quiet">${btn('letGo', 'Let go', { id }, 'small')}</div>`,
      };
    },
    letGo({ id }) { const x = person(id), pay = W().wageOf(x); return { title: `Let ${esc(x.name)} go?`, pic: face(x), html: `<p>${esc(x.name)} ${pay ? `gets one last day of pay (${usd(pay)}) and ` : ''}leaves the farm.</p><div class="row">${btn('back', 'Keep')}${btn('letGoYes', 'Let go', { id }, 'danger')}</div>` }; },
    addWorker({ key }) {
      const f = F(), j = f.findJob(/^(field|machine|till|stock|tractor|waiter|cook):/.test(key) ? key : f.jobKey(f.jobFor(key))), k = f.jobKey(j), list = f.team.sort((a, b) => b.fit(f, j) - a.fit(f, j));
      return {
        title: 'Who works here?', icon: j.icon, topic: 'jobs',
        html: `<p><b>${jobName(f, j)}.</b> The best fits come first.</p><div class="people">${list.map((x) => { const v = x.fit(f, j); return `<button type="button" class="person" data-act="pickWorker" data-id="${x.id}" data-key="${k}">${face(x)}<span class="who"><b>${esc(x.name)}</b><small>Now: ${esc(jobName(f, x.job))}</small></span><span class="jobchip">${ico(fitIcon(v), 26)}<span>${f.jobKey(x.job) === k ? 'Works here' : fitWord(v)}</span></span></button>`; }).join('')}</div>${list.length ? '' : '<p>Nobody works for you yet.</p>'}<div class="row">${btn('hire', 'Hire someone new')}</div>`,
      };
    },

    /* ----------------------------------------------------------- buildings */

    building({ key }) {
      if (key.startsWith('shelf:')) key = F().keyOf(key.slice(6));
      const f = F(), w = W(), perk = f.perks.find((p) => p.id === key), b = f.building(key);
      if (key === 'pass' && f.rest?.open) return VIEWS.restaurant();
      if (perk) return { title: perk.name, icon: perk.icon, html: `<p class="big">${PERKS[key]?.info || { ice: 'Fish keeps overnight here', sign: '6% more shoppers, and 9% fuller baskets' }[key]}.</p>${sellRow(f, key)}` };
      if (key === 'tractor') return VIEWS.item({ kind: 'gear', id: 'tractor' });
      if (!b) return VIEWS.shop();
      const type = f.typeOf(key), make = key !== 'till', dock = key === 'dock', cold = key === 'ice', store = key === 'store', station = !!b.station, table = key.startsWith('table'), day = f.today;
      const here = f.workers.filter((x) => f.jobKey(x.job) === f.jobKey(f.jobFor(key))), lv = f.upLevel(key), opts = f.offers(key).length ? f.offers(key) : null;
      const stat = table ? `Room for <b>${f.rest.seats(b)}</b> guests. Quick service brings a tip.` : store ? f.ready ? `Holds up to ${b.cap} of each: ${b.bins.map((q) => `<b>${q.count}</b> ${GOODS[q.needs]}`).join(', ')}.` : 'Show that your market can feed both. Ten of each, all markets together:' : f.def.menu?.[type] ? `Makes up to <b>${f.capacity(type)}</b> per market, for <b>${usd(f.rest.price(type))}</b> each. ${day.sold[type] || 0} went to the tables today.` : dock ? `The boat went out ${w.sailed === w.day ? w.trips : 0} times today and brought home <b>${day.landed || 0}</b> pieces.` : cold ? `Inside: ${b.bins.map((q) => `<b>${q.count}</b> ${GOODS[q.needs]}`).join(', ')}. Room for ${b.cap} in all.` : make ? `Makes up to <b>${f.capacity(type)}</b> per market. ${day.made[type] || 0} made today, <b>${day.sold[type] || 0}</b> sold. The stand holds ${f.shelves[type]?.cap || 0}.` : `<b>${day.served}</b> shoppers paid today.`;
      const box = (o) => { const cost = Math.max(1, f.upCost(key, o.id) - (f.upPaid[key] || 0)), poor = w.money < cost; return `<button type="button" class="opt" data-act="upgrade" data-key="${key}" data-id="${o.id}"${poor ? ' disabled' : ''}><span class="nowafter" aria-hidden="true"><i data-look="${key}"></i><em>→</em><i data-look="${key}" data-next="${o.id}"></i></span><b>${o.name}</b><small>${f.effect(key, o.id)}</small>${f.standEffect(key) ? `<small class="stand">Its stand grows too: ${f.standEffect(key).toLowerCase()}</small>` : ''}<span class="${poor ? '' : 'yes'}">${poor ? usd(cost) : `Build it ${usd(cost)}`}${poor ? `<em> ${usd(cost - w.money)} more to earn</em>` : ''}</span></button>`; };
      return {
        title: keyName(f, key), icon: keyIcon(f, key) || 'cash', topic: table ? 'rest' : store ? 'store' : station ? 'waiter' : 'upgrades', cls: 'buildcard',
        html: `<p>${stat}</p>${store && !f.ready ? `${feedList(f.trial)}<p class="soft">Helpers bring something now and then, and you can, too. A tick stays.</p>` : ''}${opts ? `<div class="${opts.length > 1 ? 'grid2' : 'one'}">${opts.map(box).join('')}</div>` : `<div class="line glad">${ico('trophy')}<p>This is as good as it gets!</p></div>`}
          ${lv ? `<p class="soft got">${f.ups[key].map((id, i) => `✓ ${f.options(key)[i].find((o) => o.id === id).name}`).join('  ')}</p>` : ''}
          ${w.has('staff') && !cold && !store && !station ? `<div class="line">${here.length ? here.map((x) => `<button type="button" class="mini" data-act="worker" data-id="${x.id}" aria-label="${esc(x.name)}">${face(x, 36)}</button>`).join('') + `<p>${here.map((x) => esc(x.name)).join(', ')}</p>` : `${ico('farmer')}<p>Nobody works here all the time.</p>`}${btn('addWorker', here.length ? 'Change' : 'Add worker', { key }, 'small')}</div>` : ''}${dock ? `<div class="line">${ico('bottle')}<p>Rare things from the sea: ${Object.keys(FINDS).filter((k) => w.chest.finds[k]).length} of ${Object.keys(FINDS).length}</p>${btn('finds', 'Look', {}, 'small')}</div>` : ''}${opts ? `<div class="row">${heart(w, { kind: 'up', id: key })}</div>` : ''}${sellRow(f, key)}`,
      };
    },
    /** The counter of the restaurant: how the evening goes, and who works here. */
    restaurant() {
      const f = F(), w = W(), r = f.rest, d = f.today, here = r.waiters, all = [...here, ...f.workers.filter((x) => x.job?.k === 'cook')], up = f.offers('pass')[0], cost = up ? Math.max(1, f.upCost('pass', up.id) - (f.upPaid.pass || 0)) : 0, poor = w.money < cost;
      return {
        title: 'Irrfan\'s', icon: 'table', topic: 'rest', cls: 'buildcard restcard',
        html: `<div class="figures"><span><b>${d.tables}</b><small>tables today</small></span><span><b>${usd(d.tablePay)}</b><small>earned</small></span><span><b>${usd(d.tips)}</b><small>of it tips</small></span></div>
          <div class="line crewline">${all.map((x) => `<button type="button" class="mini" data-act="worker" data-id="${x.id}" aria-label="${esc(x.name)}">${face(x, 36)}</button>`).join('')}<p><b>${here.length} ${here.length === 1 ? 'waiter' : 'waiters'}, ${all.length - here.length} ${all.length - here.length === 1 ? 'cook' : 'cooks'}.</b> ${r.crew.length} of ${r.places} places. One for every table and machine.</p>${w.has('staff') && r.free ? btn('hireRest', `Hire ${usd(r.fee)}`, {}, 'small go') : ''}</div>
          <p class="soft">${r.sign ? `<b>${esc(r.sign.text)}.</b> New guests wait for that.` : 'Guests come when there is food and somebody to serve it. Good service brings more of them.'}</p>
          ${up ? `<button type="button" class="opt" data-act="upgrade" data-key="pass" data-id="${up.id}"${poor ? ' disabled' : ''}><span class="nowafter" aria-hidden="true"><i data-look="pass"></i><em>→</em><i data-look="pass" data-next="${up.id}"></i></span><b>${up.name}</b><small>${f.effect('pass', up.id)}</small><span class="${poor ? '' : 'yes'}">${poor ? `${usd(cost)}<em> ${usd(cost - w.money)} more to earn</em>` : `Build it ${usd(cost)}`}</span></button>` : `<p class="soft got">✓ A bigger counter: ${REST.hold[1]} plates of each kitchen, ${REST.tray[1]} on a tray</p>`}`,
      };
    },
    /** After the update: where the two kitchens are now. */
    moved({ open }) {
      return { title: 'The restaurant has its own kitchens', icon: 'store', topic: 'store', html: `<ul class="facts2 long"><li>${ico('cshrimp', 30)}<span>The shrimp shack and the crab kitchen now stand beside the terrace. You keep all their improvements.</span></li><li>${ico('store', 30)}<span>A storehouse is there too, for free. The market fills it, and the cooks take from it.</span></li><li>${ico(open ? 'manager' : 'table', 30)}<span>${open ? 'You can hire a manager for the market. Her cart brings the goods over.' : 'When the board at the storehouse is full, you can hire a manager and open the restaurant.'}</span></li></ul><div class="row">${btn('close', 'Good', {}, 'go')}</div>` };
    },
    /** The rare things from the sea. */
    finds() {
      const { finds, full } = W().chest, all = Object.keys(FINDS), n = all.filter((k) => finds[k]).length;
      return { title: `From the sea: ${n} of ${all.length}`, icon: 'bottle', topic: 'finds', html: `<div class="finds">${all.map((k) => `<div class="${finds[k] ? '' : 'no'}">${finds[k] ? ico(k, 46) : '<i class="q">?</i>'}<b>${finds[k] ? FINDS[k].name : 'Not found yet'}</b><small>${finds[k] ? FINDS[k].info : ''}</small></div>`).join('')}</div><p class="soft">${full ? 'The collection is complete!' : `Find all ${all.length} for ${usd(COLLECTION)} in the travel fund.`}</p>` };
    },
    sellAsk({ key }) { const f = F(); return { title: `Sell the ${keyName(f, key).toLowerCase()}?`, icon: 'plot', html: `<p>You get <b>${usd(f.worth(key))}</b>, and the plot is free for something else.</p><div class="row">${btn('back', 'Keep it')}${btn('sellYes', `Sell ${usd(f.worth(key))}`, { key }, 'danger')}</div>` }; },
    lot({ id }) {
      const f = F(), w = W();
      return {
        title: 'What will you build?', icon: 'plot', topic: 'lots', wide: true,
        html: `<div class="builds">${f.choices(id).map((c) => `<button type="button" class="opt build" data-act="buildOn" data-lot="${id}" data-id="${c.id}"${c.wait || w.money < c.cost ? ' disabled' : ''}>${ico(c.icon, 38)}<b>${c.name}</b><small class="up">${c.info}</small><small class="down">${c.down}</small><span>${usd(c.cost)}</span></button>`).join('')}</div>`,
      };
    },
    pad({ key }) {
      const f = F(), w = W(), p = f.pads.find((x) => x.id === key);
      if (!p) return VIEWS.building({ key });
      if (w.thing(key) && key !== w.tale.first) return VIEWS.thing({ id: key });
      const m = f.def.machines[key], what = key === 'bakery' ? 'The oven has been cold for twenty years. Warm it up, and there is bread again.' : key === 'grill' ? 'Rosa\'s grill has been cold for three summers. Fish and limes, and it smokes again.' : m?.needs.length ? `Turns ${m.needs.map((t) => GOODS[t]).join(' and ')} into ${GOODS[m.makes]}. Each sells for ${usd(f.price(m.makes))}.` : key === 'sign' ? '15% more shoppers will find you.' : `Grows ${GOODS[key]}. Each sells for ${usd(f.price(key))}.`;
      return { title: p.def.label, icon: p.def.icon, html: `<p class="big">${what}</p><div class="row">${btn('close', 'Not now')}${f.padLock(p) ? '' : btn('buyPad', `Build it ${usd(p.remaining)}`, { key, disabled: w.money < 1 || undefined }, 'go')}</div>${f.padLock(p) ? `<p class="gain">${f.padLock(p)}</p>` : ''}<div class="row">${heart(w, { kind: 'pad', id: key })}</div>` };
    },

    /* ------------------------------------------------ problems and answers */

    fix({ type }) {
      const f = F(), w = W(), list = answers(f, type), plain = !w.has('answers');
      return {
        title: type === 'till' ? 'A long line!' : `People want more ${GOODS[type]}`, icon: type === 'till' ? 'clock' : type, topic: 'upgrades',
        html: `<p class="big">${reason(f, type)}</p><div class="answers">${list.map((a, i) => { const poor = a.cost > w.money; return `<button type="button" class="opt answer ${plain && !i ? 'best' : ''}" data-act="answer" data-do="${a.act}" data-type="${a.type || ''}" data-key="${a.key || ''}" data-id="${a.id || ''}"${poor ? ' disabled' : ''}><span class="cost">${a.cost ? usd(a.cost) : 'Free'}</span><b>${a.label}</b><small class="up">${a.info}</small>${plain || !a.down ? '' : `<small class="down">${a.down}</small>`}</button>`; }).join('')}</div>`,
      };
    },

    /* --------------------------------------------------- sales and prices */

    board() {
      const f = F(), w = W(), old = f.yesterday && w.t < 25, day = old ? f.yesterday : f.today, types = Object.keys(f.shelves), top = Math.max(8, ...types.map((t) => day.want[t] || 0));
      const row = (t) => {
        const want = day.want[t] || 0, sold = day.sold[t] || 0, miss = day.missed[t] || 0, dear = day.pricey[t] || 0, wd = (n) => `width:${n / top * 100}%`;
        return `<div class="brow"><div class="bmain">${ico(t, 32)}<span class="who"><b>${cap(GOODS[t])}</b><span class="stackbar" data-tip="Wanted ${want}, sold ${sold}, missing ${miss}${dear ? `, too expensive ${dear}` : ''}"><i class="g" style="${wd(sold)}"></i><i class="r" style="${wd(miss)}"></i><i class="y" style="${wd(dear)}"></i></span></span><span class="nums"><b>${sold}</b> of ${want}</span>${miss > 5 ? btn('fixIt', 'Fix', { type: t }, 'small go') : ''}</div></div>`;
      };
      return { title: old ? 'Sold at the last market' : 'Sold today', icon: 'board', topic: 'upgrades', html: `<p class="legend"><i class="g"></i>sold <i class="r"></i>missing${w.has('prices') ? ' <i class="y"></i>too expensive' : ''}</p>${types.map(row).join('')}${postersRow(w)}` };
    },
    prices() {
      const f = F(), word = (r) => (r < 0.08 ? ['smile', 'Fine for everyone'] : r < 0.35 ? ['meh', 'Some will leave'] : ['frown', 'Many will leave']);
      return { title: 'Your prices', icon: 'tag', topic: 'prices', html: `${Object.keys(f.shelves).map((t) => `<div class="prow">${ico(t, 32)}<div class="seg">${PRICES.map((p, i) => { const [ic, tip] = word(f.refusal(t, i)); return `<button type="button" data-act="price" data-type="${t}" data-i="${i}" class="${f.priceLevel(t) === i ? 'on' : ''}" data-tip="${p.name}: ${tip}"><small>${p.name}</small><b>${usd(f.price(t, i))}</b>${ico(ic, 20)}</button>`; }).join('')}</div>${f.craved(t) ? ico('heart', 24) : ''}</div>`).join('')}<p class="soft">The face shows what shoppers think. A heart means that they crave it today.</p>` };
    },

    /* ------------------------------------------------- tomorrow and orders */

    plan() {
      const w = W(), f = F(), a = w.notice(w.day), b = w.notice(w.day + 1), line = (n, when) => (n ? `<div class="line news">${ico(n.icon, 30)}<p><b>${when}:</b> ${esc(n.text)}${n.icon === 'news' ? `, ${n.sky.name.toLowerCase()}` : ''}.</p>${n.types.map((t) => ico(t, 24)).join('')}</div>` : '');
      const crave = (b?.types || []).filter((t) => f.source(t));
      return {
        title: 'Weather and news', icon: b?.sky.icon || 'sun', topic: w.has('news') ? 'prices' : 'boat',
        html: `${line(a, 'Today')}${line(b, 'Tomorrow')}${w.sea ? `<p class="soft">${b.sky.sea === 'storm' ? 'Stay near the shore tomorrow.' : b.sky.sea === 'calm' ? 'Tomorrow is a good day for a long trip.' : 'The deep sea is risky tomorrow.'}${b.sky.crowd < 0.9 ? ' Fewer people will come.' : b.sky.crowd > 1.05 ? ' More people will come.' : ''}</p>` : ''}
          ${crave.length ? `<h3>Get ready for tomorrow</h3><p class="soft">People come for these and pay ${Math.round((CRAVE.pay - 1) * 100)}% more.</p>${crave.map((t) => { const cost = f.crateCost(t, true), on = w.ordered[t] === w.day + 1; return `<div class="line">${ico(t, 28)}<p>${CRATES.news} extra ${GOODS[t]} at sunrise</p>${on ? '<b class="plus">Ordered</b>' : btn('ahead', usd(cost), { type: t, disabled: w.money < cost || undefined }, 'small go')}</div>`; }).join('')}` : ''}${postersRow(w)}`,
      };
    },
    order() {
      const w = W(), f = F(), c = w.contract;
      if (c) return {
        title: esc(c.who), icon: 'deed', topic: 'contracts',
        html: `<div class="sums"><div><small>Packed</small><b>${c.got}/${c.n}</b></div><div><small>Until</small><b>${c.until === w.day ? 'tonight' : `day ${c.until}`}</b></div><div class="total"><small>Reward</small><b>${usd(c.pay)}</b></div></div><p>Your team carries ${GOODS[c.type]} to the loading bay beside the road. If the order is not full in time, you pay ${usd(c.fine)}.</p>
          <div class="tabs">${[['1', 'Order first'], ['', 'Shoppers first']].map(([v, name]) => `<button type="button" data-act="first" data-v="${v}" class="${!!v === !!c.first ? 'on' : ''}">${name}</button>`).join('')}</div>
          <div class="row">${btn('packShelf', `Take ${Math.min(f.shelves[c.type].count, c.n - c.got)} from the shelf now`, { disabled: !f.shelves[c.type].count || undefined }, 'go')}</div>`,
      };
      return {
        title: 'Who gets your word?', icon: 'deed', topic: 'contracts', wide: true, cls: 'orders',
        html: w.offers.length ? `<div class="cands">${w.offers.map((o, i) => `<div class="cand offer">${ico(o.type, 40)}<b>${esc(o.who)}</b><p>Wants <b>${o.n} ${GOODS[o.type]}</b> by ${o.days === 1 ? 'tonight' : o.days === 2 ? 'tomorrow night' : `day ${w.day + o.days - 1}`} and pays <b class="plus">${usd(o.pay)}</b>${o.times ? `, ${o.times} times the price` : ''}.</p><small class="down">Late? You pay ${usd(o.fine)}.</small><small>You make about ${f.source(o.type)?.kind === 'dock' ? f.source(o.type).daily(f) : f.capacity(o.type)} a day.</small>${btn('sign', 'Promise it', { i }, 'go')}</div>`).join('')}</div><div class="row">${btn('close', 'Not today')}</div>` : '<p>No offers right now. New ones come in the morning.</p>',
      };
    },

    /* ---------------------------------------------------------------- bank */

    bank() {
      const w = W(), b = w.bill, o = w.loanOffer, n = w.marketsLeft, when = (k) => (k <= 1 ? 'after the next market' : `after ${k} markets`);
      return {
        title: 'Ms. Penny', pic: '<i data-who="penny" data-sz="48"></i>', topic: 'bank',
        html: b ? `<p class="big">You pay back <b>${usd(b.amount)}</b> ${w.phase === 'day' && n <= 1 ? 'at sunset' : when(n)}.</p><div class="meter"><i style="width:${clamp(w.money / b.amount * 100, 0, 100)}%"></i></div><p class="soft">If you are short, she waits one more market for a small fee. She never takes anything away.</p><div class="row">${btn('payNow', `Pay ${usd(b.amount)} now`, { disabled: w.money < b.amount || undefined }, 'go')}</div>`
          : o ? `<p class="big">"A small loan, dear? Only if you like."</p><div class="sums"><div><small>You get now</small><b>${usd(o.get)}</b></div><div class="total"><small>You pay back</small><b>${usd(o.back)}</b></div><div><small>After</small><b>${o.markets} markets</b></div></div><div class="row">${btn('close', 'No, thanks')}${btn('borrow', `Take ${usd(o.get)}`, {}, 'go')}</div>` : '<p class="big">"Nothing to do today. Lovely farm you have."</p>',
      };
    },

    /* --------------------------------------------------------------- photos */

    album() { return { title: 'Your album', icon: 'camera', wide: true, html: `${wall() || '<p>Your photos will hang here.</p>'}<h3>Postcards</h3><div class="album">${STATES.map((s) => `<div data-card="${s.id}" aria-label="${s.name}"></div>`).join('')}</div>` }; },
    photo({ id }) { const p = app.photos.find((x) => x.id === id); return p ? { title: esc(p.text), icon: 'card', wide: true, html: `<img class="bigphoto" src="${p.img}" alt="${esc(p.text)}"><div class="row">${btn('photoGone', 'Throw away', { id }, 'danger small')}${btn('photoSave', 'Save picture', { id }, 'go')}</div>` } : { title: 'Gone', html: '' }; },

    /* --------------------------------------------------------- the shop */

    /** The shop front: eight big pictures. */
    shop() {
      const w = W(), nice = niceNow(w);
      return { title: 'The shop', icon: 'truck', topic: 'shop', cls: 'shopfront', html: `${nice.length ? `<div class="nice"><h3>Nice for you now</h3><div>${nice.map((x) => `<button type="button" data-act="item" data-kind="${x.kind}" data-id="${esc(x.id)}">${artOf(x, 46, 40)}<span><b>${x.name}</b><small>${usd(x.cost)}</small><em>${x.why}</em></span></button>`).join('')}</div></div>` : ''}
        <div class="tiles">${Object.entries(TILES).map(([id, t]) => { const list = itemsOf(w, id), own = list.reduce((a, x) => a + (x.own ? 1 : 0), 0), a = t.art(w); return `<button type="button" class="tile" data-act="tile" data-id="${id}">${artOf(a, 104, 64, true)}<b>${t.name}</b><small>${id === 'build' || id === 'you' ? t.count(w) : `${own} of ${list.length}`}</small></button>`; }).join('')}</div><div class="row">${btn('helps', 'What helps my farm')}</div>` };
    },
    /** Everything that helps, added up in four lines. */
    helps() { return { title: 'What helps my farm', icon: 'heart', cls: 'helps', html: `${helpLines(W()).map((l) => `<div class="line">${ico(l.icon, 32)}<p><b>${l.name}${l.more ? ` <em>${l.more}</em>` : ''}</b><br>${l.now}<br><small>${l.by}</small></p></div>`).join('')}<div class="row">${btn('back', 'Good')}</div>` }; },
    /** Everything of one kind: pictures with a name and a price, the cheapest first. */
    tile({ id }) {
      const w = W(), t = TILES[id], list = itemsOf(w, id);
      return { title: t.name, icon: t.icon, topic: { build: 'upgrades', gear: 'machines' }[id] || 'catalog', cls: 'shop', html: `${id === 'build' || id === 'you' ? '' : fundLine(w)}<div class="goodsgrid">${list.map((x) => `<button type="button" class="good ${x.own ? 'own' : ''} ${x.wait ? 'wait' : ''}" data-act="item" data-kind="${x.kind}" data-id="${esc(x.id)}">${artOf(x, 104, 78)}<b>${x.name}</b><small>${x.wait ? x.wait : x.own ? (x.note || 'Yours') : usd(x.cost)}</small>${isWish(w, x) ? `<em>${ico('heart', 20)}</em>` : ''}</button>`).join('')}</div>` };
    },
    /** One thing: it moves, it says what it does, and there is one button. */
    item({ kind, id }) {
      const w = W(), x = findItem(w, kind, id);
      if (!x) return VIEWS.shop();
      const poor = x.cost && x.cost > (x.fund ? w.wallet : w.money), have = x.fund ? w.wallet : w.money, split = x.fund && !poor && x.cost ? w.split(x.cost) : null;
      const pay = x.wait ? `<p class="soft">${x.wait}</p>` : x.done ? '' : btn('buyItem', poor ? `${usd(x.cost)}` : `${x.verb || 'Buy'} ${usd(x.cost)}`, { kind, id, disabled: poor || undefined }, 'go wideb');
      return { title: x.name, icon: x.icon || 'truck', cls: 'item', html: `<div class="itempic">${artOf(x, 250, 170, true)}</div>${kind === 'gear' && x.own ? haulRow(w, id) : ''}<p class="big">${x.info}</p>${helps(w, kind, id).map((t) => `<p class="gain">${t}</p>`).join('')}${x.step ? `<p class="soft">${x.step}</p>` : ''}
        ${pay}${poor && !x.wait ? `<div class="meter"><i style="width:${clamp(have / x.cost * 100, 2, 100)}%"></i></div><p class="soft">${usd(x.cost - have)} more to save.</p>` : ''}${split && split.fund ? `<p class="soft">${usd(split.fund)} from the travel fund${split.farm ? `, ${usd(split.farm)} from the farm` : ''}</p>` : ''}
        <div class="row">${x.done && kind === 'toy' ? btn('place', isStyle(id) ? 'Choose' : w.toys[id] ? 'Move it' : 'Put it up', { id }, 'go') : ''}${x.done || x.wait ? '' : heart(w, x)}</div>` };
    },
    /** A color for the truck, or a hat for the team. */
    style({ id }) {
      const at = W().toys[id] || '';
      return { title: TOYS[id].name, icon: 'heart', html: `<div class="styles">${placesFor(id).map((p) => `<button type="button" class="opt ${p === at ? 'mine' : ''}" data-act="styled" data-id="${id}" data-at="${p}" aria-pressed="${p === at}"><i data-toy="${id}" data-at="${p}"></i><small>${styleName(id, p)}</small></button>`).join('')}</div><div class="row">${at ? btn('styled', 'As it was before', { id, at: '' }, 'small') : ''}${btn('close', 'Done', {}, 'go')}</div>` };
    },
    /** What to save for. One tap picks it, and the bar at the top shows it. */
    goals() {
      const w = W(), list = w.goals, now = w.wishNow || (w.nextThing && { kind: 'pad', id: w.nextThing.id });
      const one = (x) => { const have = Math.min(x.cost, (x.paid || 0) + (x.own ? w.wallet : w.money)), on = now?.kind === x.kind && now.id === x.id; return `<button type="button" class="goalrow ${on ? 'on' : ''}" data-act="aim" data-kind="${x.kind}" data-id="${esc(x.id)}" aria-pressed="${on}">${artOf(x, 54, 44)}<span><b>${x.name}</b><i class="bar"><i style="width:${clamp(have / x.cost * 100, 0, 100)}%"></i></i></span><small>${have >= x.cost ? 'Ready!' : `${usd(have)} of ${usd(x.cost)}`}</small></button>`; };
      return { title: 'What do you save for?', icon: 'heart', topic: 'shop', html: `<div class="goalrows">${list.map(one).join('')}</div>${w.wishNow ? `<div class="row">${btn('aim', 'Always the next building', {}, 'small')}</div>` : ''}` };
    },
    /** The player's own next wish. */
    wish() { const h = W().wishNow; return h ? (h.kind === 'pad' ? VIEWS.pad({ key: h.id }) : h.kind === 'up' ? VIEWS.building({ key: h.id }) : VIEWS.item(h)) : VIEWS.shop(); },
    /** Rose's first present: something to put up. */
    present() {
      const opt = (id) => `<button type="button" class="good" data-act="gift" data-id="${id}">${artOf({ kind: 'toy', id }, 120, 90, true)}<b>${{ bench: 'A bench', sunflower: 'A flower bed' }[id]}</b><small>A present</small></button>`;
      const who = W().tale.who, name = PEOPLE[who].name; return { title: `A present from ${name}`, pic: `<i data-who="${who}" data-sz="48"></i>`, html: `<p class="big">"${W().tale.says?.present || 'For your first evening, dear. Which one do you like?'}"</p><div class="goodsgrid">${opt('bench')}${opt('sunflower')}</div><div class="row">${btn('close', 'Later', {}, 'small')}</div>` };
    },

    /* --------------------------------------------------- Rose's old photo */

    rose({ first }) {
      const w = W(), one = (id) => { const [x, y] = TAPS[id], v = ROSE_VIEW, k = colorOf(w, id), name = id === 'fair' ? 'The fair' : w.thing(id).name; return `<button type="button" class="spotb ${k >= 1 ? 'ok' : ''}" data-act="thing" data-id="${id}" style="left:${(x - v.x) / v.w * 100}%;top:${(y - v.y) / v.h * 100}%" aria-label="${esc(name)}${k >= 1 ? ', repaired' : ''}"></button>`; };
      const main = w.things.filter((t) => t.main), open = !w.guided;
      return { title: 'Rose\'s old photo', icon: 'camera', topic: 'rose', wide: true, cls: 'rosecard', html: `<div class="roseframe"><i data-rose="1"></i>${open ? w.things.map((t) => one(t.id)).join('') + one('fair') : ''}</div>
        ${first ? '<p class="big">This is how it was. Bring it back, in your own way.</p>' : !open ? '<p class="big">So much is still brown. One thing after the other, dear.</p>' : w.fairReady || w.fairs ? `<p class="big">${w.fairPlanned ? 'The fair opens with the next market!' : w.fairs ? 'The fair can come back whenever you like.' : 'Everything is ready for the fair. When you are ready, too.'}</p>` : `<div class="miss"><h3>Rose's three shops <small>any two bring the fair back</small></h3>${main.map((t) => `<button type="button" class="missing ${w.whole(t.id) ? 'ok' : ''}" data-act="thing" data-id="${t.id}">${ico(t.id, 28)}<b>${t.name}</b><span class="pips"><i class="${w.whole(t.id) ? 'on' : ''}"></i></span></button>`).join('')}${w.mainDone >= 2 ? `<button type="button" class="missing" data-act="thing" data-id="meadow">${ico('flag', 28)}<b>The fair entrance</b><span class="pips"><i></i></span></button>` : ''}</div>`}
        <div class="row">${w.canFair ? btn('fair', w.fairs ? 'Hold the fair again' : 'Bring the fair home', {}, 'go') : btn('close', first ? 'Thank you, Rose' : 'Close', {}, first ? 'go' : '')}</div>` };
    },
    /** Hotel Rosa. Every building at the pier lights one window. */
    hotel({ first }) {
      const w = W(), f = F(), open = !w.guided, all = WINDOWS.filter((id) => w.lit(id) >= 1).length, next = w.nextThing;
      const one = (win, i) => { const id = win === 'festival' ? 'square' : win, p = windowSpot(i), t = w.thing(id), ok = w.lit(win) >= 1; return `<button type="button" class="spotb pane ${ok ? 'ok' : ''}" data-act="${t ? 'thing' : 'later'}" data-id="${id}" style="left:${p.x}%;top:${p.y}%" aria-label="${esc(t ? t.name : 'A room for later')}${ok ? ', lit' : ', dark'}"></button>`; };
      return { title: 'Hotel Rosa', icon: 'house', topic: 'hotel', wide: true, cls: 'rosecard hotelcard', html: `<div class="roseframe hotelframe"><i data-hotel="1"></i>${open ? WINDOWS.map(one).join('') : ''}</div>
        <p class="big">${first ? 'It was full of guests, every summer. Bring back the light.' : w.fairPlanned ? 'The festival begins with the next market!' : w.fairReady && !w.fairs ? 'One window is left. It waits for the festival.' : all === WINDOWS.length ? 'Every window shines. The festival can come back whenever you like.' : all ? `${all} of ${WINDOWS.length} windows shine. Tap a dark one!` : 'All the windows are dark. Tap one!'}</p>
        ${open && next ? `<div class="miss"><h3>Next</h3>${f.pads.filter((p) => w.thing(p.id)).sort((a, b) => a.remaining - b.remaining).slice(0, 3).map((p) => `<button type="button" class="missing" data-act="thing" data-id="${p.id}">${ico(p.def.icon, 28)}<b>${p.def.label}</b><span>${usd(p.remaining)}</span></button>`).join('')}</div>` : ''}
        <div class="row">${w.canFair ? btn('fair', w.fairs ? 'Hold the festival again' : 'Hold the festival', {}, 'go') : ''}${btn('close', first ? 'Thank you, Rosa' : 'Close', {}, first ? 'go' : '')}</div>` };
    },
    /** Something in the photo or behind a window: what it was, who misses it, what it costs and what it brings. */
    thing({ id }) {
      const w = W();
      if (id === 'fair') return { title: 'The county fair', icon: 'flag', html: `<p class="big">It stood across the road every summer. Then it stopped coming.</p><ul class="facts2"><li>${ico('smile', 26)}<span><small>Who misses it</small><b>All of Iowa</b></span></li></ul><p>${w.fairs ? 'It is back! You can hold it again whenever you like.' : w.fairReady ? 'The entrance stands. You choose the day.' : w.mainDone >= 2 ? 'Now it only needs its old entrance, across the road.' : 'It wants to come home when two of Rose\'s three shops are open.'}</p><div class="row">${w.canFair ? btn('fair', 'Hold the fair', {}, 'go') : btn('back', 'Good')}</div>` };
      if (id === 'house') { const n = w.chest.own.house; return n && !HOMES[n] ? { title: 'Rose\'s farmhouse', icon: 'house', html: '<p class="big">The nicest house far and wide.</p>' } : VIEWS.item({ kind: 'house', id: 'house' }); }
      const f = F(), t = w.thing(id), d = f.def.pads.find((x) => x.id === id), p = f.pads.find((x) => x.id === id), done = w.whole(id), hotel = w.tale.picture === 'hotel', m = f.def.machines[id]?.needs.length ? f.def.machines[id] : null, sells = m ? m.makes : f.def.crops[id] ? id : null, cost = p ? p.remaining : d.cost, poor = w.money < cost;
      const miss = d.needs.filter((x) => !f.unlocked.has(x)).map((x) => f.def.pads.find((q) => q.id === x)), need = done || p ? '' : d.shops && w.mainDone < d.shops ? hotel ? 'First all three kitchens of the restaurant have to cook.' : 'First open two of Rose\'s three shops.' : miss.length ? `First: ${miss.map((q) => q.label.toLowerCase().replace('rose\'s ', '')).join(', ')}.` : (id === 'manager' && f.store && !f.ready ? 'You can hire her when the board at the storehouse is full.' : 'It is next, as soon as one of the green squares is built.');
      return { title: t.name, icon: d.icon, cls: 'thing', topic: hotel ? 'hotel' : 'rose', html: `<div class="thingtop">${artOf({ kind: 'pad', id }, 150, 118)}<div>${m?.needs.length > 1 ? `<p class="recipe">${m.needs.map((q) => ico(q, 30)).join('<b>+</b>')}<b>=</b>${ico(m.makes, 34)}</p>` : ''}<p class="big">${sells ? `${m ? `Turns ${m.needs.map((q) => GOODS[q]).join(' and ')} into ${GOODS[sells]}.` : `Grows ${GOODS[sells]}.`} Each sells for <b>${usd(f.price(sells))}</b>.` : `${t.brings}.`}</p></div></div>${d.id === 'manager' && !done && f.store ? f.ready ? `<p class="soft">She finds a job for everybody without one, sends people to the order cars and brings goods to the storehouse. ${usd(MANAGER.wage)} a day. She never spends your money.</p>` : feedList(f.trial) : ''}
        <p class="rosesay"><i data-who="${w.tale.who}" data-sz="38"></i><span>"${done ? t.say[1] : t.say[0]}"</span></p>
        ${hotel && t.was ? `<ul class="facts2"><li>${ico('house', 26)}<span><small>${done ? 'The window shines for' : 'Behind the dark window'}</small><b>${done ? t.miss : t.was}</b></span></li></ul>` : ''}${done ? (hotel ? '' : '<p class="gain">It is back, and everybody loves it.</p>') : need ? `<p class="soft">${need}</p>` : poor ? `<div class="meter"><i style="width:${clamp((w.money + p.paid) / d.cost * 100, 2, 100)}%"></i></div><p class="soft">${usd(cost - w.money)} more to earn.${p.paid ? ` ${usd(p.paid)} is already in.` : ' You can pay a part of it now.'}</p>` : ''}
        ${id === 'square' && done ? (w.fairPlanned ? '<p class="gain">The festival begins with the next market!</p>' : w.canFair ? btn('fair', w.fairs ? 'Hold the festival again' : 'Hold the festival', {}, 'go wideb') : '<p class="gain">The festival is on right now!</p>') : ''}
        ${p && f.padLock(p) ? `<p class="gain">${f.padLock(p)}</p>` : p ? btn('buyPad', poor && w.money > 0 ? `Put in ${usd(w.money)} now` : `Build it ${usd(cost)}`, { key: id, disabled: w.money < 1 || undefined }, 'go wideb') : done && f.building(id) ? btn('building', 'Make it bigger', { key: id }, 'go wideb') : ''}
        <div class="row">${id === w.tale.first && !hotel ? '' : btn('visit', 'Show me', { id }, 'small')}${p ? heart(w, { kind: 'pad', id }) : ''}${poor && p && w.has('loan') && w.loanOffer && w.money + w.loanOffer.get >= cost ? btn('bank', 'Ask Ms. Penny', {}, 'small') : ''}</div>` };
    },
    /** After the first fair: the ribbon, and the two photos side by side. */
    ribbon() {
      const p = app.photos.filter((x) => x.big).at(-1);
      if (W().tale.site === 'square') return { title: 'Captain Irrfan', icon: 'trophy', wide: true, cls: 'ribbon', html: `<div class="twophotos">${p ? `<figure><img src="${p.img}" alt=""><figcaption>You and your team, tonight</figcaption></figure>` : ''}<figure><i data-hotel="1"></i><figcaption>Hotel Rosa, every light on</figcaption></figure></div><p class="big">Not long ago you scooped fish out of a pond. Now your name shines over the sea.</p><p>Everything goes on, and you can hold a new festival whenever you like. Sit down at the end of the pier for a while. Rosa keeps a place for you.</p><p class="soft">Level 3 is Texas. It comes in the next part of the game.</p><div class="row">${btn('close', 'One more evening', {}, 'go')}</div>` };
      return { title: 'The blue ribbon', icon: 'trophy', wide: true, cls: 'ribbon', html: `<div class="twophotos"><figure><i data-rose="1"></i><figcaption>Rose's photo</figcaption></figure>${p ? `<figure><img src="${p.img}" alt=""><figcaption>You, today</figcaption></figure>` : ''}<span class="rosette">${ico('ribbon', 84)}</span></div><p class="big">The fair is back in Iowa, and you brought it home.</p><p>Look at the lights for a while. Stay as long as you want, and hold as many fairs as you like.${W().aims.length ? ' When this farm runs by itself, level 2 opens: the pier in Florida.' : ''}</p><div class="row">${btn('close', 'One more evening', {}, 'go')}</div>` };
    },

    /* ------------------------------------------------ markets and evenings */

    /** The full report of the last market. */
    receipt() {
      const w = W(), r = w.report;
      if (!r) return { title: 'No market yet', icon: 'receipt', html: '' };
      const m = r.more || {}, line = (name, v, cls = '') => `<div class="rline ${cls}"><span>${name}</span><b>${v}</b></div>`, rest = [];
      if (r.cars?.full || r.cars?.part) rest.push(`Order cars: ${r.cars.full} full${r.cars.part ? `, ${r.cars.part} half full` : ''}. They paid ${usd(r.cars.pay)}.`);
      if (r.fair) rest.push(`A present from the county: ${usd(r.fair.prize)} for the travel fund.`);
      if (r.pay?.kind === 'paid') rest.push(`Ms. Penny got ${usd(r.pay.amount)}.`);
      if (r.pay?.kind === 'late') rest.push(`Ms. Penny waits one more market for ${usd(r.pay.amount)}.`);
      for (const n of r.notes) if (n.kind === 'star') rest.push(`${esc(n.name)} got better at ${SKILLS[n.skill].name.toLowerCase()}.`);
      for (const p of r.posts || []) rest.push(`A postcard from your farm in Iowa: ${usd(p.n)} for the travel fund.`);
      if (r.trial) rest.push(r.trial.ok ? 'The board at the storehouse is full. You can hire a manager!' : `The storehouse: ${r.trial.goods.filter(([, n]) => n >= STORE.each).length} of 6 goods are done.`);
      if (r.half) rest.push(`Rosa's neighbors bought ${r.half} ${r.half === 1 ? 'piece' : 'pieces'} from the sea for half the price: ${usd(r.halfPay || 0)}.`);
      return { title: r.early ? 'Closed early' : `Market ${r.day}`, icon: 'receipt', cls: 'receipt', html: `<div class="paper">${line('Shoppers', r.served)}${line('Earned', usd(r.earned), 'plus')}${r.tablePay ? line(`of it from ${r.tables} ${r.tables === 1 ? 'table' : 'tables'}`, usd(r.tablePay), 'sub') : ''}${r.tips ? line('of it tips', usd(r.tips), 'sub') : ''}${r.tickets ? line('of it tickets', usd(r.tickets), 'sub') : ''}${r.wages ? line('Wages', `-${usd(r.wages)}`) : ''}${r.spent ? line('Spent on the farm', `-${usd(r.spent)}`) : ''}${line('Money now', usd(w.money), 'total')}</div>
        ${m.best ? `<div class="line">${ico(m.best.type, 30)}<p><b>Best seller:</b> ${m.best.n} ${GOODS[m.best.type]}</p></div>` : ''}<div class="line">${ico(!m.slow ? 'smile' : m.slow.kind === 'queue' ? 'clock' : m.slow.icon, 30)}<p><b>What was missing:</b> ${!m.slow ? EVENING.fine : m.slow.kind ? EVENING[m.slow.kind](m.slow.n) : `${EVENING.empty(GOODS[m.slow.icon], m.slow.n)} ${m.slow.why}`}</p></div>${m.star ? `<div class="line">${ico('star', 30)}<p>${esc(EVENING.star(m.star.name, Math.round(m.star.part * 100)))}</p></div>` : ''}${r.stars?.length ? `<button type="button" class="line starline" data-act="book">${ico('star', 30)}<p><b>${r.stars.length === 1 ? 'A star' : `${r.stars.length} stars`} for the book:</b> ${[...new Set(r.stars)].map((id) => bookName(w, id)).join(', ')}</p></button>` : ''}${w.aims.length && w.day > 2 ? `<button type="button" class="line starline" data-act="level">${ico('flag', 30)}<p><b>Level 1: ${w.aims.filter((x) => x.ok).length} of 4.</b> ${w.aims.every((x) => x.ok) ? 'Keep the next market open until sunset!' : `Still missing: ${w.aims.find((x) => !x.ok).text.replace(/^./, (c) => c.toLowerCase())}.`}</p></button>` : ''}${rest.map((t) => `<p class="soft">${t}</p>`).join('')}` };
    },
    closeAsk() { return { title: 'Close the market now?', icon: 'moon', html: `<p class="big">You keep all your money and all your goods.</p><div class="row">${btn('close', 'Stay open')}${btn('closeEarly', 'Close', {}, 'go')}</div>` }; },
    /** The challenge book fills up by itself. The entry that just got a star comes first. */
    book({ id }) {
      const w = W(), list = w.bookNow.slice().sort((a, b) => (b.id === id) - (a.id === id)), more = w.book.length - list.length, all = Object.values(w.stars).reduce((a, n) => a + n, 0);
      const one = (c) => { const n = w.stars[c.id] || 0, best = w.best[c.id], done = n >= 3, unit = { earn: usd, tickets: usd, tips: usd, tablePay: usd, tableFast: (v) => `${v} seconds`, fast: (v) => `${v} seconds` }[c.k] || String; return `<div class="entry ${c.id === id ? 'on' : ''}"><span class="threestars" aria-label="${n} of 3 stars">${[0, 1, 2].map((i) => ico(i < n ? 'star' : 'starOff', 21)).join('')}</span><span><b>${bookName(w, c.id)}</b><small>${done ? 'All three stars!' : BOOK[c.id][1](c.n[n])}</small>${best === undefined ? '' : `<small>My best: <b>${unit(best)}</b></small>`}</span><em>${done ? '' : usd(c.prize * (n + 1))}</em></div>`; };
      return { title: `The challenge book: ${all} of ${w.book.length * 3}`, icon: 'book', topic: 'book', html: `<p>It fills up by itself. Prizes go into the travel fund.</p><div class="entries">${list.map(one).join('')}</div>${more ? `<p class="soft">${more} more wait for other goods.</p>` : ''}` };
    },
    /** What is still missing until the farm runs by itself and the next level opens. */
    level() {
      const w = W(), a = w.aims, day = w.phase === 'day' ? 'This market so far' : 'The last market';
      if (!a.length) return { title: 'Level 1 is done', icon: 'star', html: `<p class="big">This farm runs by itself. Florida is open on the map.</p><div class="row">${btn('close', 'Stay here')}${btn('toFlorida', 'To the map', {}, 'go')}</div>` };
      return { title: 'Level 1: Iowa', icon: 'star', topic: 'levels', html: `<p class="big">When this farm runs by itself for one whole market, level 2 opens: the pier in Florida.</p><div class="aims">${a.map((x) => `<div class="aim ${x.ok ? 'ok' : ''}">${ico(x.icon, 30)}<span>${x.text}</span><b>${x.ok ? '✓' : x.now || '–'}</b></div>`).join('')}</div><p class="soft">${day}. All four have to be right at sunset, in the same market. A market that you close early does not count.</p>` };
    },
    /** Level 1 is done. */
    levelup() {
      return { title: 'Level 1 is done!', icon: 'trophy', cls: 'levelup', html: `<i data-first="florida"></i><p class="big"><b>Level 2 is open:</b> Irrfan's pier in Florida.</p><p>Iowa waits for you just as you leave it, and sends a little money for the travel fund after every market in Florida.</p><div class="row">${btn('close', 'Stay a little longer')}${btn('toFlorida', 'To Florida', {}, 'go')}</div>` };
    },
    /** New here, or an old friend? */
    known({ id }) { const s = STATES.find((x) => x.id === id), who = STORY[id].who; return { title: `Level ${STATES.indexOf(s) + 1}: ${s.name}`, pic: `<i data-who="${who}" data-sz="48"></i>`, html: `<p class="big">${PEOPLE[who].name} shows you everything, one thing at a time.</p><div class="menu">${btn('begin', 'Start', { id }, 'go')}${btn('beginExpert', 'I know this game', { id })}</div><p class="soft">"I know this game" skips the hints and shows every button early.</p>` }; },

    /* ---------------------------------------------------------- everything else */

    help({ id }) {
      const list = HELP.filter((h) => (!h.state || h.state === (W()?.state.id || app.journey.at)) && (!h.feature || !W() || W().has(h.feature))), h = list.find((x) => x.id === id);
      if (!h) return { title: 'How to play', icon: 'trophy', badge: `Version ${VERSION}`, html: `<div class="grid2 topics">${list.map((x) => btn('help', `${ico(x.icon, 28)}<b>${x.name}</b>`, { id: x.id }, 'pickme')).join('')}</div>` };
      return { title: h.name, html: `<div class="helppic">${ico(h.icon, 92)}</div><p class="big">${h.text}</p><div class="row">${btn('helpAll', 'All topics')}</div>` };
    },
    menu() {
      const w = W();
      return { title: 'Menu', icon: 'deed', badge: `Version ${VERSION}`, html: `<div class="menu">${w && w.has('loan') ? btn('bank', w.bill ? `Ms. Penny: ${usd(w.bill.amount)} to pay back` : 'Ms. Penny from the bank') : ''}${w && !w.guided ? btn('book', 'The challenge book') : ''}${w?.aims.length && !w.guided ? btn('level', `Level 1: ${w.aims.filter((x) => x.ok).length} of 4 done`) : ''}${w ? btn('toMap', 'To the map') : ''}${btn('mute', audio.muted ? 'Turn sound and music on' : 'Turn sound and music off')}${w?.farm.def.terrace ? btn('closer', app.wide() ? 'Closer view in the market' : 'Wider view in the market') : ''}${btn('album', 'Photos and postcards')}${btn('help', 'How to play')}${btn('feedback', 'Send feedback')}${btn('resetAsk', 'Erase the whole journey', {}, 'danger')}</div><p class="soft">Your game saves itself.</p>` };
    },
    resetAsk() { return { title: 'Erase everything?', icon: 'sad', html: `<p>This erases your farm and your photos in version ${VERSION}. It cannot be undone. Version 4.6 and the older ones are not touched.</p><div class="row">${btn('back', 'Keep playing')}${btn('reset', 'Erase', {}, 'danger')}</div>` }; },
    feedback() {
      return { title: 'Your feedback', icon: 'heart', html: `<label for="fbText">Where did you get stuck? What was fun, boring or broken?</label><textarea id="fbText" rows="5" maxlength="4000"></textarea><p class="details"><b>Added to your message:</b> <span id="fbInfo">${esc(app.feedbackInfo())}</span></p><p id="fbDone" role="status" aria-live="polite" hidden></p><div class="row">${navigator.share && matchMedia('(pointer: coarse)').matches ? btn('fbShare', 'Share') : ''}${btn('fbCopy', 'Copy feedback', {}, 'go')}</div>` };
    },
  };
  const sellRow = (f, key) => (f.worth(key) ? `<div class="row wrap quiet">${btn('sellAsk', `Sell for ${usd(f.worth(key))}`, { key }, 'small')}</div>` : '');
  const fundLine = (w) => `<div class="line fund">${ico('coin', 30)}<p><b>Travel fund: ${usd(w.chest.fund)}</b><br><small>It rides along to every state.</small></p></div>`;
  function postersRow(w) {
    if (!w.has('posters')) return '';
    const on = w.posters > w.day, cost = w.posterCost;
    return `<div class="line">${ico('news')}<p><b>Posters.</b> ${Math.round((POSTERS.crowd - 1) * HAPPY.come * 100)}% more shoppers at the next market, and ${Math.round((POSTERS.crowd - 1) * HAPPY.basket * 100)}% fuller baskets.</p>${on ? '<b class="plus">Planned</b>' : btn('posters', usd(cost), { disabled: w.money < cost || undefined }, 'small go')}</div>`;
  }

  /* ------------------------------------------------------------------ actions */

  const good = () => { audio.upgrade(); app.save(); };
  const ACTIONS = {
    close: () => close(), back: () => back(),
    staff: () => swap('staff'), hire: () => (stack.at(-1).name === 'staff' || stack.at(-1).name === 'hire' ? swap('hire') : push('hire')),
    worker: (d) => push('worker', { id: d.id }),
    hireOne: (d) => { const x = W().hire(+d.id, d.rest); if (!x) return; audio.fanfare(); app.save(); if (d.rest) render(); else app.assign(x); },
    hireRest: () => (['staff', 'hire'].includes(stack.at(-1).name) ? swap('hire', { rest: 1 }) : push('hire', { rest: 1 })),
    assign: (d) => app.assign(person(d.id)),
    pay: (d) => { W().setPay(person(d.id), +d.n); good(); render(); }, payNo: (d) => { W().refuse(person(d.id)); done(); },
    crewJob: (d) => { const x = person(d.id); F().assign(x, x.job?.k === 'cook' ? 'waiter:' : 'cook:'); x.happyT = 1.6; done(); },
    carJob: (d) => { const x = person(d.id); x.cars = !x.cars; if (!x.load) { x.release(); x.task = null; x.think = 0; } W().mark('carJob'); done(); },
    dayOff: (d) => { const x = person(d.id); x.dayOff = !x.dayOff; if (x.dayOff) x.drop(F()); done(); },
    letGo: (d) => push('letGo', { id: d.id }), letGoYes: (d) => { W().letGo(person(d.id)); app.save(); swap('staff'); },
    addWorker: (d) => push('addWorker', { key: d.key }),
    pickWorker: (d) => { F().assign(person(d.id), d.key); good(); back(); },
    building: (d) => push('building', { key: d.key }),
    upgrade: (d) => { app.build('up', d.key, d.id); audio.click(); close(true); },
    buyPad: (d) => { app.build('pad', d.key); audio.click(); close(true); },
    buildOn: (d) => { if (F().buildOn(d.lot, d.id)) { app.save(); close(true); } },
    sellAsk: (d) => push('sellAsk', { key: d.key }), sellYes: (d) => { if (F().sell(d.key)) { audio.cash(3); app.save(); close(true); } },
    fixIt: (d) => push('fix', { type: d.type }),
    answer: (d) => {
      const f = F(), w = W();
      if (d.do === 'addWorker') { push('addWorker', { key: d.key }); return; }
      if (d.do === 'hire') { push('hire'); return; }
      if (d.do === 'crates' && !f.buyCrates(d.type)) return;
      if (d.do === 'price') { f.level[d.type] = Math.min(PRICES.length - 1, f.priceLevel(d.type) + 1); f.miss[d.type] = 0; w.mark('priced'); }
      if (d.do === 'trip') { w.chooseTrip(d.id); f.miss.fish = 0; app.toast(`Next trip: ${TRIPS[d.id].name.toLowerCase()}`); }
      if (d.do === 'upgrade') { app.build('up', d.key, d.id); audio.click(); close(true); return; }
      good(); close(true);
    },
    price: (d) => { F().level[d.type] = +d.i; W().mark('priced'); done(); },
    ahead: (d) => { if (F().buyCrates(d.type, true)) { good(); render(); } },
    posters: () => { if (W().hangPosters()) { good(); render(); } },
    sign: (d) => { if (W().sign(+d.i)) { good(); close(true); } }, first: (d) => { W().contract.first = !!d.v; done(); }, packShelf: () => { W().packShelf(); good(); if (W().contract) render(); else close(true); },
    payNow: () => { if (W().payNow()) { good(); close(true); } },
    finds: () => push('finds'),
    tile: (d) => push('tile', { id: d.id }), helps: () => push('helps'), item: (d) => (d.kind === 'hire' ? push('hire') : d.kind === 'up' ? push('building', { key: d.id }) : d.kind === 'pad' ? push('pad', { key: d.id }) : push('item', { kind: d.kind, id: d.id })),
    aim: (d) => { const w = W(); w.wish = d.kind ? { kind: d.kind, id: d.id } : null; audio.pop(6); app.save(); close(true); },
    heart: (d) => { W().setWish(d.kind, d.id); audio.pop(6); app.save(); render(); },
    haul: ({ id, type }) => { if (F().helpers.assign(id, type)) { audio.pop(6); app.save(); render(); } },
    buyItem: ({ kind, id }) => {
      const w = W();
      if (kind === 'toy') { if (!w.buyToy(id)) return; audio.fanfare(); app.save(); if (isStyle(id)) { render(); push('style', { id }); } else if (TOYS[id].where === 'lights') { close(true); app.showOff({ x: 1310, y: 800 }); } else { close(true); app.place(id, true); } }
      else if (kind === 'gear') { if (w.buyGear(id)) { app.save(); close(true); } }
      else if (kind === 'house') { if (w.buyHouse()) { app.save(); close(true); app.look('house'); } }
      else if (kind === 'town') { if (w.buyTown(id)) { app.save(); close(true); app.look(id); } }
      else if (kind === 'me' && w.buyPersonal(id)) { good(); render(); }
    },
    gift: (d) => { const w = W(); if (!w.owns(d.id)) { w.chest.toys[d.id] = ''; w.farm.toys.pop(d.id); } audio.fanfare(); app.save(); close(true); app.place(d.id, true); },
    thing: (d) => push('thing', { id: d.id }), visit: (d) => { close(true); app.visit(d.id); },
    fair: () => { if (W().planFair()) { audio.fanfare(); app.save(); close(true); } },
    book: () => push('book'), closeEarly: () => { close(true); app.close(); },
    bank: () => push('bank'), borrow: () => { if (W().borrow()) { app.save(); close(true); } },
    begin: (d) => { close(true); app.start(false, d.id); }, beginExpert: (d) => { close(true); app.start(true, d.id); }, level: () => push('level'), toFlorida: () => { close(true); app.toMap('florida'); }, later: () => push('later'),
    place: (d) => { if (isStyle(d.id)) push('style', { id: d.id }); else { close(true); app.place(d.id); } },
    styled: (d) => { if (W().moveToy(d.id, d.at)) { if (d.id === 'horn' && d.at) audio.honk(d.at); else good(); app.save(); render(); } },
    deco: () => { close(true); app.place(null); },
    photo: (d) => push('photo', { id: d.id }), photoGone: (d) => { app.dropPhoto(d.id); back(); }, photoSave: (d) => app.savePhoto(d.id),
    help: (d) => push('help', { id: d.id }), helpAll: () => swap('help', {}), album: () => push('album'),
    mute: () => { app.toggleMute(); render(); }, closer: () => { app.toggleWide(); close(); }, feedback: () => push('feedback'),
    toMap: () => { close(true); app.toMap(); }, resetAsk: () => push('resetAsk'), reset: () => { close(true); app.reset(); },
    fbCopy: () => app.copyFeedback(), fbShare: () => app.shareFeedback(),
  };

  /* --------------------------------------------------------------- the machine */

  /** Pictures that move while their card is open. */
  const live = [], still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let liveT = 0;
  const frame = () => { if (sheet.hidden || !live.length) { liveT = 0; return; } const t = performance.now() / 1000; for (const l of live) l.draw(t); liveT = requestAnimationFrame(frame); };
  /** One picture of something that can be bought. `draw(t)` paints it again. */
  function art({ art: kind, id, lv, at, w, h }) {
    w = +w; h = +h;
    const el = document.createElement('canvas'), k = Math.min(3, devicePixelRatio || 1), g = el.getContext('2d'), f = F();
    el.width = w * k; el.height = h * k; el.className = 'look'; el.style.width = `${w}px`; el.style.height = `${h}px`;
    const bounce = (t) => Math.abs(Math.sin(t * 2.4)) * 4, ic = (name, size) => (t) => { g.translate(w / 2, h / 2 + 2 - bounce(t) + 2); const s = Math.min(size, h * 0.8) / 30; g.scale(s, s); ICONS[name](g); };
    const paint = {
      toy: (t) => paintToy(g, id, at, w, h, id === 'cat' ? 0 : t), gear: (t) => { g.translate(0, kindMoves(id) ? -bounce(t * 1.6) * 0.5 : 0); paintGear(g, id, +lv || 1, w, h); },
      town: (t) => paintProject(g, id, w, h, t), house: () => { const n = +lv || 1, s = Math.min(w / [170, 215, 260, 330][n - 1], h / [150, 180, 235, 290][n - 1]); g.translate(w / 2, h - 6); g.scale(s, s); paintHouse(g, n); },
      up: () => (id === 'till' ? ic('cash', 60)(0) : LOOKS.preview(g, f.building(id), f.kindOf(id), f.ups[id] || [], w, h)), me: ic(PERSONAL[id]?.icon || 'boots', 74), hire: ic('farmer', 74), pad: () => { const kd = f.def.machines[id]; if (kd && ['kitchen', 'store', 'ice', 'drinks', 'platter'].includes(kd.kind)) { LOOKS.preview(g, { ...kd, id }, kd.kind, [], w, h); return; } const m = model(id); if (m) LOOKS.preview(g, m, m.crops ? 'field' : m.animals || m.kind === 'drinks' || m.kind === 'platter' ? m.kind : 'house', [], w, h); else if (/^table/.test(id)) LOOKS.preview(g, { id }, 'table', [], w, h); else ic({ windmill: 'mill' }[id] || f.def.pads?.find((p) => p.id === id)?.icon || 'plot', 74)(0); },
    }[kind];
    const draw = (t) => { g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); g.save(); paint(t); g.restore(); };
    draw(0.4);
    return { el, draw };
  }
  /** What the donkey cart or the conveyor belts bring on this farm. */
  const haulRow = (w, id) => {
    const h = w.farm.helpers, list = ['belt', 'donkey', 'wagon'].includes(id) ? h.choices(id) : [];
    if (!list.length) return '';
    const one = h.single(id), cart = id !== 'belt', none = !list.some((t) => h.brings(id, t));
    return `<h3>${id === 'wagon' ? 'What should it bring to the restaurant?' : cart ? 'What should the cart bring?' : one ? 'Which kitchen gets the belt?' : 'Which kitchens get a belt?'}</h3><div class="styles haul">${list.map((t) => { const on = h.brings(id, t); return `<button type="button" class="opt pick ${on ? 'on' : ''}" data-act="haul" data-id="${id}" data-type="${t}" aria-pressed="${on}">${ico(t, 40)}<b>${GOODS[t][0].toUpperCase()}${GOODS[t].slice(1)}</b><small>${on ? '✓ Yes' : 'No'}</small></button>`; }).join('')}</div><p class="soft">${none ? cart ? 'The donkey rests. Workers carry everything.' : 'All belts are off. Workers carry everything.' : one ? 'Tap another kitchen to move the belt there.' : 'Tap to change it, as often as you like.'}</p>`;
  };
  const kindMoves = (id) => id === 'tractor' || id === 'donkey' || id === 'wagon';
  function hydrate(root) {
    for (const i of root.querySelectorAll('[data-ic]')) i.replaceWith(iconCanvas(i.dataset.ic, +i.dataset.sz));
    for (const i of root.querySelectorAll('[data-face]')) { const x = person(i.dataset.face); i.replaceWith(faceCanvas(rankLook(x), +i.dataset.sz, x.mood < 25)); }
    for (const i of root.querySelectorAll('[data-face2]')) i.replaceWith(faceCanvas(rankLook(faces[+i.dataset.face2]), +i.dataset.sz));
    faces = [];
    for (const i of root.querySelectorAll('[data-who]')) i.replaceWith(faceCanvas(PEOPLE[i.dataset.who].look, +i.dataset.sz));
    for (const i of root.querySelectorAll('[data-look]')) { const f = F(), key = i.dataset.look, next = i.dataset.next, now = f.ups[key] || []; i.replaceWith(lookCanvas(f, key, next ? [...now, next] : now, next ? 82 : 56, next ? 70 : 48)); }
    for (const i of root.querySelectorAll('[data-toy]')) i.replaceWith(toyCanvas(i.dataset.toy, i.dataset.at, 86, 78));
    live.length = 0;
    for (const i of root.querySelectorAll('[data-art]')) { const d = i.dataset, c = art(d); if (d.live && !still()) live.push(c); i.replaceWith(c.el); }
    for (const i of root.querySelectorAll('[data-rose]')) { const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1), w = innerWidth < 700 ? 420 : 640; c.width = w * k; c.height = Math.round(w * k * ROSE_VIEW.h / ROSE_VIEW.w); c.className = 'rosephoto'; paintRose(c, W()); app.repaint(); i.replaceWith(c); }
    for (const i of root.querySelectorAll('[data-hotel]')) { const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1), w = innerWidth < 700 ? 340 : 440; c.width = w * k; c.height = Math.round(w * k * HOTEL_VIEW.h / HOTEL_VIEW.w); c.className = 'rosephoto'; setPixelScale(c.width / HOTEL_VIEW.w); paintHotel(c, (id) => W().lit(id)); app.repaint(); i.replaceWith(c); }
    for (const i of root.querySelectorAll('[data-first]')) i.replaceWith(cardCanvas(STATES.find((x) => x.id === i.dataset.first), 'place', 320));
    for (const i of root.querySelectorAll('[data-card]')) { const s = STATES.find((x) => x.id === i.dataset.card); i.append(cardCanvas(s, (app.journey.farms[s.id]?.story?.fairs || (W()?.state === s && W().fairs)) > 0, 300)); }
  }
  const PLAIN = new Set(['known', 'levelup', 'ribbon', 'present', 'receipt', 'closeAsk', 'photo', 'album', 'help', 'feedback', 'menu', 'resetAsk']);
  function render(fresh) {
    const { name, args } = stack[stack.length - 1], v = VIEWS[name](args), y = card.querySelector('.body')?.scrollTop || 0, f = document.activeElement, was = card.contains(f) && { ...f.dataset };
    card.className = `card ${v.wide ? 'wide' : ''} ${v.cls || ''} ${fresh ? 'fresh' : ''}`;
    card.innerHTML = `<header>${stack.length > 1 ? '<button class="close back" type="button" data-act="back" aria-label="Back">&#8249;</button>' : ''}${v.pic || (v.icon ? ico(v.icon, 34) : '')}<h2 id="sheetTitle" tabindex="-1">${v.title}</h2>${v.badge ? `<span class="badge">${v.badge}</span>` : ''}${PLAIN.has(name) ? '' : `<span class="wallet">${usd(W().money)}</span>`}${v.topic && name !== 'help' ? `<button class="close q" type="button" data-act="help" data-id="${v.topic}" aria-label="Help">?</button>` : ''}${v.fixed ? '' : '<button class="close" type="button" data-act="close" aria-label="Close">&times;</button>'}</header><div class="body">${v.html}</div>`;
    hydrate(card); if (live.length && !liveT) liveT = requestAnimationFrame(frame);
    card.querySelector('.body').scrollTop = fresh ? 0 : y;
    const again = was && was.act && [...card.querySelectorAll('[data-act]')].find((b) => !b.disabled && Object.keys(was).every((k) => b.dataset[k] === was[k]));
    (again || $('sheetTitle')).focus({ preventScroll: true });
  }
  const MARKS = { board: 'openBoard', plan: 'openPlan', shop: 'openShop', thing: 'openThing', rose: 'openRose', hotel: 'openRose' };
  function show(name) { if (MARKS[name] && W()) W().mark(MARKS[name]); render(true); if (name === 'feedback') $('fbText').focus(); }
  function open(name, args = {}) {
    if (sheet.hidden) { lastFocus = document.activeElement; audio.click(); }
    stack = [{ name, args }];
    sheet.hidden = false;
    app.onOpen(name);
    show(name);
  }
  function push(name, args = {}) { if (sheet.hidden) { open(name, args); return; } stack.push({ name, args }); show(name); }
  function swap(name, args = {}) { stack[stack.length - 1] = { name, args }; show(name); }
  function back() { if (stack.length < 2) { close(); return; } stack.pop(); render(true); }
  function close(quiet) {
    if (sheet.hidden) return;
    sheet.hidden = true; stack = []; card.innerHTML = '';
    if (lastFocus && lastFocus !== document.body) lastFocus.blur?.();
    if (!quiet) audio.click();
    app.onClose();
  }
  const done = () => { audio.click(); app.save(); render(); };
  const fixed = () => !!stack.length && !!VIEWS[stack[stack.length - 1].name](stack[stack.length - 1].args).fixed;

  sheet.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && !b.disabled) { ACTIONS[b.dataset.act]({ ...b.dataset }); return; }
    if (e.target === sheet && !fixed()) close();
  });
  sheet.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...sheet.querySelectorAll('button:not(:disabled), textarea, input')], first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement.id === 'sheetTitle')) { last.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  });

  /* Small explanations on hover, or with a tap on a phone. */
  const tip = $('tip');
  let tipT = 0;
  function showTip(el) {
    const r = el.getBoundingClientRect();
    tip.textContent = el.dataset.tip; tip.hidden = false;
    const t = tip.getBoundingClientRect();
    tip.style.left = `${clamp(r.left + r.width / 2 - t.width / 2, 8, innerWidth - t.width - 8)}px`;
    tip.style.top = `${r.top - t.height - 8 > 4 ? r.top - t.height - 8 : r.bottom + 8}px`;
    clearTimeout(tipT); tipT = setTimeout(() => { tip.hidden = true; }, 3200);
  }
  addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest?.('[data-tip]'); if (el) showTip(el); else tip.hidden = true; });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; const el = e.target.closest?.('[data-tip]'); if (el) showTip(el); else tip.hidden = true; });

  return { open, push, close, render, fixed, hydrate, jobName, fitIcon, fitWord, get isOpen() { return !sheet.hidden; }, get top() { return stack[stack.length - 1]?.name; } };
}
