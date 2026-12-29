// Rose's catalog. Every thing moves, and helps the farm a little: see `charm`. They belong to the journey, like the machines.
// To add one: a line in TOYS (rules.js), a picture in ART or FAIR (fair.js), and, if it walks, a line in Toys.update.

import { TAU, box, clamp, disc, dist, drawPerson, elastic, pick, rand, shadow, sprite } from './entities.js';
import { drawTruck } from './places.js';
import { FAIR, line, tri } from './fair.js';
import { CHARM, TICKETS, TOYS } from './rules.js';

/** Free places that every farm has. */
export const PLACES = {
  a: { x: 975, y: 935, name: 'By the way out', floor: true }, b: { x: 1360, y: 900, name: 'In the middle', floor: true }, c: { x: 1420, y: 640, name: 'Behind the line', floor: true }, d: { x: 1700, y: 610, name: 'At the wall', floor: true },
  e: { x: 105, y: 745, name: 'By the pond' }, f: { x: 1510, y: 195, name: 'Behind the market' }, g: { x: 1690, y: 195, name: 'In the far corner' }, h: { x: 105, y: 450, name: 'On the meadow' },
  till: { x: 1062, y: 712, up: 60, name: 'On the counter' }, truck: { x: 470, y: 993, up: 62, name: 'On the truck' },
  // The meadow across the road.
  ma: { x: 1770, y: 1530, name: 'Meadow, on the right', across: true, big: true }, mb: { x: 1365, y: 1825, name: 'Meadow, in the middle', across: true, big: true }, mc: { x: 880, y: 1825, name: 'Meadow, on the left', across: true, big: true },
  md: { x: 1770, y: 1825, name: 'Meadow, far right', across: true, big: true }, me: { x: 555, y: 1825, name: 'Meadow, near the house', across: true, big: true }, mf: { x: 210, y: 1825, name: 'Meadow, far left', across: true, big: true },
  ...Object.fromEntries([[1040, 1400], [1262, 1400], [1480, 1400], [760, 1400], [1690, 1375], [430, 1400], [90, 1400], [1850, 1375], [1040, 1715], [1262, 1715], [1480, 1715], [720, 1715], [400, 1715], [1700, 1690]].map(([x, y], i) => [`s${i + 1}`, { x, y, name: `Meadow, spot ${i + 1}`, across: true }])),
  shop: { x: 1300, y: 560, name: 'Over the market' }, fields: { x: 660, y: 560, name: 'Over the fields' }, road: { x: 1300, y: 1050, name: 'Along the road' },
};
/** In Florida the rides and all small things stand behind the garden shelves and on the beach to the right, not across the road. */
const BEACH = Object.fromEntries([
  ...[[2060, 262, 'Behind the garden shelves'], [2360, 262, 'Behind the garden shelves, right'], [3510, 725, 'Beach, in the middle'], [3870, 725, 'Beach, on the right'], [3510, 1010, 'Beach, by the road'], [3870, 1010, 'Beach, far corner']].map(([x, y, name], i) => ['m' + 'abcdef'[i], { x, y, name }]),
  ...[[1960, 690], [1960, 860], [2210, 250], [3345, 480], [3345, 640], [3345, 810], [3345, 980], [3690, 600], [3690, 690], [3690, 780], [3690, 860], [3690, 970], [4010, 480], [4010, 810]].map(([x, y], i) => [`s${i + 1}`, { x, y, name: `Beach, spot ${i + 1}` }]),
].map(([k, p]) => [k, { ...p, across: false, beach: true }]));
/** In Florida the sea and the third kitchen need some of these places, so the things stand elsewhere. */
const MOVED = { florida: { ...BEACH, e: { x: 700, y: 1062, name: 'By the ice house' }, h: { x: 400, y: 588, name: 'On the beach' }, g: { x: 1790, y: 720, name: 'By the big wall' }, truck: { x: 455, y: 700, name: 'On the pier' } } };
const HERE = Object.fromEntries(Object.keys(MOVED.florida).map((k) => [k, { ...PLACES[k], beach: false }]));
export function layPlaces(state) { for (const k in HERE) Object.assign(PLACES[k], HERE[k], MOVED[state]?.[k]); }
const FLOOR = ['a', 'b', 'c', 'd'], OUT = ['f', 'e', 'g', 'h'], SMALL = Object.keys(PLACES).filter((k) => /^s\d/.test(k)), BIG = Object.keys(PLACES).filter((k) => PLACES[k].big);
export const PAINTS = { red: ['#c9543f', '#ee7a5f'], blue: ['#2f6fae', '#5aa7e8'], green: ['#3f8a4d', '#7cc77f'], pink: ['#c2447c', '#ff8fb5'], purple: ['#6a4bb0', '#9d7be0'], yellow: ['#cf8f0d', '#ffc93d'] };
export const HATS = { cowboy: 'Cowboy hats', chef: 'Chef hats', flower: 'Flower crowns', party: 'Party hats', crown: 'Golden crowns' };
export const OUTFITS = { denim: ['Denim', '#4f7fb8', '#2f4f7a'], sunny: ['Sunny', '#ffc93d', '#e8503f'], berry: ['Berry', '#e86f9a', '#8f3a6a'], mint: ['Mint', '#7fd0b0', '#2f8f6d'], sailor: ['Sailor', '#fffaf0', '#2f6fae'] };
export const HORNS = { toot: 'Toot toot', polka: 'Polka', cow: 'Moo', bells: 'Bells', march: 'March' };
export const ROOFS = { blue: ['#2f6fae', '#8fc7f5'], green: ['#2f8f6d', '#8fdcb8'], purple: ['#6a4bb0', '#c3a8f0'], pink: ['#c2447c', '#ffb7d0'], gold: ['#c98a12', '#ffe08a'] };
export const SIGNS = { blue: '#2f6fae', green: '#2f8f4f', purple: '#7a4fc0', pink: '#d8488a', night: '#33415e' };
export const FENCES = { white: ['#e9e4d8', '#c9c2b0', '#fffdf6'], blue: ['#7db4dc', '#3f7eb0', '#a9d3f0'], green: ['#6fb878', '#3f8a4d', '#9ad8a0'], pink: ['#f0a0c0', '#c2648c', '#ffc9dd'], stone: ['#a9a39a', '#7d776c', '#cfc9bd'] };
export const PATHS = { brick: ['#c9785a', '#dd9476', '#b56548'], stone: ['#a89f8d', '#e9e3d4', '#cfc6b3'], sand: ['#e2c98a', '#f3e2b0', '#d6ba78'], slate: ['#66728a', '#8d9ab3', '#77849c'], garden: ['#8cc46a', '#efe6cf', '#ddd2b4'] };
const STYLES = { paint: PAINTS, hats: HATS, outfits: OUTFITS, horn: HORNS, roofs: ROOFS, signs: SIGNS, fences: FENCES, paths: PATHS };
export const isStyle = (id) => TOYS[id].where in STYLES;
export const styleName = (id, at) => { const v = STYLES[TOYS[id].where][at]; return id === 'outfits' ? v[0] : typeof v === 'string' && v[0] !== '#' ? v : at[0].toUpperCase() + at.slice(1); };
/** Where a thing can go, the best place first. */
export function placesFor(id) {
  const w = TOYS[id].where;
  return STYLES[w] ? Object.keys(STYLES[w]) : { floor: [...FLOOR, ...OUT, ...SMALL], sky: [...OUT, ...FLOOR, ...SMALL], any: [...OUT, ...SMALL, ...FLOOR], small: [...SMALL, ...OUT], big: BIG, cat: ['till', 'truck', ...FLOOR, 'e', ...SMALL], lights: ['shop', 'fields', 'road'] }[w];
}
/** Places that no other thing has taken. */
export const freePlaces = (toys, id) => placesFor(id).filter((p) => !PLACES[p] || p === toys[id] || !Object.keys(toys).some((o) => o !== id && toys[o] === p));
/** A place for everything that is owned; an unknown one from a save gets a free one. '' means it is put away. */
export function tidyToys(toys) { for (const id in toys) { if (!TOYS[id]) delete toys[id]; else if (toys[id] && !placesFor(id).includes(toys[id])) toys[id] = freePlaces(toys, id)[0] || ''; } return toys; }
/** What all placed things together add to 'crowd', 'patience', 'tip' or 'grow'. */
export function charmSum(toys, kind) { let n = 0; for (const id in toys) if (toys[id]) n += TOYS[id][kind] || 0; return Math.min(CHARM[kind], n); }
export const truckTint = (at) => PAINTS[at.toys.paint] || PAINTS.red;
/** The hat that the whole team wears. */
export function teamHat(at, look) {
  const { hats, outfits } = at.toys, o = OUTFITS[outfits];
  return hats || o ? { ...look, ...(o ? { shirt: o[1], apron: o[2] } : {}), ...(hats ? { hat: hats, band: '#d8503f' } : {}) } : look;
}

/* ----------------------------------------------------------------- pictures */

/** Everything stands with its feet at (0, 0). `t` is the time, `o` tells what it is doing. */
export const ART = {
  dog(c, t, o = {}) {
    const run = o.run ? Math.sin(t * 20) : 0, wag = Math.sin(t * (o.happy ? 26 : 9)) * 0.5, hop = o.run ? Math.abs(run) * 4 : 0;
    shadow(c, 0, 0, 24, 6); c.save(); c.scale(o.dir || 1, 1); c.translate(0, -hop);
    c.save(); c.translate(-19, -22); c.rotate(-0.9 + wag); box(c, '#c98a4c', -14, -4, 17, 7, 3.5); c.restore();
    for (const [x, k] of [[-14, 1], [-7, -1], [8, -1], [14, 1]]) box(c, k > 0 ? '#e0a45f' : '#c98a4c', x - 3 + run * k * 4, -12, 7, 13, 3);
    box(c, '#e0a45f', -21, -29, 40, 19, 9); box(c, '#fff3df', -8, -16, 22, 7, 3); box(c, '#e8503f', 9, -34, 9, 12, 4); disc(c, '#ffc93d', 14, -22, 3);
    disc(c, '#e0a45f', 19, -38, 13, 12); disc(c, '#fff3df', 26, -34, 8, 6.5); disc(c, '#3d2b20', 31, -37, 3.4, 2.8); disc(c, '#3d2b20', 20, -41, 2, 2.6); box(c, '#a5673a', 7, -48, 9, 19, 4.5);
    if (o.happy) disc(c, '#f0707f', 27, -28, 3, 4.5); c.restore();
  },
  cat(c, t) {
    const b = 1 + Math.sin(t * 1.7) * 0.035; shadow(c, 0, 0, 24, 5); c.save(); c.scale(1, b);
    disc(c, '#e39a4e', 0, -10, 23, 11); line(c, '#c97f37', 7, [19, -6], [10, -1], [-6, -2 + Math.sin(t) * 0.8]); for (const x of [-2, 6, 13]) line(c, '#c4752c', 3, [x, -20], [x + 2, -13]);
    disc(c, '#e39a4e', -16, -13, 11, 9.5); tri(c, '#e39a4e', [-26, -17], [-24, -28], [-17, -21]); tri(c, '#e39a4e', [-15, -21], [-9, -28], [-6, -16]); tri(c, '#f3b0b8', [-23.5, -19], [-22.6, -24], [-19, -20.5]);
    line(c, '#3d2b20', 1.6, [-22, -13], [-20, -11.6], [-18, -13]); line(c, '#3d2b20', 1.6, [-13, -13], [-11, -11.6], [-9, -13]); disc(c, '#f3a3ad', -15.5, -9.5, 1.8, 1.3); c.restore();
    if (t > 0) { c.fillStyle = '#5b6b8c'; c.font = '800 13px sans-serif'; const k = t * 0.5 % 1; c.globalAlpha = 1 - k; c.fillText('z', -14 + k * 9, -28 - k * 18); c.globalAlpha = 1; }
  },
  /** The cat, awake: it sits and looks around, or walks. */
  catUp(c, t, o = {}) {
    const go = o.run ? Math.sin(t * 11) * 4 : 0; shadow(c, 0, 0, 20, 5); c.save(); c.scale(o.dir || 1, 1); line(c, '#c97f37', 6, [-15, -14], [-26, -24], [-24 + Math.sin(t * 4) * 5, -40]);
    if (o.run) { for (const [x, k] of [[-12, 1], [-6, -1], [8, -1], [13, 1]]) box(c, '#c97f37', x - 2.5 + go * k, -11, 5, 12, 2); disc(c, '#e39a4e', 0, -16, 18, 9); } else { disc(c, '#e39a4e', -3, -12, 14, 13); box(c, '#fff3df', 5, -12, 5, 13, 2); disc(c, '#e39a4e', 3, -20, 9, 12); }
    for (const x of [-7, 1]) line(c, '#c4752c', 2.6, [x, -24], [x + 1, -17]); const hx = o.run ? 17 : 6, hy = o.run ? -25 : -34; tri(c, '#e39a4e', [hx - 10, hy - 4], [hx - 8, hy - 17], [hx, hy - 8]); tri(c, '#e39a4e', [hx + 10, hy - 4], [hx + 8, hy - 17], [hx, hy - 8]); disc(c, '#e39a4e', hx, hy, 11, 9.5);
    const wink = t % 3 < 0.15; for (const e of [-3.5, 5]) wink ? line(c, '#3d2b20', 1.5, [hx + e - 2, hy - 1], [hx + e + 2, hy - 1]) : disc(c, '#3d2b20', hx + e, hy - 1, 1.7, 2.4); disc(c, '#f3a3ad', hx + 1, hy + 3, 1.7, 1.2); c.restore();
  },
  fountain(c, t, o = {}) {
    shadow(c, 0, 2, 60, 15); disc(c, '#a9a39a', 0, -8, 56, 19); disc(c, '#d9d2c6', 0, -14, 56, 18); disc(c, '#4fb3dc', 0, -14, 47, 13.5); disc(c, '#8fd6ef', 0, -16, 34, 8);
    box(c, '#bcb5a8', -6, -52, 12, 40, 5); disc(c, '#a9a39a', 0, -50, 25, 8); disc(c, '#d9d2c6', 0, -53, 25, 7.5); disc(c, '#8fd6ef', 0, -54, 19, 5);
    for (let i = 0; i < 14; i++) { const k = (t * 0.9 + i / 14) % 1, s = i % 2 ? 1 : -1, r = 9 + (i % 7) * 4.6; disc(c, 'rgba(225,246,255,.95)', s * r * k * 1.5, -56 - Math.sin(k * Math.PI) * (34 + (o.splash || 0) * 46) + k * k * 40, 3.4 - k + (o.splash || 0) * 1.4); }
    line(c, 'rgba(255,255,255,.7)', 2, [-28 + Math.sin(t * 2) * 4, -13], [-14 + Math.sin(t * 2) * 4, -13]); line(c, 'rgba(255,255,255,.7)', 2, [12 - Math.sin(t * 2) * 4, -9], [26 - Math.sin(t * 2) * 4, -9]);
  },
  balloon(c, t, o = {}) {
    const y = -46 + Math.sin(t * 0.9) * 9, x = Math.sin(t * 0.6) * 7;
    if (!o.fly) shadow(c, 0, 0, 26, 7, 0.18); if (!o.fly) for (const k of [0]) { line(c, '#8c5a2d', 2.5, [-20, 0], [x - 11, y - 6]); line(c, '#8c5a2d', 2.5, [20, 0], [x + 11, y - 6]); box(c, '#8c5a2d', -23, -5, 7, 7, 2); box(c, '#8c5a2d', 16, -5, 7, 7, 2); }
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.6) * 0.04);
    for (const s of [-1, 1]) line(c, '#b0763f', 2, [s * 12, -22], [s * 23, -48]);
    c.fillStyle = '#e8503f'; c.beginPath(); c.arc(0, -86, 45, Math.PI * 0.86, Math.PI * 0.14); c.quadraticCurveTo(24, -50, 14, -42); c.lineTo(-14, -42); c.quadraticCurveTo(-24, -50, -42, -67); c.fill();
    c.save(); c.clip(); disc(c, '#ffc93d', 0, -84, 28, 60); disc(c, '#e8503f', 0, -84, 15, 60); disc(c, '#fff6e6', 0, -84, 7, 60); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(-22, -106, 9, 15, 0.5, 0, TAU); c.fill(); c.restore();
    box(c, '#4fa3a8', -15, -46, 30, 7, 3); box(c, '#a5713e', -14, -22, 28, 21, 5); box(c, '#c99a63', -14, -22, 28, 7, 3); disc(c, `rgba(255,170,50,${0.6 + Math.sin(t * 9) * 0.3})`, 0, -34, 5, 7); c.restore();
  },
  fireworks(c) {
    shadow(c, 0, 0, 30, 7); box(c, '#8c5a2d', -28, -24, 56, 25, 5); box(c, '#a86f3b', -28, -24, 56, 9, 4);
    [['#e8503f', -17], ['#4fa3e0', 0], ['#ffc93d', 17]].forEach(([k, x], i) => { box(c, k, x - 6, -49 - (i % 2) * 6, 12, 28 + (i % 2) * 6, 3); box(c, '#fff6e6', x - 6, -40, 12, 5, 0); tri(c, '#3d2b20', [x - 9, -48 - (i % 2) * 6], [x + 9, -48 - (i % 2) * 6], [x, -62 - (i % 2) * 6]); });
    box(c, '#fff6e6', -17, -15, 34, 11, 3); disc(c, '#e8503f', 0, -9.5, 3.5);
  },
  goose(c, t, o = {}) {
    if (o.stand !== false) { shadow(c, 0, 0, 30, 8); box(c, '#a9a39a', -27, -17, 54, 18, 5); box(c, '#d9d2c6', -23, -23, 46, 10, 4); if (o.stand) return; }
    c.save(); if (o.stand === false) { shadow(c, 0, 0, 22, 6); c.scale(o.dir || 1, 1); for (const k of [-5, 6]) line(c, '#f08a3d', 4, [k, -10], [k + (o.run ? Math.sin(t * 9 + k) * 5 : 0), 0], [k + 5 + (o.run ? Math.sin(t * 9 + k) * 5 : 0), 0]); c.translate(0, 19); c.rotate(o.run ? Math.sin(t * 9) * 0.07 : 0); }
    disc(c, '#e0a020', 0, -38, 25, 16); disc(c, '#ffd75a', -2, -41, 23, 13); tri(c, '#e0a020', [-20, -44], [-36, -54], [-22, -33]); line(c, '#ffcf45', 11, [14, -45], [19, -60], [16, -72]); disc(c, '#ffd75a', 17, -75, 9); tri(c, '#f08a3d', [24, -78], [37, -73], [24, -70]); disc(c, '#3d2b20', 19, -77, 2);
    const k = t * 0.7 % 1; if (k < 0.3) { c.globalAlpha = Math.sin(k / 0.3 * Math.PI); line(c, '#fff', 2.5, [-12, -58], [-12, -44]); line(c, '#fff', 2.5, [-19, -51], [-5, -51]); c.globalAlpha = 1; } c.restore();
  },
  pinwheels(c, t) {
    shadow(c, 0, 0, 38, 7);
    [[-26, -52, '#e86f9a', 1], [0, -74, '#4fa3e0', -1.3], [26, -56, '#ffc93d', 1.6]].forEach(([x, y, col, v]) => { box(c, '#fff6e6', x - 2, y, 4, -y, 2); c.save(); c.translate(x, y); c.rotate(t * 2.4 * v); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); tri(c, i % 2 ? col : '#fff', [0, 0], [19, -11], [17, 6]); } disc(c, '#e8503f', 0, 0, 3.5); c.restore(); });
  },
  lights(c, t) { bulbs(c, -52, -66, 0, -58, t, 1); bulbs(c, 0, -58, 52, -66, t + 1, 1); for (const s of [-52, 52]) box(c, '#8c5a2d', s - 3, -72, 6, 72, 3); },
  ...FAIR,
  outfits(c, t, o = {}) { const [, shirt, apron] = OUTFITS[o.at] || OUTFITS.denim; drawPerson(c, { x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0.4, walk: 0, moveAmt: 0, squash: 0, age: 9, phase: 1 }, { skin: '#a86f48', hair: '#3a2a20', shirt, apron, shoes: '#4e3527', hat: 'straw', band: shirt }, false); },
  horn(c, t, o = {}) { shadow(c, 0, 0, 26, 6); c.save(); c.translate(-8, -26); c.rotate(-0.25); box(c, '#3d2b20', -20, -8, 16, 17, 7); box(c, '#ffc93d', -6, -4, 22, 9, 3); tri(c, '#ffc93d', [10, 0], [34, -17], [34, 18]); disc(c, '#e0a020', 34, 0, 5, 18); c.restore(); c.fillStyle = COLORS[Math.max(0, Object.keys(HORNS).indexOf(o.at))]; c.font = '800 20px sans-serif'; c.fillText('♪', 25, -48); },
  roofs(c, t, o = {}) { const [a, b] = ROOFS[o.at] || ROOFS.blue; shadow(c, 0, 0, 40, 7); box(c, '#fdf3dc', -34, -36, 68, 37, 5); box(c, '#5b3a2a', -9, -24, 18, 25, 5); tri(c, a, [-48, -34], [0, -74], [48, -34]); for (let i = 0; i < 6; i++) disc(c, i % 2 ? '#fff6e6' : b, -40 + i * 16, -33, 8, 7); },
  signs(c, t, o = {}) { for (const x of [-26, 20]) box(c, '#a86f3b', x, -34, 6, 35, 2); box(c, '#8c5a2d', -46, -62, 92, 34, 9); box(c, SIGNS[o.at] || SIGNS.blue, -42, -62, 84, 29, 8); for (let i = 0; i < 7; i++) disc(c, i % 2 ? '#fff3b0' : '#ffb01f', -36 + i * 12, -60, 2.6); c.fillStyle = '#fff'; c.font = '800 15px sans-serif'; c.textAlign = 'center'; c.fillText('FARM', 0, -41); c.textAlign = 'start'; },
  fences(c, t, o = {}) { const [r, d, l] = FENCES[o.at] || FENCES.white; shadow(c, 0, 0, 44, 5); box(c, r, -44, -26, 88, 7, 3); box(c, r, -44, -12, 88, 7, 3); for (let i = 0; i < 4; i++) { box(c, d, -40 + i * 24, -40, 12, 41, 5); box(c, l, -40 + i * 24, -40, 12, 36, 5); } },
  paths(c, t, o = {}) { c.save(); c.beginPath(); c.rect(-40, -58, 80, 58); c.clip(); paintWay(c, -40, -58, 80, 58, o.at || 'brick'); c.restore(); },
  paint(c, t, o = {}) { drawTruck(c, -2, 0, 0.88, 0, 1, PAINTS[o.at] || PAINTS.blue); },
  hats(c, t, o = {}) { drawPerson(c, { x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0.4, walk: 0, moveAmt: 0, squash: 0, age: 9, phase: 1 }, { skin: '#f3c398', hair: '#6b4226', shirt: '#5aa7e8', apron: '#fff', shoes: '#4e3527', hat: o.at || 'cowboy', band: '#d8503f' }, false); },
};
/** A paved way. */
export function paintWay(c, x, y, w, h, at) {
  const [base, a, b] = PATHS[at]; c.fillStyle = base; c.fillRect(x, y, w, h);
  const round = at === 'stone' || at === 'garden', H = round ? 22 : 13, W = round ? 27 : 28;
  for (let j = 0; j * H < h; j++) for (let i = 0; i * W < w + W; i++) { const q = x + i * W - (j % 2) * W / 2, l = Math.max(x, q) + 1.5, r = Math.min(x + w, q + W) - 1.5; if (r - l > 4) box(c, (i * 7 + j * 5) % 3 ? a : b, l, y + j * H + 1.5, r - l, Math.min(H - 3, h - j * H - 2), round ? 9 : 2); }
}
const COLORS = ['#ffd75a', '#ff8f6b', '#8fd6ef', '#a5e07f', '#ff9fc4'];
/** Colored bulbs on a string. `glow` goes from 0 by day to 1 in the evening. */
function bulbs(c, x0, y0, x1, y1, t, glow) {
  const n = Math.max(3, Math.round(Math.abs(x1 - x0) / 34)), at = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * Math.min(26, n * 3)];
  c.strokeStyle = '#4e5a4a'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
  for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n), k = 0.75 + 0.25 * Math.sin(t * 2.5 + i * 1.9), col = COLORS[i % 5]; c.globalAlpha = (0.16 + glow * 0.3) * k; disc(c, col, x, y + 6, 15); c.globalAlpha = 1; disc(c, col, x, y + 6, 5, 6.5); disc(c, 'rgba(255,255,255,.75)', x - 1.4, y + 4, 1.6, 2); }
}
const STRINGS = { shop: [[880, 520, 1310, 500], [1310, 500, 1745, 520], [880, 985, 1085, 975], [1215, 975, 1515, 975], [1645, 975, 1745, 985]], fields: [[505, 290, 850, 290], [505, 552, 850, 552], [505, 838, 850, 838]], road: [[430, 1052, 760, 1052], [760, 1052, 1085, 1052], [1215, 1052, 1515, 1052], [1645, 1052, 1850, 1052]] };
/** A picture for the catalog. */
export function paintToy(c, id, at, w, h, t) {
  const s = ({ fountain: 0.62, balloon: 0.56, goose: 0.86, pinwheels: 0.82, fireworks: 0.96, dog: 1.25, cat: 1.4, hats: 1.05, paint: 0.62, lights: 0.72, ferris: 0.29, carousel: 0.34, train: 0.38, stage: 0.36, pond: 0.38, bench: 0.95, picnic: 0.82, tree: 0.6, sunflower: 0.78, beehive: 0.9, butterfly: 0.72, bubbles: 0.5, popcorn: 0.74, kite: 0.42, trampoline: 0.62, scarecrow: 0.82, parrot: 0.8, pony: 0.82, outfits: 1.05, horn: 1.05, roofs: 0.86, signs: 0.86, fences: 0.9, paths: 0.95 }[id] || 0.6) * Math.min(w, h) / 74;
  c.save(); c.translate(w / 2, h - 7); c.scale(s, s); ART[id](c, t ?? (id === 'cat' ? 0 : 0.4), { at: PLACES[at] ? undefined : at }); c.restore();
}

/* ------------------------------------------------------------- on the farm */

export class Toys {
  constructor(w) { Object.assign(this, { w, move: {}, bursts: [], burstT: 0, pops: {}, till: {}, splash: 0, flight: 8 }); tidyToys(w.world.toys); }
  get own() { return this.w.world.toys; }
  /** Where everything stands that has a place. */
  get places() { return Object.values(this.own).map((at) => PLACES[at]).filter(Boolean); }
  spot(id) { return PLACES[this.own[id]]; }
  pop(id) { this.pops[id] = 0; }
  /** Whether something from the catalog stands across the road. */
  get across() { for (const id in this.own) if (PLACES[this.own[id]]?.across) return true; return false; }
  /** Whether something stands on the beach behind the garden. */
  get beach() { for (const id in this.own) if (PLACES[this.own[id]]?.beach) return true; return false; }
  charm(kind) { return charmSum(this.own, kind); }
  /** Big rides sell tickets while the market is open. */
  sellTickets(dt) {
    const W = this.w.world;
    for (const id in this.own) {
      const n = TOYS[id].ticket, p = n && this.spot(id);
      if (!p || (this.till[id] = (this.till[id] ?? rand(1, TICKETS[1])) - dt) > 0) continue;
      this.till[id] = rand(...TICKETS);
      this.w.ticket(n, p.x, p.y - 30); W.float(`Ticket $${n}`, p.x, p.y - 100, '#23854a', 20);
    }
  }
  sold() { this.splash = 1; }
  update(dt) {
    const w = this.w, W = w.world, own = this.own;
    for (const id in this.pops) if ((this.pops[id] += dt) > 1) delete this.pops[id];
    this.splash = Math.max(0, this.splash - dt * 0.8);
    if (own.dog) this.playDog(dt);
    if (W.trading && !W.guided) this.sellTickets(dt);
    if (!W.calm) {
      if (own.cat) this.wander('cat', dt, 38, this.spot('cat').up ? 0 : 120, 9, 14);
      if (own.pony) this.wander('pony', dt, 74, 260, 2, 5);
      if (own.goose) this.wander('goose', dt, 46, 150, 2, 6);
      if (own.parrot) this.flyParrot(dt);
      if (own.balloon) { this.flight += dt; if (this.flight > 58) this.flight = 0; if (this.flight > 16 && Math.random() < dt * 0.35) { const p = this.air(); W.confetti(p.x, p.y - 50, 9); } }
    }
    // At closing time the rockets go up.
    if (own.fireworks && (W.phase !== 'day' || W.t > W.dayLen - 8) && !W.calm && (this.burstT -= dt) <= 0 && this.bursts.length < 5) {
      const p = this.spot('fireworks');
      this.burstT = rand(0.45, 0.9);
      this.bursts.push({ x0: p.x, y0: p.y - 50, x: p.x + rand(-190, 190), y: Math.max(60, p.y - rand(230, 380)), t: 0, c: COLORS[Math.floor(rand(0, 5))] });
      if (this.w.time % 2 < 1) w.sfx('pop', Math.floor(rand(0, 12)), 0.4);
    }
    let n = 0; for (const b of this.bursts) if ((b.t += dt) < 1.9) this.bursts[n++] = b; this.bursts.length = n;
    // On the way home, shoppers stop for a moment and cheer.
    const kids = W.surprise?.kids;
    for (const c of w.customers) {
      if (c.state !== 'leave' || c.saw || kids?.includes(c)) continue;
      for (const id in own) {
        const p = PLACES[own[id]], far = id === 'balloon' || id === 'fireworks' ? 620 : 270;
        if (!p || p === PLACES.fields || dist(c.x, c.y, p.x, p.y) > far) continue;
        c.saw = true;
        if (Math.random() < 0.45) { c.stopT = 1.1; c.clap(p, 1); W.float('♥', c.x, c.y - 74, '#f0607f', 24); }
        break;
      }
    }
  }
  /** Where an animal is, starting at its home. */
  at(id) { const p = this.spot(id), m = (this.move[id] ||= { x: p.x, y: p.y, dir: 1, rest: rand(1, 3), trips: 0 }); if (m.home !== p) Object.assign(m, { home: p, x: p.x, y: p.y, who: null, to: null, run: false }); return m; }
  /** A free point near home where nobody works. */
  near(p, r) {
    if (p.floor) return { x: clamp(p.x + rand(-r, r), 915, 1720), y: clamp(p.y + rand(-r, r) * 0.7, 500, 968) };
    if (p.beach) return { x: clamp(p.x + rand(-r, r) * 0.5, 1930, 4260), y: clamp(p.y + rand(-r, r) * 0.15, p.x > 2560 ? 280 : 120, 1060) };
    if (p.across) return { x: clamp(p.x + rand(-r, r), 50, 1850), y: clamp(p.y + rand(-r, r) * 0.4, 1375, 1850) };
    return { x: clamp(p.x + rand(-r, r) * 0.45, 70, 1830), y: clamp(p.y + rand(-r, r) * 0.18, 120, 1040) };
  }
  step(m, to, dt, v) { const k = dist(m.x, m.y, to.x, to.y), s = Math.min(k, v * dt); if (k > 0.01) { m.x += (to.x - m.x) / k * s; m.y += (to.y - m.y) / k * s; if (Math.abs(to.x - m.x) > 3) m.dir = to.x > m.x ? 1 : -1; } return k <= s + 0.5; }
  /** Rests for a while, walks to a new place, and goes home now and then. */
  wander(id, dt, speed, range, a, b) {
    const m = this.at(id);
    if (m.to) { m.run = true; if (this.step(m, m.to, dt, speed)) { m.to = null; m.run = false; m.rest = rand(a, b); if (id === 'goose' && Math.random() < 0.5) this.w.world.float('Honk!', m.x, m.y - 84, '#c98a12', 19); } return; }
    if ((m.rest -= dt) > 0) return;
    m.trips++;
    if (!range) { m.up = !m.up; m.rest = m.up ? rand(4, 7) : rand(a, b); return; }
    m.to = m.trips % 3 ? this.near(m.home, range) : m.home;
  }
  /** The dog greets people who come in, runs after butterflies and follows the player. */
  playDog(dt) {
    const w = this.w, d = this.at('dog'), p = d.home;
    if (d.happy > 0) { d.happy -= dt; d.run = false; return; }
    d.t = (d.t || 0) - dt;
    if (!d.who && p.floor && d.t <= 0) { d.who = w.customers.find((c) => c.state === 'enter' && !c.dog && c.y < 1010 && c.y > 700) || null; d.t = 0.3; if (d.who) d.fly = d.to = null; }
    if (d.who && (d.who.gone || d.who.state === 'leave')) d.who = null;
    if (d.who) {
      d.run = dist(d.x, d.y, d.who.x, d.who.y) > 44;
      if (d.run) { this.step(d, d.who, dt, 285); return; }
      d.who.dog = true; d.who.happyT = 1; d.happy = 0.9; d.t = 1.5; w.world.float('♥', d.x, d.y - 56, '#f0607f', 22); d.who = null; return;
    }
    if (w.world.calm) return;
    if (!d.to && !d.fly) {
      d.run = false;
      if ((d.rest -= dt) > 0) return;
      d.trips++;
      const f = Math.random() < 0.4 && w.world.life?.butterflies.find((b) => dist(b.x, b.y, d.x, d.y) < 420 && (!p.floor || (b.x > 910 && b.x < 1720 && b.y > 500 && b.y < 960)) && (p.floor || dist(b.x, b.y, p.x, p.y) < 130));
      if (f) { d.fly = f; d.chase = 4; } else if (p.floor && Math.random() < 0.3 && w.player.x > 910 && w.player.y > 480 && w.player.y < 980) d.to = { x: w.player.x + rand(-50, 50), y: w.player.y + 30 }; else d.to = d.trips % 4 ? this.near(p, 380) : p;
    }
    d.run = true;
    if (d.fly) { d.chase -= dt; const goal = p.floor ? { x: clamp(d.fly.x, 910, 1725), y: clamp(d.fly.y + 26, 490, 970) } : { x: d.fly.x, y: d.fly.y + 26 }; if (this.step(d, goal, dt, 190) || d.chase < 0) { d.fly = null; d.happy = 0.8; d.rest = rand(0.4, 1.6); } }
    else if (this.step(d, d.to, dt, 215)) { d.to = null; d.rest = rand(0.5, 2.4); if (Math.random() < 0.4) d.happy = 0.8; }
  }
  flyParrot(dt) {
    const p = this.spot('parrot'), m = this.at('parrot'), W = this.w.world;
    m.talk = Math.max(0, (m.talk || 0) - dt); m.hush = (m.hush || 3) - dt;
    if (m.fly > 0) { m.fly -= dt; const k = 1 - Math.max(0, m.fly) / 5, a = k * TAU, e = Math.sin(k * Math.PI), x = m.x; m.x = p.x + Math.sin(a) * 230 * e; m.y = p.y + (1 - Math.cos(a)) * -36 - e * 90; if (Math.abs(m.x - x) > 0.2) m.dir = m.x > x ? 1 : -1; if (m.fly <= 0) { m.x = p.x; m.y = p.y; m.rest = rand(9, 16); } return; }
    if ((m.rest -= dt) <= 0) { m.fly = 5; return; }
    if (m.hush < 0 && [...this.w.customers, this.w.player].some((c) => dist(c.x, c.y, p.x, p.y + (p.up || 0)) < 170)) { m.hush = rand(7, 12); m.talk = 1; W.float(pick(['Hello!', 'Hello!', 'Yum!', 'Bye bye!']), p.x, p.y - 74, '#d8503f', 19); }
  }
  /** Where the balloon is: on its ropes for a while, then once around the farm. */
  air() {
    const p = this.spot('balloon'), q = (this.flight - 16) / 42;
    if (q <= 0) return { x: p.x, y: p.y, up: 0 };
    const ease = clamp(Math.min(q, 1 - q) * 5, 0, 1), e = ease * ease * (3 - 2 * ease), a = Math.atan2(p.y - 600, p.x - 950) + q * TAU;
    return { x: p.x + (950 + Math.cos(a) * 720 - p.x) * e, y: p.y + (640 + Math.sin(a) * 360 - p.y) * e, up: e };
  }
  collect(add, ctx, vis) {
    const w = this.w, t = w.world.calm ? 0.4 : w.time;
    for (const id in this.own) {
      const p = this.spot(id);
      if (!p || id === 'lights') continue;
      const m = this.move[id]?.home === p ? this.move[id] : null, q = m || p, o = {};
      if (id === 'balloon' && this.air().up) continue;
      if (id === 'parrot' && m?.fly > 0) continue;
      if (vis && !vis(q.x, q.y - (p.big ? 80 : 20), p.big ? 230 : 150)) continue;
      if (m) Object.assign(o, { run: m.run, happy: m.happy > 0, dir: m.dir, talk: m.talk > 0 });
      let art = id;
      if (id === 'cat' && m && (m.run || m.up || (!p.up && m.rest < 3))) art = 'catUp';
      if (id === 'pony' && m && m.trips % 2) o.rider = m.trips % 5;
      if (id === 'parrot') o.high = !!p.up;
      if (id === 'fountain') o.splash = this.splash;
      if (id === 'sunflower') o.look = clamp((w.player.x - p.x) / 60, -5, 5);
      const show = (x, y, up, fn) => add(y + up + 0.5, () => { const s = this.pops[id] === undefined ? 1 : elastic(this.pops[id]); ctx.save(); ctx.translate(x, y); ctx.scale(s, s); fn(); ctx.restore(); });
      if (id === 'goose' && m && (m.run || dist(m.x, m.y, p.x, p.y) > 4)) { show(p.x, p.y, 0, () => ART.goose(ctx, t, { stand: true })); show(m.x, m.y, 0, () => ART.goose(ctx, t, { ...o, stand: false })); continue; }
      show(q.x, q.y, p.up || 0, () => { if (id === 'fireworks') sprite(ctx, 'toy|fireworks', 0, 0, -34, -72, 68, 82, (c) => ART.fireworks(c)); else ART[art](ctx, t + (id === 'cat' ? 0.01 : 0), o); });
    }
  }
  lamps() { const out = []; for (const id of ['ferris', 'carousel', 'stage', 'train']) { const p = this.spot(id); if (p) out.push([p.x, p.y - (id === 'ferris' ? 128 : 80), id === 'ferris' ? 150 : 110]); } return out; }
  drawOver(ctx) {
    const w = this.w, W = w.world, t = W.calm ? 0.4 : w.time;
    if (this.own.lights) { const g = clamp((W.t / W.dayLen - 0.5) * 2, 0, 1); for (const s of STRINGS[this.own.lights]) bulbs(ctx, ...s, t, W.phase === 'day' ? g : 1); }
    const p = this.own.parrot && this.move.parrot;
    if (p?.fly > 0) { ctx.save(); ctx.translate(p.x, p.y); ART.parrot(ctx, t, { fly: true, dir: p.dir }); ctx.restore(); }
    if (this.own.balloon) { const a = this.air(); if (a.up) { ctx.fillStyle = `rgba(58,48,16,${0.16 * a.up})`; ctx.beginPath(); ctx.ellipse(a.x, a.y, 34, 11, 0, 0, TAU); ctx.fill(); ctx.save(); ctx.translate(a.x, a.y - a.up * 70); ART.balloon(ctx, t, { fly: true }); ctx.restore(); } }
    if (!w.rest?.party) this.drawBursts(ctx);
  }
  /** Rockets. Over a festival in the evening they are painted last, on top of the dark. */
  drawBursts(ctx) {
    for (const b of this.bursts) {
      if (b.t < 0.6) { const k = b.t / 0.6; disc(ctx, '#fff1b8', b.x0 + (b.x - b.x0) * k, b.y0 + (b.y - b.y0) * k * (2 - k), 4); continue; }
      const k = (b.t - 0.6) / 1.3, r = 84 * (1 - (1 - k) ** 3);
      ctx.globalAlpha = 1 - k * k;
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2 ? 1 : 0.6; disc(ctx, i % 2 ? b.c : '#fff', b.x + Math.cos(a) * r * q, b.y + Math.sin(a) * r * q + k * k * 34, 5 - k * 3); }
      ctx.globalAlpha = 1;
    }
  }
}
