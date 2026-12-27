// Boot, game loop, input, camera, the HUD around the farm, guidance and saving.

import { audio } from './audio.js';
import { World, FARM_H, FARM_W, readable } from './world.js';
import { clamp, dist, lerp, setPixelScale } from './entities.js';
import { DAY, VERSION } from './rules.js';
import { PEOPLE } from './texts.js';
import { advice } from './advice.js';
import { advanceTutorial, currentStep, currentTip } from './tutorial.js';
import { createUI, faceCanvas, iconCanvas, usd } from './ui.js';

/* Version 1 lives at the same web address, so every key here has its own name. */
const SAVE_KEY = 'sunny-acres-2-save';
const MUTE_KEY = 'sunny-acres-2-muted';
const $ = (id) => document.getElementById(id);

/* Storage can throw (private windows, blocked cookies); the game still runs without it. */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* not saved */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* nothing to remove */ } },
};
/** The saved world, or null for a new game. A damaged save must never stop the game. */
function loadWorld() {
  try { const s = JSON.parse(store.get(SAVE_KEY)); return readable(s) ? new World(s) : null; } catch { return null; }
}
let world = loadWorld(), fresh = !world;
if (fresh) world = new World(null);
const save = () => { if (!fresh) store.set(SAVE_KEY, JSON.stringify(world.serialize())); };

/* ------------------------------------------------------------------ canvas */

const canvas = $('game');
const ctx = canvas.getContext('2d', { alpha: false });
const cam = { x: world.player.x, y: world.player.y, scale: 1 };
const view = { x: 0, y: 0, w: 1, h: 1 };
let vw = 0, vh = 0, dpr = 1;
const overview = { x: 0, y: 0, scale: 1 };       // the view while choosing a job
/** Extra view above the farm, in world units, so a phone's HUD never hides the machines there. */
let headroom = 0;

function resize(force) {
  const w = window.innerWidth, h = window.innerHeight, d = window.devicePixelRatio || 1;
  if (w === vw && h === vh && d === dpr && !force) return;
  if (w !== vw || h !== vh || d !== dpr) {
    vw = w; vh = h; dpr = d;
    // Backing store in physical pixels keeps everything sharp on Retina displays.
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
  }
  // Show roughly 1180 x 730 world units, or one whole farm while choosing a job.
  if (assigning) {
    const js = assigning.farm.jobs(), xs = js.map((j) => j.x), ys = js.map((j) => j.y), [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    overview.x = (l + r) / 2; overview.y = (t + b) / 2;
    overview.scale = Math.min((vw - 84) / Math.max(300, r - l), (vh - (vh > 500 ? 330 : 235)) / Math.max(200, b - t), 1);
  }
  cam.scale = assigning ? overview.scale : Math.max(Math.min(vw / 1180, vh / 730), vw / 1900, vh / FARM_H, 0.55);
  headroom = (vw <= 620 ? 175 : vh <= 500 ? 55 : 0) / cam.scale;
  setPixelScale(cam.scale * dpr);
}

/* ------------------------------------------------------------------- input */

const keys = new Set();
const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0, moved: false, at: 0 };
const STICK_R = 62, TAP = 11;
const DIRS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

addEventListener('keydown', (e) => {
  audio.unlock();
  if (e.target.id === 'fbText' && e.code !== 'Escape') return;     // typing, not playing
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Escape') { if (assigning) endAssign(); else if (ui.isOpen && !ui.fixed()) ui.close(); return; }
  if (e.repeat) { if (DIRS[e.code] && !ui.isOpen) e.preventDefault(); return; }
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (ui.isOpen || assigning) return;
  if (e.code === 'Space') { e.preventDefault(); togglePause(); return; }
  if (/^Digit[1-4]$/.test(e.code)) { travel(+e.code[5] - 1); return; }
  if (DIRS[e.code]) { keys.add(e.code); e.preventDefault(); }
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'Space' && !ui.isOpen && e.target.tagName === 'BUTTON') e.preventDefault();
  // macOS never sends keyup for letters released while Cmd is held.
  if (e.key === 'Meta') keys.clear();
});
const dropInput = () => { keys.clear(); stick.id = null; canvas.classList.remove('dragging'); };
addEventListener('blur', dropInput);

canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  if (e.button !== 0 || stick.id !== null) return;
  Object.assign(stick, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false, at: performance.now() });
  try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick.id) {
    if (e.pointerType === 'mouse' && stick.id === null) canvas.style.cursor = hit(e.clientX, e.clientY) ? 'pointer' : '';
    return;
  }
  const px = stick.x, py = stick.y;
  stick.x = e.clientX; stick.y = e.clientY;
  if (!stick.moved && Math.hypot(stick.x - stick.x0, stick.y - stick.y0) > TAP) { stick.moved = true; canvas.classList.add('dragging'); }
  // While time stands still, dragging looks around instead of walking.
  if (stick.moved && !world.running) { cam.x -= (stick.x - px) / cam.scale; cam.y -= (stick.y - py) / cam.scale; focus = null; free = true; return; }
  // The base trails a long drag, so reversing direction is always immediate.
  const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy);
  if (d > STICK_R) { stick.x0 = stick.x - dx / d * STICK_R; stick.y0 = stick.y - dy / d * STICK_R; }
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(t, (e) => {
    if (e.pointerId !== stick.id) return;
    // A short press that never moved is a tap on something, not a walk.
    if (t === 'pointerup' && !stick.moved && performance.now() - stick.at < 600) tap(e.clientX, e.clientY, e.pointerType !== 'mouse');
    stick.id = null; canvas.classList.remove('dragging');
  });
}
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('pointerup', () => audio.unlock());

function readInput() {
  let x = 0, y = 0;
  for (const k of keys) { x += DIRS[k][0]; y += DIRS[k][1]; }
  x = clamp(x, -1, 1); y = clamp(y, -1, 1);
  if (stick.id !== null && stick.moved && !x && !y) {
    x = (stick.x - stick.x0) / STICK_R; y = (stick.y - stick.y0) / STICK_R;
    const d = Math.hypot(x, y);
    if (d < 0.16) x = y = 0;
    else { const k = Math.min(1, d * 1.35) / d; x *= k; y *= k; }
  }
  const d = Math.hypot(x, y);
  if (d > 1) { x /= d; y /= d; }
  if (d > 0.1) focus = null;
  world.input.x = x; world.input.y = y;
}

/** What is under a point on the screen: a worker, a building or a building site. */
function hit(sx, sy, touch) {
  if (!world.has('staff') || assigning) return null;
  const x = view.x + sx / cam.scale, y = view.y + sy / cam.scale, f = world.farms.find((k) => x >= k.ox && x < k.ox + FARM_W);
  if (!f) return null;
  const r = touch ? 46 : 32, near = f.workers.filter((w) => dist(x, y, w.x, w.y - 32) < r).sort((a, b) => dist(x, y, a.x, a.y - 32) - dist(x, y, b.x, b.y - 32))[0];
  if (near) return { card: 'worker', args: { id: near.id }, f };
  const inside = (b, l, t, rr, bb) => x > b.x + l && x < b.x + rr && y > b.y + t && y < b.y + bb;
  const pad = f.pads.find((p) => inside(p, -78, -52, 78, 62));
  if (pad) return { card: 'pad', args: { key: pad.id }, f };
  for (const t in f.shelves) if (inside(f.shelves[t], -62, -90, 62, 32)) return { card: 'building', args: { key: `shelf:${t}` }, f };
  if (inside(f.register, -68, -60, 68, 32)) return { card: 'building', args: { key: 'till' }, f };
  for (const m of f.machines) if (m.kind === 'house' ? inside(m, -92, -150, 92, 14) : inside(m, -122, -90, 122, 95)) return { card: 'building', args: { key: m.id }, f };
  for (const t in f.plots) { const p = f.plots[t]; if (inside(p, -p.w / 2, -p.h / 2 - 15, p.w / 2, p.h / 2)) return { card: 'building', args: { key: t }, f }; }
  return null;
}
function tap(x, y, touch) { const h = hit(x, y, touch); if (h) ui.open(h.card, { ...h.args, farm: h.f.index }); }

/* ---------------------------------------------------------- giving somebody a job */

let assigning = null;                 // { worker, farm, second }
function startAssign(worker, second) {
  const farm = world.farmOf(worker);
  ui.close(true);
  assigning = { worker, farm, second };
  dropInput();
  $('assignWho').replaceChildren(faceCanvas(worker.look, 38));
  $('assignText').textContent = second ? `A second job for ${worker.name}?` : `Where should ${worker.name} work?`;
  $('assignAuto').textContent = second ? 'No second job' : 'Let them decide';
  $('assignBar').hidden = false;
  document.body.classList.add('assigning');
  $('spots').replaceChildren(...farm.jobs().map((j) => {
    const b = document.createElement('button'), fit = worker.fit(farm, j), key = farm.jobKey(j), row = document.createElement('span');
    const now = farm.jobKey(second ? worker.job2 : worker.job) === key, others = farm.workers.filter((w) => w !== worker && farm.jobKey(w.job) === key).length;
    Object.assign(b, { type: 'button', className: `spot ${fit >= 3 ? 'great' : ''} ${now ? 'now' : ''}` });
    b.dataset.key = key; b.dataset.x = j.x; b.dataset.y = j.y;
    b.setAttribute('aria-label', `${ui.jobName(farm, j)}: ${ui.fitWord(fit)}${others ? `, ${others} already here` : ''}`);
    row.append(iconCanvas(j.icon, 22), iconCanvas(ui.fitIcon(fit), 28));
    b.append(row, Object.assign(document.createElement('small'), { textContent: others ? `${ui.jobName(farm, j)} (${others})` : ui.jobName(farm, j) }));
    b.addEventListener('click', () => pickSpot(key));
    return b;
  }));
  resize(true);
}
function pickSpot(key) {
  const { worker, farm, second } = assigning;
  farm.assign(worker, key, second);
  endAssign();
  audio.upgrade();
  toast(key === 'auto' ? (second ? 'No second job' : `${worker.name} decides alone`) : `${worker.name}: ${ui.jobName(farm, farm.findJob(key))}`);
  save();
}
function endAssign() {
  assigning = null;
  $('assignBar').hidden = true;
  $('spots').replaceChildren();
  document.body.classList.remove('assigning');
  resize(true);
}
$('assignAuto').addEventListener('click', () => pickSpot('auto'));
$('assignCancel').addEventListener('click', endAssign);

/* ----------------------------------------------------- what the cards may ask for */

let letters = [], showMorning = false;
const app = {
  get world() { return world; },
  bring: null,
  save, toggleMute, feedbackInfo,
  assign: startAssign,
  onOpen() { dropInput(); document.body.classList.add('modal-open'); $('tip').hidden = true; },
  onClose() { document.body.classList.remove('modal-open'); save(); },
  startDay() { world.startDay(); free = false; audio.ding(); save(); },
  /** Letters first, then the report of the evening or the plan for the day. */
  nextCard(lettersOnly) {
    readEvents();
    if (letters.length) { ui.open('letter', letters.shift()); return true; }
    if (lettersOnly) return false;
    if (world.phase === 'evening') ui.open('evening');
    else if (world.phase === 'morning' && showMorning) { showMorning = false; ui.open('morning'); }
    else ui.close(true);
    return true;
  },
  start(o) {
    newWorld({ ...o, worker: app.bring });
    app.bring = null; fresh = false;
    ui.close(true);
    save();
  },
  reset() { store.del(SAVE_KEY); fresh = true; newWorld({}); ui.open('newgame'); },
  look(t, sec = 5) {
    if (Number.isInteger(t.farm) && world.farms[t.farm] && world.farm.index !== t.farm) travel(t.farm);
    focus = { ...t, until: performance.now() + sec * 1000 };
  },
  point(sel) { focus = { ui: [sel], until: performance.now() + 5000 }; },
  copyFeedback, shareFeedback,
};
const ui = createUI(app);
function newWorld(o) {
  world = new World(null, o);
  letters = []; showMorning = false; focus = null;
  cam.x = world.player.x; cam.y = world.player.y; shownMoney = world.money;
  for (const k in hud) delete hud[k];
}

/* --------------------------------------------------------------------- HUD */

function travel(i) {
  if (!world.farms[i] || world.farm.index === i) return;
  world.travel(i);
  cam.x = world.player.x; cam.y = world.player.y - 30; free = false;
  audio.click();
}
function togglePause() {
  if (world.phase !== 'day') return;
  world.paused = !world.paused; free = false; dropInput();
  audio.click();
}
const press = (id, fn) => $(id).addEventListener('click', (e) => { audio.unlock(); fn(); e.currentTarget?.blur?.(); });
press('btnPause', togglePause);
press('btnSpeed', () => { world.speed = world.speed === 1 ? 2 : 1; audio.click(); });
press('btnStart', () => app.startDay());
press('btnStaff', () => ui.open(world.farm.workers.length ? 'staff' : 'hire'));
press('btnBoard', () => ui.open('board'));
press('btnStars', () => ui.open('stars'));
press('btnMe', () => ui.open('me'));
press('btnBank', () => ui.open('bank'));
press('btnHelp', () => ui.open('help'));
press('btnMenu', () => ui.open('menu'));
press('btnFeedback', () => ui.open('feedback'));
press('skipLink', () => ui.open('skipAsk'));
press('gotIt', () => { const t = currentTip(world); if (t) { world.seen.add(t.id); audio.click(); save(); } });
$('farmTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { travel(+b.dataset.i); b.blur(); } });
for (const s of document.querySelectorAll('[data-dock]')) s.append(iconCanvas(s.dataset.dock, 32));
$('version').textContent = `Version ${VERSION}`;

function toggleMute() {
  const m = !audio.muted;
  audio.setMuted(m);
  store.set(MUTE_KEY, m ? '1' : '');
  syncMute();
  if (!m) audio.click();
}
function syncMute() {
  $('btnMute').setAttribute('aria-pressed', audio.muted);
  $('btnMute').setAttribute('aria-label', audio.muted ? 'Unmute sound' : 'Mute sound');
}
audio.setMuted(store.get(MUTE_KEY) === '1');
syncMute();
press('btnMute', toggleMute);

let toastTimer = 0;
function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2300);
}

let shownMoney = world.money;
const hud = {};
/** Touches the DOM only when a value actually changed. */
function set(key, value, apply) { if (hud[key] !== value) { hud[key] = value; apply(value); } }

/** Turns what happened in the world into letters, toasts and small animations. */
function readEvents() {
  const letter = (id, i) => letters.push({ id, farm: world.farms[i]?.def.name || '' });
  for (const e of world.events.splice(0)) {
    if (e.type === 'unlock') { toast(`${e.label} built!`); save(); }
    else if (e.type === 'toast') toast(e.text);
    else if (e.type === 'step') { pulse(); save(); }
    else if (e.type === 'evening') {
      const k = world.report.pay?.kind;
      if (k === 'late') letter(world.rules.harsh ? 'late' : 'lateCozy');
      else if (k === 'lock' || k === 'longer') letter(k);
      else if (k === 'taken') letters.push({ id: 'taken', farm: world.lostName || 'The farm' });
      eveningDue = true; save();
    } else if (e.type === 'morning') {
      showMorning = true;
      if (world.has('bank') && !world.letters.includes('bank')) { world.letters.push('bank'); if (!world.tut.skipped) letter('bank'); }
    } else if (e.type === 'caughtUp') toast('All caught up with the bank!');
    else if (e.type === 'paidOff') letter('paidOff', e.farm);
    else if (e.type === 'newFarm') { travel(e.farm); letter('newFarm', e.farm); }
    else if (e.type === 'ending') letter('ending');
    else if (e.type === 'money') { const el = $('moneyPill'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
}
let eveningDue = false;
function pulse() { const q = $('quest'); q.classList.remove('done'); void q.offsetWidth; q.classList.add('done'); audio.upgrade(); }

/* The goal box always shows one clear next step. */
let goal = null, goalT = 0, stuckT = 0, tips = [];
function updateGoal(dt) {
  goalT -= dt;
  const step = currentStep(world);
  if (goalT <= 0 || !goal || (step && goal.id !== step.id)) {
    goalT = 0.5;
    const old = goal;
    tips = step ? [] : advice(world);
    goal = step ? { id: step.id, icon: step.who === 'penny' ? 'bank' : 'heart', text: step.goal, step, rank: 99, ...(step.id === 'bakery' && world.farm.pads[0] ? { n: world.money, of: world.farm.pads[0].remaining } : {}) } : tips.find((a) => a.farm === world.farm.index || a.rank > 80) || tips[0];
    if (old?.id !== goal.id) { stuckT = 0; if (step && focus?.soft) focus = null; }
  }
  if (world.running && !ui.isOpen && !assigning) stuckT += dt;
  if (stuckT > 30) {
    // Stuck for a while: point at it once more, without moving the view.
    stuckT = 0;
    if (!step && goal.rank >= 40) focus = goal.spot ? { ...goal.spot, soft: true, until: performance.now() + 6000 } : { ui: ['#goalFix'], soft: true, until: performance.now() + 6000 };
  }
}
$('goalFix').addEventListener('click', (e) => { e.currentTarget.blur(); if (goal?.fix) ui.fix(goal.fix, goal.farm); });
$('goalShow').addEventListener('click', (e) => {
  e.currentTarget.blur();
  const t = goal.step ? goal.step.at(world, world.farms[0]) : goal.spot;
  if (t?.ui) focus = { ...t, until: performance.now() + 5000 }; else if (t) app.look({ ...t, farm: goal.step ? 0 : goal.farm });
});

function updateHud(dt) {
  readEvents();
  if (!ui.isOpen && !assigning) {
    if (letters.length || eveningDue || showMorning) { eveningDue = false; app.nextCard(); }
  }
  shownMoney = Math.abs(world.money - shownMoney) < 1 ? world.money : lerp(shownMoney, world.money, 1 - Math.exp(-18 * dt));
  set('money', Math.round(shownMoney), (v) => { $('money').textContent = usd(v); });
  const p = world.player, farm = world.farm, w = world;
  set('carry', `${p.stack.length}/${p.cap}`, (v) => { $('carry').textContent = v; });
  set('full', p.stack.length >= p.cap, (v) => document.querySelector('.carry').classList.toggle('full', v));
  set('day', w.day, (v) => { $('dayLabel').textContent = `Day ${v}`; });
  set('sun', Math.round(clamp(w.t / DAY, 0, 1) * 200) / 2, (v) => { $('sun').style.left = `${v}%`; });
  set('paused', w.paused || w.phase !== 'day', (v) => { $('btnPause').classList.toggle('paused', v); $('btnPause').setAttribute('aria-label', v ? 'Go on' : 'Pause'); });
  set('speed', w.speed, (v) => { $('btnSpeed').textContent = `${v}x`; $('btnSpeed').classList.toggle('fast', v > 1); });
  set('start', w.phase === 'morning', (v) => { $('btnStart').hidden = !v; $('btnPause').hidden = v; });
  for (const [id, f] of [['btnStaff', 'staff'], ['btnBoard', 'board'], ['btnStars', 'stars'], ['btnMe', 'board']]) set(id, w.has(f), (v) => { $(id).hidden = !v; });
  set('bank', w.has('bank') && w.due > 0 ? `${usd(w.due)}|${w.daysLeft}|${w.track}` : '', (v) => {
    const [a, d, t] = v.split('|');
    $('btnBank').hidden = !v;
    if (!v) return;
    $('payAmount').textContent = a; $('payWhen').innerHTML = d === '0' ? 'tonight' : d === '1' ? 'tomorrow' : `<span class="in">in </span>${+d} days`;
    $('btnBank').className = `paychip ${t}`;
    $('btnBank').dataset.tip = `Weekly payment: ${{ ok: 'you are on track', tight: 'it will be close', short: 'not enough yet' }[t]}`;
  });
  set('rep', farm.rep.toFixed(1), (v) => { $('starNum').textContent = v; });
  set('staffDot', w.has('staff') && tips.some((a) => a.farm === farm.index && a.rank >= 62 && /^(raise|warn|sad|idle|none|till|empty)/.test(a.id)), (v) => { $('btnStaff').querySelector('.dot').hidden = !v; });
  const alerts = w.farms.map((f) => +tips.some((a) => a.farm === f.index && a.rank > 60));
  set('tabs', `${alerts.join('')}|${farm.index}`, () => {
    $('farmTabs').hidden = w.farms.length < 2;
    $('farmTabs').replaceChildren(...w.farms.map((f, i) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: `tab ${alerts[i] && f !== farm ? 'alert' : ''}`, title: `${f.def.name} (${i + 1})` });
      b.dataset.i = i; b.setAttribute('aria-label', `Go to ${f.def.name}`);
      if (f === farm) b.setAttribute('aria-current', 'true');
      b.append(iconCanvas(f.def.order[0], 28));
      return b;
    }));
  });

  updateGoal(dt);
  set('goal', goal.text, (v) => { $('goalText').textContent = v; });
  set('goalIcon', goal.icon, (v) => { $('goalIcon').replaceChildren(iconCanvas(v, 26)); });
  set('goalBar', goal.of ? Math.round(clamp(goal.n / goal.of, 0, 1) * 100) : -1, (v) => { $('goalBar').hidden = v < 0; if (v >= 0) $('goalFill').style.width = `${v}%`; });
  set('goalFix', goal.fix?.label || '', (v) => { $('goalFix').hidden = !v; $('goalFix').textContent = v; });
  set('goalShow', !!(goal.step || goal.spot), (v) => { $('goalShow').hidden = !v; });
  set('status', farm.status(), (v) => { $('status').textContent = v; $('status').hidden = !v; });

  const step = currentStep(w), tip = step || fresh ? null : currentTip(w), say = fresh ? null : step || (ui.isOpen || assigning ? null : tip);
  set('say', say ? `${say.id}` : '', (v) => {
    $('bubble').hidden = !v;
    document.body.classList.toggle('teaching', !!step && !!v);
    if (!v) return;
    $('say').textContent = say.say; $('gotIt').hidden = !!step; $('skipLink').hidden = !step;
    $('who').replaceChildren(faceCanvas(PEOPLE[say.who || 'rose'].look, 58));
  });
}

/* ---------------------------------------------------------------- feedback */

/* Feedback never leaves the page by itself: the tester copies or shares the text. */
function browserName() {
  const u = navigator.userAgent, m = /(Edg|OPR|Firefox|FxiOS|CriOS|Chrome)\w*\/(\d+)/.exec(u) || /(Version)\/([\d.]+).*Safari/.exec(u);
  const name = !m ? 'Unknown browser' : `${{ Edg: 'Edge', OPR: 'Opera', FxiOS: 'Firefox', CriOS: 'Chrome', Version: 'Safari' }[/Edg\/\d/.test(u) ? 'Edg' : /OPR\/\d/.test(u) ? 'OPR' : m[1]] || m[1]} ${m[2]}`;
  const touch = navigator.maxTouchPoints > 1;
  const os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Mac/.test(u) && touch) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /CrOS/.test(u) ? 'ChromeOS' : 'other device';
  return `${name} on ${os}`;
}
function feedbackInfo() {
  const w = world, min = Math.round(w.played / 60);
  return [`Version ${VERSION}`, `day ${w.day}`, `${w.farms.length} ${w.farms.length === 1 ? 'farm' : 'farms'}`, `stars ${w.farms.map((f) => f.rep.toFixed(1)).join('/')}`, `money ${usd(w.money)}`, `debt ${usd(w.debt)}`, w.missed ? `${w.missed} missed payments` : '', w.rules.name, `goal: ${goal?.text || ''}`, `played ${min < 1 ? 'under a minute' : `${min} min`}`, browserName(), `screen ${vw}x${vh}`].filter(Boolean).join(', ');
}
const feedbackText = () => `Sunny Acres feedback (version ${VERSION})\n\n${$('fbText').value.trim()}\n\n${feedbackInfo()}`;
function feedbackNote(text) { const el = $('fbDone'); if (el) { el.textContent = text; el.hidden = !text; } }
function feedbackReady() {
  if ($('fbText').value.trim()) return true;
  feedbackNote('Write a few words first.');
  $('fbText').focus();
  return false;
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* older browser, or opened from disk */ }
  const t = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
  t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.append(t);
  t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* reported below */ }
  t.remove();
  return ok;
}
async function copyFeedback() {
  if (feedbackReady()) feedbackNote(await copyText(feedbackText()) ? 'Copied! Now paste it in a message to whoever sent you this game.' : 'Your browser blocked copying. Please send a screenshot of this instead.');
}
function shareFeedback() {
  if (feedbackReady()) navigator.share({ text: feedbackText() }).catch((e) => { if (e.name !== 'AbortError') feedbackNote('Sharing did not work. Try Copy feedback.'); });
}

/* --------------------------------------------------------------- rendering */

let focus = null;                     // what "Show me" points at, for a moment
let free = false;                     // the player dragged the view while time stood still

function render(dt) {
  const p = world.player, w = vw / cam.scale, h = vh / cam.scale, k = 1 - Math.exp(-6 * dt);
  if (focus && performance.now() > focus.until) focus = null;
  const target = pointAt(), on = focus && !focus.ui && !focus.soft;
  let x, y;
  if (assigning) { x = overview.x - w / 2; y = overview.y - h / 2; }
  else {
    if (world.running) free = false;
    if (on) { cam.x = lerp(cam.x, focus.x, k * 0.8); cam.y = lerp(cam.y, focus.y, k * 0.8); }
    else if (!free) { cam.x = lerp(cam.x, p.x + p.vx * 0.16, k); cam.y = lerp(cam.y, p.y - 30 + p.vy * 0.12, k); }
    cam.x = clamp(cam.x, w / 2, Math.max(w / 2, world.width - w / 2)); cam.y = clamp(cam.y, h / 2 - headroom, Math.max(h / 2 - headroom, FARM_H - h / 2));
    x = cam.x - w / 2; y = cam.y - h / 2;
    if (world.shake > 0) { x += Math.sin(world.time * 71) * 5 * world.shake; y += Math.cos(world.time * 83) * 5 * world.shake; }
  }
  // Snapping to whole device pixels keeps straight edges from shimmering.
  const s = cam.scale * dpr;
  x = Math.round(x * s) / s; y = Math.round(y * s) / s;
  Object.assign(view, { x, y, w, h });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (assigning || x < 0 || x + w > world.width) { ctx.fillStyle = '#8fd16a'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.setTransform(s, 0, 0, s, -x * s, -y * s);
  world.draw(ctx, { x: x - 2, y: y - 2, w: w + 4, h: h + 4, px: s });
  if (target && !target.el && !ui.isOpen && !assigning) drawGuide(target, x, y, w, h);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawStick();
  if (assigning) for (const b of $('spots').children) { b.style.left = `${(b.dataset.x - x) * cam.scale}px`; b.style.top = `${(b.dataset.y - y) * cam.scale}px`; }
  drawFinger(target?.el);
}

/** The thing to point at: what "Show me" asked for, or the current lesson. */
function pointAt() {
  const step = !fresh && currentStep(world);
  let t = focus || (step ? step.at(world, world.farms[0]) : null);
  if (!t) return null;
  if (!t.ui && step && !focus && world.phase === 'day' && world.paused) t = { ui: ['#btnPause'] };
  if (!t.ui && step && !focus && world.phase === 'morning') t = { ui: ['#sheet [data-act="startDay"]', '#btnStart'] };
  if (!t.ui) return t;
  // Lessons that happen in cards: from a morning card the way leads through its own button.
  if (ui.top === 'morning' && t.ui[0] === '#btnStart') t = { ui: ['#sheet [data-act="startDay"]'] };
  const list = ui.isOpen && !focus ? [...t.ui, ...(['morning', 'worker', 'staff', 'stars', 'board'].includes(ui.top) ? ['#sheet .row [data-act="close"]', '#sheet header [data-act="close"]'] : [])] : t.ui;
  for (const sel of list) for (const el of document.querySelectorAll(sel)) {
    if (el.disabled || !el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
    if ((ui.isOpen && !el.closest('#sheet')) || (assigning && !el.closest('#spots'))) continue;
    if (el.getBoundingClientRect().width) return { el };
  }
  return null;
}
let fingerOn = null;
function drawFinger(el) {
  const ring = $('ring'), finger = $('finger');
  ring.hidden = finger.hidden = !el;
  if (!el) { fingerOn = null; return; }
  if (fingerOn !== el) { fingerOn = el; if (el.closest('.body')) el.scrollIntoView({ block: 'center' }); }
  const r = el.getBoundingClientRect(), beat = Math.abs(Math.sin(performance.now() / 260)) * 10, below = r.top < 74;
  Object.assign(ring.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
  Object.assign(finger.style, { left: `${clamp(r.left + r.width / 2 - 22, 2, vw - 46)}px`, top: `${below ? r.bottom + 8 + beat : r.top - 56 - beat}px`, transform: below ? 'rotate(180deg)' : '' });
}

function arrow(x, y, rot, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(-19, -3); ctx.lineTo(-8, -3); ctx.lineTo(-8, -22); ctx.lineTo(8, -22); ctx.lineTo(8, -3); ctx.lineTo(19, -3); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffb01f'; ctx.fillStyle = '#ffb01f'; ctx.fill(); ctx.stroke();
  ctx.restore();
}
function drawGuide(g, vx, vy, w, h) {
  const p = world.player, t = performance.now() / 1000, beat = (t * 1.1) % 1;
  ctx.lineWidth = 5 * (1 - beat) + 1;
  ctx.strokeStyle = `rgba(255,190,40,${1 - beat})`;
  ctx.beginPath(); ctx.ellipse(g.x, g.y, 34 + beat * 52, 22 + beat * 34, 0, 0, Math.PI * 2); ctx.stroke();
  const ax = g.x, ay = g.y - g.h - Math.abs(Math.sin(t * 4.5)) * 15;
  if (ax > vx + 30 && ax < vx + w - 30 && ay > vy + 30 && ay < vy + h - 30) arrow(ax, ay, 0, 1);
  const dx = g.x - p.x, dy = g.y - p.y;
  if (Math.hypot(dx, dy) > 190) {
    const a = Math.atan2(dy, dx), r = 58 + Math.sin(t * 7) * 5;
    arrow(p.x + Math.cos(a) * r, p.y - 16 + Math.sin(a) * r * 0.85, a - Math.PI / 2, 0.55);
  }
}
function drawStick() {
  if (stick.id === null || !stick.moved || !world.running) return;
  ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(stick.x0, stick.y0, STICK_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  ctx.beginPath(); ctx.arc(stick.x, stick.y, 26, 0, Math.PI * 2); ctx.fill();
}

/* -------------------------------------------------------------------- loop */

const STEP = 1 / 60;
let last = performance.now(), saveT = 0;

function frame(now) {
  requestAnimationFrame(frame);
  // Clamp long gaps (tab switches, sleep), then split the rest into steps of at most
  // 1/60 s. Physics stays stable, and 120 Hz displays still get fresh motion every frame.
  const dt = clamp((now - last) / 1000, 0, 0.1);
  last = now;
  resize();
  if (!ui.isOpen && !assigning) {
    readInput();
    const sim = dt * (world.running ? world.speed : 1), n = Math.max(1, Math.ceil(sim / STEP - 0.01));
    for (let i = 0; i < n; i++) world.update(sim / n);
  }
  if (!fresh) advanceTutorial(world);     // lessons also happen in cards, while time stands still
  render(dt);
  updateHud(dt);
  saveT += dt;
  if (saveT > 3) { saveT = 0; save(); }
}

addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); dropInput(); } });

// Handy for poking at the game from the console.
Object.defineProperty(window, 'farm', { get: () => world });

resize();
if (fresh) ui.open('newgame');
else if (world.phase !== 'day') { showMorning = world.phase === 'morning'; app.nextCard(); }
requestAnimationFrame(frame);
