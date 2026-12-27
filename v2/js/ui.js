// All cards: planning, report, staff, buildings, board, stars, bank, help and letters.
// A card is a function that returns { title, icon, html }. Buttons carry data-act, and
// ACTIONS says what each one does. main.js passes in `app`, the few things cards may ask for.

import { audio } from './audio.js';
import { ICONS, clamp, drawPerson } from './entities.js';
import { GOODS, FARMS, single } from './chapters.js';
import { BANK, DIFFICULTY, LANDS, MAX_STAFF, PERSONAL, PRICES, PROMOS, SKILLS, TRAITS, VERSION } from './rules.js';
import { HELP, LETTERS, PEOPLE } from './texts.js';
import { advice, eveningTip, forecast, mostMissed, reserve, shortage } from './advice.js';
import { currentStep } from './tutorial.js';

const $ = (id) => document.getElementById(id);
export const usd = (n) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const days = (n) => (n === 0 ? 'this evening' : n === 1 ? 'tomorrow evening' : `in ${n} days`);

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
  drawPerson(g, { x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0.4, walk: 0, moveAmt: 0, squash: 0, age: 9, phase: 1, }, { ...look, sad }, false);
  return c;
}
const ico = (type, size = 26) => `<i data-ic="${type}" data-sz="${size}"></i>`;
const face = (w, size = 46) => `<i data-face="${w.id}" data-sz="${size}"></i>`;
const starRow = (n, tip) => `<span class="stars" data-tip="${esc(tip)}" aria-label="${esc(tip)}">${'★'.repeat(n)}<s>${'★'.repeat(5 - n)}</s></span>`;
const fitIcon = (fit) => (fit >= 3 ? 'smile' : fit >= 1.95 ? 'meh' : 'frown');
const fitWord = (fit) => (fit >= 3 ? 'Great fit' : fit >= 1.95 ? 'Can do it' : 'Poor fit');
const btn = (act, label, data = {}, cls = '') => `<button type="button" class="btn ${cls}" data-act="${act}"${Object.entries(data).map(([k, v]) => (v === false || v === undefined ? '' : k === 'disabled' ? ' disabled' : ` data-${k}="${esc(v)}"`)).join('')}>${label}</button>`;

export function createUI(app) {
  const sheet = $('sheet'), card = $('sheetCard');
  let stack = [], lastFocus = null;
  const W = () => app.world;
  let farmAt = 0;                       // the farm the cards talk about
  const F = () => W().farms[Math.min(farmAt, W().farms.length - 1)];
  const person = (id) => { const w = W(); return w.everyone().find((x) => x.id === +id) || w.pool.find((x) => x.id === +id) || w.returning.find((x) => x.id === +id); };

  /* -------------------------------------------------------------- small parts */

  const jobName = (f, j) => {
    if (!j) return 'Decides alone';
    if (j.k === 'field') return `${single(j.id)} field`;
    if (j.k === 'machine') return f.machines.find((m) => m.id === j.id)?.name || 'Kitchen';
    return { stock: 'Shelves', till: 'Register', dock: 'Trucks', water: 'Watering' }[j.k];
  };
  const keyName = (f, key) => (key === 'till' ? 'Register' : key.startsWith('shelf:') ? `${single(key.slice(6))} shelf` : f.plots[key] ? `${single(key)} field` : f.machines.find((m) => m.id === key).name);
  const keyIcon = (f, key) => (key === 'till' ? 'cash' : key.startsWith('shelf:') ? key.slice(6) : f.plots[key] ? key : f.machines.find((m) => m.id === key).makes);
  const skills = (w, bars) => `<div class="skills">${Object.keys(SKILLS).map((k) => { const s = SKILLS[k], n = Math.floor(w.skill[k]); return `<div data-tip="${s.name}: ${s.info}">${ico(s.icon, 22)}<b>${s.name}</b>${starRow(n, `${s.name}: ${n} of 5 stars`)}${bars && n < 5 ? `<span class="grow" data-tip="Practice until the next star"><i style="width:${Math.round((w.skill[k] - n) * 100)}%"></i></span>` : ''}</div>`; }).join('')}</div>`;
  const moodText = (m) => (m > 66 ? 'Happy' : m > 33 ? 'Fine' : m > 20 ? 'Unhappy' : 'Very unhappy');
  const farmTabs = () => (W().farms.length < 2 ? '' : `<div class="farmpick">${W().farms.map((f) => `<button type="button" data-act="farm" data-i="${f.index}" class="${f === F() ? 'on' : ''}">${ico(f.def.order[0], 22)}<span>${f.def.name}</span></button>`).join('')}</div>`);
  const tabs = (list, on) => `<div class="tabs">${list.map(([id, name, act]) => `<button type="button" data-act="${act}" data-tab="${id}" class="${id === on ? 'on' : ''}">${name}</button>`).join('')}</div>`;
  const newsLine = (n, when, day) => `<div class="line news">${ico('news')}<p><b>${when}</b> ${n.text}</p>${n.types.filter((t) => W().farms.some((f) => f.shelves[t])).slice(0, 3).map((t) => ico(t, 24)).join('')}</div>${stockLine(day)}`;
  const stockLine = (day) => {
    const w = W(), cost = w.stockCost(day), on = w.farms.some((f) => f.promo.stock >= day && f.stockPlan(day));
    if (on) return `<div class="line sub">${ico('basket')}<p>Extra crates are ordered.</p><b class="plus">Ready</b></div>`;
    return cost && w.day >= day - 1 ? `<div class="line sub">${ico('basket')}<p>Order extra crates of it. What is left in the evening spoils.</p>${btn('stockUp', usd(cost), { day, disabled: w.money < cost || undefined }, 'small go')}</div>` : '';
  };
  const fixButton = (a) => (a.fix ? btn('fix', a.fix.label, { fix: a.fix.act, key: a.fix.key, id: a.fix.id, farm: a.farm }, 'small go') : a.spot ? btn('showSpot', 'Show me', { id: a.id }, 'small') : '');
  const line = (a) => `<div class="line">${ico(a.icon)}<p>${esc(a.text)}</p>${fixButton(a)}</div>`;

  /* -------------------------------------------------------------------- cards */

  const VIEWS = {
    /* A new game starts by choosing how strict the bank is. */
    newgame({ valley = 0 }) {
      return {
        title: valley ? 'A new valley' : 'Sunny Acres', icon: 'wheat', fixed: true, badge: `Version ${VERSION}`,
        html: `<p>${valley ? 'New land, new news and a stricter bank. How hard should it be?' : 'Grandma Rose left you her farm, and its mortgage. Hire people, decide well, and pay off the valley.'}</p>
          <div class="choices">${Object.entries(DIFFICULTY).map(([id, d]) => btn('start', `<b>${d.name}</b><small>${d.info}</small>`, { mode: id, valley }, `choice ${id === 'normal' ? 'go' : ''}`)).join('')}</div>
          ${valley ? '' : '<label class="check"><input type="checkbox" id="skipTut"> I know the game. Skip the tutorial.</label>'}`,
      };
    },

    morning() {
      const w = W(), now = w.newsFor(w.day), list = advice(w).filter((a) => a.rank >= 40).slice(0, 3), notes = w.notes || [];
      const said = notes.map((n) => (n.kind === 'quit' ? { icon: 'frown', text: `${n.name} was unhappy and has left.` } : person(n.id) ? { icon: 'star', text: `${person(n.id).name} got better: ${Math.floor(person(n.id).skill[n.skill])} stars in ${SKILLS[n.skill]?.name}!` } : null)).filter(Boolean).slice(0, 3);
      const simple = currentStep(w);
      return {
        title: `Good morning, day ${w.day}`, icon: 'coin', topic: w.has('news') ? 'news' : 'goal',
        html: `${now ? newsLine(now, 'Today:', w.day) : ''}${w.coming.map((c) => newsLine(c.news, c.day === w.day + 1 ? 'Tomorrow:' : 'In 2 days:', c.day)).join('')}
          ${said.map((n) => `<div class="line ${n.icon === 'frown' ? 'bad' : 'glad'}">${ico(n.icon)}<p>${esc(n.text)}</p></div>`).join('')}
          ${simple ? `<div class="line">${ico('heart')}<p>Today: <b>${esc(simple.goal.toLowerCase())}</b>.</p></div>` : list.length ? `<h3>Good ideas for today</h3>${list.map(line).join('')}` : w.has('bank') && w.track === 'short' ? `<div class="line">${ico('heart')}<p>Money is short. Keep the shelves full and spend little today.</p></div>` : `<div class="line glad">${ico('smile')}<p>Everything runs well. Have a lovely day!</p></div>`}
          ${w.has('bank') && w.due ? payLine(w) : ''}
          <div class="row">${simple?.at(w, w.farms[0]).ui?.[0] !== '#btnStart' && simple?.at(w, w.farms[0]).ui ? `${btn('startDay', 'Start the day')}${btn('close', 'Show me how', {}, 'go')}` : `${btn('close', 'Look around')}${btn('startDay', 'Start the day', {}, 'go')}`}</div>`,
      };
    },

    evening() {
      const w = W(), r = w.report, lost = r.lost.empty + r.lost.queue + r.lost.price, tip = eveningTip(w), left = r.earned - r.wages + r.unpaid;
      if (w.choosing) return VIEWS.lock();
      const why = [['empty', 'noshelf', 'Empty shelf'], ['queue', 'clock', 'Long line'], ['price', 'tag', 'Too expensive']].filter(([k]) => r.lost[k]);
      return {
        title: `Day ${r.day} is over`, icon: 'coin', fixed: true, topic: 'stars',
        html: `<div class="sums"><div><small>Earned</small><b class="plus">${usd(r.earned)}</b></div>${r.wages ? `<div><small>Wages</small><b class="minus">-${usd(r.wages)}</b></div>` : ''}<div class="total"><small>Left over</small><b>${usd(left)}</b></div></div>
          ${r.farms.length > 1 ? `<div class="perfarm">${r.farms.map((x) => `<span data-tip="${esc(w.farms[x.i]?.def.name || '')}: earned ${usd(x.earned)}, wages ${usd(x.wages)}">${ico((w.farms[x.i] || w.farm).def.order[0], 22)}<b class="${x.earned < x.wages ? 'minus' : ''}">${usd(x.earned - x.wages)}</b></span>`).join('')}</div>` : ''}
          ${r.pay ? `<div class="line ${r.pay.kind === 'paid' ? 'glad' : 'bad'}">${ico('bank')}<p>${r.pay.kind === 'paid' ? `Weekly payment of <b>${usd(r.pay.due)}</b> made. Thank you!` : `The payment of <b>${usd(r.pay.due)}</b> was missed.`}</p></div>` : ''}
          <div class="line">${ico('smile')}<p><b>${r.served}</b> happy shoppers</p></div>
          ${lost ? `<div class="line">${ico('sad')}<p><b>${lost}</b> left without buying</p><span class="why">${why.map(([k, i, t]) => `<span data-tip="${t}">${ico(i, 22)}<b>${r.lost[k]}</b></span>`).join('')}</span></div>` : ''}
          <div class="line tip">${ico(tip.icon)}<p>${esc(tip.text)}</p></div>
          <div class="row">${btn('morning', 'Next morning', {}, 'go')}</div>`,
      };
    },
    lock() {
      return {
        title: 'Which building should close?', icon: 'lock', fixed: true, topic: 'bank',
        html: `<p>It opens again when you catch up with ${usd(W().arrears)}.</p><div class="grid2">${W().lockable().map(({ farm, key }) => btn('lock', `${ico(keyIcon(farm, key), 30)}<span><b>${keyName(farm, key)}</b><small>${W().farms.length > 1 ? farm.def.name : `${(farm.yesterday || farm.today).sold[keyIcon(farm, key)] || 0} sold a day`}</small></span>`, { i: farm.index, key }, 'pickme')).join('')}</div>`,
      };
    },

    /* -------------------------------------------------------------- people */

    staff() {
      const f = F(), w = W(), team = f.workers, open = f.jobs().filter((j) => (j.k === 'field' || j.k === 'machine' || j.k === 'till') && !team.some((x) => f.jobKey(x.job) === f.jobKey(j) || f.jobKey(x.job2) === f.jobKey(j)));
      return {
        title: 'Your team', icon: 'farmer', topic: 'jobs',
        html: `${tabs([['team', `Team ${team.length}/${MAX_STAFF}`, 'staff'], ['hire', 'Hire', 'hire']], 'team')}${farmTabs()}
          ${team.length ? '' : `<p>Nobody works here yet.</p>`}
          <div class="people">${team.map((x) => `<button type="button" class="person" data-act="worker" data-id="${x.id}"${x.job ? '' : ' data-free'}>${face(x)}<span class="who"><b>${esc(x.name)}</b><small>${Object.keys(SKILLS).map((k) => `<span data-tip="${SKILLS[k].name}">${ico(SKILLS[k].icon, 16)}${Math.floor(x.skill[k])}</span>`).join('')}</small></span>${w.has('mood') ? `<span data-tip="${moodText(x.mood)}">${ico(x.asks || x.warned ? 'frown' : x.moodIcon, 24)}</span>` : ''}<span class="jobchip ${x.idleT > 14 && !x.manager ? 'idle' : ''}">${ico(x.idleT > 14 && !x.manager ? 'zzz' : f.jobIcon(x), 22)}<span>${x.manager ? 'Manager' : x.dayOff ? 'Day off' : x.idleT > 14 ? 'Nothing to do' : esc(jobName(f, x.job))}</span></span></button>`).join('')}</div>
          ${team.length && open.length ? `<h3>Jobs without a worker</h3><div class="chips">${open.map((j) => `<button type="button" class="chip" data-act="addWorker" data-key="${f.jobKey(j)}">${ico(j.icon, 22)}<span>${jobName(f, j)}</span><b>+</b></button>`).join('')}</div>` : ''}`,
      };
    },
    hire() {
      const f = F(), w = W(), step = currentStep(w)?.id, need = { hire1: 'field', hire2: 'shop' }[step], full = f.workers.length >= MAX_STAFF, fee = w.hireFee;
      const best = need && w.pool.reduce((a, b) => (!a || b.skill[need] > a.skill[need] ? b : a), null);
      const one = (c) => `<div class="cand"${c === best ? ' data-best' : ''}><div class="candtop">${face(c, 58)}<span><b>${esc(c.name)}</b><small data-tip="${esc(TRAITS[c.trait].info)}"><em>${TRAITS[c.trait].name}.</em> ${TRAITS[c.trait].info}</small></span></div>${skills(c)}<div class="candend"><span><b>${usd(c.wage)}</b> a day</span>${btn('hireOne', fee ? `Hire ${usd(fee)}` : 'Hire', { id: c.id, disabled: full || w.money < fee || undefined }, 'go')}</div></div>`;
      return {
        title: 'Hire someone', icon: 'farmer', topic: 'skills', wide: true,
        html: `${tabs([['team', `Team ${f.workers.length}/${MAX_STAFF}`, 'staff'], ['hire', 'Hire', 'hire']], 'hire')}${farmTabs()}
          ${full ? `<p>This farm is full. ${MAX_STAFF} workers are the most.</p>` : ''}${w.returning.length ? `<h3>They know your farm already</h3><div class="cands">${w.returning.map(one).join('')}</div><h3>New today</h3>` : ''}
          ${w.pool.length ? `<div class="cands">${w.pool.map(one).join('')}</div>` : '<p>Nobody else today.</p>'}<p class="soft">New people come every morning.</p>`,
      };
    },
    worker({ id }) {
      const w = W(), x = person(id), f = w.farmOf(x);
      if (!f) return VIEWS.staff();
      const fair = w.fair(x), fit = x.job ? x.fit(f, x.job) : 0, others = w.farms.filter((q) => q !== f);
      const moodWhy = x.wage < fair * 0.9 ? 'Wants fairer pay' : x.job && fit < 1.95 ? 'The job does not suit them' : x.mood < 40 ? 'Needs a rest' : x.job && fit >= 3 ? 'Loves this job' : '';
      return {
        title: esc(x.name), pic: face(x, 52), topic: 'skills',
        html: `<p class="trait"><b>${TRAITS[x.trait].name}.</b> ${TRAITS[x.trait].info}. <span class="nowrap">${usd(x.wage)} a day.</span></p>
          ${x.asks ? `<div class="line bad">${ico('coin')}<p>${esc(x.name)} has become better and asks for <b>${usd(x.asks)}</b> a day.</p>${btn('raise', 'Yes', { id, yes: 1 }, 'small go')}${btn('raise', 'No', { id }, 'small')}</div>` : ''}
          ${x.warned ? `<div class="line bad">${ico('frown')}<p>Thinks about leaving. Give a day off, a raise or a better job.</p>${x.wage < fair && !x.asks ? btn('bonus', `Pay ${usd(fair)}`, { id }, 'small go') : ''}</div>` : ''}
          ${skills(x, true)}
          <div class="facts">${w.has('mood') ? `<div>${ico(x.moodIcon, 28)}<span><b>${moodText(x.mood)}</b><small>${moodWhy}</small></span></div>` : ''}
            <div>${ico(f.jobIcon(x), 28)}<span><b>${x.manager ? 'Manager' : esc(jobName(f, x.job))}</b><small>${x.job ? fitWord(fit) : x.manager ? 'Keeps the farm steady' : 'A fixed job is faster'}</small></span>${x.job ? ico(fitIcon(fit), 26) : ''}</div>
            ${x.job && (w.day > 3 || w.tut.skipped) ? `<div>${ico(f.jobs().find((j) => f.jobKey(j) === f.jobKey(x.job2))?.icon || 'auto', 28)}<span><b>${x.job2 ? jobName(f, x.job2) : 'No second job'}</b><small>For quiet moments</small></span>${btn('assign2', 'Choose', { id }, 'small')}</div>` : ''}</div>
          <div class="row wrap">${btn('assign', 'Give a job', { id }, 'go')}</div>
          ${w.has('mood') ? `<div class="row wrap quiet">${btn('dayOff', x.dayOff ? 'Work today' : w.phase === 'morning' ? 'Day off today' : 'Go home early', { id }, 'small')}${x.manager ? btn('demote', 'Stop being manager', { id }, 'small') : btn('promote', `Make manager (${usd(x.wage * 1.4)} a day)`, { id }, 'small')}${others.map((q) => btn('move', x.moveTo === q.index ? `Moves to ${q.def.name} tonight` : `Move to ${q.def.name}`, { id, i: q.index }, `small ${x.moveTo === q.index ? 'on' : ''}`)).join('')}${btn('letGo', 'Let go', { id }, 'small')}</div>` : ''}`,
      };
    },
    letGo({ id }) { const x = person(id); return { title: `Let ${esc(x.name)} go?`, pic: face(x), html: `<p>${esc(x.name)} gets one last day of pay (${usd(x.wage)}) and leaves.</p><div class="row">${btn('back', 'Keep')}${btn('letGoYes', 'Let go', { id }, 'danger')}</div>` }; },
    addWorker({ key }) {
      const f = F(), j = f.findJob(key.includes(':') && !key.startsWith('shelf:') ? key : f.jobKey(f.jobFor(key))), k = f.jobKey(j);
      const list = [...f.workers].sort((a, b) => b.fit(f, j) - a.fit(f, j));
      return {
        title: `Who works here?`, icon: j.icon, topic: 'jobs',
        html: `<p><b>${jobName(f, j)}.</b> The best fits come first.</p><div class="people">${list.map((x) => { const v = x.fit(f, j); return `<button type="button" class="person" data-act="pickWorker" data-id="${x.id}" data-key="${k}">${face(x)}<span class="who"><b>${esc(x.name)}</b><small>Now: ${x.manager ? 'Manager' : esc(jobName(f, x.job))}</small></span><span class="jobchip">${ico(fitIcon(v), 26)}<span>${f.jobKey(x.job) === k ? 'Works here' : fitWord(v)}</span></span></button>`; }).join('')}</div>${list.length ? '' : '<p>Nobody works on this farm yet.</p>'}<div class="row">${btn('hire', 'Hire someone new')}</div>`,
      };
    },

    /* ----------------------------------------------------------- buildings */

    building({ key }) {
      const f = F(), w = W(), b = f.building(key), type = keyIcon(f, key), make = !key.startsWith('shelf:') && key !== 'till', day = f.yesterday || f.today;
      if (!b) return VIEWS.board();
      const here = f.workers.filter((x) => f.jobKey(x.job) === f.jobKey(f.jobFor(key))), h = make ? f.holdBack(type) : null, s = make ? shortage(f, type) : null, made = day.made[type] || 0, max = make ? f.capacity(type) : 0;
      const why = b.locked ? 'The bank has locked it.' : !make ? '' : h.why === 'carry' ? 'Goods pile up here. Someone has to carry them away.' : h.why === 'feed' || h.why === 'short' ? `It often waits for ${GOODS[h.needs]}: ${s.why}.` : (day.missed[type] || 0) > 3 ? `It runs all day, but people want more.` : 'It keeps up well.';
      const lv = f.upLevel(key), opts = w.has('board') && !b.locked ? f.options(key) : [];
      const stat = make ? `<div class="meter" data-tip="Made yesterday, and the most it could make"><i style="width:${clamp(made / max * 100, 0, 100)}%"></i></div><p><b>${made}</b> made yesterday, up to <b>${max}</b> a day. ${why}${s?.fix && ['addWorker', 'bank'].includes(s.fix.act) && s.fix.key !== undefined || h.why === 'locked' ? ` ` : ''}</p>`
        : key === 'till' ? `<p><b>${day.served}</b> shoppers paid yesterday, <b>${day.lost.queue}</b> gave up in line.</p>` : `<p><b>${day.sold[type] || 0}</b> sold yesterday, <b>${day.missed[type] || 0}</b> missing. Holds ${b.cap}.</p>`;
      const box = (l, i) => { const got = f.ups[key]?.[i]; return `<div class="level"><small>Level ${i + 1}${got ? '' : ': choose one'}</small><div class="grid2">${l.map((o) => { const cost = f.upCost(key, i, o.id), mine = got === o.id; return `<button type="button" class="opt ${mine ? 'mine' : ''}" data-act="upgrade" data-key="${key}" data-level="${i}" data-id="${o.id}"${mine || w.money < cost ? ' disabled' : ''}><b>${o.name}</b><small>${o.info}</small><span>${mine ? '✓ Chosen' : got ? `Change ${usd(cost)}` : usd(cost)}</span></button>`; }).join('')}</div></div>`; };
      const feeds = make && s?.fix?.act === 'building' && s.fix.key !== key;
      return {
        title: keyName(f, key), icon: type, topic: 'upgrades',
        html: `${stat}${feeds && w.has('board') ? `<div class="row left">${btn('building', `Go to the ${keyName(f, s.fix.key).toLowerCase()}`, { key: s.fix.key }, 'small')}</div>` : ''}${b.locked ? `<div class="row">${btn('bank', 'Go to the bank', {}, 'go')}</div>` : ''}
          ${w.has('staff') && !b.locked ? `<div class="line">${here.length ? here.map((x) => `<button type="button" class="mini" data-act="worker" data-id="${x.id}" aria-label="${esc(x.name)}">${face(x, 36)}</button>`).join('') + `<p>${here.map((x) => esc(x.name)).join(', ')}</p>` : `${ico('farmer')}<p>No fixed worker here.</p>`}${btn('addWorker', here.length ? 'Change' : 'Add worker', { key }, `small ${here.length ? '' : 'go'}`)}</div>` : ''}
          ${opts.length ? `<h3>Improve it</h3>${lv < 3 ? box(opts[lv], lv) : ''}${lv ? `${opts.slice(0, lv).map((l, i) => box(l, i)).reverse().join('')}` : ''}${lv < 2 ? `<p class="soft">${2 - lv} more ${lv === 1 ? 'level' : 'levels'} after this.</p>` : ''}` : ''}`,
      };
    },
    pad({ key }) {
      const f = F(), p = f.pads.find((x) => x.id === key);
      if (!p) return VIEWS.building({ key });
      const m = f.def.machines[key], what = m ? `Makes ${GOODS[m.makes]}${m.needs.length ? ` from ${m.needs.map((t) => GOODS[t]).join(' and ')}` : ' by itself'}. Sells for ${usd(f.price(m.makes))}.` : key === 'dock' ? 'Trucks stop here and pay extra for full orders.' : key === 'sprinkler' ? 'Waters every field, so nobody has to fetch water.' : `Grows ${GOODS[key]} to sell for ${usd(f.price(key))}.`;
      const keep = reserve(W()), risky = W().has('bank') && W().money - p.remaining < keep;
      return { title: p.def.label, icon: p.def.icon, topic: 'goal', html: `<p>${what}</p>${risky ? `<div class="line bad">${ico('bank')}<p>Careful: you need about ${usd(keep)} for the next payment.</p></div>` : ''}<div class="row">${btn('close', 'Not now')}${btn('buyPad', `Build ${usd(p.remaining)}`, { key, disabled: W().money < p.remaining || undefined }, 'go')}</div>` };
    },

    /* --------------------------------------------------------------- board */

    board() {
      const f = F(), day = f.yesterday || f.today, types = Object.keys(f.shelves), worst = mostMissed(f, day)?.type || types[0], top = Math.max(8, ...types.map((t) => day.want[t] || 0));
      // Where an upgrade really helps: the cause of the shortage, or else the first field.
      const cause = shortage(f, worst)?.key, best = types.find((t) => f.keyOf(t) === cause) || types[0];
      const row = (t) => {
        const want = day.want[t] || 0, sold = day.sold[t] || 0, miss = day.missed[t] || 0, dear = day.pricey[t] || 0, s = miss > 3 ? shortage(f, t) : null, w = (n) => `width:${n / top * 100}%`;
        return `<div class="brow"><button type="button" class="bmain" data-act="building" data-key="${f.keyOf(t)}"${t === best ? ' data-short' : ''}>${ico(t, 32)}<span class="who"><b>${cap(GOODS[t])}</b><span class="stackbar" data-tip="Wanted ${want}, sold ${sold}, missing ${miss}, too expensive ${dear}"><i class="g" style="${w(sold)}"></i><i class="r" style="${w(miss)}"></i><i class="y" style="${w(dear)}"></i></span></span><span class="nums"><b>${sold}</b> of ${want}</span></button>
          ${s ? `<div class="bwhy"><span>${ico('noshelf', 18)} <b>${miss} missing:</b> ${s.why}</span>${s.fix ? btn('fix', s.fix.label, { fix: s.fix.act, key: s.fix.key, farm: f.index }, 'small go') : ''}</div>` : dear > 5 ? `<div class="bwhy"><span>${ico('tag', 18)} <b>${dear}</b> found it too expensive</span>${btn('prices', 'Prices', {}, 'small')}</div>` : ''}</div>`;
      };
      const h = W().history.slice(-7), peak = Math.max(1, ...h.map((d) => d.earned));
      return {
        title: f.yesterday ? "Yesterday's sales" : "Today's sales", icon: 'board', topic: 'upgrades',
        html: `${farmTabs()}<p class="legend"><i class="g"></i>sold <i class="r"></i>missing <i class="y"></i>too expensive</p>${types.map(row).join('')}
          ${day.lost.queue > 3 ? `<div class="line">${ico('clock')}<p><b>${day.lost.queue}</b> shoppers gave up in line.</p>${btn('building', 'Register', { key: 'till' }, 'small go')}</div>` : ''}
          ${h.length > 1 ? `<h3>Earned per day</h3><div class="spark">${h.map((d) => `<span data-tip="Day ${d.day}: earned ${usd(d.earned)}, wages ${usd(d.wages)}"><i style="height:${Math.max(4, d.earned / peak * 46)}px"></i><small>${d.day}</small></span>`).join('')}</div>` : ''}`,
      };
    },

    /* ----------------------------------------------------- stars and prices */

    stars() {
      const f = F(), w = W(), day = w.phase === 'day' ? f.today : f.yesterday || f.today;
      return {
        title: 'Your stars', icon: 'star', topic: 'stars',
        html: `${tabs([['stars', 'Stars', 'stars'], ['prices', 'Prices', 'prices']], 'stars')}${farmTabs()}
          <div class="bigstars">${bigStars(f.rep)}<b>${f.rep.toFixed(1)}</b></div>
          <div class="line glad">${ico('heart')}<p><b>${day.served}</b> served. Quick service earns stars.</p></div>
          <div class="line">${ico('sad')}<p><b>${day.lost.empty + day.lost.queue + day.lost.price}</b> left with nothing. That costs stars.</p><span class="why">${[['empty', 'noshelf', 'Empty shelf'], ['queue', 'clock', 'Long line'], ['price', 'tag', 'Too expensive']].map(([k, i, t]) => `<span data-tip="${t}">${ico(i, 22)}<b>${day.lost[k]}</b></span>`).join('')}</span></div>
          <p>More stars bring more shoppers, and they accept higher prices.</p>
          ${w.day > 4 || w.tut.skipped ? `<h3>Win more shoppers</h3>${Object.entries(PROMOS).map(([id, p]) => { const cost = f.promoCost(id), on = f.promo[id] >= w.day, when = w.phase === 'morning' ? p.info.replace('Tomorrow', 'Today').replace('next 2 days', 'next 2 days') : p.info; return `<div class="line">${ico(p.icon)}<p><b>${p.name}.</b> ${when}</p>${on ? '<b class="plus">Planned</b>' : btn('promo', cost ? usd(cost) : 'Do it', { id, disabled: w.money < cost || undefined }, 'small go')}</div>`; }).join('')}` : ''}`,
      };
    },
    prices() {
      const f = F(), first = !W().marks.has('priced');
      const word = (r) => (r < 0.08 ? ['smile', 'Fine for everyone'] : r < 0.3 ? ['meh', 'Some will leave'] : ['frown', 'Many will leave']);
      return {
        title: 'Your prices', icon: 'tag', topic: 'prices',
        html: `${tabs([['stars', 'Stars', 'stars'], ['prices', 'Prices', 'prices']], 'prices')}${farmTabs()}
          <p>The face shows what shoppers think with your ${f.rep.toFixed(1)} stars.</p>
          ${Object.keys(f.shelves).map((t) => `<div class="prow">${ico(t, 32)}<div class="seg">${PRICES.map((p, i) => { const [ic, tip] = word(f.refusal(t, i)); return `<button type="button" data-act="price" data-type="${t}" data-i="${i}" class="${f.priceLevel(t) === i ? 'on' : ''}" data-tip="${p.name}: ${tip}"><small>${p.name}</small><b>${usd(f.price(t, i))}</b>${ico(ic, 20)}</button>`; }).join('')}</div></div>`).join('')}
          ${first ? '<p class="soft">You can change prices whenever you like.</p>' : '<p class="soft">Low prices bring more people who also buy more. Only useful with full shelves.</p>'}`,
      };
    },

    /* ---------------------------------------------------------------- bank */

    bank() {
      const w = W();
      return {
        title: 'The bank', pic: `<i data-who="penny" data-sz="48"></i>`, topic: 'bank',
        html: `${w.has('loans') && w.nextFarm !== null ? tabs([['pay', 'Payments', 'bank'], ['farm', 'New farm', 'loans']], 'pay') : ''}
          ${w.arrears ? `<div class="line bad">${ico('sad')}<p>You owe <b>${usd(w.arrears)}</b> from before${w.farms.some((f) => f.machines.some((m) => m.locked) || Object.values(f.plots).some((p) => p.locked)) ? '. Pay it and your building opens again' : ''}.</p>${btn('extra', w.money >= w.arrears ? 'Catch up' : `Pay ${usd(w.money)}`, { amount: w.arrears, disabled: !w.money || undefined }, 'small go')}</div>` : ''}
          ${w.due ? payLine(w, true) : `<div class="line glad">${ico('trophy')}<p>No debts at all. Wonderful!</p></div>`}
          ${w.loans.length ? `<h3>Your loans</h3>${w.loans.map((l) => `<div class="loan">${ico(w.farms[l.farm]?.def.order[0] || 'deed', 30)}<span class="who"><b>${w.farms[l.farm]?.def.name || 'Farm'}</b><small>${usd(l.owed)} left, ${usd(w.weeklyOf(l))} a week for ${l.weeks} ${l.weeks === 1 ? 'week' : 'weeks'}</small></span></div>${w.arrears ? '' : `<div class="row left">${[...new Set([200, 1000, Math.floor(Math.max(0, w.money - reserve(w)))])].filter((n) => n > 0 && n <= w.money).slice(0, 3).map((n, i, a) => btn('extra', `${i === a.length - 1 && n !== 200 && n !== 1000 ? 'All I can spare: ' : 'Pay '}${usd(Math.min(n, Math.ceil(l.owed / BANK.early)))}`, { amount: n, farm: l.farm }, 'small')).join('')}</div>`}`).join('')}<p class="soft">Paying early makes every week cheaper, and each $100 clears $${Math.round(BANK.early * 100)}. But money at the bank cannot build anything.</p>` : ''}
          ${w.loans.length ? (w.rules.harsh ? `<h3>If you miss a payment</h3><ol class="steps"><li data-tip="It moves to next week">${ico('coin', 24)}<span>Once: a small fee</span></li><li>${ico('lock', 24)}<span>Twice in a row: one building closes</span></li><li>${ico('deed', 24)}<span>${w.farms.length > 1 ? 'Three in a row: the newest farm is gone' : 'Three in a row: a longer loan. This farm is always yours'}</span></li></ol>` : '<p>Miss a payment and it simply moves to next week. Nothing is ever taken.</p>') : ''}`,
      };
    },
    loans() {
      const w = W(), i = w.nextFarm;
      if (i === null) return VIEWS.bank();
      const def = FARMS[LANDS[w.valley % 4][i]], sells = def.order.map((t) => ico(t, 24)).join('');
      const one = (kind) => { const o = w.offer(kind), c = forecast(w, o); return `<div class="loancard"><b>${o.name}</b><dl><dt>You pay now</dt><dd>${usd(o.down)}</dd><dt>Every week</dt><dd>${usd(o.weekly)}</dd><dt>For</dt><dd>${o.weeks} weeks</dd></dl><p>To cover this and its wages, the farm must earn about <b>${usd(c.need)} a day</b>. That usually takes <b>${c.days} days</b>.</p>${btn('buyFarm', `Pay ${usd(o.down)}`, { kind, disabled: w.money < o.down || w.arrears > 0 || undefined }, 'go')}</div>`; };
      const start = forecast(w, w.offer('small')).start;
      return {
        title: w.lost ? `Buy back ${def.name}` : def.name, icon: 'deed', topic: 'farms', wide: true,
        html: `${tabs([['pay', 'Payments', 'bank'], ['farm', 'New farm', 'loans']], 'farm')}<div class="line">${sells}<p>${w.lost ? 'Everything you built is still there, and it costs less than before.' : { trucks: 'Trucks pay extra for full orders.', drought: 'It is dry here. Fields need water.', buses: 'Buses bring many shoppers at once.' }[def.challenge] || 'A calm farm with cows.'}</p></div>
          <div class="grid2">${one('large')}${one('small')}</div>${w.arrears ? '<p>First pay what you missed.</p>' : `<p class="soft">Keep another ${usd(start)} for its first buildings and workers. It loses money at the beginning.</p>`}`,
      };
    },

    /* ---------------------------------------------------------- everything else */

    me() {
      const w = W();
      return { title: 'You', icon: 'boots', topic: 'controls', html: `<p>Small helps for your own hands. Good workers matter more.</p>${Object.entries(PERSONAL).map(([id, p]) => { const l = w.up[id], c = p.cost[l]; return `<div class="line">${ico({ speed: 'boots', carry: 'basket', harvest: 'hand' }[id], 30)}<p><b>${p.name}</b><br><small>${p.info}</small> <span class="pips">${p.cost.map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span></p>${c === undefined ? '<b class="plus">Done</b>' : btn('personal', usd(c), { id, disabled: w.money < c || undefined }, 'small go')}</div>`; }).join('')}` };
    },
    help({ id }) {
      const list = HELP.filter((h) => !h.feature || W().has(h.feature)), h = list.find((x) => x.id === id);
      if (!h) return { title: 'How to play', icon: 'trophy', badge: `Version ${VERSION}`, html: `<div class="grid2 topics">${list.map((x) => btn('help', `${ico(x.icon, 28)}<b>${x.name}</b>`, { id: x.id }, 'pickme')).join('')}</div>` };
      return { title: h.name, html: `<div class="helppic">${ico(h.icon, 92)}</div><p class="big">${h.text}</p><div class="row">${btn('helpAll', 'All topics')}${h.show ? btn('showUi', 'Show me', { sel: h.show }, 'go') : ''}</div>` };
    },
    menu() {
      const w = W();
      return { title: 'Menu', icon: 'deed', badge: `Version ${VERSION}`, html: `<div class="menu">${btn('mute', audio.muted ? 'Turn sound on' : 'Turn sound off')}${btn('feedback', 'Send feedback')}${btn('help', 'How to play')}${w.tut.skipped ? '' : btn('skipAsk', 'Skip the tutorial')}${w.won ? btn('valley', 'Move to a new valley', {}, 'go') : ''}${btn('resetAsk', 'Start over', {}, 'danger')}</div><p class="soft">${w.rules.name} difficulty${w.valley ? `, valley ${w.valley + 1}` : ''}. Your game saves itself.</p>` };
    },
    skipAsk() { return { title: 'Skip the tutorial?', icon: 'star', html: `<p>Every part of the game opens at once. The first payment comes on the evening of day 10.</p><div class="row">${btn('back', 'Keep learning')}${btn('skip', 'Skip it', {}, 'go')}</div>` }; },
    resetAsk() { return { title: 'Start over?', icon: 'sad', html: `<p>This erases this game: money, farms and workers. It cannot be undone. Version 1 is not touched.</p><div class="row">${btn('back', 'Keep playing')}${btn('reset', 'Erase and start over', {}, 'danger')}</div>` }; },
    valley() {
      const w = W(), list = w.everyone().sort((a, b) => sum(b) - sum(a));
      return { title: 'A new valley', icon: 'trophy', html: `<p>You start again with new land and a stricter bank. One worker comes along. Who?</p><div class="people scroll">${list.map((x) => `<button type="button" class="person" data-act="bring" data-id="${x.id}">${face(x)}<span class="who"><b>${esc(x.name)}</b><small>${TRAITS[x.trait].name}</small></span><span class="jobchip">${Object.keys(SKILLS).map((k) => `${ico(SKILLS[k].icon, 18)}${Math.floor(x.skill[k])} `).join('')}</span></button>`).join('')}</div><div class="row">${btn('close', 'Stay here')}</div>` };
    },
    letter({ id, farm }) {
      const l = LETTERS[id], fill = (t) => esc(t.replace('{farm}', farm || '')), end = id === 'ending';
      return { title: fill(l.title), pic: `<i data-who="${l.who}" data-sz="56"></i>`, cls: 'letter', fixed: true, html: `${l.body.map((t) => `<p>${fill(t)}</p>`).join('')}<div class="row">${end ? btn('valley', 'A new valley') : ''}${btn('letterOk', l.button, {}, 'go')}</div>` };
    },
    feedback() {
      return { title: 'Your feedback', icon: 'heart', html: `<label for="fbText">Where did you get stuck? What was fun, boring or broken?</label><textarea id="fbText" rows="5" maxlength="4000"></textarea><p class="details"><b>Added to your message:</b> <span id="fbInfo">${esc(app.feedbackInfo())}</span></p><p id="fbDone" role="status" aria-live="polite" hidden></p><div class="row">${navigator.share && matchMedia('(pointer: coarse)').matches ? btn('fbShare', 'Share') : ''}${btn('fbCopy', 'Copy feedback', {}, 'go')}</div>` };
    },
  };
  const sum = (x) => x.skill.field + x.skill.kitchen + x.skill.shop;
  const bigStars = (r) => [1, 2, 3, 4, 5].map((i) => { const k = clamp(r - i + 1, 0, 1); return `<span class="bs"><i data-ic="starOff" data-sz="38"></i><span style="width:${k * 100}%"><i data-ic="star" data-sz="38"></i></span></span>`; }).join('');
  function payLine(w, big) {
    const t = w.track, words = { ok: 'You are on track', tight: 'It will be close', short: 'Not enough yet' }[t];
    return `<div class="pay ${t}">${big ? `<div class="paybig"><span>Next payment</span><b>${usd(w.due)}</b><span>${days(w.daysLeft)}</span></div>` : `<div class="payrow">${ico('bank')}<p>Payment of <b>${usd(w.due)}</b> ${days(w.daysLeft)}</p><b>${words}</b></div>`}<div class="meter"><i style="width:${clamp(w.money / w.due * 100, 0, 100)}%"></i></div>${big ? `<p><b>${words}.</b> You have ${usd(w.money)}${w.history.length ? ` and keep about ${usd(Math.max(0, w.dailyProfit))} a day` : ''}.</p>` : ''}</div>`;
  }

  /* ------------------------------------------------------------------ actions */

  const ACTIONS = {
    close: () => close(), back: () => back(),
    start: (d) => app.start({ mode: d.mode, valley: +d.valley || 0, skip: !!$('skipTut')?.checked }),
    startDay: () => { close(true); app.startDay(); },
    morning: () => { if (W().morning()) { app.save(); app.nextCard(); } },
    lock: (d) => { W().lock(W().farms[+d.i], d.key); app.save(); swap('evening'); },
    letterOk: () => app.nextCard(),
    farm: (d) => { farmAt = +d.i; render(); },
    staff: () => swap('staff'), hire: () => swap('hire'), bank: () => { W().mark('openBank'); swap('bank'); }, loans: () => swap('loans'),
    stars: () => swap('stars'), prices: () => swap('prices'), board: () => swap('board'),
    worker: (d) => push('worker', { id: d.id }),
    hireOne: (d) => { const x = W().hire(+d.id, F()); if (x) { audio.fanfare(); app.save(); swap('worker', { id: x.id }); } },
    assign: (d) => app.assign(person(d.id), false), assign2: (d) => app.assign(person(d.id), true),
    raise: (d) => { W().answerRaise(person(d.id), !!d.yes); done(); },
    bonus: (d) => { const x = person(d.id); x.asks = W().fair(x); W().answerRaise(x, true); done(); },
    dayOff: (d) => { const x = person(d.id); x.dayOff = !x.dayOff; if (x.dayOff) x.drop(W().farmOf(x)); done(); },
    promote: (d) => { W().promote(person(d.id)); done(); }, demote: (d) => { W().demote(person(d.id)); done(); },
    move: (d) => { const x = person(d.id); x.moveTo = x.moveTo === +d.i ? null : +d.i; done(); },
    letGo: (d) => push('letGo', { id: d.id }), letGoYes: (d) => { W().letGo(person(d.id)); app.save(); swap('staff'); },
    addWorker: (d) => push('addWorker', { key: d.key }),
    pickWorker: (d) => { F().assign(person(d.id), d.key); audio.upgrade(); app.save(); back(); },
    building: (d) => push('building', { key: d.key }),
    upgrade: (d) => { if (F().upgrade(d.key, +d.level, d.id)) { audio.upgrade(); done(); } },
    buyPad: (d) => { const f = F(), p = f.pads.find((x) => x.id === d.key); if (f.buyPad(d.key)) { app.save(); close(true); app.look({ x: p.x, y: p.y, h: 90, farm: f.index }, 1.6); } },
    price: (d) => { F().level[d.type] = +d.i; W().mark('priced'); done(); },
    stockUp: (d) => { if (W().stockUp(+(d.day ?? d.id))) { audio.upgrade(); done(); } },
    promo: (d) => { if (F().startPromo(d.id)) { audio.upgrade(); done(); } },
    extra: (d) => { if (W().payExtra(+d.amount, d.farm === undefined ? undefined : +d.farm)) { audio.upgrade(); app.save(); if (!app.nextCard(true)) render(); } },
    buyFarm: (d) => { if (W().openFarm(d.kind)) { audio.fanfare(); app.save(); app.nextCard(); } },
    personal: (d) => { if (W().buyPersonal(d.id)) { audio.upgrade(); done(); } },
    help: (d) => push('help', { id: d.id }), helpAll: () => swap('help', {}),
    showUi: (d) => { close(true); app.point(d.sel); },
    showSpot: (d) => { const a = advice(W()).find((x) => x.id === d.id); close(true); if (a) app.look({ ...a.spot, farm: a.farm }); },
    fix: (d) => fix({ act: d.fix, key: d.key, id: d.id }, +d.farm),
    mute: () => { app.toggleMute(); render(); }, feedback: () => push('feedback'),
    skipAsk: () => push('skipAsk'), skip: () => { W().skipTutorial(); app.save(); close(); },
    resetAsk: () => push('resetAsk'), reset: () => app.reset(),
    valley: () => swap('valley'), bring: (d) => { app.bring = person(d.id).pack(); swap('newgame', { valley: W().valley + 1 }); },
    fbCopy: () => app.copyFeedback(), fbShare: () => app.shareFeedback(),
  };
  /** Runs the fix attached to a piece of advice. */
  function fix(x, farm) {
    if (Number.isInteger(farm)) farmAt = farm;
    if (x.act === 'pad') { push('pad', { key: x.key }); return; }
    if (x.act === 'bank') W().mark('openBank');
    push(x.act, { key: x.key, id: x.id });
  }

  /* --------------------------------------------------------------- the machine */

  function hydrate(root) {
    for (const i of root.querySelectorAll('[data-ic]')) i.replaceWith(iconCanvas(i.dataset.ic, +i.dataset.sz));
    for (const i of root.querySelectorAll('[data-face]')) { const x = person(i.dataset.face); i.replaceWith(faceCanvas(x.look, +i.dataset.sz, x.mood < 25)); }
    for (const i of root.querySelectorAll('[data-who]')) i.replaceWith(faceCanvas(PEOPLE[i.dataset.who].look, +i.dataset.sz));
  }
  function render(fresh) {
    const { name, args } = stack[stack.length - 1], v = VIEWS[name](args), y = card.querySelector('.body')?.scrollTop || 0, f = document.activeElement, was = card.contains(f) && { ...f.dataset };
    card.className = `card ${v.wide ? 'wide' : ''} ${v.cls || ''}`;
    card.innerHTML = `<header>${stack.length > 1 ? '<button class="close back" type="button" data-act="back" aria-label="Back">&#8249;</button>' : ''}${v.pic || (v.icon ? ico(v.icon, 34) : '')}<h2 id="sheetTitle" tabindex="-1">${v.title}</h2>${v.badge ? `<span class="badge">${v.badge}</span>` : ''}${['newgame', 'letter', 'evening', 'morning', 'help', 'feedback', 'menu'].includes(name) ? '' : `<span class="wallet">${usd(W().money)}</span>`}${v.topic && name !== 'help' ? `<button class="close q" type="button" data-act="help" data-id="${v.topic}" aria-label="Help">?</button>` : ''}${v.fixed ? '' : '<button class="close" type="button" data-act="close" aria-label="Close">&times;</button>'}</header><div class="body">${v.html}</div>`;
    hydrate(card);
    card.querySelector('.body').scrollTop = fresh ? 0 : y;
    const again = was && was.act && [...card.querySelectorAll('[data-act]')].find((b) => !b.disabled && Object.keys(was).every((k) => b.dataset[k] === was[k]));
    (again || $('sheetTitle')).focus({ preventScroll: true });
  }
  function open(name, args = {}) {
    if (sheet.hidden) { lastFocus = document.activeElement; audio.click(); }
    if (!stack.length) farmAt = Number.isInteger(args.farm) ? args.farm : W().farm.index;
    stack = [{ name, args }];
    sheet.hidden = false;
    app.onOpen();
    if (name === 'stars') W().mark('openStars');
    if (name === 'board') W().mark('openBoard');
    if (name === 'bank') W().mark('openBank');
    render(true);
    if (name === 'feedback') $('fbText').focus();
  }
  function push(name, args = {}) { if (sheet.hidden) { open(name, { farm: farmAt, ...args }); return; } stack.push({ name, args }); render(true); if (name === 'feedback') $('fbText').focus(); }
  function swap(name, args = {}) { stack[stack.length - 1] = { name, args }; if (name === 'stars') W().mark('openStars'); render(true); }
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

  return { open, push, close, fix, render, fixed, hydrate, jobName, fitIcon, fitWord, get isOpen() { return !sheet.hidden; }, get top() { return stack[stack.length - 1]?.name; }, set farm(i) { farmAt = i; } };
}
