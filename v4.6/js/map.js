// The illustrated map of the United States: land, road, stops, the truck, and the postcards.

import { TAU, box, clamp, disc, drawIcon, drawPerson, label, rr } from './entities.js';
import { STATES } from './levels.js';
import { drawTruck } from './places.js';
import { drawHotel } from './harbor.js';
import { PEOPLE } from './texts.js';

/** Size of the map in its own units. */
export const MAP_W = 1240;
export const MAP_H = 800;

/* Albers projection, so the country has its familiar curved shape. */
const rad = (d) => d * Math.PI / 180;
const n = (Math.sin(rad(29.5)) + Math.sin(rad(45.5))) / 2, C = Math.cos(rad(29.5)) ** 2 + 2 * n * Math.sin(rad(29.5)), rho = (p) => Math.sqrt(C - 2 * n * Math.sin(rad(p))) / n;
const at = ([lon, lat]) => { const r = rho(lat), a = n * rad(lon + 96); return [620 + r * Math.sin(a) * 1450, 395 + (r * Math.cos(a) - rho(38)) * 1450]; };

const COAST_S = [[-81.4, 30.7], [-81.2, 29.6], [-80.5, 28.2], [-80, 26.8], [-80.3, 25.3], [-81.2, 25.3], [-81.8, 26.3], [-82.7, 27.6], [-82.7, 28.8], [-83.7, 29.9], [-85.2, 29.7], [-86.5, 30.4], [-87.6, 30.3]];
const COAST_T = [[-93.8, 29.7], [-95.2, 29], [-97.2, 27.7], [-97.2, 25.9], [-99.2, 26.5], [-100.5, 28.5], [-102.4, 29.8], [-103.2, 29], [-104.6, 29.7], [-106.6, 31.9]];
const COAST_W = [[-117.1, 32.5], [-118.4, 34], [-120.6, 34.6], [-121.9, 36.6], [-122.6, 37.8], [-123.8, 39.3], [-124.4, 40.4], [-124.2, 42]];
const LAND = [
  [-124.6, 48.3], [-123, 48.2], [-122.8, 49], [-116, 49], [-110, 49], [-104, 49], [-97, 49], [-95.2, 49], [-93, 48.6], [-91.5, 48.1], [-89.6, 48], [-92, 46.8], [-90, 46.8], [-88, 47.4], [-87.5, 46.5], [-84.8, 46.5], [-84.2, 46], [-86.5, 45.8], [-87.7, 44.8], [-87.9, 43], [-87.6, 41.7], [-86.8, 41.8], [-86.3, 43], [-86.2, 44.6], [-85, 45.7], [-83.6, 45.3], [-83.5, 44.1], [-82.7, 43.9], [-82.5, 43],
  [-83.2, 42], [-82.6, 41.5], [-81, 41.8], [-79, 42.7], [-79, 43.3], [-76.5, 43.5], [-76.2, 44], [-74.8, 45], [-71.4, 45], [-70.3, 45.9], [-69.2, 47.4], [-68, 47.2], [-67.8, 45.7], [-67, 44.8], [-69, 44], [-70.6, 43.2], [-70.7, 42.6], [-70, 41.7], [-71.3, 41.5], [-73.7, 41], [-74.1, 40.3], [-75, 38.6], [-76, 37], [-75.7, 35.3], [-77.5, 34.3], [-79.2, 33.2], [-81, 32],
  ...COAST_S, [-88.5, 30.3], [-89.4, 29.2], [-91, 29.3], ...COAST_T, [-108.2, 31.8], [-108.2, 31.3], [-111, 31.3], [-114.8, 32.5], ...COAST_W, [-124, 45], [-124, 46.3],
];
const SHAPES = {
  iowa: [[-96.5, 43.5], [-91.2, 43.5], [-90.2, 41.8], [-91.4, 40.5], [-95.8, 40.6], [-96.4, 42.5]],
  texas: [[-106.6, 32], [-103, 32], [-103, 36.5], [-100, 36.5], [-100, 34.6], [-97.5, 33.9], [-94.4, 33.6], [-94, 31], ...COAST_T.slice(0, -1)],
  florida: [[-87.6, 31], [-85, 31], [-84.8, 30.7], [-82, 30.6], ...COAST_S],
  california: [[-124.2, 42], [-120, 42], [-120, 39], [-114.6, 35], [-114.6, 32.8], ...COAST_W.slice(0, -1)],
  newyork: [[-79.8, 42.1], [-79, 43.3], [-76.5, 43.5], [-76.2, 44], [-74.8, 45], [-73.4, 45], [-73.3, 42.7], [-73.6, 41.1], [-74.7, 41.4], [-75.3, 42]],
};
/** The three states of the journey are drawn larger than they are: [scale, centre]. */
const GROW = { iowa: [2.15, -93.4, 42.2], texas: [1.16, -99, 31.5], florida: [1.3, -83.4, 29.4] };
for (const id in GROW) { const [k, x, y] = GROW[id]; SHAPES[id] = SHAPES[id].map(([a, b]) => [x + (a - x) * k, y + (b - y) * k]); }
const TINT = { iowa: ['#ffd76e', '#e9b43c'], texas: ['#f7a36b', '#db7c40'], florida: ['#8fdcd2', '#4fb3a9'], california: ['#d8cfae', '#b9ae87'], newyork: ['#d8cfae', '#b9ae87'], alaska: ['#d8cfae', '#b9ae87'] };
const ALASKA = [[60, 700], [84, 664], [120, 648], [166, 652], [182, 700], [196, 728], [226, 746], [214, 756], [180, 736], [150, 730], [126, 744], [92, 758], [56, 770], [88, 744], [76, 726], [92, 716]].map(([x, y]) => [x * 0.72 - 26, y * 0.72 - 372]);

/** The stops, in map units. The road runs through them in this order. */
const PLACES = {
  iowa: [[590, 312], [648, 272], [712, 300], [748, 346], [672, 356]],
  texas: [[622, 484], [552, 506], [526, 580], [586, 650], [646, 580]],
  florida: [[826, 562], [908, 574], [958, 612], [978, 664], [990, 718]],
  california: [[142, 380]], alaska: [[72, 176]], newyork: [[1024, 290]],
};
export const DOTS = STATES.filter((s) => !s.soon).map((s) => ({ id: s.id, x: PLACES[s.id][2][0], y: PLACES[s.id][2][1] }));
export const SOON = STATES.filter((s) => s.soon).map((s) => ({ id: s.id, name: s.name, x: PLACES[s.id][0][0], y: PLACES[s.id][0][1] }));
export const NAMES = STATES.filter((s) => !s.soon).map((s) => ({ id: s.id, name: s.name, next: !!s.next, ...{ iowa: { x: 716, y: 246 }, texas: { x: 452, y: 582 }, florida: { x: 866, y: 652 } }[s.id] }));

/** Where the picture of a kept farm hangs. */
export const FARMS = { iowa: { x: 838, y: 250 }, texas: { x: 404, y: 492 }, florida: { x: 1096, y: 606 } };

/** A smooth road through all stops: Catmull-Rom, `u` counts stops. */
export function road(u) {
  const P = DOTS, i = clamp(Math.floor(u), 0, P.length - 2), t = u - i, p = (k) => P[clamp(k, 0, P.length - 1)], f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  return { x: f(p(i - 1).x, p(i).x, p(i + 1).x, p(i + 2).x), y: f(p(i - 1).y, p(i).y, p(i + 1).y, p(i + 2).y) };
}

function shape(c, pts, dy = 0) {
  const q = pts.map(at), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + dy];
  c.beginPath(); let s = m(q[q.length - 1], q[0]); c.moveTo(...s);
  q.forEach((p, i) => { const e = m(p, q[(i + 1) % q.length]); c.quadraticCurveTo(p[0], p[1] + dy, ...e); });
  c.closePath();
}
/** Paints the whole map. It does not change, so this runs once per size. */
export function paintMap(c) {
  const sea = c.createLinearGradient(0, 0, 0, MAP_H);
  sea.addColorStop(0, '#8fd6ec'); sea.addColorStop(1, '#6cc3e2');
  c.fillStyle = sea; c.fillRect(-900, -900, MAP_W + 1800, MAP_H + 1800);
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [x, y] of [[40, 250], [62, 470], [300, 700], [420, 742], [720, 700], [1130, 470], [1180, 330], [1100, 620], [1070, 720], [780, 760], [30, 580], [330, 60], [1160, 100]]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 9, y - 7, x + 18, y); c.quadraticCurveTo(x + 27, y - 7, x + 36, y); c.stroke(); }
  // Land with a soft edge and a little thickness.
  shape(c, LAND, 11); c.fillStyle = '#5fae58'; c.fill();
  shape(c, LAND); c.fillStyle = '#a7dc7f'; c.strokeStyle = '#f1e6b2'; c.lineWidth = 12; c.stroke(); c.fill();
  c.save(); shape(c, LAND); c.clip();
  c.fillStyle = '#cfe08a'; c.beginPath(); c.ellipse(440, 380, 150, 220, 0.1, 0, TAU); c.fill();
  c.fillStyle = '#e6d08d'; c.beginPath(); c.ellipse(300, 440, 130, 150, 0.3, 0, TAU); c.fill();
  c.fillStyle = '#92cf70'; c.beginPath(); c.ellipse(870, 330, 210, 190, -0.5, 0, TAU); c.fill();
  c.strokeStyle = '#7ccbe8'; c.lineWidth = 6; c.beginPath(); c.moveTo(610, 170); c.bezierCurveTo(660, 260, 726, 340, 716, 430); c.bezierCurveTo(700, 500, 740, 540, 744, 600); c.stroke(); c.beginPath(); c.moveTo(380, 190); c.bezierCurveTo(480, 210, 560, 330, 716, 370); c.stroke();
  c.restore();
  for (const id in SHAPES) { const [a, b] = TINT[id]; shape(c, SHAPES[id], 5); c.fillStyle = b; c.fill(); shape(c, SHAPES[id]); c.fillStyle = a; c.fill(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; c.stroke(); }
  c.beginPath(); ALASKA.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = TINT.alaska[0]; c.strokeStyle = '#f1e6b2'; c.lineWidth = 9; c.stroke(); c.fill();

  const hill = (x, y, s) => { c.fillStyle = '#8e9a6b'; c.beginPath(); c.moveTo(x - 24 * s, y); c.lineTo(x, y - 34 * s); c.lineTo(x + 24 * s, y); c.fill(); c.fillStyle = '#aab58a'; c.beginPath(); c.moveTo(x - 24 * s, y); c.lineTo(x, y - 34 * s); c.lineTo(x - 2 * s, y); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - 8 * s, y - 22 * s); c.lineTo(x, y - 34 * s); c.lineTo(x + 8 * s, y - 22 * s); c.lineTo(x + 2 * s, y - 18 * s); c.lineTo(x - 3 * s, y - 22 * s); c.fill(); };
  for (const h of [[300, 210, 1], [330, 240, 0.8], [276, 262, 0.9], [352, 300, 1.05], [388, 330, 0.85], [372, 384, 1], [404, 424, 0.8], [180, 230, 0.8], [206, 300, 0.7], [924, 356, 0.7], [948, 330, 0.7], [902, 386, 0.65]]) hill(...h);
  const tree = (x, y, s) => { disc(c, 'rgba(50,80,30,.25)', x + 2, y, 9 * s, 3 * s); box(c, '#8d5f3b', x - 2 * s, y - 8 * s, 4 * s, 9 * s, 1); disc(c, '#4a9c4c', x, y - 15 * s, 9 * s); disc(c, '#7cc86c', x - 2 * s, y - 18 * s, 5 * s); };
  for (const t of [[170, 170, 1], [200, 186, 1.1], [232, 166, 0.9], [780, 210, 1], [806, 224, 1.1], [1060, 150, 1], [1084, 168, 0.9], [1040, 176, 1], [860, 440, 1], [836, 424, 0.9], [780, 452, 0.9], [890, 462, 1], [830, 330, 0.9], [800, 360, 1], [660, 200, 0.9], [560, 190, 0.8]]) tree(...t);
  for (const [x, y] of [[262, 470], [286, 500], [330, 494], [440, 500]]) { c.strokeStyle = '#4f9a56'; c.lineWidth = 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 24); c.moveTo(x, y - 9); c.quadraticCurveTo(x - 10, y - 9, x - 10, y - 18); c.moveTo(x, y - 12); c.quadraticCurveTo(x + 9, y - 12, x + 9, y - 21); c.stroke(); }
  // The road: a pale edge, then the way itself with a dashed line.
  const line = (w, col, dash) => { c.beginPath(); for (let u = 0; u <= DOTS.length - 1; u += 0.05) { const p = road(u); if (u) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); } c.lineWidth = w; c.strokeStyle = col; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); };
  line(23, 'rgba(70,60,20,.2)'); line(19, '#fff3d0'); line(13, '#8b8f97'); line(2.4, '#fff', [9, 9]);
  drawIcon(c, 'wheat', 622, 236, 1.2); drawIcon(c, 'corn', 446, 548, 1.2); drawIcon(c, 'chili', 604, 562, 1.1); drawIcon(c, 'coconut', 928, 666, 1.1); drawIcon(c, 'fish', 1080, 660, 1.5);
}
export function paintTruck(c, w, h, t, dir, tint) { c.clearRect(0, 0, w, h); drawTruck(c, w / 2, h - 8, 0.62, t, dir, tint); }

/* -------------------------------------------------------------- postcards */

const person = (c, look, x, y) => { c.save(); c.translate(x, y); c.scale(1.5, 1.5); drawPerson(c, { x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 1, walk: 0, moveAmt: 0, squash: 0, age: 0.4, phase: 0 }, look, false); c.restore(); };
const SCENE = {
  iowa(c) { sky(c, '#bfe8f7', '#fff3cf'); disc(c, '#ffc93d', 250, 44, 22); disc(c, '#8fd06a', 70, 190, 170, 70); disc(c, '#78bd56', 260, 200, 170, 66); for (let i = 0; i < 9; i++) drawIcon(c, 'wheat', 24 + i * 34, 170 + (i % 2) * 9, 1.5); drawIcon(c, 'bread', 160, 116, 3.2); person(c, PEOPLE.rose.look, 262, 176); },
  texas(c) { sky(c, '#ffb98a', '#ffe9b0'); disc(c, '#fff0a8', 60, 60, 26); disc(c, '#d9a35c', 60, 200, 180, 58); disc(c, '#c98a45', 260, 204, 160, 62); drawIcon(c, 'pony', 96, 128, 3); drawIcon(c, 'chili', 196, 142, 2.2); drawIcon(c, 'cheese', 250, 146, 2.2); },
  florida(c) { sky(c, '#8f7fc0', '#ffc58a'); disc(c, '#ffe9a8', 268, 104, 21); c.fillStyle = '#3cc6cd'; c.fillRect(0, 118, 320, 82); c.fillStyle = '#7fe6de'; for (let i = 0; i < 7; i++) c.fillRect(150 + (i * 47) % 160, 128 + i * 8, 24, 2.5); disc(c, '#f4e2b4', 70, 196, 170, 62); c.save(); c.translate(96, 146); c.scale(0.42, 0.42); drawHotel(c, 0, 0, (id) => +('lime grill shrimp shack dock'.includes(id)), 0, 0.7); c.restore(); drawIcon(c, 'fish', 268, 156, 2.6); drawIcon(c, 'lime', 40, 176, 1.8); drawIcon(c, 'shrimp', 226, 178, 1.9); person(c, PEOPLE.irrfan.look, 168, 186); },
};
const sky = (c, a, b) => { const g = c.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, 320, 200); };
/** A blue ribbon. */
const P = (c, col, x, y) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x - 18, y + 34); c.lineTo(x, y + 22); c.lineTo(x + 18, y + 34); c.lineTo(x + 12, y); c.fill(); disc(c, col, x, y, 19); disc(c, '#fff', x, y, 13); label(c, '1', x, y + 1, 18, col); };
/** A postcard with two photos, 320 x 224 units. `before` and `after` paint the farm into a box of w x h. */
export function paintPhotos(c, state, before, after) {
  c.save(); rr(c, 0, 0, 320, 224, 12); c.clip();
  c.save(); c.scale(1, 1.12); SCENE[state.id](c); c.restore();
  const photo = (x, y, w, h, a, text, paint) => {
    c.save(); c.translate(x, y); c.rotate(a); box(c, 'rgba(58,48,16,.25)', -w / 2 - 3, -h / 2 - 2, w + 10, h + 26, 3); box(c, '#fffdf6', -w / 2 - 6, -h / 2 - 6, w + 12, h + 28, 3);
    c.save(); c.translate(-w / 2, -h / 2); paint(c, w, h); c.restore();
    label(c, text, 0, h / 2 + 11, 13, '#6b4a30'); box(c, 'rgba(255,214,110,.85)', -19, -h / 2 - 13, 38, 12, 2); c.restore();
  };
  photo(82, 108, 126, 88, -0.06, 'The first day', before); photo(222, 124, 160, 111, 0.035, 'Today', after);
  label(c, state.card.title, 160, 24, 23, '#fff', '#c9543f', 7);
  c.lineWidth = 12; c.strokeStyle = '#fffaf0'; rr(c, 0, 0, 320, 224, 12); c.stroke(); c.restore();
}
/** Draws a postcard, 320 x 200 units. Without `got` only an empty place in the album. */
/** `got`: a postcard. `got` = 'place': only the picture, for the first screen. */
export function paintCard(c, state, got) {
  c.save(); rr(c, 0, 0, 320, 200, 12); c.clip();
  if (!got) { c.fillStyle = '#efe0c0'; c.fillRect(0, 0, 320, 200); c.setLineDash([10, 9]); c.lineWidth = 4; c.strokeStyle = '#cdb98e'; rr(c, 12, 12, 296, 176, 8); c.stroke(); c.setLineDash([]); label(c, state.name, 160, 92, 28, '#a08a63'); label(c, state.soon ? 'Coming soon' : 'Empty', 160, 124, 18, '#b39e76'); c.restore(); return; }
  SCENE[state.id](c);
  if (got !== 'place') label(c, state.card.title, 160, 30, 27, '#fff', '#c9543f', 7);
  c.lineWidth = 12; c.strokeStyle = '#fffaf0'; rr(c, 0, 0, 320, 200, 12); c.stroke();
  c.restore();
}
