// Boot, game loop, input, camera, the HUD, the map, story bubbles, guidance and saving.

import { audio } from './audio.js';
import { FARM_H, FARM_W, paintFarm, paintPhoto } from './world.js';
import { STAGE } from './opening.js';
import { Life, veil } from './life.js';
import { clamp, dist, lerp, setPixelScale } from './entities.js';
import { FINDS, LAST_CALL, POWERS, RANKS, TOYS, TRIPS, VERSION } from './rules.js';
import { GOODS } from './levels.js';
import { EVENING, OPENING, PEOPLE, PENNY, REPLAY, SURPRISES } from './texts.js';
import { MERCHANT } from './vehicles.js';
import { YARD } from './bay.js';
import { LEVELS, STATES, levelAt } from './levels.js';
import { Journey } from './journey.js';
import { currentLesson } from './lessons.js';
import { DOTS, FARMS, MAP_H, MAP_W, NAMES, SOON, paintMap, paintTruck, road } from './map.js';
import { createUI, esc, faceCanvas, goalText, iconCanvas, toyCanvas, usd } from './ui.js';
import { PLACES, isStyle, placesFor, truckTint } from './toys.js';
import { HOUSE_AT, TOWN_AT, townOf } from './meadow.js';

/* All versions live at the same web address, so every key here has its own name. */
const SAVE_KEY = 'sunny-acres-3-save';
const MUTE_KEY = 'sunny-acres-3-muted';
const PHOTO_KEY = 'sunny-acres-3-photos';
const $ = (id) => document.getElementById(id);

/* Storage can throw (private windows, blocked cookies); the game still runs without it. */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* nothing to remove */ } },
};
/** The saved journey, or a new one. A damaged save must never stop the game. */
function loadJourney() { try { return new Journey(JSON.parse(store.get(SAVE_KEY))); } catch { return new Journey(null); } }
let journey = loadJourney();
/** The level being played, or null while the map is open. */
let world = null;
const save = () => { if (journey.started) store.set(SAVE_KEY, JSON.stringify(journey.serialize(world))); };
/* Photos have a place of their own, so a full album never gets in the way of the save. */
const ALBUM = 14;
let photos = [];
try { photos = (JSON.parse(store.get(PHOTO_KEY)) || []).filter((p) => p && typeof p.id === 'string' && typeof p.text === 'string' && /^data:image\/(jpeg|png);base64,[\w+/=]+$/.test(p.img)); } catch { photos = []; }
/** Puts a picture into the album. The oldest one makes room, but photos of a grand opening stay the longest. */
function addPhoto(img, text, big) {
  photos.push({ id: `p${Date.now().toString(36)}${photos.length}`, img, text, big: !!big });
  const oldest = () => { const i = photos.findIndex((p, k) => !p.big && k < photos.length - 1); return i < 0 ? 0 : i; };
  while (photos.length > ALBUM) photos.splice(oldest(), 1);
  while (!store.set(PHOTO_KEY, JSON.stringify(photos)) && photos.length > 1) photos.splice(oldest(), 1);
}
/** Paints the part `v` of the farm on a canvas of its own. Nothing on the page is in the picture. */
function takePhoto(v, w, text, big) {
  const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * v.h / v.w);
  setPixelScale(w / v.w * 2);
  paintPhoto(c.getContext('2d', { alpha: false }), world, v, c.width, c.height);
  setPixelScale(cam.scale * dpr);
  addPhoto(c.toDataURL('image/jpeg', 0.86), text, big);
  audio.shutter(); again($('flash'), 'on');
}
/** People who ask their device for less motion get no shaking, gliding or flying confetti. */
const calmer = matchMedia('(prefers-reduced-motion: reduce)');

/* ------------------------------------------------------------------ canvas */

const canvas = $('game');
const ctx = canvas.getContext('2d', { alpha: false });
const cam = { x: 800, y: 560, scale: 1 };
const view = { x: 0, y: 0, w: 1, h: 1 };
let vw = 0, vh = 0, dpr = 1;
const overview = { x: 0, y: 0, scale: 1 };       // the view while choosing a job
/** Extra view above and below the farm, in world units, so the bars never hide what stands there. */
let headroom = 0, footroom = 0;
/** A phone has one slim bar at the top instead of many boxes. */
let phone = false, sideways = false;
/** How many pixels the bars take at the top and at the bottom. */
const bars = () => (sideways ? { t: 56, b: 8 } : phone ? { t: 66, b: 76 } : { t: 95, b: 0 });
/** Whether a place on the farm is on the screen and not behind one of the bars. */
function inView(at, m = 20) {
  const x = (at.x - view.x) * cam.scale, y = (at.y - view.y) * cam.scale, r = bars();
  return x > m && x < vw - m && y > r.t + m * 0.5 && y < vh - r.b - m * 0.5;
}

function resize(force) {
  const w = window.innerWidth, h = window.innerHeight, d = window.devicePixelRatio || 1;
  if (w === vw && h === vh && d === dpr && !force) return;
  if (w !== vw || h !== vh || d !== dpr) {
    vw = w; vh = h; dpr = d;
    // Backing store in physical pixels keeps everything sharp on Retina displays.
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    sideways = vh <= 500 && vw > 620; phone = vw <= 620 || sideways;
    document.body.classList.toggle('phone', phone); document.body.classList.toggle('sideways', sideways);
    if (!world) layoutMap();
  }
  if (shoot) { const v = world.area; Object.assign(overview, { x: v.x + v.w / 2, y: v.y + v.h / 2, scale: Math.min(vw / v.w, vh / v.h) }); cam.scale = overview.scale; setPixelScale(cam.scale * dpr); return; }
  // Show roughly 1180 x 730 world units, or one whole farm while choosing a job.
  if (assigning?.deco) { overview.scale = clamp(Math.min(vw / world.width, (vh - 170) / 1880), phone ? 0.36 : 0.3, 1); panDeco(0, 0); }
  else if (assigning) {
    const js = world.farm.jobs(), xs = js.map((j) => j.x), ys = js.map((j) => j.y), [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    overview.x = (l + r) / 2; overview.y = (t + b) / 2;
    overview.scale = Math.min((vw - 84) / Math.max(300, r - l), (vh - (vh > 500 ? 330 : 235)) / Math.max(200, b - t), 1);
  }
  cam.scale = assigning ? overview.scale : Math.max(Math.min(vw / 1180, vh / 730), vw / 1900, vh / FARM_H, 0.55);
  headroom = bars().t / cam.scale; footroom = bars().b / cam.scale;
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
  if (e.code === 'Escape') { if (assigning) endAssign(); else if (ui.isOpen && !ui.fixed()) ui.close(); else { closeProgress(); tripsOpen = false; } return; }
  if ((e.code === 'Enter' || e.code === 'Space') && e.target.id === 'quest') { e.preventDefault(); toggleProgress(); return; }
  if (!world && !ui.isOpen && (e.code === 'Enter' || e.code === 'Space') && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('mapGo').click(); return; }
  if (e.repeat) { if (DIRS[e.code] && !ui.isOpen) e.preventDefault(); return; }
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (ui.isOpen || assigning || !world) return;
  if (e.code === 'Space') { e.preventDefault(); if (world.farm.rod?.pull(world.farm)) return; if (world.phase === 'night') world.morning(); else togglePause(); return; }
  if (e.code === 'KeyP') { startShot(); return; }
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
  if (e.button !== 0 || stick.id !== null || !world) return;
  // A tap ends a look at something far away.
  if (focus?.look && !assigning) { focus = null; return; }
  // The float dips only for a moment, so fishing answers at once.
  if (world.running && world.farm.rod?.pull(world.farm)) return;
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
  if (stick.moved && assigning?.deco) { panDeco(stick.x - px, stick.y - py); return; }
  // While time stands still, dragging looks around instead of walking.
  if (stick.moved && world.paused) { cam.x -= (stick.x - px) / cam.scale; cam.y -= (stick.y - py) / cam.scale; focus = null; free = true; return; }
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

/** What is under a point on the screen: a sign, a worker, a building or a building site. */
function hit(sx, sy, touch) {
  if (!world || assigning || world.phase !== 'day') return null;
  const x = view.x + sx / cam.scale, y = view.y + sy / cam.scale, f = world.farm;
  for (const k in f.signs) if (dist(x, y, f.signs[k].x, f.signs[k].y) < (touch ? 46 : 34)) return ['fix', { type: k }];
  const inside = (b, l, t, r, bb) => x > b.x + l && x < b.x + r && y > b.y + t && y < b.y + bb;
  const pad = f.pads.find((p) => inside(p, -78, -52, 78, 62)), lot = f.lots.find((p) => inside(p, -82, -58, 82, 60));
  if (pad) return ['pad', { key: pad.id }];
  if (lot) return ['lot', { id: lot.id }];
  if (!world.has('upgrade')) return null;
  const r = touch ? 46 : 32, near = f.workers.filter((w) => !w.away && dist(x, y, w.x, w.y - 32) < r).sort((a, b) => dist(x, y, a.x, a.y - 32) - dist(x, y, b.x, b.y - 32))[0];
  if (near) return ['worker', { id: near.id }];
  for (const t in f.shelves) if (inside(f.shelves[t], -62, -90, 62, 32)) return ['building', { key: `shelf:${t}` }];
  if (inside(f.register, -68, -60, 68, 32)) return ['building', { key: 'till' }];
  for (const m of f.machines) if (m.kind === 'house' ? inside(m, -92, -150, 92, 14) : m.kind === 'dock' ? inside(m, -240, -95, 20, 60) : inside(m, -122, -90, 122, 95)) return ['building', { key: m.id }];
  if (f.tractor.lv && f.tractor.state === 'park' && !f.tractor.rider && dist(x, y, f.tractor.x, f.tractor.y - 30) < 46) return ['shop', {}];
  if (world.has('gear') && dist(x, y, 480, 1022) < 62) { if (touch !== undefined && world.toys.horn) audio.honk(world.toys.horn); return ['shop', {}]; }
  if (f.meadow.house && Math.abs(x - HOUSE_AT.x) < 110 && y > HOUSE_AT.y - 190 && y < HOUSE_AT.y + 34) return ['album', {}];
  if (world.yard && inside(YARD, -96, -120, 96, 44)) return ['order', {}];
  for (const p of f.perks) if (inside(p, -100, -140, 100, 40)) return ['building', { key: p.id }];
  for (const t in f.plots) { const p = f.plots[t]; if (inside(p, -p.w / 2, -p.h / 2 - 15, p.w / 2, p.h / 2)) return ['building', { key: t }]; }
  return null;
}
/** The golden crop can be tapped from anywhere. */
function tapGold(sx, sy) { const c = world?.running && world.surprise?.k === 'crop' && world.surprise.c; return !!c && dist(view.x + sx / cam.scale, view.y + sy / cam.scale, c.x, c.y - 24) < 62 && world.takeGold(); }
function tap(x, y, touch) { if (world?.show) { world.show.skip(); return; } if (world?.phase === 'night') { tapNight(); return; } if (tapGold(x, y)) return; const h = hit(x, y, touch); if (h) ui.open(...h); }

/* ---------------------------------------------------------- giving somebody a job */

let assigning = null;                 // the worker who gets a job
function startAssign(worker) {
  const farm = world.farm;
  ui.close(true);
  assigning = worker;
  dropInput();
  $('assignWho').replaceChildren(faceCanvas(worker.look, 38));
  $('assignText').textContent = `Where should ${worker.name} work?`;
  $('assignBar').hidden = false;
  document.body.classList.add('assigning');
  $('spots').replaceChildren(...farm.jobs().map((j) => {
    const b = document.createElement('button'), fit = worker.fit(farm, j), key = farm.jobKey(j), row = document.createElement('span');
    const now = farm.jobKey(worker.job) === key, others = farm.workers.filter((w) => w !== worker && farm.jobKey(w.job) === key).length;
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
  const worker = assigning, farm = world.farm;
  farm.assign(worker, key);
  worker.happyT = 1.6;
  endAssign();
  audio.upgrade();
  toast(key === 'auto' ? `${worker.name} helps anywhere` : `${worker.name}: ${ui.jobName(farm, farm.findJob(key))}`);
  save();
}
/** Decorating: time stands still, every place is on the screen, and the tray holds what the player owns. */
function startPlace(id) {
  ui.close(true);
  dropInput();
  const own = Object.keys(world.chest.toys).filter((k) => TOYS[k] && !isStyle(k) && TOYS[k].where !== 'lights');
  assigning = { deco: true, toy: id && own.includes(id) ? id : own.find((k) => !world.toys[k]) || own[0] || null };
  const at = PLACES[world.toys[assigning.toy]];
  Object.assign(overview, at ? { x: at.x, y: at.y } : { x: world.player.x, y: world.player.y });
  $('assignBar').hidden = false; $('assignAuto').textContent = 'Put away'; $('assignCancel').textContent = 'Done';
  $('tray').hidden = false;
  document.body.classList.add('assigning', 'deco');
  showDeco();
  resize(true);
}
function showDeco() {
  const id = assigning.toy, own = world.toys, all = Object.keys(world.chest.toys).filter((k) => TOYS[k] && !isStyle(k) && TOYS[k].where !== 'lights');
  $('assignWho').replaceChildren(...(id ? [toyCanvas(id, own[id], 40, 40)] : []));
  $('assignText').textContent = id ? `${TOYS[id].name}: tap a place` : 'Nothing to place yet';
  $('assignAuto').hidden = !id || !own[id];
  const button = (cls, name) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: cls }); b.setAttribute('aria-label', name); return b; };
  $('spots').replaceChildren(...(id ? placesFor(id) : []).map((at) => {
    const p = PLACES[at], who = Object.keys(own).find((o) => own[o] === at), b = button(`spot place ${who === id ? 'now' : who ? 'taken' : 'free'}`, who ? `${p.name}: ${TOYS[who].name}` : p.name);
    b.dataset.key = at; b.dataset.x = p.x; b.dataset.y = p.y;
    if (who) b.append(toyCanvas(who, at, 40, 40)); else b.textContent = '+';
    b.addEventListener('click', () => { if (who === id) return; world.moveToy(id, at); audio.upgrade(); save(); showDeco(); });
    return b;
  }));
  const x = $('tray').scrollLeft;
  $('tray').replaceChildren(...all.map((k) => { const b = button(`${k === id ? 'on' : ''} ${own[k] ? '' : 'away'}`, TOYS[k].name); b.append(toyCanvas(k, own[k], 50, 46)); b.addEventListener('click', () => { assigning.toy = k; const p = PLACES[own[k]]; if (p) Object.assign(overview, { x: p.x, y: p.y }); audio.click(); showDeco(); resize(true); }); return b; }),
    Object.assign(button('more', 'Rose\'s catalog'), { textContent: 'Buy more', onclick: () => { endAssign(); ui.open('catalog', {}); } }));
  $('tray').scrollLeft = x;
}
/** While decorating, a drag moves the view over the land. */
function panDeco(dx, dy) {
  const { scale } = overview, W = world.farm.width || world.width, H = 1880, w = vw / scale, h = vh / scale, pad = 60 / scale;
  overview.x = w > W ? W / 2 : clamp(overview.x - dx / scale, w / 2 - pad, W - w / 2 + pad); overview.y = h > H + 2 * pad ? H / 2 : clamp(overview.y - dy / scale, h / 2 - pad * 2, H - h / 2 + pad * 2);
}
function endAssign() {
  assigning = null; $('tray').hidden = true; document.body.classList.remove('deco');
  $('assignAuto').hidden = false; $('assignAuto').textContent = 'Help anywhere'; $('assignCancel').textContent = 'Cancel';
  $('assignBar').hidden = true;
  $('spots').replaceChildren();
  document.body.classList.remove('assigning');
  resize(true);
}
$('assignAuto').addEventListener('click', () => { if (!assigning?.deco) { pickSpot('auto'); return; } world.moveToy(assigning.toy, ''); audio.click(); save(); showDeco(); });
$('assignCancel').addEventListener('click', endAssign);

/* ------------------------------------------------------------------ photos */

/** The photo button: every box goes away, the whole farm is on the screen, and the picture goes into the album. */
let shoot = null;
function startShot() {
  if (!world || shoot || assigning || world.show || world.phase === 'done') return;
  ui.close(true); closeProgress(); dropInput(); audio.click();
  const now = performance.now();
  shoot = { at: now + 700, until: now + 1900, done: false };
  document.body.classList.add('showtime', 'shooting');
  resize(true);
}
function endShot() { shoot = null; document.body.classList.remove('showtime', 'shooting'); resize(true); toast('The photo is in your album!'); journey.seen.add('photo'); }

/* ----------------------------------------------------- what the cards may ask for */

const app = {
  get world() { return world; },
  get journey() { return journey; },
  save, toggleMute, feedbackInfo, copyFeedback, shareFeedback, toast,
  assign: startAssign, place: startPlace,
  /** Shows what was just built across the road. */
  look: (id) => { const p = id === 'house' ? HOUSE_AT : TOWN_AT[townOf(world.state.id).indexOf(id)]; world.confetti(p.x, p.y - 90, 50); lookAt({ x: p.x, y: p.y - 70 }, 3.2, true); },
  onOpen() { dropInput(); document.body.classList.add('modal-open'); $('tip').hidden = true; },
  onClose() { document.body.classList.remove('modal-open'); if (!world && pickedFarm) pickFarm(pickedFarm); save(); },
  /** Everybody who could come along to the next state. */
  choosable() { const s = STATES[levelAt(picked).state - 1]; return world || !s ? [] : journey.farms[s.id] ? journey.team(s.id) : journey.teams[s.id] || []; },
  setup({ key, crew, gift, manager }) {
    journey.moveOn(key, crew, gift, manager);
    ui.close(true);
    startLevel(key);
  },
  /** The farm as it looked on the very first day in this state, for the postcard. */
  firstDay: () => journey.firstDay(world.state),
  onward() {
    const key = world.level.key, state = world.state.id, next = journey.after(key), had = !!journey.farms[state], paid = journey.leave(world);
    showMap(next && journey.open(next.key) ? next.key : key, true);
    payFund(paid);
    // After the very last state nobody asks who stays, so this is the moment.
    if (paid?.state && !next && !had && journey.team(state).length > 1) ui.open('manager', { id: state });
  },
  get photos() { return photos; },
  dropPhoto(id) { photos = photos.filter((p) => p.id !== id); store.set(PHOTO_KEY, JSON.stringify(photos)); },
  savePhoto(id) { const p = photos.find((x) => x.id === id); if (p) Object.assign(document.createElement('a'), { href: p.img, download: `sunny-acres-${p.text.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg` }).click(); },
  stay() { world.stay(); starsWere = null; toast(world.state.levels.length === world.level.n && !journey.farms[world.state.id] ? `${world.state.name} is yours. No goal, no payments!` : 'No goal and no payments. Leave when you like!'); save(); },
  restart() { startLevel(world.level.key, true); },
  toMap() { showMap(world.level.key); },
  reset() { store.del(SAVE_KEY); store.del(PHOTO_KEY); photos = []; journey = new Journey(null); world = null; showMap('iowa1'); },
};
const ui = createUI(app);

/* ------------------------------------------------------------ playing a level */

let result = null, cardDay = 0, cardT = 0, doneT = 0;
/** Starts the level `key`, or visits the farm that is kept in the state `home`. */
function startLevel(key, again, home) {
  if (world) journey.hold(world);
  const l = levelAt(key), going = !!home || (!again && journey.waiting(key));
  world = home ? journey.visit(home) : journey.begin(key, again);
  document.body.classList.remove('showtime');
  world.calm = calmer.matches; world.life = new Life(world);
  result = null; focus = null; talk.length = 0; speech = null; cardT = 0; lesson = null;
  cardDay = going ? world.day : 0;
  Object.assign(cam, { x: world.player.x, y: world.player.y });
  shownMoney = world.money; lastBill = null;
  for (const k in hud) delete hud[k];
  $('map').hidden = true; document.body.classList.remove('on-map');
  $('toast').classList.remove('show'); toasts.length = 0;
  closeProgress(); tripsOpen = false; starsWere = null; peekT = 2.7; glided = '';
  if (home) { journey.paid = null; journey.at = key; }
  if (home) banner(`Welcome back to ${world.state.name}`, world.state.farm); else banner(`${world.state.name} ${l.n}`, l.name);
  if (!going) story(l.before);
  if (journey.paid?.gain) toast(`+${usd(journey.paid.gain)} for Rose's travel fund!`);
  resize(true);
  save();
}
/** A big title that comes and goes by itself. */
function banner(small, big) {
  const b = $('banner');
  bannerT = 2.6;
  $('bannerSmall').textContent = small; $('bannerBig').textContent = big;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}

/* ----------------------------------------------------------- people talking */

const talk = [];                      // bubbles that are still to come
let speech = null, lesson = null, lessonT = 0;
const readTime = (t) => Math.max(3.4, 1.6 + t.length * 0.055);
function story(lines, then) { lines.forEach(([who, text], i) => talk.push({ who, text, story: true, then: i === lines.length - 1 ? then : null })); if (!lines.length) then?.(); }
function penny(id, v = {}) { talk.push({ who: 'penny', text: PENNY[id].replace(/\{(\w+)\}/g, (_, k) => v[k]) }); }
function nextSpeech() { const s = speech; speech = null; s?.then?.(); }
/** Skips the rest of the story at once. */
function skipStory() { const then = [speech, ...talk].find((s) => s?.then)?.then; for (let i = talk.length - 1; i >= 0; i--) if (talk[i].story) talk.splice(i, 1); speech = null; then?.(); }
function updateTalk(dt) {
  if (speech && (speech.t -= dt) <= 0) nextSpeech();
  if (ui.isOpen && speech && !speech.story) speech.t += dt;          // nobody reads behind a card
  if (!speech && talk.length && !ui.isOpen && !assigning) { speech = talk.shift(); speech.t = speech.len = readTime(speech.text); speech.id = `s${Math.random()}`; }
  world.hold = !!speech?.story && world.phase === 'day' && world.day === 1;
  world.talking = !!speech;
  // Lessons wait until nobody is talking, and leave by themselves.
  const l = speech || ui.isOpen || assigning || world.paused || !$('deal').hidden || busy() ? null : currentLesson(world, journey.seen);
  if (l !== lesson) { lesson = l; lessonT = 0; }
  if (lesson && !lesson.stay && (lessonT += dt) > (lesson.at ? 11 : 8)) { journey.seen.add(lesson.id); lesson = null; }
  const say = ui.isOpen || assigning ? null : speech || lesson, key = say ? `${say.id}|${!!speech}` : '';
  set('say', key, () => {
    $('bubble').hidden = !say;
    if (!say) return;
    $('say').textContent = say.text || say.say;
    $('skipLink').hidden = !say.story;
    $('who').replaceChildren(faceCanvas(PEOPLE[say.who || 'rose'].look, 58));
    $('bubble').classList.toggle('story', !!say.story);
    $('bubble').classList.remove('in'); void $('bubble').offsetWidth; $('bubble').classList.add('in');
  });
}
$('bubble').addEventListener('click', (e) => { audio.click(); if (e.target.id === 'skipLink') skipStory(); else if (speech) nextSpeech(); else if (lesson && !lesson.stay) journey.seen.add(lesson.id); });

/* --------------------------------------------------------------------- HUD */

function togglePause() {
  if (world?.phase !== 'day') return;
  world.paused = !world.paused; free = false; dropInput();
  audio.click();
}
const press = (id, fn) => $(id).addEventListener('click', (e) => { audio.unlock(); fn(); e.currentTarget?.blur?.(); });
press('btnPause', togglePause);
press('btnSpeed', () => { world.speed = world.speed === 1 ? 2 : 1; audio.click(); });
press('btnStaff', () => ui.open(world.farm.workers.length ? 'staff' : 'hire'));
press('btnBoard', () => ui.open('board'));
press('btnPrices', () => ui.open('prices'));
press('btnMe', () => ui.open('me'));
press('btnBank', () => ui.open('bank'));
press('btnSky', () => ui.open('plan'));
press('btnOrder', () => ui.open('order'));
for (const id of ['btnShot', 'btnCam']) press(id, startShot);
for (const id of ['barMain', 'legend']) press(id, () => { audio.click(); toggleProgress(); });
press('barPause', togglePause);
$('quest').addEventListener('click', (e) => { if (!e.target.closest('#goalPay')) { audio.click(); toggleProgress(); } });
press('btnBoat', () => { const d = dockOf(); if (!d) return; audio.click(); lookAt(BOAT_AT, 6, true); tripsOpen = !tripsOpen; closeProgress(); });
press('btnShop', () => ui.open('shop'));
press('btnRide', () => { const t = world?.farm.tractor; if (!t || !world.running) return; if (t.rider) { t.dismount(world.farm); audio.click(); } else t.mount(world.farm); });
press('btnHelp', () => ui.open('help'));
press('btnMenu', () => ui.open('menu'));
press('goalPay', () => { if (world.staying) app.onward(); else if (world.payNow()) { audio.upgrade(); save(); } });
press('night', tapNight);
for (const s of document.querySelectorAll('[data-dock]')) s.append(iconCanvas(s.dataset.dock, 32));
$('version').textContent = `Version ${VERSION}`;
$('trips').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.id) { world.chooseTrip(b.dataset.id); audio.upgrade(); tripsT = 0.9; } else { tripsOpen = false; ui.open('addWorker', { key: 'dock' }); }
  b.blur();
});

/* ------------------------------------------------------- the progress window */

let progressT = 0;                    // seconds until it closes by itself; Infinity after a tap
let peekT = 0, starsWere = null, bannerT = 0;
function openProgress(seconds) { progressT = Math.max(progressT, seconds); }
function closeProgress() { progressT = 0; }
function toggleProgress() { if (progressT > 0) closeProgress(); else { openProgress(Infinity); tripsOpen = false; } }
/** Tapping anywhere else closes the small windows; the tap itself still counts. */
addEventListener('pointerdown', (e) => {
  if (progressT > 0 && !e.target.closest?.('#progress, #barMain, #legend, #quest')) closeProgress();
  if (tripsOpen && !e.target.closest?.('#trips, #btnBoat')) tripsOpen = false;
}, true);
$('progress').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const go = b.dataset.go;
  b.blur();
  if (go === 'speed') { $('btnSpeed').click(); return; }
  if (go === 'mute') { toggleMute(); return; }
  closeProgress();
  if (go === 'next') app.onward(); else if (go === 'map') app.toMap(); else if (go === 'pay') $('goalPay').click(); else ui.open(go);
});
const row = (icon, text, go, word = 'Open', cls = '') => `<div class="prog-row ${cls}"><i data-ic="${icon}" data-sz="26"></i><p>${text}</p>${go ? `<button type="button" class="btn small ${go === 'pay' || go === 'next' ? 'go' : ''}" data-go="${go}">${word}</button>` : ''}</div>`;
/** Everything the bar only hints at: the goal, the stars, the payment, the weather and the orders. */
function updateProgress(dt) {
  const w = world, l = w.level, stars = `${w.reached}|${!w.missed}|${w.extraOk}`;
  bannerT -= dt;
  if (starsWere !== null && starsWere !== stars && !w.staying) openProgress(3);
  starsWere = stars;
  if (peekT > 0 && bannerT <= 0 && !ui.isOpen && (peekT -= dt) <= 0) openProgress(3);
  if (ui.isOpen || assigning || w.phase !== 'day') progressT = Math.min(progressT, 0);
  // A desktop has room for the goal all the time, so there it only opens after a click.
  const on = progressT > 0 && (phone || progressT === Infinity);
  if (progressT > 0) progressT -= dt;
  set('progOn', on, (v) => { $('progress').hidden = !v; $('barMain').setAttribute('aria-expanded', v); $('quest').setAttribute('aria-expanded', v); delete hud.prog; });
  if (!on) return;
  const [n, of] = w.progress(l.goal), money = (v) => (l.goal.k === 'earn' ? usd(v) : v), bill = w.guided ? null : w.bill, c = w.contract, today = w.notice(w.day), next = w.notice(w.day + 1), x = l.extra, xn = x.k === 'days' ? '' : `: ${Math.floor(x.k === 'lost' ? w.lv.lost : Math.min(x.n, w.progress(x)[0]))}`;
  const star = (cls, text) => `<li class="${cls}"><i>★</i>${text}</li>`, bad = x.k === 'days' || x.k === 'lost';
  const html = `<div class="prog-top"><b>${esc(w.eventOn ? l.event.name : `Day ${w.day}`)}</b><span class="sky"><i style="left:${Math.round(clamp(w.t / w.dayLen, 0, 1) * 50) * 2}%"></i></span><button type="button" class="mini-btn ${w.speed > 1 ? 'fast' : ''}" data-go="speed" aria-label="Speed">${w.speed}x</button><button type="button" class="mini-btn" data-go="help" aria-label="How to play">?</button><button type="button" class="mini-btn" data-go="menu" aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></div>
    ${w.kept ? row('heart', 'This farm is yours.<small>No goal and no payments.</small>', 'map', 'To the map') : w.staying ? row('truck', 'The level is done.<small>Stay as long as you like.</small>', 'next', 'Next stop') : `<ul class="prog-stars">${star(w.reached ? 'on' : '', `${goalText(l.goal, l)[0]}: ${money(Math.min(n, of))}`)}${star(w.missed ? 'off' : w.reached && !w.bill ? 'on' : 'maybe', 'Every payment on time')}${star(w.extraOk ? (bad && !w.reached ? 'maybe' : 'on') : bad ? 'off' : '', goalText(x, l)[0] + xn)}</ul>`}
    ${bill ? row('bank', `<b>${usd(bill.amount)}</b> ${w.daysLeft ? `at sunset of day ${bill.day}` : 'at sunset today'}<small>${{ ok: 'You are on track', tight: 'It will be close', short: 'Not enough yet' }[w.track]}</small>`, w.reached ? (w.money >= bill.amount ? 'pay' : 'bank') : 'bank', w.reached && w.money >= bill.amount ? 'Pay now' : 'Open', w.track === 'short' ? 'bad' : '') : ''}
    ${next ? row(next.sky.icon, `Tomorrow: <b>${esc(next.text)}</b><small>Today: ${esc(today.text)}</small>`, 'plan') : ''}
    ${c ? row(c.type, `<b>${esc(c.who)}</b>: ${c.got} of ${c.n}<small>${c.until === w.day ? 'Ready by tonight' : `Ready by day ${c.until}`}</small>`, 'order') : w.offers.length ? row('deed', `<b>${w.offers.length} orders</b> to choose from`, 'order') : ''}`;
  set('prog', html, (v) => { const f = document.activeElement?.closest?.('#progress') && document.activeElement.dataset.go; $('progress').innerHTML = v; ui.hydrate($('progress')); if (f) $('progress').querySelector(`[data-go="${f}"]`)?.focus(); });
}

/* --------------------------------------------------- looking at something far away */

const BOAT_AT = { x: 250, y: 850 };
let glided = '';                      // the last trip or pickup the camera has shown
let scene = null;                     // a customer or a van that the player should see
/** Looks at the road as soon as the player stands still, while the vehicle is there. */
function updateScene() {
  const r = scene?.ride;
  if (!r) return;
  if (r.state === 'out' || r.gone) { scene = null; return; }
  if ((r.stopped || Math.abs(r.x - r.stop) < 130) && lookAt(scene.at, 2.7, false, scene.key)) scene = null;
}
const dockOf = () => world?.farm.machines.find((m) => m.kind === 'dock');
const still = () => Math.hypot(world.input.x, world.input.y) < 0.1 && Math.hypot(world.player.vx, world.player.vy) < 25;
/** Glides to a place for a moment and comes back. Without `asked` it is polite: once per `key`,
    never while the player moves or a card is open, and never for people who want less motion. */
function lookAt(at, seconds = 2, asked = false, key = '') {
  if (!asked && (glided === key || !still() || ui.isOpen || assigning || focus || speech || world.calm || world.paused || inView(at, at.road ? 90 : 40))) return false;
  if (!asked) glided = key;
  focus = { ...at, glide: true, look: true, until: performance.now() + seconds * 1000 };
  return true;
}

function toggleMute() {
  const m = !audio.muted;
  audio.setMuted(m);
  store.set(MUTE_KEY, m ? '1' : '');
  syncMute();
  if (!m) audio.click();
}
function syncMute() {
  $('btnMute').setAttribute('aria-pressed', audio.muted);
  $('btnMute').setAttribute('aria-label', audio.muted ? 'Turn sound and music on' : 'Turn sound and music off');
}
audio.setMuted(store.get(MUTE_KEY) === '1');
syncMute();
press('btnMute', toggleMute);

/* Short messages wait for their turn: never over a card, and never as a third box. */
const toasts = [];
let toastT = 0;
function toast(text) { if (toasts.at(-1) !== text) toasts.push(text); if (toasts.length > 3) toasts.shift(); }
/** The boxes that are open right now, apart from the bars and the message itself. */
const boxes = () => ['sheet', 'progress', 'night', 'bubble', 'trips', 'deal'].filter((id) => !$(id).hidden).length + (bannerT > 0 ? 1 : 0);
const busy = () => boxes() - ($('bubble').hidden ? 0 : 1) > 1;
function updateToast(dt) {
  const el = $('toast'), room = $('sheet').hidden && $('progress').hidden && $('night').hidden && bannerT <= 0 && boxes() < 2;
  if (toastT > 0 && ((toastT -= dt) <= 0 || !room)) { toastT = 0; el.classList.remove('show'); return; }
  if (toastT <= 0 && toasts.length && room && !assigning) { el.textContent = toasts.shift(); el.classList.add('show'); toastT = toasts.length ? 1.5 : 2.3; }
}

let shownMoney = 0, lastBill = null;
const hud = {};
/** Touches the DOM only when a value actually changed. */
function set(key, value, apply) { if (hud[key] !== value) { hud[key] = value; apply(value); } }
const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

/** Turns what happened in the world into words, toasts and small animations. */
function readEvents() {
  const p = world.player;
  for (const e of world.events.splice(0)) {
    if (e.type === 'unlock') {
      toast(`${e.label} built!`); save();
      if (!world.calm && dist(e.at.x, e.at.y, p.x, p.y) > 230) focus = { ...e.at, y: e.at.y - 40, glide: true, look: true, until: performance.now() + 1500 };
      if (e.id === 'bakery' && world.level.guided) penny('seed', { n: world.due });
    } else if (e.type === 'toast') toast(e.text);
    else if (e.type === 'money') again($('moneyPill'), 'bump');
    else if (e.type === 'rank') toast(`${e.name} is now ${['', 'trained', 'an expert', 'a master'][e.rank]}! ${RANKS[e.rank].info}`);
    else if (e.type === 'lot') { if (!ui.isOpen && !assigning) ui.open('lot', { id: e.id }); }
    else if (e.type === 'reached') { again($('quest'), 'done'); audio.fanfare(); world.confetti(p.x, p.y - 60, 40); toast(world.bill ? 'Goal reached! Now the payment.' : 'Goal reached!'); }
    else if (e.type === 'paid') { audio.chime(); world.coins(p.x, p.y - 40, 18); world.confetti(p.x, p.y - 60, 30); toast(`Paid ${usd(e.amount)}!`); if (world.level.guided || e.late) penny(e.late ? 'paidLate' : 'paid'); }
    else if (e.type === 'late') penny('late', { n: usd(e.fee) });
    else if (e.type === 'part' || e.type === 'forgive') penny(e.type);
    else if (e.type === 'night') { dropInput(); showNight(); save(); }
    else if (e.type === 'morning') { cardT = 0; if (world.toys.horn) audio.honk(world.toys.horn); free = false; save(); if (world.eventOn && world.day === world.level.event.from) { banner('Today', world.level.event.name); audio.fanfare(); } }
    else if (e.type === 'gear') { const x = e.kind === 'tractor' && world.farm.workers.find((h) => h.job?.k === 'tractor'); toast(e.kind === 'nets' ? `${e.name}: watch the boat!` : x ? `${x.name} drives the ${e.name.toLowerCase()}!` : world.farm.workers.length ? 'Whoever is free drives it!' : 'Hire a driver, or ride it yourself!'); lookAt(e.kind === 'nets' ? BOAT_AT : { x: world.farm.tractor.x, y: world.farm.tractor.y }, 2, true); }
    else if (e.type === 'road') scene = { ...e, key: `road${world.day}|${Math.round(world.t)}` };
    else if (e.type === 'toy') { audio.fanfare(); toast(`${TOYS[e.id].name} is yours!`); save(); }
    else if (e.type === 'step') { again($('quest'), 'done'); again($('bar'), 'done'); audio.fanfare(); banner(e.i ? 'Almost there!' : 'A good start!', e.i ? 'Two steps done' : 'One step done'); }
    else if (e.type === 'surprise') { toast(SURPRISES[e.k]); lookAt(e.at, 2, false, `surprise${world.day}`); }
    else if (e.type === 'busOff') toast(e.pay ? `${e.n} of ${e.of} children served! +${usd(e.pay)}` : `The bus leaves. ${e.n} of ${e.of} children served`);
    else if (e.type === 'express') toast(`${e.n} people at once! ${usd(e.tips)} in tips`);
    else if (e.type === 'fund') { toast(`+${usd(e.n)} for Rose's travel fund!`); save(); }
    else if (e.type === 'grown') toast(['', 'The farm has stone paths now!', 'Flowers grow along the paths!', 'New lamps light the farm!', 'The whole farm is in bloom!'][e.n]);
    else if (e.type === 'boat') lookAt(BOAT_AT, 2, false, `boat${world.day}|${e.trip}`);
    else if (e.type === 'catch') { if (e.storm || e.first) toast(e.storm ? `A storm! Only ${e.n} fish` : `${e.name} is back with ${e.n} fish`); world.float(`+${e.n} fish`, 330, 780, e.storm ? '#c94a38' : '#2f7f96', 24); if (e.storm) audio.full(); else if (e.first) audio.upgrade(); else audio.pop(4); }
    else if (e.type === 'find') { audio.fanfare(); toast(e.text ? `Rose wrote: "${e.text}"` : `${e.first ? 'New: ' : ''}${FINDS[e.id].name}!`); save(); }
    else if (e.type === 'collection') { toast(`The whole collection! +${usd(e.n)} for the travel fund`); save(); }
    else if (e.type === 'contract') { toast(e.ok ? `${e.who}: thank you! +${usd(e.pay)}` : `${e.who} is sad. -${usd(e.pay)}`); if (e.ok) { audio.fanfare(); world.coins(p.x, p.y - 40, 18); } }
    else if (e.type === 'opening') { ui.close(true); if (assigning) endAssign(); startShow(() => { toast('The farm is complete!'); save(); }); }
    else if (e.type === 'flash') takePhoto({ x: STAGE.x - STAGE.w / 2, y: STAGE.y - STAGE.h / 2 - 20, w: STAGE.w, h: STAGE.h }, 640, `Grand opening in ${world.state.name}`, true);
    else if (e.type === 'showEnd') { document.body.classList.remove('showtime'); const f = afterShow; afterShow = null; f?.(); }
    else if (e.type === 'won') {
      result = journey.finish(world);
      const w = world, x = goalText(w.level.extra, w.level)[0], won = { stars: result.stars, best: result.best, last: !result.next, state: result.card, level: w.level, paid: !w.missed, extra: w.extraOk, extraText: x, gift: result.gift, end: result.end, banked: result.banked, name: w.state.name, next: STATES[w.level.state + 1]?.name, replay: !!journey.farms[w.state.id] };
      ui.close(true); if (assigning) endAssign();
      speech = null; talk.length = 0;
      audio.fanfare(); doneT = 0; save();
      const card = () => story(w.level.after, () => { toasts.length = 0; ui.open('win', won); audio.fanfare(); });
      if (result.end && w.won >= 3 && w.canOpen?.()) startShow(card); else card();
    }
  }
}
/** The grand opening. Afterwards `then` goes on with whatever was next. */
let afterShow = null;
function startShow(then) {
  afterShow = then; journey.opened[world.state.id] = true;
  dropInput(); closeProgress(); speech = null; talk.length = 0; tripsOpen = false;
  document.body.classList.add('showtime');
  world.open(PEOPLE.rose.look);
  banner('Grand opening', world.state.farm);
  audio.horn();
  story(OPENING[world.state.id].map((t) => ['rose', t]));
  save();
}

/** The short summary between two days. It closes by itself. */
/** The rest of the evening card, for players who want to know more. */
function moreNight(r) {
  const m = r.more || {}, row = (icon, name, text) => `<li><i data-ic="${icon}" data-sz="26"></i><div><small>${name}</small><b>${text}</b></div></li>`;
  const slow = !m.slow ? EVENING.fine : m.slow.kind ? EVENING[m.slow.kind](m.slow.n) : `${EVENING.empty(GOODS[m.slow.icon], m.slow.n)} ${m.slow.why}`;
  return `<ul class="more">${row('coin', 'Spent today', usd(r.spent || 0))}${m.best ? row(m.best.type, 'Best seller', `${cap(GOODS[m.best.type])}, ${m.best.n} sold`) : ''}${row(m.slow?.icon || 'heart', 'Slowed you down most', slow)}${m.star ? row('trophy', 'Worker of the day', EVENING.star(esc(m.star.name), Math.round(m.star.part * 100))) : ''}</ul><span class="btn go">${EVENING.next}</span>`;
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
/** The first tap keeps the card open and shows more. The next one starts the day. */
function tapNight() {
  if (world?.phase !== 'night') return;
  audio.click();
  if (world.reading || !world.report) world.morning(); else { world.reading = true; showNight(); }
}
function showNight() {
  const r = world.report, p = r.pay, line = (icon, text, cls = '') => `<p class="${cls}"><i data-ic="${icon}" data-sz="24"></i><span>${text}</span></p>`;
  const pay = !p ? '' : p.kind === 'paid' ? line('bank', `Paid <b>${usd(p.amount)}</b>, thank you!`, 'glad') : p.kind === 'late' ? line('bank', `Not enough. One more day, now <b>${usd(p.amount)}</b>`, 'bad') : line('bank', `Ms. Penny took <b>${usd(p.amount)}</b>`, 'bad');
  const notes = r.notes.slice(0, 2).map((n) => (n.kind === 'star' ? line('star', `${esc(n.name)} got better: ${n.n} stars in ${{ field: 'Field', kitchen: 'Kitchen', shop: 'Shop' }[n.skill]}`, 'glad') : line('frown', `${esc(n.name)} was unhappy and left`, 'bad'))).join('');
  const cards = r.posts?.length ? line('card', `${r.posts.map((x, i) => `${esc(x.name)} sent <b>${usd(x.n)}</b> from ${x.state}`).join('. ')}.`, 'glad') : '';
  $('night').innerHTML = `<h2>Day ${r.day} is over</h2><div class="sums"><div><small>Earned</small><b class="plus">${usd(r.earned)}</b></div>${r.wages ? `<div><small>Wages</small><b class="minus">-${usd(r.wages)}</b></div>` : ''}<div><small>Shoppers</small><b>${r.served}</b></div></div>${pay}${cards}${r.spoiled ? line('fish', `${r.spoiled} fish did not keep`, 'bad') : ''}${notes}${world.reading ? moreNight(r) : '<i class="timer"></i>'}`;
  $('night').classList.toggle('open', !!world.reading);
  ui.hydrate($('night'));
}

/** Opens at most one card per day, and only for a decision that waits. */
function dailyCard(dt) {
  if (cardDay === world.day || world.surprise || world.phase !== 'day' || speech || talk.length || ui.isOpen || assigning || world.paused || (lesson?.stay)) return;
  if ((cardT += dt) < 1.4) return;
  const asks = world.farm.workers.find((x) => x.asks);
  if (world.offers.length && !world.goalMet) { cardDay = world.day; ui.open('order'); } else if (asks) { cardDay = world.day; ui.open('worker', { id: asks.id }); }
}

/** A card or a story is open, or a card is about to open: no surprise now. */
const cardWaits = () => ui.isOpen || !!speech || talk.length > 0 || !!assigning || (cardDay !== world.day && ((world.offers.length > 0 && !world.goalMet) || world.farm.workers.some((x) => x.asks)));

/** The two power buttons fill up like a clock. Tapping one works from anywhere on the farm. */
const powerKeys = {};
for (const k in POWERS) {
  const b = powerKeys[k] = Object.assign(document.createElement('button'), { type: 'button', className: 'roundkey power', id: `power-${k}`, hidden: true });
  b.append(iconCanvas(POWERS[k].icon, 34)); b.dataset.tip = POWERS[k].name;
  b.addEventListener('click', () => {
    audio.unlock(); b.blur();
    if (!world || world.phase !== 'day' || world.paused || ui.isOpen) return;
    const field = k === 'harvest' && world.waveField;
    if (world.use(k)) { again(b, 'fired'); const at = field || { x: world.farm.register.x + 120, y: world.farm.register.y }; if (still()) lookAt({ x: at.x, y: at.y }, k === 'harvest' ? 2 : 3.6, !inView(at, 60)); }
    else { audio.click(); toast(world.charge[k] < 1 ? `${POWERS[k].name} fills up while you sell` : 'Nobody is in line yet'); }
  });
  $('powers').append(b);
}
function updatePowers() {
  const t = world.farm.tractor;
  set('ride', assigning || world.phase !== 'day' ? '' : t.rider ? 'Get off' : t.near(world.farm) ? 'Ride' : '', (v) => { $('btnRide').hidden = !v; $('btnRide').lastElementChild.textContent = v; $('btnRide').setAttribute('aria-label', v === 'Ride' ? 'Ride the tractor' : 'Get off the tractor'); });
  for (const k in POWERS) {
    const b = powerKeys[k], v = !world.has('powers') || world.phase !== 'day' || assigning ? '' : world.charge[k] >= 1 ? 'full' : String(Math.floor(world.charge[k] * 40) / 40);
    set(`power${k}`, v, (x) => { b.hidden = !x; b.classList.toggle('full', x === 'full'); b.style.setProperty('--k', x === 'full' ? '100%' : `${(+x || 0) * 100}%`); b.setAttribute('aria-label', `${POWERS[k].name}${x === 'full' ? ', ready' : `, ${Math.round((+x || 0) * 100)}% full`}`); });
  }
}
/** The merchant asks one question. Doing nothing means no. */
function updateDeal() {
  const s = world.surprise, on = s?.k === 'merchant' && s.ride.stopped && !ui.isOpen && !assigning && !speech && world.phase === 'day', o = on && s.offer;
  set('deal', on ? `${o.toy || o.type}|${o.n}|${o.pay}` : '', (v) => {
    $('deal').hidden = !v;
    if (!v) return;
    if (still() && !focus) lookAt({ x: s.ride.x, y: 1190, road: true }, 3, true);
    $('deal').innerHTML = `<span class="who"></span><div><p>${MERCHANT.name}: ${o.toy ? `"${TOYS[o.toy].name}! Only I have it. <b>${usd(o.pay)}</b> from the ${o.from}?"` : `"I take ${o.n} ${GOODS[o.type]} for <b>${usd(o.pay)}</b>!"`}</p><div class="row"><button type="button" class="btn small go" data-yes="1">Deal!</button><button type="button" class="btn small" data-yes="">No, thanks</button></div></div>`;
    $('deal').querySelector('.who').append(o.toy ? toyCanvas(o.toy, '', 60, 60) : faceCanvas(MERCHANT.look, 54));
  });
}
$('deal').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { audio.click(); world.answer(!!b.dataset.yes); save(); } });

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function updateHud(dt) {
  world.hushed = cardWaits();
  readEvents();
  updateTalk(dt);
  dailyCard(dt);
  shownMoney = Math.abs(world.money - shownMoney) < 1 ? world.money : lerp(shownMoney, world.money, 1 - Math.exp(-18 * dt));
  set('money', Math.round(shownMoney), (v) => { $('money').textContent = usd(v); });
  const w = world, p = w.player, f = w.farm, l = w.level;
  set('barMoney', Math.round(shownMoney), (v) => { $('barMoney').textContent = v >= 1e5 ? `$${Math.round(v / 1000)}k` : usd(v); });
  set('carry', p.stack.length ? `${p.stack.length}/${p.cap}` : '', (v) => { $('carryPill').hidden = !v; $('carry').textContent = v; });
  set('full', p.stack.length >= p.cap, (v) => $('carryPill').classList.toggle('full', v));
  set('day', w.eventOn ? l.event.name : `Day ${w.day}`, (v) => { $('dayLabel').textContent = v; });
  set('sun', Math.round(clamp(w.t / w.dayLen, 0, 1) * 200) / 2, (v) => { $('sun').style.left = $('barSun').style.left = `${v}%`; });
  // The time that is left of the day is always on the screen, on a phone too.
  const left = Math.max(0, w.dayLen - w.t);
  set('clock', clock(Math.ceil(left)), (v) => { $('barClock').textContent = $('dayClock').textContent = v; });
  set('late', left < LAST_CALL + 4, (v) => { $('barTime').classList.toggle('late', v); $('dayClock').classList.toggle('late', v); });
  set('paused', w.paused, (v) => { $('btnPause').classList.toggle('paused', v); $('barPause').classList.toggle('paused', v); for (const id of ['btnPause', 'barPause']) $(id).setAttribute('aria-label', v ? 'Go on' : 'Pause'); $('pausedNote').hidden = !v; });
  set('speed', w.speed, (v) => { $('btnSpeed').textContent = `${v}x`; $('btnSpeed').classList.toggle('fast', v > 1); });
  set('night', w.phase === 'night', (v) => { $('night').hidden = !v; document.body.classList.toggle('night', v); });

  // The payment, with a countdown that is always on the screen.
  const bill = w.guided ? null : w.bill;
  set('bank', bill ? `${usd(bill.amount)}|${w.track}|${bill.late}` : '', (v) => {
    $('btnBank').hidden = !v;
    if (!v) return;
    const [a, t] = v.split('|');
    $('payAmount').textContent = a;
    $('btnBank').className = `paychip ${t}`;
    $('btnBank').dataset.tip = { ok: 'You are on track', tight: 'It will be close', short: 'Not enough yet' }[t];
    if (lastBill !== a) { lastBill = a; again($('btnBank'), 'pop'); }
  });
  if (bill) set('due', `${w.daysLeft ? `day ${bill.day}, ` : 'sunset, '}${clock(w.dueIn)}`, (v) => { $('payWhen').textContent = v; });
  set('barPay', bill ? `${usd(bill.amount)}|${bill.late || (w.track === 'short' && !w.reached && w.dueIn < w.dayLen + 10)}` : '', (v) => { $('barPay').hidden = !v; const [a, r] = v.split('|'); $('barPayN').textContent = a; $('barPay').classList.toggle('risk', r === 'true'); });
  if (bill) set('payFill', Math.round(clamp((w.money + f.cash.value) / bill.amount, 0, 1) * 50) * 2, (v) => { $('payFill').style.width = `${v}%`; });

  // The goal and the three stars.
  const [n, of] = w.progress(l.goal), [text, icon] = goalText(l.goal, l), pay = w.reached && bill;
  // The goal is a legend: a picture and a number for every star. Words appear only when there is something to do.
  set('goal', w.kept ? 'Your farm. Build whatever you like!' : w.staying ? 'Level done! Stay as long as you like.' : pay ? 'Goal reached! Only the payment is left.' : '', (v) => { $('goalText').textContent = v; $('goalText').hidden = !v; $('goalMore').hidden = !!v; });
  set('goalTip', text, (v) => { $('quest').dataset.tip = v; });
  set('goalIcon', icon, (v) => { $('goalIcon').replaceChildren(iconCanvas(v, 28)); $('barIcon').replaceChildren(iconCanvas(v, 26)); $('payIcon').replaceChildren(iconCanvas('bank', 22)); });
  const x = l.extra, [xText, xIcon] = goalText(x, l), xn = x.k === 'days' ? w.day : x.k === 'lost' ? w.lv.lost : Math.min(x.n, w.progress(x)[0]);
  set('extra', `${xIcon}|${x.k === 'days' ? `day ${xn}/${x.n}` : ['cash', 'earn'].includes(x.k) ? `$${short(xn)}/${short(x.n)}` : `${Math.floor(xn)}/${x.n}`}|${xText}`, (v) => { const [i, n3, t] = v.split('|'); $('extraIcon').replaceChildren(iconCanvas(i, 22)); $('barXIcon').replaceChildren(iconCanvas(i, 20)); $('extraN').textContent = $('barXN').textContent = n3; $('extraTip').dataset.tip = `Star 3: ${t}`; });
  set('goalN', w.kept ? w.state.name : w.staying ? '' : l.goal.k === 'event' && !w.eventOn ? `starts on day ${l.event.from}` : `${l.goal.k === 'earn' ? `${usd(Math.min(n, of))} / ${usd(of)}` : `${Math.min(n, of)} / ${of}`}`, (v) => { $('goalN').textContent = v; });
  set('barN', w.kept ? 'Your farm' : w.staying ? 'Next stop' : pay ? 'Pay!' : l.goal.k === 'event' && !w.eventOn ? `day ${l.event.from}` : l.goal.k === 'earn' ? `$${short(Math.min(n, of))}/${short(of)}` : `${Math.min(n, of)}/${of}`, (v) => { $('barN').textContent = v; });
  set('goalBar', Math.round(clamp(n / of, 0, 1) * 100), (v) => { $('goalFill').style.width = $('barFill').style.width = `${v}%`; });
  set('star1', w.reached, (v) => { $('star1').className = v ? 'on' : ''; });
  const safe = w.reached ? 'on' : 'maybe';                  // still possible, but not yet won
  set('star2', w.staying ? (w.won > 1 && !w.missed ? 'on' : 'off') : w.missed ? 'off' : safe, (v) => { $('star2').className = v; });
  set('star3', w.staying ? (w.won > 2 || (w.won > 1 && w.missed) ? 'on' : 'off') : ['days', 'lost'].includes(l.extra.k) ? (w.extraOk ? safe : 'off') : w.extraOk ? 'on' : '', (v) => { $('star3').className = v; $('barExtra').className = v; });
  set('barX', w.staying, (v) => { $('barExtra').hidden = v; });
  set('goalPay', w.kept ? '' : w.staying ? 'next' : pay ? `${w.money >= bill.amount ? 1 : 0}|${bill.amount}` : '', (v) => { $('goalPay').hidden = !v; $('goalPay').disabled = v !== 'next' && v[0] !== '1'; $('goalPay').textContent = v === 'next' ? 'Next stop' : `Pay ${usd(+v.split('|')[1] || 0)} and finish`; });

  // Buttons appear when their part of the game does.
  for (const [id, k] of [['btnStaff', 'staff'], ['btnBoard', 'board'], ['btnMe', 'upgrade'], ['btnPrices', 'prices'], ['btnShop', 'gear']]) set(id, w.has(k), (v) => { $(id).hidden = !v; });
  set('dot', f.workers.some((h) => h.asks || h.warned), (v) => { $('btnStaff').querySelector('.dot').hidden = !v; });
  const next = w.notice(w.day + 1);
  set('barSky', next?.icon || '', (v) => { $('barSky').hidden = !v; if (v) $('barSky').replaceChildren(iconCanvas(v, 21)); });
  set('sky', next ? `${w.notice(w.day).sky.icon}|${next.icon}|${next.types[0] || ''}|${next.text}` : '', (v) => {
    $('btnSky').hidden = !v;
    if (!v) return;
    const [a, b, t, words] = v.split('|');
    $('btnSky').replaceChildren(iconCanvas(a, 24), Object.assign(document.createElement('small'), { textContent: 'Tomorrow' }), iconCanvas(b, 24), ...(t ? [iconCanvas(t, 22)] : []));
    $('btnSky').dataset.tip = `Tomorrow: ${words}`;
  });
  const c = w.contract;
  set('barOrder', c ? `${c.type}|${Math.round(c.got / c.n * 20)}` : w.offers.length ? 'deed|0' : '', (v) => { const [i, k] = v.split('|'); $('barOrder').hidden = !v; if (v) $('barOrder').replaceChildren(iconCanvas(i, 21)); $('barOrder').style.setProperty('--k', `${(k || 0) * 5}%`); });
  set('order', c ? `${c.type}|${c.got}/${c.n}|${c.until === w.day ? 'tonight' : `day ${c.until}`}` : w.offers.length ? `deed|${w.offers.length} offers|` : '', (v) => {
    $('btnOrder').hidden = !v;
    const [i, a, b] = v.split('|');
    if (v) $('btnOrder').replaceChildren(iconCanvas(i, 24), Object.assign(document.createElement('b'), { textContent: a }), Object.assign(document.createElement('small'), { textContent: b }));
  });
  updateTrips(dt);
  updateScene();
  updatePowers();
  updateDeal();
  set('steps', w.guided ? '' : w.steps.map((s) => Math.round(s / l.goal.n * 100)).join('|'), (v) => { const [a, b] = v.split('|'); for (const e of [$('goalFill').parentNode, $('barFill').parentNode]) { e.classList.toggle('steps', !!v); e.style.setProperty('--a', `${a}%`); e.style.setProperty('--b', `${b}%`); } });
  updateProgress(dt);
  updateToast(dt);
  if (w.phase === 'done' && !w.calm && (doneT += dt) < 9 && Math.random() < dt * 3) { w.confetti(view.x + Math.random() * view.w, view.y + view.h * (0.15 + Math.random() * 0.4), 26); if (Math.random() < 0.5) audio.pop(Math.floor(Math.random() * 12)); }
  if (w.eventOn && w.phase === 'day' && !w.calm && Math.random() < dt * 0.35) w.confetti(900 + Math.random() * 800, 420, 14);
  audio.play(w.state.tune, w.eventOn || w.phase === 'done');
}
const short = (v) => (v >= 1000 ? `${(v / 1000).toFixed(1).replace('.0', '')}k` : Math.round(v));
/** Florida: where the boat goes. The plan stays, so this only opens by itself until the player has chosen
    once; later the boat button opens it. */
let tripsOpen = false, tripsT = 0;
function updateTrips(dt) {
  const w = world, dock = dockOf(), cap = dock?.captain(w.farm);
  set('btnBoat', !!dock && w.phase === 'day' && !assigning, (v) => { $('btnBoat').hidden = !v; });
  if (dock && !w.tripDay && w.phase === 'day' && !speech && peekT <= 0 && $('progress').hidden && w.t < w.dayLen - LAST_CALL - 25) tripsOpen = true;
  if (tripsT > 0 && (tripsT -= dt) <= 0) tripsOpen = false;
  const on = tripsOpen && dock && w.phase === 'day' && !ui.isOpen && !assigning && !speech;
  const key = !on ? '' : !cap ? 'none' : `${w.day}|${w.trip}|${w.tripDay > 0}|${Object.keys(TRIPS).map((t) => { const g = dock.guess(w.farm, t, cap), sky = w.sky, n = dock.runs(w.farm, t); return [t, g[sky.sea === 'calm' ? 'calm' : 'wind'], n, Math.round(sky.chance * 100)].join(','); }).join('|')}`;
  set('trips', key, (v) => {
    $('trips').hidden = !v;
    if (!v) return;
    if (v === 'none') { $('trips').innerHTML = '<b>The boat needs a captain.</b><button type="button" class="btn small go">Choose</button>'; return; }
    const [, , chosen, ...list] = v.split('|');
    $('trips').innerHTML = `<b>Where should the boat go today?</b><div>${list.map((q) => { const [t, n, runs, risk] = q.split(','), k = +risk; return `<button type="button" data-id="${t}" class="${chosen === 'true' && w.trip === t ? 'on' : ''}"><b>${TRIPS[t].name}</b><span>${runs} × ${n}<i data-ic="fish" data-sz="22"></i></span><small class="${t !== 'near' && k > 30 ? 'risk' : ''}">${t === 'near' ? 'Always safe' : `${k}% storm`}${TRIPS[t].fuel ? `, $${TRIPS[t].fuel} fuel` : ''}</small>${TRIPS[t].price ? `<small>Sells for ${Math.round(TRIPS[t].price * 100)}% more</small>` : ''}</button>`; }).join('')}</div>`;
    ui.hydrate($('trips'));
  });
}

/* ----------------------------------------------------------------- the map */

let picked = journey.at, mapAt = 0, mapTo = 0, mapT = 0, mapPainted = '';
const mapPos = { x: 0, y: 0, s: 1, drag: null };
const dotIndex = (key) => DOTS.findIndex((d) => d.key === key);
/** Leaves the farm. The truck drives to the level `key`. */
function showMap(key, settled) {
  if (world && !settled) journey.hold(world);
  document.body.classList.remove('showtime');
  if (world) { mapAt = dotIndex(world.level.key); journey.at = world.level.key; }
  ui.close(true); if (assigning) endAssign();
  world = null; speech = null; talk.length = 0; dropInput();
  $('map').hidden = false; document.body.classList.add('on-map'); document.body.classList.remove('night');
  for (const id of ['bubble', 'night', 'trips', 'ring', 'finger', 'progress', 'btnBoat', 'deal', 'power-harvest', 'power-express', 'btnRide']) $(id).hidden = true;
  $('toast').classList.remove('show'); toasts.length = 0;
  layoutMap();
  pickStop(key);
  if (calmer.matches) mapAt = mapTo;
  if (journey.welcome) { const n = $('fundNote'); n.textContent = `+${usd(journey.welcome)} for your stars`; n.hidden = false; journey.welcome = 0; setTimeout(() => { n.hidden = true; }, 6000); }
  save();
}
/** The farm of a finished state waits on the map, as a picture of what it looks like now. */
let pickedFarm = null;
function pickFarm(id) {
  const s = STATES.find((x) => x.id === id), m = journey.manager(id), n = journey.income(id), li = (icon, text) => { const e = document.createElement('li'); e.append(typeof icon === 'string' ? iconCanvas(icon, 24) : icon, text); return e; };
  pickLevel(`${id}${s.levels.length}`);
  pickedFarm = id;
  $('mapTitle').textContent = `Your farm in ${s.name}`;
  $('mapStars').replaceChildren(li(faceCanvas((m || PEOPLE.rose).look, 26), m ? `${m.name} looks after it` : 'Rose looks after it'), li('coin', n ? `Sends ${usd(n)} after each day you play elsewhere` : 'Sends money once it had a few good days'), li('heart', 'No goal, no payments'));
  mapGoal = null; Object.assign(mapPos, { drag: null }); glideTo(FARMS[id]);
  $('mapGo').textContent = 'Visit'; $('mapMore').hidden = journey.team(id).length < 2;
  $('mapAgain').hidden = false; $('mapAgain').textContent = `Replay level ${s.levels.length}`;
  for (const b of $('dots').children) b.classList.toggle('here', b.dataset.farm === id);
}
/** The last stop of a finished state is the farm that the player keeps. Playing the level again is a second choice there. */
function pickStop(key) {
  const l = levelAt(key), s = STATES[l.state];
  if (l.n === s.levels.length && journey.farms[s.id] && !journey.waiting(key)) pickFarm(s.id); else pickLevel(key);
}
const farmPics = {};
/** Paints a kept farm once and again after every visit. */
function farmPic(id) {
  const run = journey.farms[id].run, key = JSON.stringify([run.day, run.t, run.money, run.farm.ups, run.farm.unlocked, journey.farms[id].toys]);
  if (farmPics[id]?.key !== key) {
    const c = document.createElement('canvas'), w = journey.visit(id);
    c.width = 228; c.height = 158; c.style.width = '114px'; c.style.height = '79px';
    setPixelScale(1); paintFarm(c.getContext('2d'), w.farm, 228, 158); setPixelScale(mapPos.s * dpr);
    farmPics[id] = { key, c };
  }
  return farmPics[id].c;
}
function pickLevel(key) {
  pickedFarm = null; $('mapMore').hidden = $('mapAgain').hidden = true;
  picked = key; mapTo = dotIndex(key); mapT = 0;
  const l = levelAt(key), s = STATES[l.state], got = journey.stars[key] || 0, going = journey.waiting(key);
  $('mapTitle').textContent = `${s.name} ${l.n}: ${l.name}`;
  $('mapStars').replaceChildren(...[goalText(l.goal, l)[0], 'Every payment on time', goalText(l.extra, l)[0]].map((t, i) => { const li = document.createElement('li'); li.append(iconCanvas(i < got ? 'star' : 'starOff', 24), t); return li; }));
  if (got && !going) { const li = document.createElement('li'); li.className = 'soft'; li.append(iconCanvas('clock', 24), REPLAY(journey.farms[s.id] ? s.name : '')); $('mapStars').append(li); }
  $('mapGo').textContent = going ? 'Go on' : got ? 'Play again' : 'Play';
  for (const b of $('dots').children) b.classList.toggle('here', b.dataset.key === key);
  glideMap();
}
/** The money from a finished state flies into the travel fund, coin by coin. */
let fundT = null;
function payFund(paid) {
  const to = journey.chest.fund, gain = paid?.gain || 0, pill = $('fundSum').parentNode;
  cancelAnimationFrame(fundT);
  $('fundSum').textContent = usd(to);
  if (!gain) return;
  audio.cash(5);
  const note = $('fundNote');
  note.textContent = `+${usd(gain)} from ${paid.state.name}`; note.hidden = false;
  setTimeout(() => { note.hidden = true; }, 5000);
  if (calmer.matches) return;
  const r = pill.getBoundingClientRect(), t0 = performance.now(), n = Math.min(24, 8 + Math.ceil(gain / 80));
  for (let i = 0; i < n; i++) {
    const c = iconCanvas('coin', 30); c.className = 'fundcoin';
    c.style.left = `${vw / 2 + (Math.random() - 0.5) * 120}px`; c.style.top = `${vh * 0.62 + (Math.random() - 0.5) * 60}px`;
    $('map').append(c);
    c.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'translateY(-46px) scale(1.15)', opacity: 1, offset: 0.35 }, { transform: `translate(${r.left + 20 - parseFloat(c.style.left)}px,${r.top + 10 - parseFloat(c.style.top)}px) scale(.7)`, opacity: 1 }], { duration: 1000, delay: i * 60, easing: 'ease-in-out', fill: 'backwards' }).onfinish = () => { c.remove(); audio.pop(i % 12); };
  }
  const run = (now) => { const k = clamp((now - t0 - 800) / (n * 60 + 300), 0, 1); $('fundSum').textContent = usd(Math.round(to - gain * (1 - k))); if (k < 1) fundT = requestAnimationFrame(run); else again(pill, 'pop'); };
  run(t0);
}
function drawDots() {
  // On a phone only a part of the map is on the screen, so the farms also have a row of their own.
  $('farmRow').replaceChildren(...STATES.filter((s) => journey.farms[s.id]).map((s) => { const b = Object.assign(document.createElement('button'), { type: 'button', className: 'infochip' }); b.append(iconCanvas('heart', 20), s.name); b.setAttribute('aria-label', `Your farm in ${s.name}`); b.addEventListener('click', () => { audio.unlock(); audio.click(); pickFarm(s.id); }); return b; }));
  $('fundSum').textContent = usd(journey.chest.fund); if (!$('fundIcon').firstChild) $('fundIcon').append(iconCanvas('coin', 26));
  $('starSum').textContent = `${journey.total} / ${LEVELS.length * 3}`;
  const el = (cls, x, y, html, tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.style.left = `${x}px`; e.style.top = `${y}px`; e.innerHTML = html; return e; };
  $('dots').replaceChildren(
    ...NAMES.map((n) => el(`state ${journey.finished(STATES.find((s) => s.id === n.id)) ? 'ok' : ''}`, n.x, n.y, n.name)),
    ...SOON.map((n) => el('state soon', n.x, n.y, `${n.name}<small>Coming soon</small>`)),
    ...DOTS.map((d) => {
      const l = levelAt(d.key), n = journey.stars[d.key] || 0, open = journey.open(d.key), b = el(`dot-btn ${n ? 'won' : open ? 'open' : 'shut'}`, d.x, d.y, `<b>${l.n}</b>${n ? `<span>${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>` : ''}`, 'button');
      b.type = 'button'; b.dataset.key = d.key; b.disabled = !open;
      b.setAttribute('aria-label', `${STATES[l.state].name} ${l.n}, ${l.name}${open ? n ? `, ${n} stars` : '' : ', not open yet'}`);
      return b;
    }),
    ...STATES.filter((s) => journey.farms[s.id]).map((s) => {
      const b = el('farm-btn', FARMS[s.id].x, FARMS[s.id].y, '', 'button');
      b.type = 'button'; b.dataset.farm = s.id; b.setAttribute('aria-label', `Your farm in ${s.name}`);
      b.append(farmPic(s.id), Object.assign(document.createElement('span'), { textContent: 'Your farm' }));
      return b;
    }));
}
$('dots').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !mapPos.moved) { audio.unlock(); audio.click(); if (b.dataset.farm) pickFarm(b.dataset.farm); else pickStop(b.dataset.key); } });
press('mapAgain', () => { audio.click(); pickLevel(picked); });
press('mapMore', () => ui.open('manager', { id: pickedFarm }));
/** The whole country on a desktop; on a phone the map is larger than the screen and can be dragged. */
function layoutMap() {
  const s = Math.max(Math.min(vw / MAP_W, vh / MAP_H), vh / MAP_H * 0.8, 0.72);
  mapPos.s = s;
  const c = $('mapCanvas'), key = `${s}|${dpr}|${vw}|${vh}`;
  Object.assign($('mapWorld').style, { width: `${MAP_W}px`, height: `${MAP_H}px` });
  if (mapPainted !== key) {
    mapPainted = key;
    // The sea goes on around the map, so no edge is ever visible.
    const m = 420, k = s * dpr;
    c.width = Math.round((MAP_W + m * 2) * k); c.height = Math.round((MAP_H + m * 2) * k);
    Object.assign(c.style, { left: `${-m}px`, top: `${-m}px`, width: `${MAP_W + m * 2}px`, height: `${MAP_H + m * 2}px` });
    setPixelScale(k);
    const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, m * k, m * k); paintMap(g);
    const t = $('mapTruck'); t.width = Math.round(110 * k); t.height = Math.round(76 * k);
  }
  drawDots();
  glideMap(true);
}
const mapLimit = () => { const s = mapPos.s, low = vw <= 620 ? 230 : vh <= 500 ? 0 : 150; mapPos.x = MAP_W * s <= vw ? (vw - MAP_W * s) / 2 : clamp(mapPos.x, vw - MAP_W * s, 0); mapPos.y = MAP_H * s <= vh - low ? (vh - low - MAP_H * s) / 2 + 20 : clamp(mapPos.y, vh - low - MAP_H * s, 50); };
let mapGoal = null;
function glideMap(now) { glideTo(DOTS[mapTo], now); }
function glideTo(d, now) { const s = mapPos.s; mapGoal = { x: vw / 2 - d.x * s, y: (vh - (vw <= 620 ? 220 : 120)) / 2 - d.y * s }; if (now) { Object.assign(mapPos, mapGoal); mapLimit(); } }
$('map').addEventListener('pointerdown', (e) => { audio.unlock(); mapPos.moved = false; if (!e.target.closest('#mapPanel, .maptop')) mapPos.drag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', (e) => { const d = mapPos.drag; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (!mapPos.moved && Math.hypot(dx, dy) < 8) return; mapPos.moved = true; mapGoal = null; mapPos.x += dx; mapPos.y += dy; d.x = e.clientX; d.y = e.clientY; mapLimit(); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { mapPos.drag = null; });
press('mapGo', () => { if (pickedFarm) { audio.horn(); startLevel(picked, false, pickedFarm); return; } if (journey.needsSetup(picked)) { const key = picked, paid = journey.closeRun(); if (paid) { drawDots(); payFund(paid); picked = key; save(); } } if (journey.needsSetup(picked)) ui.open('setup', { key: picked, crew: app.choosable().slice(0, STATES[levelAt(picked).state].bring).map((x) => x.id), gift: null }); else { audio.horn(); startLevel(picked); } });
press('mapAlbum', () => ui.open('album'));
press('mapMenu', () => ui.open('menu'));
function updateMap(dt, now) {
  audio.play(3);
  if (mapGoal) { const k = 1 - Math.exp(-5 * dt), x = mapPos.x, y = mapPos.y; mapPos.x = lerp(x, mapGoal.x, k); mapPos.y = lerp(y, mapGoal.y, k); mapLimit(); if (Math.hypot(mapPos.x - x, mapPos.y - y) < 0.05) mapGoal = null; }
  const gap = mapTo - mapAt, driving = Math.abs(gap) > 0.001;
  if (driving) { mapAt = Math.abs(gap) < 0.02 ? mapTo : mapAt + Math.sign(gap) * Math.min(Math.abs(gap), dt * Math.max(0.7, Math.abs(gap) * 1.6)); }
  const p = road(mapAt), q = road(clamp(mapAt + 0.05 * (Math.sign(gap) || 1), 0, DOTS.length - 1)), t = $('mapTruck'), dir = driving && q.x < p.x ? -1 : 1, g = t.getContext('2d');
  $('mapWorld').style.transform = `translate(${mapPos.x}px,${mapPos.y}px) scale(${mapPos.s})`;
  t.style.left = `${p.x - 55}px`; t.style.top = `${p.y - 86}px`;
  g.setTransform(t.width / 110, 0, 0, t.width / 110, 0, 0);
  paintTruck(g, 110, 76, driving && !calmer.matches ? now / 1000 : 0, dir, truckTint(journey.chest));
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
  const w = world, min = Math.round((w?.played || 0) / 60);
  return [`Version ${VERSION}`, w ? `${w.state.name} ${w.level.n}, day ${w.day}` : 'on the map', `${journey.total} stars`, w ? `money ${usd(w.money)}, played ${min} min` : '', browserName(), `screen ${vw}x${vh}`].filter(Boolean).join(', ');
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

let focus = null;                     // what the camera looks at for a moment
let roadT = 0;                        // looking at the road goes a little below the farm, over the boxes
let free = false;                     // the player dragged the view while time stood still

function render(dt) {
  const p = world.player, w = vw / cam.scale, h = vh / cam.scale, k = world.calm ? 1 : 1 - Math.exp(-6 * dt);
  if (focus && performance.now() > focus.until) focus = null;
  const target = pointAt();
  let x, y;
  if (assigning || shoot) { x = overview.x - w / 2; y = overview.y - h / 2; }
  else {
    if (!world.paused) free = false;
    const party = world.show ? { x: STAGE.x, y: STAGE.y + 20 } : world.phase === 'done' ? { x: 1240, y: 600 } : null, on = world.show ? party : focus || party;
    if (on) { cam.x = lerp(cam.x, on.x, k * 0.6); cam.y = lerp(cam.y, on.y, k * 0.6); }
    else if (!free) { cam.x = lerp(cam.x, p.x + p.vx * 0.16, k); cam.y = lerp(cam.y, p.y - 30 + p.vy * 0.12, k); }
    cam.x = clamp(cam.x, w / 2, Math.max(w / 2, FARM_W - w / 2)); cam.y = clamp(cam.y, h / 2 - headroom, Math.max(h / 2 - headroom, world.bottom + footroom - h / 2 + (roadT > 0 ? (phone ? 190 : 60) * Math.min(1, roadT) / cam.scale : 0)));
    roadT = focus?.road ? Math.min(1, roadT + dt * 2) : Math.max(0, roadT - dt * 1.5);
    x = cam.x - w / 2; y = cam.y - h / 2;
    if (world.shake > 0) { x += Math.sin(world.time * 71) * 5 * world.shake; y += Math.cos(world.time * 83) * 5 * world.shake; }
  }
  // Snapping to whole device pixels keeps straight edges from shimmering.
  const s = cam.scale * dpr;
  x = Math.round(x * s) / s; y = Math.round(y * s) / s;
  Object.assign(view, { x, y, w, h });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (assigning || shoot || x < 0 || x + w > FARM_W) { ctx.fillStyle = '#8fd16a'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.setTransform(s, 0, 0, s, -x * s, -y * s);
  world.draw(ctx, { x: x - 2, y: y - 2, w: w + 4, h: h + 4, px: s });
  if (target && !target.el && !ui.isOpen && !assigning) drawGuide({ h: 85, ...target }, x, y, w, h);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Evening light, and a short night between two days.
  for (const color of veil(world)) { ctx.fillStyle = color; ctx.fillRect(0, 0, vw, vh); }
  ctx.setTransform(s, 0, 0, s, -x * s, -y * s); world.life.shine(ctx); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawStick();
  if (assigning) for (const b of $('spots').children) { b.style.left = `${(b.dataset.x - x) * cam.scale}px`; b.style.top = `${(b.dataset.y - y) * cam.scale}px`; }
  drawFinger(target?.el);
}

/** What the current lesson points at: a place on the farm or a button. */
function pointAt() {
  const t = lesson && !speech && lesson.at?.(world);
  if (!t || ui.isOpen || assigning) return null;
  if (!t.ui) return t;
  for (const sel of t.ui) { const el = document.querySelector(sel); if (el && !el.hidden && el.getBoundingClientRect().width) return { el }; }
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
  if (stick.id === null || !stick.moved || world.paused) return;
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
  audio.music(ui.isOpen);
  if (!world) { updateMap(dt, now); return; }
  if (shoot && now > shoot.until) endShot(); else if (shoot && !shoot.done && now > shoot.at) { shoot.done = true; takePhoto(world.area, 960, `${world.state.name}, ${world.phase === 'night' ? 'night' : 'day'} ${world.day}`); }
  if (!ui.isOpen && !assigning && !shoot) {
    readInput();
    const sim = dt * (world.running ? world.speed : 1), n = Math.max(1, Math.ceil(sim / STEP - 0.01));
    for (let i = 0; i < n; i++) world.update(sim / n);
    if (!world.paused) world.life.update(dt);
  }
  render(dt);
  updateHud(dt);
  saveT += dt;
  if (saveT > 3) { saveT = 0; save(); }
}

addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); dropInput(); audio.play(null); } });

// Handy for poking at the game from the console.
Object.defineProperty(window, 'farm', { get: () => world });
Object.defineProperty(window, 'journey', { get: () => journey });

resize();
showMap(journey.run?.key || (journey.started ? journey.next.key : 'iowa1'));
mapAt = mapTo;
requestAnimationFrame(frame);
