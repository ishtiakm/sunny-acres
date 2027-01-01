// Boot, game loop, input, camera, the HUD, the map, story bubbles, guidance and saving.

import { audio } from './audio.js';
import { FARM_H, paintPhoto } from './world.js';
import { stageOf } from './opening.js';
import { LAND } from './restaurant.js';
import { Life, hour, veil } from './life.js';
import { clamp, dist, lerp, setPixelScale } from './entities.js';
import { SAY, FINDS, LIGHT, POWERS, RANKS, TOYS, TRIPS, VERSION } from './rules.js';
import { GOODS, STATES, single } from './levels.js';
import { FAIRTALK, FIRST, LEVELUP, OPENING, PEOPLE, PENNY, SURPRISES } from './texts.js';
import { MERCHANT } from './vehicles.js';
import { YARD } from './bay.js';
import { Journey, isOpen } from './journey.js';
import { paintHotel } from './harbor.js';
import { currentLesson } from './lessons.js';
import { DOTS, MAP_H, MAP_W, NAMES, SOON, paintMap, paintTruck, road } from './map.js';
import { bookName, createUI, faceCanvas, iconCanvas, toyCanvas, usd, wishCanvas } from './ui.js';
import { paintMini } from './photo.js';
import { PLACES, isStyle, placesFor, truckTint } from './toys.js';
import { HOUSE_AT } from './meadow.js';

/* All versions live at the same web address, so every key here has its own name. */
/** For tests: ?test=florida starts a new farm in Florida. It has a save of its own and never touches the real one. */
const TEST = new URLSearchParams(location.search).get('test') === 'florida' ? 'florida' : '';
const SAVE_KEY = TEST ? 'sunny-acres-47-test' : 'sunny-acres-47-save';
const MUTE_KEY = 'sunny-acres-47-muted';
const PHOTO_KEY = TEST ? 'sunny-acres-47-test-photos' : 'sunny-acres-47-photos';
const WIDE_KEY = 'sunny-acres-47-wide', COPIED_KEY = 'sunny-acres-47-copied';
/** Version 4.6 stays playable in its own folder. Its keys are read once and never written. */
const OLD_KEYS = { [SAVE_KEY]: 'sunny-acres-4-save', [MUTE_KEY]: 'sunny-acres-4-muted', [WIDE_KEY]: 'sunny-acres-4-wide', [PHOTO_KEY]: 'sunny-acres-4-photos' };
const $ = (id) => document.getElementById(id);

/* Storage can throw (private windows, blocked cookies); the game still runs without it. */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* nothing to remove */ } },
};
/* Both versions share the space of one web address, so the album here stays small enough for the save of 4.6 to always fit. */
const ALBUM = 14, ALBUM_SIZE = 1.6e6;
/** The first time this version opens, it copies the game of version 4.6. */
function copyOld() {
  if (TEST || store.get(COPIED_KEY) || store.get(SAVE_KEY) || !store.get(OLD_KEYS[SAVE_KEY])) return;
  for (const k of [SAVE_KEY, MUTE_KEY, WIDE_KEY]) { const v = store.get(OLD_KEYS[k]); if (v !== null && !store.set(k, v)) return; }
  try { const list = JSON.parse(store.get(OLD_KEYS[PHOTO_KEY])) || []; while (list.length && (JSON.stringify(list).length > ALBUM_SIZE || !store.set(PHOTO_KEY, JSON.stringify(list)))) list.shift(); } catch { /* the photos stay in the album of 4.6 */ }
  store.set(COPIED_KEY, '1');
}
copyOld();
/** The saved journey, or a new one. A damaged save must never stop the game. */
function loadJourney() { try { return new Journey(JSON.parse(store.get(SAVE_KEY))); } catch { return new Journey(null); } }
let journey = loadJourney();
/** The farm being played, or null while the map is open. */
let world = null;
const save = () => { if (journey.started) store.set(SAVE_KEY, JSON.stringify(journey.serialize(world))); };
/* Photos have a place of their own, so a full album never gets in the way of the save. */
let photos = [];
try { photos = (JSON.parse(store.get(PHOTO_KEY)) || []).filter((p) => p && typeof p.id === 'string' && typeof p.text === 'string' && /^data:image\/(jpeg|png);base64,[\w+/=]+$/.test(p.img)); } catch { photos = []; }
/** Puts a picture into the album. The oldest one makes room, but photos of a grand opening stay the longest. */
function addPhoto(img, text, big) {
  photos.push({ id: `p${Date.now().toString(36)}${photos.length}`, img, text, big: !!big });
  const oldest = () => { const i = photos.findIndex((p, k) => !p.big && k < photos.length - 1); return i < 0 ? 0 : i; };
  while (photos.length > 1 && (photos.length > ALBUM || JSON.stringify(photos).length > ALBUM_SIZE)) photos.splice(oldest(), 1);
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
const bars = () => (sideways ? { t: 56, b: 8 } : phone ? { t: 66, b: 86 } : { t: 70, b: 0 });
/** Whether a place on the farm is on the screen and not behind one of the bars. */
function inView(at, m = 20) {
  const x = (at.x - view.x) * cam.scale, y = (at.y - view.y) * cam.scale, r = bars();
  return x > m && x < vw - m && y > r.t + m * 0.5 && y < vh - r.b - m * 0.5;
}

/** The player can choose the old wide view for the market, in the menu or with Z. The restaurant is always close. */
let wide = store.get(WIDE_KEY) === '1';
function toggleWide() { wide = !wide; store.set(WIDE_KEY, wide ? '1' : ''); reply(wide ? 'The market: wide view' : 'The market: close view'); }
/** The camera moves in on the terrace and, in Florida, while the market is open: `zoom` is how far it is, between 1 and `closeUp()`. */
let base = 1, zoom = 1;
const closeUp = () => Math.max(1, Math.min(phone ? 1.5 : 1.28, Math.max(vw / 760, phone ? 0.8 : 1) / base));
function glideZoom(dt) {
  if (assigning || shoot) return;
  const r = world.farm.rest, x = world.player.x, terrace = r?.open && (zoom > 1.001 ? x > LAND.from - 60 : x > LAND.from + 30), market = world.farm.def.terrace && !wide && !world.guided && world.phase === 'day', close = !world.show && (terrace || market), to = close ? closeUp() : 1;
  if (zoom === to) return;
  zoom = calmer.matches || Math.abs(to - zoom) < 0.006 ? to : lerp(zoom, to, 1 - Math.exp(-5 * dt));
  cam.scale = base * zoom; headroom = bars().t / cam.scale; footroom = bars().b / cam.scale;
  // New sharp pictures only when the camera has arrived.
  if (zoom === to) setPixelScale(cam.scale * dpr);
}
let sharp = 0;                        // the size for which the ground is painted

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
  // Show roughly 1180 x 730 world units, more in a low laptop window, or one whole farm while choosing a job.
  if (assigning?.deco) { overview.scale = clamp(Math.min(vw / world.farm.whole.w, (vh - 170) / world.farm.whole.h), phone ? 0.36 : 0.3, 1); panDeco(0, 0); }
  else if (assigning) {
    const js = world.farm.jobs(), xs = js.map((j) => j.x), ys = js.map((j) => j.y), [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    overview.x = (l + r) / 2; overview.y = (t + b) / 2;
    overview.scale = Math.min((vw - 84) / Math.max(300, r - l), (vh - (vh > 500 ? 330 : 235)) / Math.max(200, b - t), 1);
  }
  base = Math.max(Math.min(vw / 1180, vh / (!phone && vh < 760 ? 860 : 730)), vw / 1900, vh / FARM_H, 0.55);
  cam.scale = assigning ? overview.scale : base * zoom;
  headroom = bars().t / cam.scale; footroom = bars().b / cam.scale;
  setPixelScale(cam.scale * dpr);
}

/* A pinch on a trackpad would zoom the whole page, and then nothing fits any more. Cmd and + still work. */
addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'gesturechange']) addEventListener(t, (e) => e.preventDefault(), { passive: false });

/* ------------------------------------------------------------------- input */

const keys = new Set();
const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0, moved: false, at: 0 };
const STICK_R = 62, TAP = 11;
const DIRS = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

addEventListener('keydown', (e) => {
  audio.unlock();
  if (e.target.id === 'fbText' && e.code !== 'Escape') return;     // typing, not playing
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Escape') { if (assigning) endAssign(); else if (ui.isOpen && !ui.fixed()) ui.close(); else tripsOpen = false; return; }
  if (!world && !ui.isOpen && (e.code === 'Enter' || e.code === 'Space') && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('mapGo').click(); return; }
  if (e.repeat) { if (DIRS[e.code] && !ui.isOpen) e.preventDefault(); return; }
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (ui.isOpen || assigning || !world) return;
  if (e.code === 'Space') { e.preventDefault(); if (world.farm.rod?.pull(world.farm)) return; if (world.phase === 'day') togglePause(); return; }
  if (e.code === 'KeyP') { startShot(); return; }
  if (e.code === 'KeyX') { dropAll(); return; }
  if (e.code === 'KeyJ') { jump(); return; }
  if (e.code === 'KeyZ' && world?.farm.def.terrace && !e.metaKey && !e.ctrlKey) { toggleWide(); return; }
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
  if (world.trading && world.farm.rod?.pull(world.farm)) return;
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
  if (d > 0.1) { focus = null; world.errand = null; }
  world.input.x = x; world.input.y = y;
}

/** What is under a point on the screen: a sign, a worker, a building or a building site. */
function hit(sx, sy, touch) {
  if (!world || assigning) return null;
  const x = view.x + sx / cam.scale, y = view.y + sy / cam.scale, f = world.farm;
  for (const k in f.signs) if (dist(x, y, f.signs[k].x, f.signs[k].y) < (touch ? 46 : 34)) return ['fix', { type: k }];
  const inside = (b, l, t, r, bb) => x > b.x + l && x < b.x + r && y > b.y + t && y < b.y + bb;
  const pad = f.pads.find((p) => inside(p, -78, -52, 78, 62)), lot = f.lots.find((p) => inside(p, -82, -58, 82, 60));
  if (pad) return ['pad', { key: pad.id }];
  if (lot) return ['lot', { id: lot.id }];
  const r = touch ? 46 : 32, near = f.workers.filter((w) => !w.away && dist(x, y, w.x, w.y - 32) < r).sort((a, b) => dist(x, y, a.x, a.y - 32) - dist(x, y, b.x, b.y - 32))[0];
  if (near) return ['worker', { id: near.id }];
  if (world.guided) return null;
  const plus = f.spots.at(x, y, touch ? 44 : 30), helper = f.helpers.at(x, y);
  if (helper && (helper !== 'belt' || !plus)) return ['item', { kind: 'gear', id: helper }];
  if (plus) return ['building', { key: plus }];
  for (const t in f.shelves) if (inside(f.shelves[t], -62, -90, 62, 32)) return ['building', { key: f.keyOf(t) }];
  if (inside(f.register, -68, -60, 68, 32)) return ['building', { key: 'till' }];
  for (const m of f.machines) if (m.kind === 'house' ? inside(m, -92, -150, 92, 14) : m.kind === 'dock' ? inside(m, -240, -95, 20, 60) : m.kind === 'store' ? inside(m, -108, -146, 108, 130) : m.station ? inside(m, m.kind === 'kitchen' ? -74 : -58, m.kind === 'kitchen' ? -142 : -112, m.kind === 'kitchen' ? 74 : 58, 16) : inside(m, -122, -90, 122, 95)) return ['building', { key: m.id }];
  if (f.rest?.open) { if (inside(f.rest.pass, -122, -110, 160, 12)) return ['building', { key: 'pass' }]; for (const t of f.rest.tables) if (!t.visit && inside(t, -48, -48, 48, 14)) return ['building', { key: t.id }]; }
  if (f.tractor.lv && f.tractor.state === 'park' && !f.tractor.rider && dist(x, y, f.tractor.x, f.tractor.y - 30) < 46) return ['shop', {}];
  if (world.has('shop') && dist(x, y, 128, 1040) < 62) { if (touch !== undefined && world.toys.horn) audio.honk(world.toys.horn); return ['shop', {}]; }
  if (f.meadow.house && Math.abs(x - HOUSE_AT.x) < 110 && y > HOUSE_AT.y - 190 && y < HOUSE_AT.y + 34) return ['album', {}];
  if (world.yard && inside(YARD, -96, -120, 96, 44)) return ['order', {}];
  for (const p of f.perks) if (inside(p, -100, -140, 100, 40)) return ['building', { key: p.id }];
  for (const t in f.plots) { const p = f.plots[t]; if (inside(p, -p.w / 2, -p.h / 2 - 15, p.w / 2, p.h / 2)) return ['building', { key: t }]; }
  return null;
}
/** The golden crop can be tapped from anywhere. */
function tapGold(sx, sy) { const c = world?.trading && world.surprise?.k === 'crop' && world.surprise.c; return !!c && dist(view.x + sx / cam.scale, view.y + sy / cam.scale, c.x, c.y - 24) < 62 && world.takeGold(); }
function tap(x, y, touch) { if (world?.show) { world.show.skip(); return; } if (tapGold(x, y)) return; const car = world?.cars.at(view.x + x / cam.scale, view.y + y / cam.scale); if (car) { sendTo(car); return; } const h = hit(x, y, touch); if (h) ui.open(...h); }
/** A tap on a waiting car sends the nearest free helper. */
function sendTo(car) {
  const h = world.trading && world.cars.call(car);
  audio.click(); const often = h && !world.marks.has('carJob') && !world.farm.workers.some((x) => x.cars); if (often) world.mark(world.marks.has('carTap') ? 'carJob' : 'carTap');
  reply(h ? often && world.marks.has('carJob') ? `${h.name} brings it. On a helper’s card, this can be a second job` : `${h.name} brings it` : world.farm.workers.length ? 'Everybody is busy. Bring it yourself!' : 'Carry the goods to the car!');
}

/* ---------------------------------------------------------- giving somebody a job */

let assigning = null;                 // the worker who gets a job
function startAssign(worker) {
  const farm = world.farm;
  ui.close(true);
  assigning = worker;
  dropInput();
  $('assignWho').replaceChildren(faceCanvas(worker.look, 38));
  $('assignText').textContent = `Where should ${worker.name} work?`;
  $('assignBar').hidden = false; $('assignAuto').hidden = !farm.fits(worker, 'auto');
  document.body.classList.add('assigning');
  $('spots').replaceChildren(...farm.jobs().filter((j) => farm.fits(worker, farm.jobKey(j))).map((j) => {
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
  reply(key === 'auto' ? `${worker.name} helps anywhere` : `${worker.name}: ${ui.jobName(farm, farm.findJob(key))}`);
  save();
}
let showing = null;                    // something new that is shown on the farm once it has a place
/** Decorating: time stands still, every place is on the screen, and the tray holds what the player owns. */
function startPlace(id, fresh) {
  ui.close(true); showing = fresh ? id : null;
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
    b.addEventListener('click', () => { if (who === id) { if (showing) endAssign(); return; } world.moveToy(id, at); audio.upgrade(); save(); if (showing === id) endAssign(); else showDeco(); });
    return b;
  }));
  const x = $('tray').scrollLeft;
  $('tray').replaceChildren(...all.map((k) => { const b = button(`${k === id ? 'on' : ''} ${own[k] ? '' : 'away'}`, TOYS[k].name); b.append(toyCanvas(k, own[k], 50, 46)); b.addEventListener('click', () => { assigning.toy = k; const p = PLACES[own[k]]; if (p) Object.assign(overview, { x: p.x, y: p.y }); audio.click(); showDeco(); resize(true); }); return b; }),
    Object.assign(button('more', 'Rose\'s catalog'), { textContent: 'Buy more', onclick: () => { endAssign(); ui.open('shop'); } }));
  $('tray').scrollLeft = x;
}
/** While decorating, a drag moves the view over the land. */
function panDeco(dx, dy) {
  const { scale } = overview, { w: W, h: H } = world.farm.whole, w = vw / scale, h = vh / scale, pad = 60 / scale;
  overview.x = w > W ? W / 2 : clamp(overview.x - dx / scale, w / 2 - pad, W - w / 2 + pad); overview.y = h > H + 2 * pad ? H / 2 : clamp(overview.y - dy / scale, h / 2 - pad * 2, H - h / 2 + pad * 2);
}
function endAssign() {
  const at = PLACES[world?.toys[showing]]; showing = null;
  if (at) { world.confetti(at.x, at.y - 40, 40); showOff({ x: at.x, y: at.y - 30 }); }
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
  if (!world || shoot || assigning || world.show) return;
  ui.close(true); dropInput(); audio.click();
  const now = performance.now();
  shoot = { at: now + 700, until: now + 1900, done: false };
  document.body.classList.add('showtime', 'shooting');
  resize(true);
}
function endShot() { shoot = null; document.body.classList.remove('showtime', 'shooting'); resize(true); reply('The photo is in your album!'); journey.seen.add('photo'); }

/* ----------------------------------------------------- what the cards may ask for */

const app = {
  get world() { return world; },
  get journey() { return journey; },
  save, toggleMute, feedbackInfo, copyFeedback, shareFeedback, toast,
  toggleWide, wide: () => wide,
  assign: startAssign, place: startPlace, repaint: () => setPixelScale(cam.scale * dpr),
  /** Shows the house, or a gift to the town that was just built. */
  look: (id) => { const p = world.farm.meadow.spot(id); world.confetti(p.x, p.y - 90, 50); lookAt({ x: p.x, y: p.y - 70 }, 3.2, true); },
  onOpen() { dropInput(); document.body.classList.add('modal-open'); $('tip').hidden = true; },
  onClose() { document.body.classList.remove('modal-open'); save(); },
  get photos() { return photos; },
  dropPhoto(id) { photos = photos.filter((p) => p.id !== id); store.set(PHOTO_KEY, JSON.stringify(photos)); },
  savePhoto(id) { const p = photos.find((x) => x.id === id); if (p) Object.assign(document.createElement('a'), { href: p.img, download: `sunny-acres-${p.text.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.jpg` }).click(); },
  toMap(id) { showMap(id || world.state.id); },
  reset() { store.set(COPIED_KEY, '1'); store.del(SAVE_KEY); store.del(PHOTO_KEY); photos = []; journey = new Journey(null); world = null; showMap(TEST || 'iowa'); if (TEST) startFarm(TEST); else ui.open('known', { id: 'iowa' }); },
  start(expert, id = 'iowa') { journey.expert = expert; startFarm(id); },
  /** "Build it": the farmer walks there alone. */
  build(kind, key, id) { world.sendFarmer(kind, key, id); save(); },
  close: closeEarly, next: nextMarket, showOff, toMorning: () => { if (world.morning()) { audio.click(); save(); } },
  /** The camera goes to something in the old photo, or behind a window of the hotel. */
  visit(id) { const p = world.farm.pads.find((q) => q.id === id), t = world.thing(id), at = id === 'house' ? (world.farm.meadow.house ? HOUSE_AT : world.player) : p || { x: t.at[0], y: t.at[1] }; if (at.y > FARM_H && !world.farm.meadow.open) { lookAt({ x: at.x, y: FARM_H - 60 }, 2.4, true); return; } lookAt({ x: Math.min(at.x, world.width - 60), y: at.y - 40 }, 2.6, true); },
};
const ui = createUI(app);

/* -------------------------------------------------------------- playing a farm */

/** Goes to the farm in this state. */
function startFarm(id) {
  if (world) journey.hold(world);
  const going = !!journey.farms[id];
  world = journey.begin(id);
  document.body.classList.remove('showtime');
  world.calm = calmer.matches; world.life = new Life(world);
  focus = null; talk.length = 0; later.length = 0; speech = null; lesson = null; hint = null; stripT = 0; holdT = 0;
  Object.assign(cam, { x: world.player.x, y: world.player.y });
  shownMoney = world.money;
  for (const k in hud) delete hud[k];
  $('map').hidden = true; document.body.classList.remove('on-map');
  $('toast').classList.remove('show'); notes.length = 0; quietT = 99; pointTo = null; stars.length = 0; $('strip').hidden = true;
  tripsOpen = false; tripsAsked = 0; glided = '';
  showBanner(going ? `Welcome back to ${world.state.name}` : world.state.name, world.state.farm);
  const first = FIRST[id] || FIRST.iowa;
  if (!going) story(first.start);
  if (world.baked && world.guided) handPhoto();
  owed();
  resize(true);
  save();
}
/** What the player has not seen yet, because the page was closed or the map was opened first: the party after a fair, or a finished level. */
function owed() {
  const w = world, d = w.unseen;
  // Before 4.8 a party could get lost like that. The photo of the party shows whether it was there.
  if (w.fairs > 0 && !w.partied && !d.party) { if (photos.some((p) => p.text === fairTalk().back)) w.partied = true; else d.party = { first: true }; }
  if (d.party) later.push(() => startShow(d.party));
  if (d.level) later.push(levelUp);
}
/** Level 1 is done: Rose says it, and a card shows the way to Florida. */
function levelUp() { audio.fanfare(); world.confetti(world.player.x, world.player.y - 80, 50); story(LEVELUP, () => { delete world.unseen.level; save(); ui.open('levelup'); }); }
/** The market button turns the sign: from the evening it is one step into the next market. */
let flipT = 0;
function nextMarket() {
  if (!world || world.phase === 'day' || flipT > 0 || assigning || world.show) return;
  ui.close(true);
  // The party after a fair comes first, also for somebody who is in a hurry.
  if (world.unseen.party && later.length) { stripT = 0; $('strip').hidden = true; if (speech) skipStory(); return; }
  flipT = 0.55; again($('btnMarket'), 'flip'); audio.ding?.();
}
function closeEarly() { if (world?.sunset(true)) { ui.close(true); audio.click(); } }
/** Something new is shown for a moment. The clock of the market waits. */
let holdT = 0;
function showOff(at, seconds = 2.4) { holdT = seconds; lookAt(at, seconds, true); }
/** A big title that comes and goes by itself. */
function banner(small, big) { notes.unshift({ small, big }); }
function showBanner(small, big) {
  const b = $('banner');
  bannerT = 2.6;
  $('bannerSmall').textContent = small; $('bannerBig').textContent = big;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}

/* ----------------------------------------------------------- people talking */

const talk = [];                      // bubbles that are still to come
const later = [];                     // stories that wait for the evening
let speech = null, lesson = null, lessonT = 0, hint = null, bannerT = 0;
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
  world.hold = (holdT -= dt) > 0;
  if (later.length && !speech && !talk.length && world.phase !== 'day' && stripT <= 0 && !ui.isOpen && !assigning && !world.show) later.shift()();
  world.talking = !!speech;
  // Lessons wait until nobody is talking, and leave by themselves.
  const quiet = !speech && !ui.isOpen && !assigning && !world.paused && !world.show;
  let l = !quiet || !$('deal').hidden || busy() ? null : hint || currentLesson(world, journey.seen);
  if (l && l !== lesson && !world.guided && !rested() && $('bubble').hidden) l = null;
  if (hint && quiet && ((hint.t -= dt) <= 0 || hint.done?.(world))) hint = null;
  if (l !== lesson) { lesson = l; lessonT = 0; }
  if (lesson && !lesson.stay && !lesson.hint && (lessonT += dt) > (lesson.at ? 11 : 8)) { journey.seen.add(lesson.id); lesson = null; }
  const say = ui.isOpen || assigning ? null : speech || lesson, key = say ? `${say.id}|${!!speech}` : '';
  set('say', key, () => {
    $('bubble').hidden = !say;
    if (!say) return;
    $('say').textContent = say.text || say.say;
    $('skipLink').hidden = !say.story;
    $('who').replaceChildren(faceCanvas(PEOPLE[say.who || world.tale.who].look, 58));
    $('bubble').classList.toggle('story', !!say.story);
    $('bubble').classList.remove('in'); void $('bubble').offsetWidth; $('bubble').classList.add('in');
  });
}
$('bubble').addEventListener('click', (e) => { audio.click(); if (e.target.id === 'skipLink') skipStory(); else if (speech) nextSpeech(); else if (hint) hint = null; else if (lesson && !lesson.stay) journey.seen.add(lesson.id); });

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
press('btnSky', () => ui.open('plan'));
press('btnOrder', () => ui.open('order'));
press('btnCam', startShot);
press('btnBoat', () => { const d = dockOf(); if (!d) return; audio.click(); lookAt(BOAT_AT, 6, true); tripsT = 0; tripsOpen = !tripsOpen; });
press('btnJump', jump);
press('btnShop', () => ui.open('shop'));
press('btnDeco', () => { audio.click(); startPlace(null); });
press('btnPhoto', () => ui.open(world.tale.picture === 'hotel' ? 'hotel' : 'rose'));
press('goal', () => { const g = goalNow(); if (g) ui.open(...g.card); });
press('btnReceipt', () => ui.open('receipt'));
press('btnMoon', () => { world.moon = !world.moon; audio.click(); });
press('btnClose', () => ui.open('closeAsk'));
press('btnMarket', nextMarket);
$('btnMarket').addEventListener('animationend', (e) => { if (e.animationName === 'flip') $('btnMarket').classList.remove('flip'); });
press('btnFair', () => { if (world?.planFair()) { audio.fanfare(); save(); } });
press('btnMorning', () => app.toMorning());
press('btnRide', () => { const t = world?.farm.tractor; if (!t || !world.running) return; if (t.rider) { t.dismount(world.farm); audio.click(); } else t.mount(world.farm); });
/** Puts down everything the player carries, for good. */
function dropAll() { const n = world?.running && !world.show && !assigning ? world.farm.dropAll() : 0; if (n) reply(n > 1 ? `You dropped all ${n}` : 'You dropped it'); }
press('btnDrop', dropAll);
press('btnMenu', () => ui.open('menu'));
for (const s of document.querySelectorAll('[data-dock]')) s.append(iconCanvas(s.dataset.dock, 32));
/** On a phone and on a desktop the same few buttons are there. */
$('version').textContent = `Version ${VERSION}`;
$('trips').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.id) { world.chooseTrip(b.dataset.id); audio.upgrade(); tripsT = 0.9; } else { tripsOpen = false; ui.open('addWorker', { key: 'dock' }); }
  b.blur();
});

/** Tapping anywhere else closes the small window of the boat; the tap itself still counts. */
addEventListener('pointerdown', (e) => { if (tripsOpen && !e.target.closest?.('#trips, #btnBoat')) tripsOpen = false; }, true);

/** One tap brings Irrfan from the market to the restaurant, or back. */
function jump() {
  const w = world, p = w?.player;
  if (!p || !w.farm.rest?.open || !w.running || w.show || assigning) return;
  if (w.farm.tractor.rider) w.farm.tractor.dismount(w.farm);
  const to = p.x > LAND.from ? { x: 1312, y: 690 } : { x: 3842, y: 556 };
  w.dust(p.x, p.y, 8); p.x = to.x; p.y = to.y; p.vx = p.vy = 0; p.squash = 1; w.dust(to.x, to.y, 8);
  focus = null; free = false; cam.x = to.x; cam.y = to.y - 30;
  audio.whoosh?.(); audio.pop(5); w.mark('jumped');
}
/** The button shows the place it leads to, and a dot when somebody waits there. */
function updateJump() {
  const w = world, r = w.farm.rest, there = w.player.x > LAND.from;
  set('jump', !r?.open || assigning || w.show || ui.isOpen ? '' : there ? 'Market' : 'Restaurant', (v) => { const b = $('btnJump'); b.hidden = !v; if (!v) return; b.firstElementChild.replaceChildren(iconCanvas(v === 'Market' ? 'basket' : 'table', 32)); b.querySelector('small').textContent = v; b.setAttribute('aria-label', `Go to the ${v.toLowerCase()}`); b.dataset.tip = `Go to the ${v.toLowerCase()} (J)`; });
  set('jumpDot', !!r?.open && w.trading && (there ? Object.keys(w.farm.signs).length > 0 || w.farm.queue.length > 6 : r.calls), (v) => { $('btnJump').querySelector('.dot').hidden = !v; });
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
  if (r.stopped || Math.abs(r.x - r.stop) < 130) { pointTo = { at: scene.at, icon: 'truck', t: 10 }; scene = null; }
}
/** The camera never leaves the player by itself. A small round picture at the edge of the screen says that something waits
    out there, and a tap goes to look. At most two, the most important first. */
let pointTo = null;
function edgeList(dt) {
  const w = world, s = w.farm.site, out = [], car = w.phase === 'day' && w.cars.waiting;
  if (pointTo && ((pointTo.t -= dt) <= 0 || inView(pointTo.at, 40))) pointTo = null;
  if (s?.ready) out.push({ key: 'site', icon: s.icon, at: { x: s.x, y: s.y }, note: '!', say: 'The ribbon waits' });
  if (pointTo) out.push({ key: 'point', icon: pointTo.icon, at: pointTo.at, note: '', say: 'Look over there' });
  if (car) { const q = car.wants.find((x) => x.got < x.n) || car.wants[0]; out.push({ key: 'car', icon: q.type, at: { x: car.x, y: car.y - 40 }, note: `${car.got}/${car.total}`, say: 'A car waits' }); }
  if (s && !s.ready) out.push({ key: 'site', icon: s.icon, at: { x: s.x, y: s.y }, note: '', part: s.part, say: 'The builders are at work' });
  return out.filter((o) => !inView(o.at, 30)).slice(0, 2);
}
let edges = [];
function updateEdges(dt) {
  const free1 = !ui.isOpen && !assigning && !world.show && !shoot && !world.guided;
  edges = free1 ? edgeList(dt) : [];
  const m = { l: 34, r: vw - 34, t: bars().t + 40, b: vh - Math.max(bars().b, vh - $('bottom').getBoundingClientRect().top + 34) }, cx = vw / 2, cy = (m.t + m.b) / 2;
  let last = null;
  for (let i = 0; i < 2; i++) {
    const b = $(`edge${i}`), e = edges[i];
    set(`edge${i}`, e ? `${e.key}|${e.icon}|${e.note}|${Math.round((e.part ?? 0) * 40)}` : '', (v) => { b.hidden = !v; if (!v) return; b.firstElementChild.replaceChildren(iconCanvas(e.icon, 32)); b.querySelector('small').textContent = e.note; b.style.setProperty('--k', `${(e.part ?? 1) * 100}%`); b.setAttribute('aria-label', e.say); });
    if (!e) continue;
    const dx = (e.at.x - view.x) * cam.scale - cx, dy = (e.at.y - view.y) * cam.scale - cy, k = Math.min(Math.abs(dx) > 1 ? (dx > 0 ? m.r - cx : cx - m.l) / Math.abs(dx) : 99, Math.abs(dy) > 1 ? (dy > 0 ? m.b - cy : cy - m.t) / Math.abs(dy) : 99);
    let x = cx + dx * k, y = cy + dy * k;
    if (last && Math.hypot(last.x - x, last.y - y) < 62) y = last.y > cy ? last.y - 64 : last.y + 64;
    last = { x, y }; b.style.left = `${Math.round(x)}px`; b.style.top = `${Math.round(y)}px`;
    b.firstElementChild.nextElementSibling.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
  }
}
for (const i of [0, 1]) press(`edge${i}`, () => { const e = edges[i]; if (e) lookAt(e.at, 3, true); });
const dockOf = () => world?.farm.machines.find((m) => m.kind === 'dock');
const still = () => Math.hypot(world.input.x, world.input.y) < 0.1 && Math.hypot(world.player.vx, world.player.vy) < 25;
/** Glides to a place for a moment and comes back. Without `asked` it is polite: never while the view is close, once per `key`,
    never while the player moves or a card is open, and never for people who want less motion. */
function lookAt(at, seconds = 2, asked = false, key = '') {
  if (!asked && (zoom > 1 || glided === key || !still() || ui.isOpen || assigning || focus || speech || world.calm || world.paused || inView(at, at.road ? 90 : 40))) return false;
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

/* Messages in the middle of the screen: one at a time, and some quiet between two of them. An answer to a tap comes at once. */
const notes = [];
let toastT = 0, toastCard = null, quietT = 99;
$('toast').addEventListener('click', () => { if (toastCard && toastT > 0) { toastT = 0.01; ui.open(...toastCard); } });
/** `card` opens when the message is tapped. */
function toast(text, card) { if (notes.at(-1)?.text !== text) notes.push({ text, card, at: performance.now() }); if (notes.length > 3) notes.splice(notes.findIndex((n) => n.text), 1); }
function reply(text, card) { bannerT = 0; $('banner').classList.remove('show'); showNote({ text, card }); }
function showNote(m) {
  if (m.big !== undefined) { showBanner(m.small, m.big); return; }
  const el = $('toast');
  el.textContent = m.text; toastCard = m.card; el.classList.toggle('link', !!m.card); el.classList.add('show'); toastT = m.card ? 3.6 : 2.6;
}
/** The boxes that are open right now, apart from the bars and the message itself. */
const boxes = () => ['sheet', 'strip', 'bubble', 'trips', 'deal'].filter((id) => !$(id).hidden).length + (bannerT > 0 ? 1 : 0);
const busy = () => boxes() - ($('bubble').hidden ? 0 : 1) > 1;
/** Whether the middle of the screen has been empty for long enough. */
const rested = () => quietT >= SAY.gap;
function updateToast(dt) {
  const el = $('toast'), room = $('sheet').hidden && $('strip').hidden && $('deal').hidden && boxes() < 2;
  if (toastT > 0 && ((toastT -= dt) <= 0 || !$('sheet').hidden || bannerT > 0)) { toastT = 0; el.classList.remove('show'); }
  if (toastT > 0 || bannerT > 0 || !$('bubble').hidden) quietT = 0; else quietT += dt;
  if (world.phase === 'day') while (notes.length && notes[0].text && performance.now() - notes[0].at > SAY.old * 1000) notes.shift();
  if (quietT > 0 && rested() && notes.length && room && !assigning) { quietT = 0; showNote(notes.shift()); }
}

const stars = [];                     // new stars of this market
let shownMoney = 0;
const hud = {};
/** Touches the DOM only when a value actually changed. */
function set(key, value, apply) { if (hud[key] !== value) { hud[key] = value; apply(value); } }
const again = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

/** Turns what happened in the world into words, toasts and small animations. */
function readEvents() {
  const p = world.player;
  for (const e of world.events.splice(0)) {
    if (e.type === 'unlock') {
      if (e.id !== world.tale.first && !world.thing(e.id)) toast(`${e.label} built!`); save();
      if (e.id === world.tale.first) { story(FIRST[world.state.id].oven); banner(...world.tale.oven); }
    } else if (e.type === 'begun') { save(); audio.horn(); }
    else if (e.type === 'toast') toast(e.text);
    else if (e.type === 'money') again($('moneyPill'), 'bump');
    else if (e.type === 'rank') toast(`${e.name} is now ${['', 'trained', 'an expert', 'a master'][e.rank]}! ${RANKS[e.rank].info}`);
    else if (e.type === 'lot') { if (!ui.isOpen && !assigning) ui.open('lot', { id: e.id }); }
    else if (e.type === 'baked') { later.push(handPhoto); save(); }
    else if (e.type === 'choose') { if (!ui.isOpen && !assigning) ui.open('building', { key: e.key }); }
    else if (e.type === 'intro') introduce(e);
    else if (e.type === 'fixed') fixed(e);
    else if (e.type === 'ready') { save(); later.push(() => { audio.fanfare(); world.confetti(2720, 330, 40); story(fairTalk().ready2); }); }
    else if (e.type === 'moved') later.push(() => ui.open('moved', { open: e.open }));
    else if (e.type === 'loan') { audio.cash(4); world.coins(p.x, p.y - 40, 14); toast(`${usd(e.get)} from Ms. Penny`); save(); }
    else if (e.type === 'paid') { audio.chime(); world.coins(p.x, p.y - 40, 18); penny(e.late ? 'paidLate' : 'paid'); }
    else if (e.type === 'late') penny(e.fee ? 'late' : 'wait', { n: usd(e.fee) });
    else if (e.type === 'forgive') penny('forgive');
    else if (e.type === 'carIn') { if (!e.first) toast(`A car: ${e.wants.map((o) => `${o.n} ${GOODS[o.type]}`).join(', ')}`); }
    else if (e.type === 'carDone') { audio.fanfare(); world.mark('carDone'); toast(e.tip ? `Full! +${usd(e.pay)}, and ${usd(e.tip)} for being quick` : `Full! +${usd(e.pay)}`); }
    else if (e.type === 'carLeft') { if (world.phase === 'day') toast(e.pay ? `The car had to go. It paid ${usd(e.pay)}` : 'The car had to go. Another one will come'); }
    else if (e.type === 'star') { stars.push(e); save(); }           // the book waits until sunset
    else if (e.type === 'sunset') sunset();
    else if (e.type === 'open') { free = false; stripT = 0; save(); if (world.eventOn) { banner(fairTalk().where, fairTalk().name); audio.fanfare(); } }
    else if (e.type === 'morning') { if (world.toys.horn) audio.honk(world.toys.horn); free = false; save(); }
    else if (e.type === 'fairPlan') { reply(fairTalk().plan); save(); }
    else if (e.type === 'fairEnd') later.unshift(() => startShow(e));
    else if (e.type === 'level') later.push(levelUp);
    else if (e.type === 'gear') { const x = e.kind === 'tractor' && world.farm.workers.find((h) => h.job?.k === 'tractor'); reply(e.kind === 'nets' ? `${e.name}: watch the boat!` : x ? `${x.name} drives the ${e.name.toLowerCase()}!` : `${e.name} is yours!`); showOff(e.kind === 'nets' ? BOAT_AT : gearSpot(e.kind)); }
    else if (e.type === 'road') scene = { ...e, key: `road${world.day}|${Math.round(world.t)}` };
    else if (e.type === 'toy') { audio.fanfare(); reply(`${TOYS[e.id].name} is yours!`); save(); }
    else if (e.type === 'surprise') { toast(SURPRISES[e.k]); pointTo = { at: e.at, icon: { bus: 'smile', crop: 'star', merchant: 'gift' }[e.k], t: 14 }; }
    else if (e.type === 'busOff') toast(e.pay ? `${e.n} of ${e.of} children served! +${usd(e.pay)}` : `The bus leaves. ${e.n} of ${e.of} children served`);
    else if (e.type === 'express') toast(`${e.n} people at once! ${usd(e.tips)} in tips`);
    else if (e.type === 'fund') { toast(`+${usd(e.n)} for Rose's travel fund!`); save(); }
    else if (e.type === 'grown') toast(['', 'The farm has stone paths now!', 'Flowers grow along the paths!', 'New lamps light the farm!', 'The whole farm is in bloom!'][e.n]);
    else if (e.type === 'catch') { const what = Object.entries(e.load).map(([t, n]) => `${n} ${n === 1 ? single(t).toLowerCase() : GOODS[t]}`).join(' and '); if (e.first) toast(`${e.name} is back with ${what}`); world.float(`+${what}`, 330, 780, '#2f7f96', 24); if (e.first) audio.upgrade(); else audio.pop(4); }
    else if (e.type === 'find') { audio.fanfare(); toast(e.text ? `Rose wrote: "${e.text}"` : `${e.first ? 'New: ' : ''}${FINDS[e.id].name}!`); save(); }
    else if (e.type === 'collection') { toast(`The whole collection! +${usd(e.n)} for the travel fund`); save(); }
    else if (e.type === 'contract') { toast(e.ok ? `${e.who}: thank you! +${usd(e.pay)}` : `${e.who} is sad. -${usd(e.pay)}`); if (e.ok) { audio.fanfare(); world.coins(p.x, p.y - 40, 18); } }
    else if (e.type === 'flash') { const S = stageOf(world); takePhoto({ x: S.x - S.w / 2, y: S.y - S.h / 2 - 20, w: S.w, h: S.h }, 640, fairTalk().back, true); }
    else if (e.type === 'showEnd') { document.body.classList.remove('showtime'); const f = afterShow; afterShow = null; f?.(); }
  }
}
const gearSpot = (kind) => { const f = world.farm, m = f.machines.find((x) => (kind === 'milker' ? x.kind === 'cow' : x.kind === 'house')); return kind === 'tractor' ? { x: f.tractor.x, y: f.tractor.y } : kind === 'wagon' ? { x: f.helpers.wagon.x, y: f.helpers.wagon.y } : ['belt', 'milker'].includes(kind) && m ? { x: m.x, y: m.y } : { x: 560, y: 560 }; };

/* ----------------------------------------------------------- Rose's story */

/** After the first bread: Rose hangs her old photo at the stand, and the bakery in it gets its colors back. */
function handPhoto() { story(FIRST[world.state.id].photo, () => ui.open(world.tale.picture === 'hotel' ? 'hotel' : 'rose', { first: true })); }
/** What the player should look at when something new appears. */
const POINT = {
  staff: () => ({ ui: ['#btnStaff'] }), express: () => ({ ui: ['#power-express'] }), harvest: () => ({ ui: ['#power-harvest'] }), shop: () => ({ ui: ['#btnShop'] }), camera: () => ({ ui: ['#btnCam'] }), board: () => ({ ui: ['#btnBoard'] }), fair: () => ({ ui: ['#btnPhoto'] }),
  upgrade: (w) => { const b = w.farm.building(w.slowKey || w.tale.first); return b && { x: b.x, y: b.y, h: b.kind === 'house' ? 150 : 85 }; },
  repairs: (w) => { const p = w.nextThing; return p && { x: p.x, y: p.y, h: 70 }; },
  waiter: () => ({ x: 3798, y: 330, h: 60 }),
  car: (w) => { const c = w.cars.waiting; return c && { x: c.x, y: c.y, h: 150 }; },
  crop: (w) => w.surprise?.c && { x: w.surprise.c.x, y: w.surprise.c.y, h: 90 },
};
const DONE = { waiter: (w) => !!w.farm.rest?.crew.length, car: (w) => w.marks.has('carDone') || !w.cars.waiting, staff: (w) => w.farm.workers.length > 0, express: (w) => w.marks.has('express'), harvest: (w) => w.marks.has('harvest'), shop: (w) => w.marks.has('openShop'), board: (w) => w.marks.has('openBoard'), upgrade: (w) => w.marks.has('upgraded'), crop: (w) => w.surprise?.k !== 'crop', camera: () => !!shoot, repairs: (w) => w.marks.has('openThing') };
function introduce(e) {
  const market = world.phase === 'day', show = () => { hint = { id: `new-${e.id}`, hint: true, say: e.say, at: POINT[e.id], done: DONE[e.id], t: market ? 12 : 16 }; };
  audio.pop(7); save();
  if (market) { show(); return; }
  later.push(() => {
    if (e.id === 'present') { ui.open('present'); return; }
    if (e.id === 'shop') { audio.horn(); pointTo = { at: { x: 128, y: 1040 }, icon: 'truck', t: 14 }; }
    show();
  });
}
/** Something from the photo stands again : somebody comes by, and Rose has one line in the evening. */
function fixed(e) {
  const t = world.thing(e.id), big = ['field', 'meadow', 'terrace', 'square'].includes(e.id), ft = fairTalk();
  save();
  banner(e.id === 'terrace' ? 'Your own restaurant!' : big ? 'New land!' : world.tale.back, e.id === 'terrace' ? 'Irrfan\'s' : t.name);
  // The happy moment gets a photo of its own, when everybody is there.
  setTimeout(() => { if (world?.thing(e.id) === t) momentPhoto(t); }, 3600);
  const say = [[world.tale.who, t.say[1]]];
  if (e.id !== 'meadow' && world.state.id === 'iowa' && t.main && world.mainDone === 2) say.push(...ft.meadow.slice(0, 1));
  if (e.id === (world.tale.site || 'meadow')) say.splice(0, 1, ...ft.ready);
  // In Florida: the storehouse makes Irrfan dream of tables, and six tables make Rosa dream of a festival.
  if (ft.second && e.id === 'store') say.splice(0, 1, ...ft.second);
  if (ft.invite && (t.main || e.id === 'table6') && world.mainDone === 3 && world.whole('table6')) say.push(...ft.invite);
  later.push(() => story(say.slice(0, 2)));          // the market is for looking, the evening for talking
}
const fairTalk = () => FAIRTALK[world.state.id] || FAIRTALK.iowa;
function momentPhoto(t) { const [x, y] = t.at, w = 640, h = 420; takePhoto({ x: clamp(x - w / 2, 0, world.width - w), y: Math.max(0, y - h * 0.62), w, h }, 640, t.photo, true); }

/* ------------------------------------------------------ the end of a market */

let stripT = 0;
/** The sun is down. Nothing covers the farm: a small strip says how it went and becomes the receipt button. */
function sunset() {
  const r = world.report;
  focus = null; tripsOpen = false; stripT = 5.5; hint = null; save();
  if (ui.isOpen) ui.close(true);
  $('strip').textContent = `${r.served} ${r.served === 1 ? 'shopper' : 'shoppers'}${r.tables ? `, ${r.tables} ${r.tables === 1 ? 'table' : 'tables'}` : ''}, ${usd(r.earned)} earned`;
  $('strip').hidden = false;
  audio.chime();
  const gone = r.notes.find((n) => n.kind === 'quit');
  if (stars.length) { const [s] = stars, sum = stars.reduce((a, x) => a + x.prize, 0); audio.fanfare(); world.confetti(world.player.x, world.player.y - 80, 30); toast(stars.length > 1 ? `★ ${stars.length} stars for your book! +${usd(sum)}` : `${'★'.repeat(s.n)} ${bookName(world, s.id).replace(/!$/, '')}! +${usd(s.prize)}`, ['book', { id: s.id }]); stars.length = 0; }
  if (gone) toast(`${gone.name} was unhappy and left`);
  if (r.day === 1) later.push(() => story(FIRST[world.state.id].evening));
  else if (world.mail.length) later.push(() => { const [a, b] = world.tale.letters[world.mail.shift()]; story([[world.tale.lead, a], ['rose', b]]); save(); });      // one letter an evening
}

/** The fair is over. Fireworks, the ribbon, and a photo with everybody. */
let afterShow = null;
function startShow(e) {
  afterShow = () => { const done = () => { delete world.unseen.party; world.partied = true; save(); }; if (e.first) story(fairTalk().won, () => { done(); ui.open('ribbon'); }); else { done(); story(fairTalk().again); } };
  dropInput(); speech = null; talk.length = 0; tripsOpen = false;
  document.body.classList.add('showtime');
  world.startParty(PEOPLE[world.tale.who].look);
  audio.fanfare();
  story(OPENING[world.state.id].map((t) => [world.tale.who, t]));
  save();
}

/** A card or a story is open, or a card is about to open: no surprise now. */
const cardWaits = () => ui.isOpen || !!speech || talk.length > 0 || !!assigning || !!hint || later.length > 0 && world.phase !== 'day' || stripT > 0;

/** The two power buttons fill up like a clock. Tapping one works from anywhere on the farm. */
const powerKeys = {};
for (const k in POWERS) {
  const b = powerKeys[k] = Object.assign(document.createElement('button'), { type: 'button', className: 'roundkey power', id: `power-${k}`, hidden: true });
  b.append(iconCanvas(POWERS[k].icon, 34)); b.dataset.tip = POWERS[k].name;
  b.addEventListener('click', () => {
    audio.unlock(); b.blur();
    if (!world || world.phase !== 'day' || world.paused || ui.isOpen) return;
    const field = k === 'harvest' && world.waveField;
    if (world.use(k)) { again(b, 'fired'); const at = field || { x: world.farm.register.x + 120, y: world.farm.register.y }; if (!inView(at, 60)) pointTo = { at, icon: POWERS[k].icon, t: 6 }; }
    else { audio.click(); reply(world.charge[k] < 1 ? `${POWERS[k].name} fills up while you sell` : 'Nobody is in line yet'); }
  });
  $('powers').append(b);
}
function updatePowers() {
  set('drop', world.player.stack.length > 0 && world.trading && !world.guided && !assigning, (v) => { $('btnDrop').hidden = !v; });
  const t = world.farm.tractor;
  set('ride', assigning || world.phase !== 'day' ? '' : t.rider ? 'Get off' : t.near(world.farm) ? 'Ride' : '', (v) => { $('btnRide').hidden = !v; $('btnRide').lastElementChild.textContent = v; $('btnRide').setAttribute('aria-label', v === 'Ride' ? 'Ride the tractor' : 'Get off the tractor'); });
  for (const k in POWERS) {
    const b = powerKeys[k], v = !world.has(k) || world.phase !== 'day' || assigning ? '' : world.charge[k] >= 1 ? 'full' : String(Math.floor(world.charge[k] * 40) / 40);
    set(`power${k}`, v, (x) => { b.hidden = !x; b.classList.toggle('full', x === 'full'); b.style.setProperty('--k', x === 'full' ? '100%' : `${(+x || 0) * 100}%`); b.setAttribute('aria-label', `${POWERS[k].name}${x === 'full' ? ', ready' : `, ${Math.round((+x || 0) * 100)}% full`}`); });
  }
}
/** The merchant asks one question. Doing nothing means no. */
function updateDeal() {
  const w = world, s = w.surprise, free1 = !ui.isOpen && !assigning && !speech && w.phase === 'day', on = s?.k === 'merchant' && s.ride.stopped && free1;
  const o = on && s.offer;
  set('deal', o ? `${on}|${o.toy || o.type}|${o.n}|${o.pay}` : '', (v) => {
    $('deal').hidden = !v;
    if (!v) return;
    const text = `${MERCHANT.name}: ${o.toy ? `"${TOYS[o.toy].name}! Only I have it. <b>${usd(o.pay)}</b>?"` : `"I take ${o.n} ${GOODS[o.type]} for <b>${usd(o.pay)}</b>!"`}`;
    $('deal').innerHTML = `<span class="who"></span><div><p>${text}</p><div class="row"><button type="button" class="btn small go" data-yes="1">Deal!</button><button type="button" class="btn small">No, thanks</button></div></div>`;
    $('deal').querySelector('.who').append(o.toy ? toyCanvas(o.toy, '', 60, 60) : faceCanvas(MERCHANT.look, 54));
  });
}
$('deal').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  audio.click();
  world.answer(!!b.dataset.yes);
  save();
});

/** The one goal that shows during a market: what the player picked, else the next building. */
function goalNow() {
  const w = world, h = w.wishNow, t = w.nextThing, sum = (have, cost) => (have >= cost ? 'Ready!' : `${usd(have)} of ${usd(cost)}`);
  const a = w.aims, ok = a.filter((x) => x.ok).length;
  if (h) return { icon: wishCanvas(h, 34), key: h.kind + h.id, text: h.name, n: h.have, of: h.cost, note: sum(h.have, h.cost), card: ['goals', {}] };
  // Everything is on sale: now the farm shows that it runs by itself.
  if (a[0]?.ok) return { icon: iconCanvas('star', 30), key: 'level', text: 'Level 1: Iowa', n: ok, of: a.length, note: ok === a.length ? 'Until sunset!' : `${ok}/${a.length}`, card: ['level', {}] };
  if (t) { const have = Math.min(t.def.cost, w.money + t.paid); return { icon: iconCanvas(t.def.icon, 30), key: t.id, text: t.def.label, n: have, of: t.def.cost, note: sum(have, t.def.cost), card: ['goals', {}] }; }
  // The storehouse stands, and the market still has to show that it can fill it.
  if (w.farm.store && !w.farm.ready) { const q = w.farm.trial; return { icon: iconCanvas('store', 30), key: 'feed', text: 'Fill the storehouse', n: q.n, of: q.of, note: `${q.n}/${q.of}`, card: ['building', { key: 'store' }] }; }
  return null;
}
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function updateHud(dt) {
  bannerT = Math.max(0, bannerT - dt);
  if (stripT > 0 && (stripT -= dt) <= 0) $('strip').hidden = true;
  if (flipT > 0 && (flipT -= dt) <= 0) { world.openMarket(); audio.horn(); }
  world.hushed = cardWaits(); world.eye = ui.isOpen ? null : view;
  readEvents();
  updateTalk(dt);
  shownMoney = Math.abs(world.money - shownMoney) < 1 ? world.money : lerp(shownMoney, world.money, 1 - Math.exp(-18 * dt));
  set('money', Math.round(shownMoney), (v) => { $('money').textContent = phone && v >= 1e5 ? `$${Math.round(v / 1000)}k` : usd(v); });
  const w = world, p = w.player, f = w.farm, market = w.phase === 'day' && !w.guided, calm = w.phase !== 'day', free1 = !assigning && !w.show;
  document.body.classList.toggle('calm', calm);
  set('carry', p.stack.length && !calm ? `${p.stack.length}/${p.cap}` : '', (v) => { $('carryPill').hidden = !v; $('carry').textContent = v; });
  set('full', p.stack.length >= p.cap, (v) => $('carryPill').classList.toggle('full', v));

  // The clock is only there while the market is open.
  const left = Math.max(0, w.dayLen - w.t);
  set('clockOn', market, (v) => { $('clock').hidden = !v; });
  set('sun', Math.round(clamp(w.t / w.dayLen, 0, 1) * 200) / 2, (v) => { $('sun').style.left = `${v}%`; });
  set('clock', clock(Math.ceil(left)), (v) => { $('dayClock').textContent = v; });
  set('late', left < w.quietLen, (v) => { $('dayClock').classList.toggle('late', v); });
  set('paused', w.paused, (v) => { $('btnPause').classList.toggle('paused', v); $('btnPause').setAttribute('aria-label', v ? 'Go on' : 'Pause'); $('pausedNote').hidden = !v; });
  set('speed', w.speed, (v) => { $('btnSpeed').textContent = `${v}x`; $('btnSpeed').classList.toggle('fast', v > 1); });

  // The big sign: from CLOSED to OPEN.
  set('signs', !calm || !free1 || ui.isOpen ? '' : `${w.phase === 'evening' && !w.guided}|${w.fairPlanned ? fairTalk().sign : w.phase === 'evening' ? 'Next market' : 'Open market'}`, (v) => {
    $('signs').hidden = !v;
    if (!v) return;
    const [m, text] = v.split('|');
    $('btnMorning').hidden = m !== 'true'; $('signText').textContent = text;
  });

  set('fairAgain', calm && free1 && !ui.isOpen && w.fairs > 0 && w.canFair ? fairTalk().again2 : '', (v) => { const b = $('btnFair'); b.hidden = !v; if (v) { b.setAttribute('aria-label', v); b.dataset.tip = v; b.lastElementChild.textContent = fairTalk().short; } });

  // One goal at a time, and only during a market.
  const g = market && free1 ? goalNow() : null;
  set('goalKey', g ? g.key : '', (v) => { $('goal').hidden = !v; if (v) { $('goalIcon').replaceChildren(g.icon); $('goalText').textContent = g.text; $('goal').setAttribute('aria-label', g.text); } });
  if (g) { set('goalN', g.note, (v) => { $('goalN').textContent = v; }); set('goalBar', Math.round(clamp(g.n / g.of, 0, 1) * 100), (v) => { $('goalFill').style.width = `${v}%`; if (v === 100) again($('goal'), 'done'); }); }

  // Buttons appear when there is a reason to want them.
  for (const [id, on] of [['btnStaff', w.has('staff')], ['btnBoard', w.has('board') && market], ['btnPrices', w.has('prices') && market], ['btnShop', w.has('shop') && !w.guided], ['btnDeco', w.has('decorate') && calm], ['btnPhoto', w.has('photo')], ['btnCam', w.has('camera')], ['btnMoon', w.phase === 'evening' && (w.day >= 3 || w.expert || w.fairs > 0)], ['btnReceipt', w.phase === 'evening' && !!w.report && stripT <= 0], ['btnMenu', true], ['btnMute', !phone && w.baked]]) set(id, !!on, (v) => { $(id).hidden = !v; });
  set('moon', w.moon, (v) => { $('btnMoon').firstElementChild.replaceChildren(iconCanvas(v ? 'sun' : 'moon', 28)); });
  set('dot', f.workers.some((x) => x.asks || x.warned) || (!f.workers.length && w.money >= w.hireFee), (v) => { $('btnStaff').querySelector('.dot').hidden = !v; });
  set('picture', w.tale.picture, (v) => { const b = $('btnPhoto'), name = v === 'hotel' ? 'Hotel Rosa' : 'Rose\'s old photo'; b.dataset.tip = name; b.setAttribute('aria-label', name); });
  // The old photo on the button shows the farm as it is now. Painting it takes a moment, so it waits for a change.
  if (w.has('photo')) set('mini', `${w.state.id}${w.things.map((t) => +w.whole(t.id)).join('')}|${w.fairs}|${Object.keys(w.toys).length}`, () => { const c = $('btnPhoto').firstElementChild; if (w.tale.picture === 'hotel') { setPixelScale(c.width / 430); paintHotel(c, (id) => w.lit(id)); } else paintMini(c, w); setPixelScale(cam.scale * dpr); again($('btnPhoto'), 'pop'); });
  const next = market && w.notice(w.day + 1), c = market && w.contract;
  set('sky', next ? `${w.notice(w.day).sky.icon}|${next.icon}|${next.types[0] || ''}|${next.text}` : '', (v) => {
    $('btnSky').hidden = !v;
    if (!v) return;
    const [a, b, t, words] = v.split('|');
    $('btnSky').replaceChildren(iconCanvas(a, 24), Object.assign(document.createElement('small'), { textContent: 'Tomorrow' }), iconCanvas(b, 24), ...(t ? [iconCanvas(t, 22)] : []));
    $('btnSky').dataset.tip = `Tomorrow: ${words}`;
  });
  set('order', c ? `${c.type}|${c.got}/${c.n}|${c.until === w.day ? 'tonight' : `day ${c.until}`}` : market && w.offers.length ? `deed|${w.offers.length} offers|` : '', (v) => {
    $('btnOrder').hidden = !v;
    const [i, a, b] = v.split('|');
    if (v) $('btnOrder').replaceChildren(iconCanvas(i, 24), Object.assign(document.createElement('b'), { textContent: a }), Object.assign(document.createElement('small'), { textContent: b }));
  });
  updateTrips(dt); updateJump(); updateEdges(dt);
  updateScene();
  updatePowers();
  updateDeal();
  updateToast(dt);
  if (w.eventOn && w.phase === 'day' && !w.calm && Math.random() < dt * 0.35) { if (w.farm.rest?.open) w.confetti(LAND.from + 150 + Math.random() * (w.width - LAND.from - 250), 70 + Math.random() * 60, 16); else w.confetti(900 + Math.random() * 800, 420, 14); }
  audio.play(w.farm.rest?.land && !w.show && !w.eventOn && w.phase !== 'morning' && hour(w) > LIGHT.sunset ? 4 : w.state.tune, w.eventOn || !!w.show);
}
const short = (v) => (v >= 1000 ? `${(v / 1000).toFixed(1).replace('.0', '')}k` : Math.round(v));
/** Florida: where the boat goes. The plan stays, so this only opens by itself until the player has chosen
    once; later the boat button opens it. */
let tripsOpen = false, tripsT = 0, tripsAsked = 0;
function updateTrips(dt) {
  const w = world, dock = dockOf(), cap = dock?.captain(w.farm);
  set('btnBoat', !!dock && w.phase === 'day' && !assigning, (v) => { $('btnBoat').hidden = !v; });
  if (dock && !w.tripDay && tripsAsked !== w.day && w.phase === 'day' && !speech && w.t < w.dayLen - w.lastCall - 20) { tripsOpen = true; tripsAsked = w.day; tripsT = 25; }
  if (tripsT > 0 && (tripsT -= dt) <= 0) tripsOpen = false;
  const on = tripsOpen && dock && w.phase === 'day' && !ui.isOpen && !assigning && !speech && $('deal').hidden;
  const key = !on ? '' : !cap ? 'none' : `${w.trip}|${w.tripDay > 0}|${Object.keys(TRIPS).map((t) => [t, dock.runs(w.farm, t), ...Object.entries(dock.guess(w.farm, t, cap)).flat()].join(',')).join('|')}`;
  set('trips', key, (v) => {
    $('trips').hidden = !v;
    if (!v) return;
    if (v === 'none') { $('trips').innerHTML = '<b>The boat needs a captain.</b><button type="button" class="btn small go">Choose</button>'; return; }
    const [, chosen, ...list] = v.split('|');
    $('trips').innerHTML = `<b>Where should the boat go?</b><div>${list.map((q) => { const [t, runs, ...g] = q.split(','), what = []; for (let i = 0; i < g.length; i += 2) what.push(`${g[i + 1]}<i data-ic="${g[i]}" data-sz="24"></i>`); return `<button type="button" data-id="${t}" class="${chosen === 'true' && w.trip === t ? 'on' : ''}"><b>${TRIPS[t].name}</b><span>${what.join(' ')}</span><small>${Math.round(dock.trip(w.farm, t))} seconds, up to ${runs} trips</small></button>`; }).join('')}</div>`;
    ui.hydrate($('trips'));
  });
}

/* ----------------------------------------------------------------- the map */

let picked = journey.at, mapAt = 0, mapTo = 0, mapT = 0, mapPainted = '';
const mapPos = { x: 0, y: 0, s: 1, drag: null };
const dotIndex = (id) => Math.max(0, DOTS.findIndex((d) => d.id === id));
/** Leaves the farm. It waits just as it is. */
function showMap(id) {
  if (world) { journey.hold(world); mapAt = dotIndex(world.state.id); journey.at = world.state.id; }
  document.body.classList.remove('showtime', 'calm');
  ui.close(true); if (assigning) endAssign();
  world = null; speech = null; hint = null; talk.length = 0; later.length = 0; dropInput();
  $('map').hidden = false; document.body.classList.add('on-map');
  for (const k of ['bubble', 'trips', 'ring', 'finger', 'btnBoat', 'btnJump', 'deal', 'power-harvest', 'power-express', 'btnRide', 'btnDrop', 'signs', 'strip']) $(k).hidden = true;
  $('toast').classList.remove('show'); notes.length = 0; quietT = 99; pointTo = null; stars.length = 0;
  layoutMap();
  pickStop(id);
  if (calmer.matches) mapAt = mapTo;
  save();
}
function pickStop(id) {
  const s = STATES.find((x) => x.id === id), run = journey.farms[id], ok = isOpen(s, journey.farms), li = (icon, text) => { const e = document.createElement('li'); e.append(iconCanvas(icon, 24), text); return e; };
  picked = id; mapTo = dotIndex(id); mapT = 0;
  const lv = STATES.indexOf(s) + 1, home = journey.farms.iowa?.story, shut = ok || s.next ? [] : [li('star', 'Opens when your farm in Iowa runs by itself'), ...(home ? [li('flag', `${home.aims || 0} of 4 things are done. The menu in Iowa shows them`)] : [])];
  $('mapTitle').textContent = `Level ${lv}: ${ok ? s.farm : s.name}`;
  $('mapStars').replaceChildren(...(shut.length ? shut : !ok ? [li('truck', 'Coming next')] : run ? [li('sun', `Market day ${run.day}`), li('coin', `${usd(run.money)} on the farm`)] : [id === 'florida' ? li('fish', 'A pier, an old grill and a dark hotel. Bring back the light!') : li('camera', 'Rose has an old photo. Bring it back to life!'), li('heart', 'Take your time. Nothing can be lost here.')]));
  $('mapGo').textContent = !ok ? 'Not yet' : run ? 'Go on' : 'Start'; $('mapGo').disabled = !ok;
  for (const b of $('dots').children) b.classList.toggle('here', b.dataset.id === id);
  glideMap();
}
function drawDots() {
  $('fundSum').textContent = usd(journey.chest.fund); if (!$('fundIcon').firstChild) $('fundIcon').append(iconCanvas('coin', 26));
  const el = (cls, x, y, html, tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.style.left = `${x}px`; e.style.top = `${y}px`; e.innerHTML = html; return e; };
  $('dots').replaceChildren(
    ...NAMES.map((n) => el(`state ${journey.farms[n.id]?.story?.alone || journey.farms[n.id]?.story?.fairs ? 'ok' : ''} ${n.next ? 'soon' : ''}`, n.x, n.y, `${n.name}<small>${n.next ? 'Coming next' : n.id === 'florida' && !isOpen(STATES.find((x) => x.id === n.id), journey.farms) ? 'After level 1' : ''}</small>`)),
    ...SOON.map((n) => el('state soon', n.x, n.y, `${n.name}<small>Coming soon</small>`)),
    ...DOTS.map((d, i) => {
      const s = STATES.find((x) => x.id === d.id), open = isOpen(s, journey.farms), b = el(`dot-btn ${open ? 'open' : 'shut'}`, d.x, d.y, `<b>${i + 1}</b>${open && journey.started && !journey.farms[s.id] ? '<em>New</em>' : ''}`, 'button');
      b.type = 'button'; b.dataset.id = d.id; b.setAttribute('aria-label', `Level ${i + 1}: ${s.name}${open ? '' : s.next ? ', coming next' : ', not open yet'}`);
      return b;
    }));
}
$('dots').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !mapPos.moved) { audio.unlock(); audio.click(); pickStop(b.dataset.id); } });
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
press('mapGo', () => { if (!isOpen(STATES.find((x) => x.id === picked), journey.farms)) return; audio.horn(); if (!journey.started) ui.open('known', { id: picked }); else startFarm(picked); });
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
  return [`Version ${VERSION}`, w ? `${w.state.name}, market ${w.day}, ${w.phase}` : 'on the map', w ? `money ${usd(w.money)}, played ${min} min` : '', browserName(), `screen ${vw}x${vh}`].filter(Boolean).join(', ');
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
  glideZoom(dt);
  const p = world.player, w = vw / cam.scale, h = vh / cam.scale, k = world.calm ? 1 : 1 - Math.exp(-6 * dt);
  if (focus && performance.now() > focus.until) focus = null;
  const target = pointAt();
  let x, y;
  if (assigning || shoot) { x = overview.x - w / 2; y = overview.y - h / 2; }
  else {
    if (!world.paused) free = false;
    // On the terrace the counter stays in view, not the sand below the boards.
    const r = world.farm.rest, low = zoom > 1 && r?.open && p.x > LAND.from && p.y < r.bottom + 30 ? r.bottom + 70 + footroom - h / 2 : Infinity;
    const party = world.show ? { x: stageOf(world).x, y: stageOf(world).y + 20 } : null, on = world.show ? party : focus || party;
    if (on) { cam.x = lerp(cam.x, on.x, k * 0.6); cam.y = lerp(cam.y, on.y, k * 0.6); }
    else if (!free) { cam.x = lerp(cam.x, p.x + p.vx * 0.16, k); cam.y = lerp(cam.y, Math.min(p.y - 30 + p.vy * 0.12, low), k); }
    cam.x = clamp(cam.x, w / 2, Math.max(w / 2, world.width - w / 2)); cam.y = clamp(cam.y, h / 2 - headroom, Math.max(h / 2 - headroom, world.bottom + footroom - h / 2 + (roadT > 0 ? (phone ? 190 : 60) * Math.min(1, roadT) / cam.scale : 0)));
    roadT = focus?.road ? Math.min(1, roadT + dt * 2) : Math.max(0, roadT - dt * 1.5);
    x = cam.x - w / 2; y = cam.y - h / 2;
    if (world.shake > 0) { x += Math.sin(world.time * 71) * 5 * world.shake; y += Math.cos(world.time * 83) * 5 * world.shake; }
  }
  // Snapping to whole device pixels keeps straight edges from shimmering.
  const s = cam.scale * dpr;
  x = Math.round(x * s) / s; y = Math.round(y * s) / s;
  Object.assign(view, { x, y, w, h });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (assigning || shoot || x < 0 || x + w > world.width) { ctx.fillStyle = '#8fd16a'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.setTransform(s, 0, 0, s, -x * s, -y * s);
  const glide = !assigning && !shoot && zoom !== 1 && Math.abs(zoom - closeUp()) > 1e-9;
  if (!glide || !sharp) sharp = s;
  world.draw(ctx, { x: x - 2, y: y - 2, w: w + 4, h: h + 4, px: sharp, glide });
  if (target && !target.el && !ui.isOpen && !assigning) drawGuide({ h: 85, ...target }, x, y, w, h);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Evening light, and a short night between two days.
  for (const color of veil(world)) { ctx.fillStyle = color; ctx.fillRect(0, 0, vw, vh); }
  ctx.setTransform(s, 0, 0, s, -x * s, -y * s); world.life.shine(ctx); if (world.farm.rest?.party) world.farm.toys.drawBursts(ctx); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
  if (shoot && now > shoot.until) endShot(); else if (shoot && !shoot.done && now > shoot.at) { shoot.done = true; takePhoto(world.area, 960, `${world.state.name}, ${world.phase === 'evening' ? 'evening' : 'day'} ${world.day}`); }
  if (!ui.isOpen && !assigning && !shoot) {
    readInput();
    const sim = dt * (world.trading ? world.speed : 1), n = Math.max(1, Math.ceil(sim / STEP - 0.01));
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
if (TEST && !journey.farms.florida) journey.at = TEST;
showMap(journey.at);
if (TEST) startFarm(TEST); else if (!journey.started) ui.open('known', { id: 'iowa' });
mapAt = mapTo;
requestAnimationFrame(frame);
