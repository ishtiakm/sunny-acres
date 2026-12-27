// Boot, game loop, input, camera, HUD and saving.

import { audio } from './audio.js';
import { World, FARM_H } from './world.js';
import { FARMS, UPGRADES, FARM_UPGRADES, ENDING, upgradeCost } from './chapters.js';
import { clamp, lerp, setPixelScale, ICONS } from './entities.js';

const SAVE_KEY = 'sunny-acres-save';
const MUTE_KEY = 'sunny-acres-muted';
const $ = (id) => document.getElementById(id);

/* Storage can throw (private windows, blocked cookies); the game still runs without it. */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* not saved */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* nothing to remove */ } },
};
function loadSave() {
  try { const s = JSON.parse(store.get(SAVE_KEY)); return s && (s.v === 1 || s.v === 2) ? s : null; } catch { return null; }
}

let world = new World(loadSave());
const save = () => store.set(SAVE_KEY, JSON.stringify(world.serialize()));

/* ------------------------------------------------------------------ canvas */

const canvas = $('game');
const ctx = canvas.getContext('2d', { alpha: false });
const cam = { x: world.player.x, y: world.player.y, scale: 1 };
let vw = 0, vh = 0, dpr = 1;
/** Extra view above the farm, in world units, so a phone's HUD never hides the machines there. */
let headroom = 0;

function resize() {
  const w = window.innerWidth, h = window.innerHeight, d = window.devicePixelRatio || 1;
  if (w === vw && h === vh && d === dpr) return;
  vw = w; vh = h; dpr = d;
  // Backing store in physical pixels keeps everything sharp on Retina displays.
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  // Show roughly 1180 x 730 world units, and never look past the edge of the world.
  cam.scale = Math.max(Math.min(vw / 1180, vh / 730), vw / 1900, vh / FARM_H, 0.55);
  headroom = (vw <= 620 ? 125 : vh <= 500 ? 55 : 0) / cam.scale;
  setPixelScale(cam.scale * dpr);
}

/* ------------------------------------------------------------------- input */

const keys = new Set();
const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
const STICK_R = 62;
const DIRS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

addEventListener('keydown', (e) => {
  audio.unlock();
  if (e.target.id === 'fbText' && e.code !== 'Escape') return;     // typing, not playing
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Escape') { closeModals(); return; }
  if (e.repeat) { if (DIRS[e.code] && !openModal) e.preventDefault(); return; }
  if (e.code === 'KeyU') { openModal === upgradeModal ? closeModals() : showUpgrades(); return; }
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (/^Digit[1-4]$/.test(e.code) && !openModal) { travel(+e.code[5] - 1); return; }
  if (DIRS[e.code] && !openModal) { keys.add(e.code); e.preventDefault(); }
});
addEventListener('keyup', (e) => {
  keys.delete(e.code);
  // macOS never sends keyup for letters released while Cmd is held.
  if (e.key === 'Meta') keys.clear();
});
const dropInput = () => { keys.clear(); stick.id = null; canvas.classList.remove('dragging'); };
addEventListener('blur', dropInput);

canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  if (e.button !== 0 || stick.id !== null) return;
  Object.assign(stick, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
  try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
  canvas.classList.add('dragging');
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== stick.id) return;
  stick.x = e.clientX; stick.y = e.clientY;
  // The base trails a long drag, so reversing direction is always immediate.
  const dx = stick.x - stick.x0, dy = stick.y - stick.y0, d = Math.hypot(dx, dy);
  if (d > STICK_R) { stick.x0 = stick.x - dx / d * STICK_R; stick.y0 = stick.y - dy / d * STICK_R; }
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  canvas.addEventListener(t, (e) => { if (e.pointerId === stick.id) { stick.id = null; canvas.classList.remove('dragging'); } });
}
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('pointerup', () => audio.unlock());

function readInput() {
  let x = 0, y = 0;
  for (const k of keys) { x += DIRS[k][0]; y += DIRS[k][1]; }
  x = clamp(x, -1, 1); y = clamp(y, -1, 1);
  if (stick.id !== null && !x && !y) {
    x = (stick.x - stick.x0) / STICK_R; y = (stick.y - stick.y0) / STICK_R;
    const d = Math.hypot(x, y);
    if (d < 0.16) x = y = 0;
    else { const k = Math.min(1, d * 1.35) / d; x *= k; y *= k; }
  }
  const d = Math.hypot(x, y);
  if (d > 1) { x /= d; y /= d; }
  world.input.x = x; world.input.y = y;
}

/* --------------------------------------------------------------------- HUD */

const upgradeModal = $('upgradeModal'), resetModal = $('resetModal'), letterModal = $('letterModal'), feedbackModal = $('feedbackModal');
let openModal = null, lastFocus = null;

function show(modal, focus) {
  closeModals();
  lastFocus = document.activeElement;
  openModal = modal;
  modal.hidden = false;
  dropInput();
  audio.click();
  focus?.focus();
}
function closeModals() {
  if (!openModal) return;
  openModal.hidden = true;
  if (openModal === letterModal) save();
  openModal = null;
  if (lastFocus && lastFocus !== document.body) lastFocus.blur?.();
  audio.click();
}
for (const m of [upgradeModal, resetModal, letterModal, feedbackModal]) {
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) closeModals(); });
  // Keep Tab inside the open dialog.
  m.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = [...m.querySelectorAll('button:not(:disabled):not([hidden]), textarea')], first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  });
}

const usd = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

/** Builds one list of upgrade rows, then keeps it up to date. `src` hides player/farm differences. */
function renderList(el, defs, src) {
  if (!el.children.length) {
    for (const id in defs) {
      const row = document.createElement('div');
      row.className = 'up'; row.dataset.id = id;
      row.innerHTML = `<div><b>${defs[id].name}</b><br><small></small><div class="pips">${'<i></i>'.repeat(defs[id].max)}</div></div><button class="btn buy" type="button"></button>`;
      row.querySelector('button').addEventListener('click', () => { if (src.buy(id)) { save(); renderUpgrades(); } });
      el.append(row);
    }
  }
  for (const row of el.children) {
    const id = row.dataset.id, u = defs[id], l = src.level(id), cost = src.cost(id), max = l >= u.max, locked = src.locked(id), b = row.querySelector('button');
    row.querySelector('small').textContent = locked || (max ? u.info(l) : `${u.info(l)} \u2192 ${u.info(l + 1)}`);
    [...row.querySelectorAll('.pips i')].forEach((p, i) => p.classList.toggle('on', i < l));
    b.textContent = max ? 'Max' : usd(cost);
    b.setAttribute('aria-label', max ? `${u.name}: maximum level` : `Upgrade ${u.name} for ${usd(cost)}`);
    b.disabled = max || !!locked || world.money < cost;
  }
}
const mine = {
  level: (id) => world.up[id], cost: (id) => upgradeCost(id, world.up[id]), buy: (id) => world.buyUpgrade(id), locked: () => '',
};
const farms = {
  level: (id) => world.farm.level(id), cost: (id) => world.farm.cost(id), buy: (id) => world.farm.buy(id),
  locked: (id) => (id === 'workers' && !world.farm.unlocked.has('farmer') ? 'Hire the first one on the green pad' : ''),
};
function renderUpgrades() {
  $('wallet').textContent = usd(world.money);
  $('farmName').textContent = world.farm.def.name;
  renderList($('upgradeList'), UPGRADES, mine);
  renderList($('farmList'), FARM_UPGRADES, farms);
}
function showUpgrades() {
  renderUpgrades();
  show(upgradeModal, upgradeModal.querySelector('.buy:not(:disabled)') || upgradeModal.querySelector('.close'));
}

/* Story letters pause the game until they are closed. */
function showLetter(l) {
  $('letterTitle').textContent = l.title;
  $('letterBody').replaceChildren(...l.body.map((t) => Object.assign(document.createElement('p'), { textContent: t })));
  $('letterOk').textContent = l.button;
  show(letterModal, $('letterOk'));
}
/** The letter for the newest farm, once. */
function newLetter() {
  const f = FARMS[world.farms.length - 1];
  if (world.letters.includes(f.id)) return;
  world.letters.push(f.id);
  showLetter(f.letter);
}

function travel(i) {
  if (!world.farms[i] || world.farm.index === i) return;
  world.travel(i);
  cam.x = world.player.x; cam.y = world.player.y - 30;
  audio.click();
}
$('farmTabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { travel(+b.dataset.i); b.blur(); } });

/** Paints a game icon into a small DOM canvas. */
function iconCanvas(type, size) {
  const c = document.createElement('canvas'), k = Math.max(2, devicePixelRatio || 1);
  c.width = c.height = size * k; c.style.width = c.style.height = `${size}px`;
  const g = c.getContext('2d');
  g.setTransform(size * k / 30, 0, 0, size * k / 30, size * k / 2, size * k / 2);
  ICONS[type](g);
  return c;
}
function renderTabs() {
  $('farmTabs').hidden = world.farms.length < 2;
  $('farmTabs').replaceChildren(...world.farms.map((f, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.i = i; b.className = 'tab';
    b.title = `${f.def.name} (${i + 1})`;
    b.setAttribute('aria-label', `Go to ${f.def.name}`);
    if (f === world.farm) b.setAttribute('aria-current', 'true');
    b.append(iconCanvas(f.def.order[0], 26), Object.assign(document.createElement('span'), { textContent: f.def.name }));
    if (f.manager) b.append(Object.assign(document.createElement('i'), { textContent: '\u2713', title: 'Runs itself' }));
    return b;
  }));
}

/* Feedback never leaves the page by itself: the tester copies or shares the text. */
function browserName() {
  const u = navigator.userAgent, m = /(Edg|OPR|Firefox|FxiOS|CriOS|Chrome)\w*\/(\d+)/.exec(u) || /(Version)\/([\d.]+).*Safari/.exec(u);
  const name = !m ? 'Unknown browser' : `${{ Edg: 'Edge', OPR: 'Opera', FxiOS: 'Firefox', CriOS: 'Chrome', Version: 'Safari' }[/Edg\/\d/.test(u) ? 'Edg' : /OPR\/\d/.test(u) ? 'OPR' : m[1]] || m[1]} ${m[2]}`;
  const touch = navigator.maxTouchPoints > 1;
  const os = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) || (/Mac/.test(u) && touch) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : /CrOS/.test(u) ? 'ChromeOS' : 'other device';
  return `${name} on ${os}`;
}
function feedbackInfo() {
  const f = world.farm, g = f.goalState(), min = Math.round(world.played / 60);
  return [`Chapter ${f.index + 1} (${f.def.name})`, `goal: ${g ? g.text : 'all done'}`, `played ${min < 1 ? 'under a minute' : `${min} min`}`, usd(world.money), browserName(), `screen ${vw}x${vh}`].join(', ');
}
const feedbackText = () => `Sunny Acres feedback\n\n${$('fbText').value.trim()}\n\n${feedbackInfo()}`;
function feedbackNote(text) { $('fbDone').textContent = text; $('fbDone').hidden = !text; }
function showFeedback() {
  $('fbInfo').textContent = feedbackInfo();
  $('fbShare').hidden = !(navigator.share && matchMedia('(pointer: coarse)').matches);
  feedbackNote('');
  show(feedbackModal, $('fbText'));
}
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
$('btnFeedback').addEventListener('click', showFeedback);
$('fbCopy').addEventListener('click', async () => {
  if (!feedbackReady()) return;
  feedbackNote(await copyText(feedbackText()) ? 'Copied! Now paste it in a message to whoever sent you this game.' : 'Your browser blocked copying. Please send a screenshot of this instead.');
});
$('fbShare').addEventListener('click', () => {
  if (feedbackReady()) navigator.share({ text: feedbackText() }).catch((e) => { if (e.name !== 'AbortError') feedbackNote('Sharing did not work. Try Copy feedback.'); });
});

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

$('btnUpgrades').addEventListener('click', showUpgrades);
$('btnMute').addEventListener('click', (e) => { audio.unlock(); toggleMute(); e.currentTarget.blur(); });
$('btnReset').addEventListener('click', () => show(resetModal, resetModal.querySelector('[data-close]')));
$('confirmReset').addEventListener('click', () => {
  store.del(SAVE_KEY);
  world = new World(null);
  cam.x = world.player.x; cam.y = world.player.y;
  shownMoney = 0;
  closeModals();
  newLetter();
});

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

function updateHud(dt) {
  shownMoney = Math.abs(world.money - shownMoney) < 1 ? world.money : lerp(shownMoney, world.money, 1 - Math.exp(-18 * dt));
  set('money', Math.round(shownMoney), (v) => { $('money').textContent = `$${v.toLocaleString('en-US')}`; });
  const p = world.player;
  set('carry', `${p.stack.length}/${p.cap}`, (v) => { $('carry').textContent = v; });
  set('full', p.stack.length >= p.cap, (v) => document.querySelector('.carry').classList.toggle('full', v));
  const farm = world.farm;
  set('dot', Object.keys(UPGRADES).some((id) => world.up[id] < UPGRADES[id].max && world.money >= upgradeCost(id, world.up[id])) || Object.keys(FARM_UPGRADES).some((id) => farm.canBuy(id)), (v) => { $('upDot').hidden = !v; });
  set('tabs', world.farms.map((f) => +!!f.manager).join('') + farm.index, renderTabs);
  const goal = farm.goalState();
  set('chapter', farm.index, (i) => { $('chapter').textContent = `Chapter ${i + 1} \u00b7 ${farm.def.name}`; });
  set('goal', goal ? goal.text : farm.index + 1 < world.farms.length || farm.manager ? 'This farm runs itself. Grow it further in Upgrades.' : '', (v) => { $('goalText').textContent = v; });
  set('goalN', goal && goal.n > 1 ? `${goal.v}/${goal.n}` : '', (v) => { $('goalNum').textContent = v; $('goalBar').hidden = !v; if (v) $('goalFill').style.width = `${goal.v / goal.n * 100}%`; });
  set('status', farm.status(), (v) => { $('status').textContent = v; $('status').hidden = !v; });
  set('hint', world.guide()?.text || '', (v) => { if (v) $('hint').textContent = v; $('hint').classList.toggle('show', !!v); });

  for (const e of world.events.splice(0)) {
    if (e.type === 'unlock') {
      toast(['farmer', 'cashier', 'manager'].includes(e.icon) ? `${e.label.replace(/^Hire /, '')} hired!` : e.id === 'loader' ? 'Your crew can load trucks now!' : e.id === 'deed' ? 'A new farm is yours!' : `${e.label} unlocked!`);
      save();
    } else if (e.type === 'toast') toast(e.text);
    else if (e.type === 'goal') {
      const q = $('quest');
      q.classList.remove('done'); void q.offsetWidth; q.classList.add('done');
      audio.upgrade();
      save();
    } else if (e.type === 'letter') { setTimeout(newLetter, 1100); }
    else if (e.type === 'ending') {
      if (!world.letters.includes('end')) { world.letters.push('end'); setTimeout(() => showLetter(ENDING), 2200); }
    } else if (e.type === 'money') {
      const el = $('moneyPill');
      el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    }
  }
}

/* --------------------------------------------------------------- rendering */

function render(dt) {
  const p = world.player;
  const w = vw / cam.scale, h = vh / cam.scale;
  const k = 1 - Math.exp(-6 * dt);
  cam.x = lerp(cam.x, p.x + p.vx * 0.16, k); cam.y = lerp(cam.y, p.y - 30 + p.vy * 0.12, k);
  let x = clamp(cam.x - w / 2, 0, Math.max(0, world.width - w)), y = clamp(cam.y - h / 2, -headroom, Math.max(-headroom, FARM_H - h));
  if (world.shake > 0) { x += Math.sin(world.time * 71) * 5 * world.shake; y += Math.cos(world.time * 83) * 5 * world.shake; }
  // Snapping to whole device pixels keeps straight edges from shimmering.
  const s = cam.scale * dpr;
  x = Math.round(x * s) / s; y = Math.round(y * s) / s;
  ctx.setTransform(s, 0, 0, s, -x * s, -y * s);
  world.draw(ctx, { x: x - 2, y: y - 2, w: w + 4, h: h + 4, px: s });
  const g = world.guide();
  if (g) drawGuide(g, x, y, w, h);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawStick();
}

function arrow(x, y, rot, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(-19, -3); ctx.lineTo(-8, -3); ctx.lineTo(-8, -22); ctx.lineTo(8, -22); ctx.lineTo(8, -3); ctx.lineTo(19, -3); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffb01f'; ctx.fillStyle = '#ffb01f'; ctx.fill(); ctx.stroke();
  ctx.restore();
}
function drawGuide(g, vx, vy, w, h) {
  const p = world.player, t = world.time, beat = (t * 1.1) % 1;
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
  if (stick.id === null) return;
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
  if (!openModal) {
    readInput();
    const n = Math.max(1, Math.ceil(dt / STEP - 0.01));
    for (let i = 0; i < n; i++) world.update(dt / n);
  }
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
newLetter();
requestAnimationFrame(frame);
