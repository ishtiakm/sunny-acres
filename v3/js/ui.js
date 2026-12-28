// All cards: people, buildings, plots, problems, prices, plans, orders, the bank, help and results.
// A card is a function that returns { title, icon, html }. Buttons carry data-act, and
// ACTIONS says what each one does. main.js passes in `app`, the few things cards may ask for.

import { audio } from './audio.js';
import { ICONS, LOOKS, clamp, drawPerson } from './entities.js';
import { GOODS, STATES, levelAt, single } from './levels.js';
import { COLLECTION, CRATES, CRAVE, FINDS, GEAR, GIFTS, HOMES, PERKS, PERSONAL, POSTERS, PRICES, RANKS, SKILLS, TOWN, TOYS, TRAITS, TRIPS, VERSION } from './rules.js';
import { HELP, PEOPLE } from './texts.js';
import { rankLook, rankOf, rankPart } from './staff.js';
import { answers, reason } from './advice.js';
import { paintCard, paintPhotos } from './map.js';
import { paintFarm } from './world.js';
import { paintGear } from './gear.js';
import { PLACES, charmSum, charmText, isStyle, paintToy, placesFor, styleName } from './toys.js';
import { paintHouse, paintProject } from './meadow.js';

const $ = (id) => document.getElementById(id);
export const usd = (n) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const inDays = (n) => (n <= 0 ? 'tonight' : n === 1 ? 'tomorrow night' : `in ${n} days`);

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
/** The postcard of a finished state with two photos: the farm on the first day and today. */
export function photoCanvas(state, before, after, width) {
  const c = document.createElement('canvas'), k = Math.max(2, devicePixelRatio || 1);
  c.width = width * k; c.height = width * k * 0.7; c.className = 'postcard';
  const g = c.getContext('2d');
  g.scale(width * k / 320, width * k / 320);
  paintPhotos(g, state, (q, w, h) => paintFarm(q, before, w, h), (q, w, h) => paintFarm(q, after, w, h));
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
/** A machine at one of its sizes; size 0 is how the work is done without it. */
/** Any small picture for a card. */
function artCanvas(w, h, fn) { const c = document.createElement('canvas'), d = Math.min(3, devicePixelRatio || 1); c.width = w * d; c.height = h * d; c.className = 'look'; c.style.width = `${w}px`; c.style.height = `${h}px`; const g = c.getContext('2d'); g.scale(d, d); fn(g); return c; }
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

/** A goal or a challenge in words, with an icon. */
export function goalText(g, level) {
  return {
    sell: () => [`Sell ${g.n} ${GOODS[g.type]}`, g.type], earn: () => [`Earn ${usd(g.n)}`, 'coin'], serve: () => [`Serve ${g.n} shoppers`, 'basket'],
    contracts: () => [g.n === 1 ? 'Finish an order' : `Finish ${g.n} orders`, 'deed'], event: () => [`Serve ${g.n} at the ${level.event?.name.toLowerCase()}`, 'trophy'],
    days: () => [`Finish by day ${g.n}`, 'clock'], lost: () => [`Lose at most ${g.n} shoppers`, 'smile'], up: () => [`Improve ${g.n} things`, 'board'], cash: () => [`Have ${usd(g.n)} in hand`, 'cash'],
    kids: () => [`Serve ${g.n} children from the bus`, 'bus'],
  }[g.k]();
}

export function createUI(app) {
  const sheet = $('sheet'), card = $('sheetCard');
  let stack = [], lastFocus = null;
  const W = () => app.world, F = () => app.world.farm;
  const person = (id) => (W() ? [...F().workers, ...W().pool] : []).concat(app.choosable?.() || []).find((x) => x.id === +id);

  /* -------------------------------------------------------------- small parts */

  const jobName = (f, j) => (!j ? 'Helps anywhere' : j.k === 'field' ? `${single(j.id)} field` : j.k === 'machine' ? (j.id === 'dock' ? 'Boat captain' : f.machines.find((m) => m.id === j.id)?.name || 'Kitchen') : { stock: 'Shelves', till: 'Register', tractor: 'Tractor driver', angler: 'Angler' }[j.k]);
  const keyName = (f, key) => (key === 'till' ? 'Register' : key.startsWith('shelf:') ? `${single(key.slice(6))} shelf` : f.plots[key] ? `${single(key)} field` : f.building(key)?.name || f.perks.find((p) => p.id === key)?.name);
  const keyIcon = (f, key) => (key === 'till' ? 'cash' : f.typeOf(key) || f.perks.find((p) => p.id === key)?.icon);
  const skillKeys = Object.keys(SKILLS);
  const skills = (w, bars) => (W() && !W().has('skills') ? '' : `<div class="skills">${skillKeys.map((k) => { const s = SKILLS[k], n = Math.floor(w.skill[k]); return `<div data-tip="${s.name}: ${s.info}">${ico(s.icon, 22)}<b>${s.name}</b>${starRow(n, `${s.name}: ${n} of 5 stars`)}${bars && n < 5 ? `<span class="grow" data-tip="Practice until the next star"><i style="width:${Math.round((w.skill[k] - n) * 100)}%"></i></span>` : ''}</div>`; }).join('')}</div>`);
  const bestSkill = (w) => skillKeys.reduce((a, b) => (w.skill[b] > w.skill[a] ? b : a));
  /** Choosing the manager of a farm, with what a postcard is worth. */
  const boss = (j, s, crew, id) => {
    if (!s || !j.farms[s.id]) return '';
    const list = j.team(s.id).filter((x) => !crew.includes(x.id)), on = list.find((x) => x.id === id) || list.find((x) => x.id === j.farms[s.id].manager) || list[0];
    if (!list.length) return `<p class="soft">Nobody stays in ${s.name}, so Rose looks after the farm.</p>`;
    return `<h3>Who runs ${s.name} while you are away?</h3><div class="crew">${list.map((x) => `<button type="button" class="person ${x === on ? 'mine' : ''}" data-act="boss" data-id="${x.id}" aria-pressed="${x === on}">${faceOf(x, 42)}<span class="who"><b>${esc(x.name)}</b><small>${RANKS[rankOf(x)].name}</small></span></button>`).join('')}</div><p class="soft">${esc(on.name)} sends a postcard with some money for the travel fund after every day you play somewhere else. Nothing can go wrong there.</p>`;
  };
  let faces = [];
  const faceOf = (x, sz) => `<i data-face2="${faces.push(x) - 1}" data-sz="${sz}"></i>`;
  const wall = () => (app.photos.length ? `<h3>Your photos</h3><div class="photo-wall">${[...app.photos].reverse().map((p) => `<button type="button" data-act="photo" data-id="${p.id}"><img src="${p.img}" alt="">${esc(p.text)}</button>`).join('')}</div>` : '');
  const rankTag = (x) => `<span class="rank r${rankOf(x)}" data-tip="${RANKS.slice(1, rankOf(x) + 1).map((r) => r.info).join('. ') || RANKS[0].info}">${RANKS[rankOf(x)].name}</span>`;
  const moodText = (m) => (m > 66 ? 'Happy' : m > 33 ? 'Fine' : m > 20 ? 'Unhappy' : 'Very unhappy');
  const tabs = (list, on) => `<div class="tabs">${list.map(([id, name, act]) => `<button type="button" data-act="${act}" class="${id === on ? 'on' : ''}">${name}</button>`).join('')}</div>`;
  const people = () => tabs([['team', `Team ${F().workers.length}/${W().maxStaff}`, 'staff'], ['hire', 'Hire', 'hire']], stack.at(-1).name === 'hire' ? 'hire' : 'team');
  /** Asks for a raise, or remembers what happened last time. */
  const payRow = (x) => {
    const w = W(), fair = w.fair(x), bit = Math.max(x.wage + 1, Math.round(x.wage * 1.08)), target = x.asks || x.denied, mid = target > x.wage + 1 ? Math.round((x.wage + target) / 2) : 0;
    const pays = [...new Set([mid || bit, target || (fair > x.wage ? fair : 0)])].filter((n) => n > x.wage).slice(0, 2);
    const say = x.asks ? `Asks for <b>${usd(x.asks)}</b> a day.` : x.denied ? `Asked for <b>${usd(x.denied)}</b>, you said no.` : fair > x.wage ? `A fair wage is ${usd(fair)}.` : 'This is a fair wage.';
    return `<div class="payline ${x.asks ? 'asks' : ''}">${ico('coin', 28)}<span><b>Pay: ${usd(x.wage)} a day</b><small>${say}</small></span><span class="paybtns">${pays.map((n) => btn('pay', usd(n), { id: x.id, n }, `small ${n === target ? 'go' : ''}`)).join('')}${x.asks ? btn('payNo', 'No', { id: x.id }, 'small') : ''}</span></div>`;
  };

  /* -------------------------------------------------------------------- cards */

  const VIEWS = {
    /* -------------------------------------------------------------- people */

    staff() {
      const f = F(), w = W(), team = f.workers, open = f.jobs().filter((j) => j.k !== 'stock' && !team.some((x) => f.jobKey(x.job) === f.jobKey(j)));
      return {
        title: 'Your team', icon: 'farmer', topic: 'jobs',
        html: `${people()}${team.length ? '' : '<p>Nobody works here yet.</p>'}
          <div class="people">${team.map((x) => `<button type="button" class="person" data-act="worker" data-id="${x.id}">${face(x)}<span class="who"><b>${esc(x.name)}</b>${rankTag(x)}${w.has('skills') ? `<small>${skillKeys.map((k) => `<span data-tip="${SKILLS[k].name}">${ico(SKILLS[k].icon, 16)}${Math.floor(x.skill[k])}</span>`).join('')}</small>` : ''}</span>${w.has('mood') ? `<span data-tip="${x.asks ? 'Asks for more pay' : moodText(x.mood)}">${ico(x.asks ? 'coin' : x.warned ? 'frown' : x.moodIcon, 24)}</span>` : ''}<span class="jobchip ${x.idleT > 14 ? 'idle' : ''}">${ico(x.idleT > 14 ? 'zzz' : f.jobIcon(x), 22)}<span>${x.dayOff ? 'Day off' : x.idleT > 14 ? 'Nothing to do' : esc(jobName(f, x.job))}</span></span></button>`).join('')}</div>
          ${team.length && open.length ? `<h3>Jobs without a worker</h3><div class="chips">${open.map((j) => `<button type="button" class="chip" data-act="addWorker" data-key="${f.jobKey(j)}">${ico(j.icon, 22)}<span>${jobName(f, j)}</span><b>+</b></button>`).join('')}</div>` : ''}`,
      };
    },
    hire() {
      const f = F(), w = W(), full = f.workers.length >= w.maxStaff, fee = w.hireFee;
      const one = (c) => { const b = bestSkill(c); return `<div class="cand"><div class="candtop">${face(c, 58)}<span><b>${esc(c.name)}</b>${w.has('skills') ? `<small><em>${TRAITS[c.trait].name}.</em> ${TRAITS[c.trait].info}</small>` : `<small>${ico(SKILLS[b].icon, 20)} ${SKILLS[b].good}</small>`}</span></div>${skills(c)}<div class="candend"><span>${w.has('wages') ? `<b>${usd(w.wageOf(c))}</b> a day` : ''}</span>${btn('hireOne', `Hire ${usd(fee)}`, { id: c.id, disabled: full || w.money < fee || undefined }, 'go')}</div></div>`; };
      return {
        title: 'Hire someone', icon: 'farmer', topic: w.has('skills') ? 'pay' : 'jobs', wide: true,
        html: `${people()}${full ? '<p>Your team is full.</p>' : ''}${w.pool.length ? `<div class="cands">${w.pool.map(one).join('')}</div>` : '<p>Nobody else today.</p>'}<p class="soft">New people come every morning.</p>`,
      };
    },
    worker({ id }) {
      const w = W(), f = F(), x = person(id);
      if (!x || !f.workers.includes(x)) return VIEWS.staff();
      const fit = x.job ? x.fit(f, x.job) : 0, why = x.wage < w.fair(x) * 0.85 ? 'Wants fairer pay' : x.job && fit < 1.95 ? 'The job does not suit them' : x.mood < 40 ? 'Needs a rest' : x.job && fit >= 3.5 ? 'Loves this job' : '';
      return {
        title: esc(x.name), pic: face(x, 52), topic: w.has('wages') ? 'pay' : 'jobs',
        html: `${w.has('skills') ? `<p class="trait"><b>${TRAITS[x.trait].name}.</b> ${TRAITS[x.trait].info}.</p>` : `<p class="trait">${SKILLS[bestSkill(x)].good}.</p>`}
          ${w.has('wages') ? payRow(x) : ''}${skills(x, true)}
          <div class="rankline">${rankTag(x)}<span class="grow"><i style="width:${Math.round(rankPart(x) * 100)}%"></i></span><small>${rankOf(x) < 3 ? `Next: <b>${RANKS[rankOf(x) + 1].name}</b>. ${RANKS[rankOf(x) + 1].info}` : 'The best there is!'}</small></div>
          <div class="facts">${w.has('mood') ? `<div>${ico(x.moodIcon, 28)}<span><b>${moodText(x.mood)}</b><small>${x.warned ? 'Thinks about leaving!' : why}</small></span>${btn('dayOff', x.dayOff ? 'Work today' : 'Day off', { id }, 'small')}</div>` : ''}
            <div>${ico(f.jobIcon(x), 28)}<span><b>${esc(jobName(f, x.job))}</b><small>${x.job ? fitWord(fit) : 'A fixed job is faster'}</small></span>${btn('assign', 'Give a job', { id }, 'go small')}</div></div>
          <div class="row wrap quiet">${btn('letGo', 'Let go', { id }, 'small')}</div>`,
      };
    },
    letGo({ id }) { const x = person(id), pay = W().wageOf(x); return { title: `Let ${esc(x.name)} go?`, pic: face(x), html: `<p>${esc(x.name)} ${pay ? `gets one last day of pay (${usd(pay)}) and ` : ''}leaves the farm.</p><div class="row">${btn('back', 'Keep')}${btn('letGoYes', 'Let go', { id }, 'danger')}</div>` }; },
    addWorker({ key }) {
      const f = F(), j = f.findJob(/^(field|machine|till|stock|tractor|angler):/.test(key) ? key : f.jobKey(f.jobFor(key))), k = f.jobKey(j), list = [...f.workers].sort((a, b) => b.fit(f, j) - a.fit(f, j));
      return {
        title: 'Who works here?', icon: j.icon, topic: 'jobs',
        html: `<p><b>${jobName(f, j)}.</b> The best fits come first.</p><div class="people">${list.map((x) => { const v = x.fit(f, j); return `<button type="button" class="person" data-act="pickWorker" data-id="${x.id}" data-key="${k}">${face(x)}<span class="who"><b>${esc(x.name)}</b><small>Now: ${esc(jobName(f, x.job))}</small></span><span class="jobchip">${ico(fitIcon(v), 26)}<span>${f.jobKey(x.job) === k ? 'Works here' : fitWord(v)}</span></span></button>`; }).join('')}</div>${list.length ? '' : '<p>Nobody works for you yet.</p>'}<div class="row">${btn('hire', 'Hire someone new')}</div>`,
      };
    },

    /* ----------------------------------------------------------- buildings */

    building({ key }) {
      const f = F(), w = W(), perk = f.perks.find((p) => p.id === key), b = f.building(key);
      if (perk) return { title: perk.name, icon: perk.icon, html: `<p class="big">${PERKS[key]?.info || { ice: 'Fish keeps overnight here', sign: '15% more shoppers' }[key]}.</p>${sellRow(f, key)}` };
      if (key === 'tractor') return VIEWS.shop();
      if (!b) return VIEWS.board();
      const type = f.typeOf(key), shelf = key.startsWith('shelf:'), make = !shelf && key !== 'till', dock = key === 'dock', day = f.today;
      const here = f.workers.filter((x) => f.jobKey(x.job) === f.jobKey(f.jobFor(key))), lv = f.upLevel(key), opts = w.has('upgrade') ? f.options(key)[lv] : null;
      const stat = dock ? `The boat went out ${w.sailed === w.day ? w.trips : 0} times today and caught <b>${day.landed || 0}</b> fish.${day.angled ? ` The angler caught ${day.angled}.` : ''}` : make ? `Makes up to <b>${f.capacity(type)}</b> a day. ${day.made[type] || 0} made today.` : shelf ? `<b>${day.sold[type] || 0}</b> sold today. Holds ${b.cap}.` : `<b>${day.served}</b> shoppers paid today.`;
      const box = (o) => { const cost = f.upCost(key, o.id), poor = w.money < cost; return `<button type="button" class="opt" data-act="upgrade" data-key="${key}" data-id="${o.id}"${poor ? ' disabled' : ''}><span class="nowafter" aria-hidden="true"><i data-look="${key}"></i><em>→</em><i data-look="${key}" data-next="${o.id}"></i></span><b>${o.name}</b><small>${f.effect(key, o.id)}</small><span>${usd(cost)}${poor ? `<em> ${usd(cost - w.money)} more to earn</em>` : ''}</span></button>`; };
      return {
        title: keyName(f, key), icon: type || 'cash', topic: 'upgrades', cls: 'buildcard',
        html: `<p>${stat}</p>${opts ? `<div class="grid2">${opts.map(box).join('')}</div>` : w.has('upgrade') ? `<div class="line glad">${ico('trophy')}<p>This is as good as it gets!</p></div>` : ''}
          ${lv ? `<p class="soft got">${f.ups[key].map((id, i) => `✓ ${f.options(key)[i].find((o) => o.id === id).name}`).join('  ')}</p>` : ''}
          ${w.has('staff') ? `<div class="line">${here.length ? here.map((x) => `<button type="button" class="mini" data-act="worker" data-id="${x.id}" aria-label="${esc(x.name)}">${face(x, 36)}</button>`).join('') + `<p>${here.map((x) => esc(x.name)).join(', ')}</p>` : `${ico('farmer')}<p>Nobody works here all day.</p>`}${btn('addWorker', here.length ? 'Change' : 'Add worker', { key }, 'small')}</div>` : ''}${dock ? `<div class="line">${ico('bottle')}<p>Rare things from the sea: ${Object.keys(FINDS).filter((k) => w.chest.finds[k]).length} of ${Object.keys(FINDS).length}</p>${btn('finds', 'Look', {}, 'small')}</div>` : ''}${sellRow(f, key)}`,
      };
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
      const m = f.def.machines[key], what = m ? `Turns ${m.needs.map((t) => GOODS[t]).join(' and ')} into ${GOODS[m.makes]}. Each sells for ${usd(f.price(m.makes))}.` : key === 'sign' ? '15% more shoppers will find you.' : key === 'ice' ? 'Fish keeps overnight, so nothing spoils.' : `Grows ${GOODS[key]}. Each sells for ${usd(f.price(key))}.`;
      return { title: p.def.label, icon: p.def.icon, html: `<p class="big">${what}</p>${w.money - p.remaining < w.due && w.daysLeft === 0 && w.money >= p.remaining ? `<div class="line bad">${ico('bank')}<p>The payment of ${usd(w.due)} is due tonight.</p></div>` : ''}<div class="row">${btn('close', 'Not now')}${btn('buyPad', `Build ${usd(p.remaining)}`, { key, disabled: w.money < p.remaining || undefined }, 'go')}</div>` };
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
      return { title: old ? 'Sold yesterday' : 'Sold today', icon: 'board', topic: 'upgrades', html: `<p class="legend"><i class="g"></i>sold <i class="r"></i>missing${w.has('prices') ? ' <i class="y"></i>too expensive' : ''}</p>${types.map(row).join('')}${postersRow(w)}` };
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
      const w = W(), b = w.bill;
      return {
        title: 'Ms. Penny', pic: '<i data-who="penny" data-sz="48"></i>', topic: 'bank',
        html: b ? `<div class="pay ${w.track}"><div class="paybig"><span>To pay ${inDays(w.daysLeft)}</span><b>${usd(b.amount)}</b></div><div class="meter"><i style="width:${clamp(w.money / b.amount * 100, 0, 100)}%"></i></div><p>You have ${usd(w.money)}.${w.wagesTonight ? ` Wages tonight: ${usd(w.wagesTonight)}.` : ''}</p></div>${w.bills.filter((x) => !x.paid && x !== b).map((x) => `<p class="soft">Then ${usd(x.amount)} on day ${x.day}.</p>`).join('')}<div class="row">${btn('payNow', `Pay ${usd(b.amount)} now`, { disabled: w.money < b.amount || undefined }, 'go')}</div>` : `<div class="line glad">${ico('trophy')}<p>Everything is paid. Wonderful!</p></div>`,
      };
    },

    /* --------------------------------------------------------- the journey */

    /** Who looks after a farm while the player is somewhere else. */
    manager({ id }) {
      const s = STATES.find((x) => x.id === id), j = app.journey;
      return { title: `${s.name} while you are away`, icon: 'card', wide: true, html: `${boss(j, s, [], j.farms[id].manager)}<div class="row">${btn('close', 'Done', {}, 'go')}</div>` };
    },
    setup({ key, crew, gift, manager }) {
      const l = levelAt(key), s = STATES[l.state], list = app.choosable();
      return {
        title: `Off to ${s.name}!`, icon: 'truck', wide: true, cls: 'setup',
        html: `<h3>A gift from Rose's truck, for the whole journey</h3><div class="builds three">${s.gifts.map((g) => `<button type="button" class="opt build ${gift === g ? 'mine' : ''}" data-act="gift" data-id="${g}">${ico(GIFTS[g].icon, 36)}<b>${GIFTS[g].name}</b><small class="up">${GIFTS[g].info}</small></button>`).join('')}</div>
          ${list.length ? `<h3>Who comes along? Choose ${Math.min(s.bring, list.length)}</h3><div class="crew">${list.map((x) => `<button type="button" class="person ${crew.includes(x.id) ? 'mine' : ''}" data-act="crew" data-id="${x.id}">${face(x, 42)}<span class="who"><b>${esc(x.name)}</b><small>${skillKeys.map((k) => `<span data-tip="${SKILLS[k].name}">${ico(SKILLS[k].icon, 16)}${Math.floor(x.skill[k])}</span>`).join('')}</small></span></button>`).join('')}</div>` : ''}
          ${boss(app.journey, STATES[l.state - 1], crew, manager)}
          <div class="row">${btn('close', 'Not yet')}${btn('setupGo', 'Drive on', { disabled: !gift || crew.length < Math.min(s.bring, list.length) || undefined }, 'go')}</div>`,
      };
    },
    win({ stars, best, last, state, level, paid, extra, extraText, gift, end, banked, name, next, replay }) {
      const left = Math.floor(W().money + F().cash.value), more = Math.max(0, left - banked);
      const money = `${gift ? `<p class="fundplus">${ico('star', 24)}<span>New stars: <b>+${usd(gift)}</b> for Rose's travel fund</span></p>` : ''}${end ? `<p class="fundplus">${ico('coin', 24)}<span>${banked ? `This farm already gave ${usd(banked)}. Now it adds <b>${usd(more)}</b>.` : `When you leave, all <b>${usd(left)}</b> goes into Rose's travel fund.`}</span></p>` : ''}${end ? `<p class="fundplus keep">${ico('heart', 24)}<span>${replay ? `This was only for the stars. Your own farm in ${name} did not change.` : `This farm is yours now. Come back whenever you like.`}</span></p>` : ''}`;
      return {
        title: state ? `${state.name} is finished!` : 'Level done!', icon: 'trophy', fixed: true, cls: 'win',
        html: `<div class="winstars">${[1, 2, 3].map((i) => `<i class="${i <= stars ? 'on' : ''}" style="--i:${i}">${ico(i <= stars ? 'star' : 'starOff', 62)}</i>`).join('')}</div>${state ? '<div class="newcard" data-photos="1"></div>' : ''}
          <ul class="checks"><li class="ok">${ico('star', 22)}${goalText(level.goal, level)[0]}</li><li class="${paid ? 'ok' : ''}">${ico(paid ? 'star' : 'starOff', 22)}Every payment on time</li><li class="${extra ? 'ok' : ''}">${ico(extra ? 'star' : 'starOff', 22)}${extraText}</li></ul>${best > stars ? `<p class="soft">Your best is still ${best} stars.</p>` : ''}
          ${money}<div class="row">${btn('again', 'Play again', {}, 'small')}${btn('stay', end && !replay ? `Stay in ${name}` : 'Stay a while')}${btn('onward', last ? 'To the map' : end ? `Drive to ${next}` : 'Next stop', {}, 'go')}</div>`,
      };
    },
    album() { return { title: 'Rose\'s postcard album', icon: 'card', wide: true, html: `<div class="album">${STATES.map((s) => `<div data-card="${s.id}" aria-label="${s.name}"></div>`).join('')}</div><p class="soft">Finish a state to win its postcard.</p>${wall()}` }; },
    photo({ id }) { const p = app.photos.find((x) => x.id === id); return p ? { title: esc(p.text), icon: 'card', wide: true, html: `<img class="bigphoto" src="${p.img}" alt="${esc(p.text)}"><div class="row">${btn('photoGone', 'Throw away', { id }, 'danger small')}${btn('photoSave', 'Save picture', { id }, 'go')}</div>` } : { title: 'Gone', html: '' }; },

    /* --------------------------------------------------------- Rose's truck */

    shop() {
      const w = W(), { fund, own } = w.chest;
      const one = (kind) => {
        const g = GEAR[kind], lv = own[kind], next = g.levels[lv];
        if (!next) return `<div class="gear full"><span class="nowafter"><i data-gear="${kind}" data-lv="${lv}"></i></span><div><b>${g.levels[lv - 1].name}</b><small class="up">The best there is!</small></div></div>`;
        return `<div class="gear"><span class="nowafter" aria-hidden="true"><i data-gear="${kind}" data-lv="${lv}"></i><em>→</em><i data-gear="${kind}" data-lv="${lv + 1}"></i></span><div><b>${next.name}</b><small class="up">${next.info}</small>${payRow2(w, 'gear', kind, next.cost)}</div></div>`;
      };
      return { title: 'Rose\'s truck', icon: 'truck', topic: 'machines', cls: 'shop', html: `${fundLine(w)}<div class="row left shoptabs">${btn('catalog', 'Rose\'s catalog', {}, 'small go')}${btn('home', 'House and town', {}, 'small')}${btn('deco', 'Decorate', {}, 'small')}</div>${w.gearHere.map(one).join('')}<p class="soft">Machines stay with you for the whole journey.${w.first ? '' : ' On a second visit only the travel fund pays for them.'}</p>` };
    },

    /** Rose's farmhouse and the gifts to the town. */
    home() {
      const w = W(), lv = w.chest.own.house, next = HOMES[lv], town = TOWN[w.state.id];
      const row = (art, name, text, end) => `<div class="gear toyrow">${art}<div><b>${name}</b><small>${text}</small>${end}</div></div>`;
      return { title: 'House and town', icon: 'heart', topic: 'town', cls: 'shop', html: `${fundLine(w)}<h3>Rose's farmhouse</h3>${row(`<i data-house="${next ? lv + 1 : lv}"></i>`, next ? next.name : HOMES[lv - 1].name, next ? next.info : 'The nicest house far and wide', next ? payRow2(w, 'house', lv, next.cost) : '')}${lv ? `<div class="row left">${btn('album', 'Photos and postcards', {}, 'small')}</div>` : ''}<h3>Gifts to ${w.state.name}</h3>${Object.entries(town).map(([id, p]) => row(`<i data-project="${id}"></i>`, p.name, `${p.info}<em class="charm">${Math.round(TOWN.crowd * 100)}% more shoppers</em>`, w.chest.town[id] ? '<b class="plus">Built</b>' : payRow2(w, 'town', id, p.cost))).join('')}<p class="soft">They stand across the road. You can walk there.</p>` };
    },
    /** Everything Rose sells for the farm, one group at a time. */
    catalog({ group }) {
      const w = W(), own = w.chest.toys, groups = [...new Set(Object.values(TOYS).map((t) => t.group))], g = groups.includes(group) ? group : groups[0], ids = Object.keys(TOYS).filter((id) => TOYS[id].group === g && (!TOYS[id].rare || w.owns(id))), many = (id) => (isStyle(id) ? 'Change' : w.toys[id] ? 'Move' : 'Put it up'), sum = (k) => Math.round(charmSum(w.toys, k) * 100);
      return { title: 'Rose\'s catalog', icon: 'heart', topic: 'catalog', cls: 'shop', html: `${fundLine(w)}<p class="soft charms">Now: <b>+${sum('crowd')}%</b> shoppers, <b>+${sum('patience')}%</b> patience, <b>+${sum('tip')}%</b> tips</p><div class="seg groups" role="group">${groups.map((x) => `<button type="button" data-act="group" data-group="${esc(x)}" class="${x === g ? 'on' : ''}" aria-pressed="${x === g}">${x === 'Colors and styles' ? 'Colors' : x === 'Rides and shows' ? 'Rides' : x}</button>`).join('')}</div>${ids.map((id) => `<div class="gear toyrow"><i data-toy="${id}" data-at="${w.toys[id] || own[id] || ''}"></i><div><b>${TOYS[id].name}</b><small>${TOYS[id].info}<em class="charm">${charmText(id)}</em></small>${w.owns(id) ? btn('place', many(id), { id }, `small ${w.toys[id] || isStyle(id) ? '' : 'go'}`) : payRow2(w, 'toy', id, TOYS[id].cost)}</div></div>`).join('')}<p class="soft">Everything helps a little while it stands on the farm. No goal needs any of it.</p>` };
    },
    /** A color for the truck, or a hat for the team. */
    style({ id }) {
      const at = W().toys[id] || '';
      return { title: TOYS[id].name, icon: 'heart', html: `<div class="styles">${placesFor(id).map((p) => `<button type="button" class="opt ${p === at ? 'mine' : ''}" data-act="styled" data-id="${id}" data-at="${p}" aria-pressed="${p === at}"><i data-toy="${id}" data-at="${p}"></i><small>${styleName(id, p)}</small></button>`).join('')}</div><div class="row">${at ? btn('styled', 'As it was before', { id, at: '' }, 'small') : ''}</div>` };
    },

    /* ---------------------------------------------------------- everything else */

    me() {
      const w = W();
      return { title: 'You', icon: 'boots', topic: 'controls', html: Object.entries(PERSONAL).map(([id, p]) => { const l = w.up[id], c = p.cost[l]; return `<div class="line">${ico(p.icon, 30)}<p><b>${p.name}</b><br><small>${p.info}</small> <span class="pips">${p.cost.map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span></p>${c === undefined ? '<b class="plus">Done</b>' : btn('personal', usd(c), { id, disabled: w.money < c || undefined }, 'small go')}</div>`; }).join('') };
    },
    help({ id }) {
      const list = HELP.filter((h) => !h.feature || !W() || W().has(h.feature)), h = list.find((x) => x.id === id);
      if (!h) return { title: 'How to play', icon: 'trophy', badge: `Version ${VERSION}`, html: `<div class="grid2 topics">${list.map((x) => btn('help', `${ico(x.icon, 28)}<b>${x.name}</b>`, { id: x.id }, 'pickme')).join('')}</div>` };
      return { title: h.name, html: `<div class="helppic">${ico(h.icon, 92)}</div><p class="big">${h.text}</p><div class="row">${btn('helpAll', 'All topics')}</div>` };
    },
    menu() {
      return { title: 'Menu', icon: 'deed', badge: `Version ${VERSION}`, html: `<div class="menu">${W() ? (W().staying && !W().kept ? btn('onward', 'Next stop', {}, 'go') : '') + btn('toMap', 'To the map', {}, W().staying && !W().kept ? '' : 'go') + (W().kept ? '' : btn('restartAsk', 'Start this level again')) : ''}${btn('mute', audio.muted ? 'Turn sound and music on' : 'Turn sound and music off')}${btn('album', 'Postcards and photos')}${btn('help', 'How to play')}${btn('feedback', 'Send feedback')}${btn('resetAsk', 'Erase the whole journey', {}, 'danger')}</div><p class="soft">Your game saves itself.</p>` };
    },
    restartAsk() { return { title: 'Start this level again?', icon: 'clock', html: `<p>The farm goes back to how it was at the start of this level.</p><div class="row">${btn('back', 'Keep playing')}${btn('restart', 'Start again', {}, 'go')}</div>` }; },
    resetAsk() { return { title: 'Erase everything?', icon: 'sad', html: `<p>This erases all levels, stars and postcards of version 3. It cannot be undone. Versions 1 and 2 are not touched.</p><div class="row">${btn('back', 'Keep playing')}${btn('reset', 'Erase', {}, 'danger')}</div>` }; },
    feedback() {
      return { title: 'Your feedback', icon: 'heart', html: `<label for="fbText">Where did you get stuck? What was fun, boring or broken?</label><textarea id="fbText" rows="5" maxlength="4000"></textarea><p class="details"><b>Added to your message:</b> <span id="fbInfo">${esc(app.feedbackInfo())}</span></p><p id="fbDone" role="status" aria-live="polite" hidden></p><div class="row">${navigator.share && matchMedia('(pointer: coarse)').matches ? btn('fbShare', 'Share') : ''}${btn('fbCopy', 'Copy feedback', {}, 'go')}</div>` };
    },
  };
  const sellRow = (f, key) => (f.worth(key) ? `<div class="row wrap quiet">${btn('sellAsk', `Sell for ${usd(f.worth(key))}`, { key }, 'small')}</div>` : '');
  const fundLine = (w) => `<div class="line fund">${ico('coin', 30)}<p><b>Travel fund: ${usd(w.chest.fund)}</b><br><small>It rides along to every state.</small></p></div>`;
  /** Two ways to pay for things that belong to the whole journey. */
  function payRow2(w, act, id, cost) {
    const { fund } = w.chest, best = w.first || w.kept ? Math.max(fund, w.money) : fund;
    return best < cost ? `<span class="cost">${usd(cost)} <em>${usd(cost - best)} more to save</em></span>` : `<span class="paybtns">${fund >= cost ? btn(act, `Fund ${usd(cost)}`, { id, from: 'fund' }, 'small go') : ''}${w.affords(cost, 'farm') ? btn(act, `Farm ${usd(cost)}`, { id, from: 'farm' }, `small ${fund >= cost ? '' : 'go'}`) : ''}</span>`;
  }
  function postersRow(w) {
    if (!w.has('posters')) return '';
    const on = w.posters > w.day, cost = w.posterCost;
    return `<div class="line">${ico('news')}<p><b>Posters.</b> ${Math.round((POSTERS.crowd - 1) * 100)}% more shoppers tomorrow.</p>${on ? '<b class="plus">Planned</b>' : btn('posters', usd(cost), { disabled: w.money < cost || undefined }, 'small go')}</div>`;
  }

  /* ------------------------------------------------------------------ actions */

  const good = () => { audio.upgrade(); app.save(); };
  const ACTIONS = {
    close: () => close(), back: () => back(),
    staff: () => swap('staff'), hire: () => (stack.at(-1).name === 'staff' || stack.at(-1).name === 'hire' ? swap('hire') : push('hire')),
    worker: (d) => push('worker', { id: d.id }),
    hireOne: (d) => { const x = W().hire(+d.id); if (x) { audio.fanfare(); app.save(); app.assign(x); } },
    assign: (d) => app.assign(person(d.id)),
    pay: (d) => { W().setPay(person(d.id), +d.n); good(); render(); }, payNo: (d) => { W().refuse(person(d.id)); done(); },
    dayOff: (d) => { const x = person(d.id); x.dayOff = !x.dayOff; if (x.dayOff) x.drop(F()); done(); },
    letGo: (d) => push('letGo', { id: d.id }), letGoYes: (d) => { W().letGo(person(d.id)); app.save(); swap('staff'); },
    addWorker: (d) => push('addWorker', { key: d.key }),
    pickWorker: (d) => { F().assign(person(d.id), d.key); good(); back(); },
    building: (d) => push('building', { key: d.key }),
    upgrade: (d) => { if (F().upgrade(d.key, d.id)) { good(); close(true); } },
    buyPad: (d) => { if (F().buyPad(d.key)) { app.save(); close(true); } },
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
      if (d.do === 'upgrade' && !f.upgrade(d.key, d.id)) return;
      good(); close(true);
    },
    price: (d) => { F().level[d.type] = +d.i; W().mark('priced'); done(); },
    ahead: (d) => { if (F().buyCrates(d.type, true)) { good(); render(); } },
    posters: () => { if (W().hangPosters()) { good(); render(); } },
    sign: (d) => { if (W().sign(+d.i)) { good(); close(true); } }, first: (d) => { W().contract.first = !!d.v; done(); }, packShelf: () => { W().packShelf(); good(); if (W().contract) render(); else close(true); },
    payNow: () => { if (W().payNow()) { good(); close(true); } },
    finds: () => push('finds'),
    catalog: () => push('catalog'),
    toy: (d) => { if (W().buyToy(d.id, d.from)) { audio.fanfare(); app.save(); if (PLACES[W().toys[d.id]] || (!isStyle(d.id) && TOYS[d.id].where !== 'lights')) { close(true); app.place(d.id); } else { render(); push('style', { id: d.id }); } } },
    place: (d) => { if (isStyle(d.id)) push('style', { id: d.id }); else { close(true); app.place(d.id); } },
    styled: (d) => { if (W().moveToy(d.id, d.at)) { if (d.id === 'horn' && d.at) audio.tune(d.at); else good(); app.save(); render(); } },
    home: () => push('home'), deco: () => { close(true); app.place(null); },
    group: (d) => { stack.at(-1).args.group = d.group; audio.click(); render(true); },
    house: (d) => { if (W().buyHouse(d.from)) { app.save(); close(true); app.look('house'); } },
    town: (d) => { if (W().buyTown(d.id, d.from)) { app.save(); close(true); app.look(d.id); } },
    gear: (d) => { if (W().buyGear(d.id, d.from)) { app.save(); close(true); } },
    personal: (d) => { if (W().buyPersonal(d.id)) { good(); render(); } },
    gift: (d) => { stack.at(-1).args.gift = d.id; audio.click(); render(); },
    crew: (d) => { const a = stack.at(-1).args, id = +d.id, max = STATES[levelAt(a.key).state].bring; a.crew = a.crew.includes(id) ? a.crew.filter((x) => x !== id) : [...a.crew, id].slice(-max); audio.click(); render(); },
    stay: () => { close(true); app.stay(); },
    boss: (d) => { const t = stack.at(-1); if (t.name === 'manager') { app.journey.setManager(t.args.id, +d.id); app.save(); } else t.args.manager = +d.id; audio.click(); render(); },
    photo: (d) => push('photo', { id: d.id }), photoGone: (d) => { app.dropPhoto(d.id); back(); }, photoSave: (d) => app.savePhoto(d.id),
    setupGo: () => app.setup(stack.at(-1).args), onward: () => { close(true); app.onward(); }, again: () => { close(true); app.restart(); },
    help: (d) => push('help', { id: d.id }), helpAll: () => swap('help', {}), album: () => push('album'),
    mute: () => { app.toggleMute(); render(); }, feedback: () => push('feedback'),
    toMap: () => { close(true); app.toMap(); }, restartAsk: () => push('restartAsk'), restart: () => { close(true); app.restart(); }, resetAsk: () => push('resetAsk'), reset: () => { close(true); app.reset(); },
    fbCopy: () => app.copyFeedback(), fbShare: () => app.shareFeedback(),
  };

  /* --------------------------------------------------------------- the machine */

  function hydrate(root) {
    for (const i of root.querySelectorAll('[data-ic]')) i.replaceWith(iconCanvas(i.dataset.ic, +i.dataset.sz));
    for (const i of root.querySelectorAll('[data-face]')) { const x = person(i.dataset.face); i.replaceWith(faceCanvas(rankLook(x), +i.dataset.sz, x.mood < 25)); }
    for (const i of root.querySelectorAll('[data-face2]')) i.replaceWith(faceCanvas(rankLook(faces[+i.dataset.face2]), +i.dataset.sz));
    faces = [];
    for (const i of root.querySelectorAll('[data-who]')) i.replaceWith(faceCanvas(PEOPLE[i.dataset.who].look, +i.dataset.sz));
    for (const i of root.querySelectorAll('[data-look]')) { const f = F(), key = i.dataset.look, next = i.dataset.next, now = f.ups[key] || []; i.replaceWith(lookCanvas(f, key, next ? [...now, next] : now, next ? 82 : 56, next ? 70 : 48)); }
    for (const i of root.querySelectorAll('[data-toy]')) i.replaceWith(toyCanvas(i.dataset.toy, i.dataset.at, 86, 78));
    for (const i of root.querySelectorAll('[data-house]')) i.replaceWith(artCanvas(110, 96, (c) => { const lv = +i.dataset.house, s = Math.min(0.62, [0.62, 0.52, 0.42, 0.33][lv - 1]); c.translate(55, lv > 2 ? 80 : 86); c.scale(s, s); paintHouse(c, lv); }));
    for (const i of root.querySelectorAll('[data-project]')) i.replaceWith(artCanvas(110, 96, (c) => paintProject(c, i.dataset.project, 110, 96)));
    for (const i of root.querySelectorAll('[data-gear]')) { const now = i.nextElementSibling?.tagName === 'EM'; i.replaceWith(gearCanvas(i.dataset.gear, +i.dataset.lv, now ? 58 : 104, now ? 54 : 78)); }
    for (const i of root.querySelectorAll('[data-photos]')) i.append(photoCanvas(W().state, app.firstDay(), F(), 320));
    for (const i of root.querySelectorAll('[data-card]')) { const s = STATES.find((x) => x.id === i.dataset.card); i.append(cardCanvas(s, app.journey.finished(s), 300)); }
  }
  const PLAIN = new Set(['win', 'setup', 'manager', 'photo', 'album', 'help', 'feedback', 'menu', 'resetAsk', 'restartAsk']);
  function render(fresh) {
    const { name, args } = stack[stack.length - 1], v = VIEWS[name](args), y = card.querySelector('.body')?.scrollTop || 0, f = document.activeElement, was = card.contains(f) && { ...f.dataset };
    card.className = `card ${v.wide ? 'wide' : ''} ${v.cls || ''} ${fresh ? 'fresh' : ''}`;
    card.innerHTML = `<header>${stack.length > 1 ? '<button class="close back" type="button" data-act="back" aria-label="Back">&#8249;</button>' : ''}${v.pic || (v.icon ? ico(v.icon, 34) : '')}<h2 id="sheetTitle" tabindex="-1">${v.title}</h2>${v.badge ? `<span class="badge">${v.badge}</span>` : ''}${PLAIN.has(name) ? '' : `<span class="wallet">${usd(W().money)}</span>`}${v.topic && name !== 'help' ? `<button class="close q" type="button" data-act="help" data-id="${v.topic}" aria-label="Help">?</button>` : ''}${v.fixed ? '' : '<button class="close" type="button" data-act="close" aria-label="Close">&times;</button>'}</header><div class="body">${v.html}</div>`;
    hydrate(card);
    card.querySelector('.body').scrollTop = fresh ? 0 : y;
    const again = was && was.act && [...card.querySelectorAll('[data-act]')].find((b) => !b.disabled && Object.keys(was).every((k) => b.dataset[k] === was[k]));
    (again || $('sheetTitle')).focus({ preventScroll: true });
  }
  const MARKS = { board: 'openBoard', plan: 'openPlan', shop: 'openShop' };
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
