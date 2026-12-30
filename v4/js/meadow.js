// The meadow across the road: Rose's farmhouse, the gifts to the town, and room for the big things from the catalog.
// It opens as soon as something stands there.

import { TAU, box, disc, drawIcon, elastic, label, shadow, sprite } from './entities.js';
import { line, person, tri } from './fair.js';
import { TOWN } from './rules.js';

export const MEADOW = { y: 1300, bottom: 1880 };
export const HOUSE_AT = { x: 240, y: 1560 };
/** Where the three gifts of a state stand, in the order of TOWN. */
export const TOWN_AT = [{ x: 620, y: 1530 }, { x: 905, y: 1530 }, { x: 1365, y: 1530 }];
/** Some states keep everything on this side of the road: see `beach` in levels.js. */
const giftAt = (def, i) => (def.beach ? { x: def.beach.gifts[i][0], y: def.beach.gifts[i][1] } : TOWN_AT[i]);
export const townOf = (state) => Object.keys(TOWN[state]);

const win = (c, x, y, w = 22, h = 24) => { box(c, '#fff6e6', x - 3, y - 3, w + 6, h + 6, 4); box(c, '#9fd8ee', x, y, w, h, 3); box(c, 'rgba(255,255,255,.6)', x + 3, y + 3, 5, h - 6, 2); box(c, '#fff6e6', x + w / 2 - 1.5, y, 3, h, 0); };
const wall = (c, x, y, w, h, col = '#fdf3dc', dark = '#ecdcb8') => { box(c, dark, x, y, w, h, 5); box(c, col, x, y, w, h - 5, 5); c.fillStyle = 'rgba(120,90,40,.1)'; for (let i = y + 12; i < y + h - 6; i += 11) c.fillRect(x, i, w, 2); };
const roof = (c, x, y, w, h, col = '#c9543f', lite = '#e8705a') => { tri(c, col, [x - 12, y], [x + w / 2, y - h], [x + w + 12, y]); tri(c, lite, [x - 2, y - 4], [x + w / 2, y - h + 5], [x + w + 2, y - 4]); c.strokeStyle = 'rgba(120,40,30,.18)'; c.lineWidth = 2; c.beginPath(); for (let i = 1; i < 4; i++) { const k = i / 4; c.moveTo(x - 12 + (w / 2 + 12) * k, y - h * k); c.lineTo(x + w + 12 - (w / 2 + 12) * k, y - h * k); } c.stroke(); };
const door = (c, x, y) => { box(c, '#fff6e6', x - 15, y - 45, 30, 46, 6); box(c, '#3f8a6d', x - 12, y - 42, 24, 43, 5); disc(c, '#ffd34d', x + 6, y - 20, 2.2); disc(c, '#8fd4b8', x, y - 32, 5); };
const frames = (c, x, y, n) => { for (let i = 0; i < n; i++) { box(c, '#8c5a2d', x + i * 17, y, 14, 12, 2); box(c, ['#8fd0ea', '#ffd9a0', '#c9e8a8', '#ffc4d6'][i % 4], x + 2 + i * 17, y + 2, 10, 8, 1); disc(c, '#fff', x + 7 + i * 17, y + 6, 2); } };
const roses = (c, x0, x1, y, k = 12) => { for (let x = x0; x <= x1; x += k) { disc(c, '#4f9a48', x, y, 8, 7); disc(c, (x / k) & 1 ? '#f0607f' : '#ffb7d0', x, y - 4, 3.4); disc(c, '#fff0f6', x + 4, y, 2); } };
const picket = (c, x0, x1, y) => { box(c, '#e6dcc6', x0, y - 16, x1 - x0, 4, 1); for (let x = x0; x <= x1; x += 13) { box(c, '#fff', x - 3.5, y - 25, 7, 26, 2); } };

/** Rose's farmhouse, step 1 to 4. */
export function paintHouse(c, lv) {
  shadow(c, 4, 2, [70, 92, 104, 136][lv - 1], 16);
  if (lv === 1) { box(c, '#a9563f', 30, -124, 15, 34, 2); wall(c, -56, -70, 112, 72); roof(c, -56, -66, 112, 54); door(c, 0, 1); win(c, -42, -48); win(c, 21, -48); frames(c, -8, -62, 1); roses(c, -50, -20, 0); }
  else if (lv === 2) { box(c, '#a9563f', 44, -140, 17, 44, 2); wall(c, -84, -74, 168, 76); roof(c, -84, -70, 168, 66); wall(c, -34, -78, 68, 80, '#fff8ea'); roof(c, -34, -76, 68, 34, '#b0452f', '#d95f4c'); door(c, 0, 1); win(c, -72, -52); win(c, 50, -52); frames(c, -16, -68, 2); box(c, '#d9a05f', -40, 0, 80, 7, 2); roses(c, -80, -44, 2); roses(c, 46, 80, 2); }
  else {
    const w = lv === 4 ? 220 : 180, l = -w / 2;
    if (lv === 4) { wall(c, 74, -186, 54, 188, '#fff8ea'); roof(c, 74, -184, 54, 56, '#8f3a2b', '#c9543f'); win(c, 90, -164); win(c, 90, -112); win(c, 90, -56); line(c, '#8c5a2d', 3, [101, -238], [101, -262]); tri(c, '#ffc93d', [102, -262], [126, -254], [102, -246]); }
    box(c, '#a9563f', -58, -202, 18, 50, 2); box(c, '#c9704f', -61, -204, 24, 7, 2); wall(c, l, -136, lv === 4 ? 188 : w, 138); roof(c, l, -132, lv === 4 ? 188 : w, 66); const mid = lv === 4 ? -16 : 0;
    for (const x of [-74, -12, 50]) { win(c, mid + x, -118); box(c, '#3f8a6d', mid + x - 11, -120, 6, 29, 1); box(c, '#3f8a6d', mid + x + 27, -120, 6, 29, 1); } win(c, mid - 74, -52); win(c, mid + 50, -52);
    box(c, '#fff6e6', mid - 56, -72, 112, 9, 3); for (const x of [-52, -24, 20, 48]) box(c, '#fff6e6', mid + x, -66, 5, 66, 2); door(c, mid, 1); frames(c, mid - 33, -84, 4); box(c, '#d9a05f', mid - 62, 0, 124, 8, 2);
    if (lv === 4) { roses(c, l - 14, 126, 10); for (const x of [l - 26, 146]) { disc(c, '#4f9a48', x, -16, 17, 19); disc(c, '#6abf58', x - 3, -21, 11, 12); for (let i = 0; i < 5; i++) disc(c, '#f0607f', x - 9 + i * 4.5, -10 - (i * 7) % 19, 3); } } else roses(c, l + 4, l + 40, 4);
    picket(c, l - 28, mid - 34, 32); picket(c, mid + 34, (lv === 4 ? 128 : -l) + 24, 32);
  }
}
/** Rocks and white water around the foot of the lighthouse. */
const foam = (c, t) => { const k = Math.sin(t * 1.4) * 3; disc(c, 'rgba(255,255,255,.75)', 0, -2, 76 + k, 24 + k * 0.4); disc(c, '#8eeadf', 0, -3, 71, 20); for (const [x, y, r] of [[-54, 2, 13], [-30, 9, 11], [44, 7, 14], [62, -2, 10]]) { disc(c, '#8f877c', x, y, r, r * 0.7); disc(c, '#b8b0a4', x - 2, y - 3, r * 0.7, r * 0.4); } };
const PROJECT = {
  school(c) {
    shadow(c, 0, 2, 110, 14); wall(c, -100, -84, 200, 86, '#f7d9a8', '#dfb97c'); roof(c, -100, -80, 200, 44, '#2f8f6d', '#52b88f'); for (const x of [-84, -50, 28, 62]) win(c, x, -58); door(c, 0, 1);
    box(c, '#fff6e6', -18, -146, 36, 36, 3); tri(c, '#2f8f6d', [-26, -144], [0, -174], [26, -144]); disc(c, '#e0a020', 0, -128, 10); disc(c, '#ffd34d', 0, -130, 8); label(c, 'SCHOOL', 0, -72, 16, '#7a4f1e');
  },
  playground(c, t) {
    sprite(c, 'pl|1', 0, 0, -120, -130, 240, 140, (g) => { disc(g, '#e8cf98', 0, -6, 112, 30); box(g, '#8c5a2d', -84, -84, 7, 84, 2); box(g, '#8c5a2d', -50, -84, 7, 84, 2); box(g, '#ffc93d', -88, -50, 50, 7, 2); tri(g, '#e8503f', [-94, -84], [-64, -112], [-34, -84]); g.strokeStyle = '#4fa3e0'; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath(); g.moveTo(-44, -48); g.quadraticCurveTo(-18, -40, -6, -6); g.stroke(); line(g, '#8fd0ea', 5, [-42, -50], [-22, -36], [-8, -10]); for (const x of [26, 98]) line(g, '#e86f9a', 6, [x - 8, 0], [x, -90], [x + 8, 0]); line(g, '#e86f9a', 6, [26, -90], [98, -90]); });
    [[48, 0], [77, 1.6]].forEach(([x, p], i) => { const a = Math.sin(t * 2.2 + p) * 0.6, X = x + Math.sin(a) * 58, Y = -90 + Math.cos(a) * 58; line(c, '#6d7583', 2, [x, -88], [X, Y]); person(c, X, Y + 13, i * 2 + 1, { t, s: 0.56 }); box(c, '#ffc93d', X - 10, Y + 1, 20, 5, 2); });
    const q = (t * 0.45) % 1; if (q < 0.6) { const k = q / 0.6; person(c, -44 + k * 38, -48 + k * 44, 2, { t, s: 0.56, up: true }); }
  },
  park(c, t) {
    sprite(c, 'pk|1', 0, 0, -130, -150, 260, 162, (g) => { disc(g, '#a9e07f', 0, -8, 122, 34); disc(g, '#efdfb4', 0, 0, 50, 13); for (const x of [-98, 98]) { box(g, '#8c5a3d', x - 6, -44, 12, 46, 3); disc(g, '#4f9a48', x, -72, 31); disc(g, '#6abf58', x - 6, -80, 21); } shadow(g, 0, -4, 60, 10); box(g, '#fff6e6', -54, -18, 108, 16, 4); for (const x of [-48, -18, 13, 43]) box(g, '#fff', x, -74, 6, 60, 2); tri(g, '#2f8f9c', [-68, -70], [0, -122], [68, -70]); tri(g, '#57b3bf', [-56, -74], [0, -116], [56, -74]); disc(g, '#ffd34d', 0, -124, 7); });
    person(c, -4, -16, 4, { t, s: 0.66, up: Math.sin(t * 2) > 0 }); person(c, -76 + Math.sin(t * 0.3) * 26, 4, 1, { t, s: 0.68, walk: t * 5, fx: Math.cos(t * 0.3) });
  },
  tower(c, t) {
    shadow(c, 0, 2, 64, 13); for (const s of [-1, 1]) { line(c, '#7a5636', 9, [s * 50, 0], [s * 32, -110]); line(c, '#8c6a4a', 6, [s * 20, 0], [s * 14, -110]); } for (const y of [-32, -72]) line(c, '#7a5636', 5, [-46, y], [46, y]); box(c, '#a86f3b', -58, -188, 116, 82, 9); for (let i = 0; i < 8; i++) box(c, i % 2 ? '#c98a4c' : '#d9a05f', -56 + i * 14, -186, 14, 78, 1); box(c, '#6d7583', -59, -172, 118, 5, 1); box(c, '#6d7583', -59, -126, 118, 5, 1); tri(c, '#a93a2b', [-68, -184], [0, -226], [68, -184]); tri(c, '#d95f4c', [-54, -188], [0, -220], [54, -188]); label(c, 'WATER', 0, -148, 24, '#fff', '#2f6fae', 6);
    const q = t % 1.4 / 1.4; line(c, '#6d7583', 6, [58, -118], [74, -118], [74, -104]); disc(c, '#63c1e8', 74, -102 + q * q * 98, 3.6, 5); disc(c, '#63c1e8', 74, 0, 14, 4);
  },
  library(c) {
    shadow(c, 0, 2, 104, 14); wall(c, -94, -96, 188, 98, '#fbe6c8', '#dcbd90'); box(c, '#b8652e', -102, -108, 204, 16, 4); box(c, '#d98a4e', -102, -108, 204, 6, 3); tri(c, '#fbe6c8', [-50, -106], [0, -142], [50, -106]); disc(c, '#fff6e6', 0, -118, 10); drawIcon(c, 'deed', 0, -118, 0.7); for (const x of [-42, -20, 14, 36]) { box(c, '#fff', x, -88, 7, 84, 2); } door(c, 0, 1); win(c, -84, -66, 24, 34); win(c, 60, -66, 24, 34); box(c, '#d9c7a0', -56, -2, 112, 7, 2); label(c, 'LIBRARY', 0, -78, 15, '#7a4f1e');
    ['#e8503f', '#4fa3e0', '#ffc93d', '#5fc873'].forEach((k, i) => box(c, k, 66 + i * 6, -14 - (i % 2) * 4, 5, 16 + (i % 2) * 4, 1));
  },
  arena(c, t) {
    sprite(c, 'ar|1', 0, 0, -130, -112, 260, 124, (g) => { disc(g, '#d9b27a', 0, -24, 122, 38); disc(g, '#ecd2a0', 0, -26, 112, 32); box(g, '#e8503f', -58, -108, 116, 25, 8); label(g, 'PONY CLUB', 0, -95, 17, '#fff'); for (const x of [-54, 48]) box(g, '#8c5a2d', x, -86, 7, 28, 2); });
    const a = t * 0.8, list = [0, 1].map((i) => ({ i, x: Math.cos(a + i * 3.1) * 82, y: -24 + Math.sin(a + i * 3.1) * 20, d: Math.sin(a + i * 3.1) > 0 ? -1 : 1 })).sort((p, q) => p.y - q.y);
    for (const p of list) { const hop = Math.abs(Math.sin(t * 7 + p.i)) * 7; c.save(); c.translate(p.x, p.y - hop); c.scale(p.d, 1); box(c, p.i ? '#fff3df' : '#b97a3a', -17, -30, 34, 19, 9); for (const x of [-12, -4, 6, 12]) box(c, p.i ? '#d9c7a8' : '#7a4a22', x - 2, -14, 5, 14, 2); tri(c, p.i ? '#fff3df' : '#b97a3a', [9, -26], [18, -46], [27, -40], [18, -18]); box(c, p.i ? '#fff3df' : '#b97a3a', 18, -47, 16, 11, 5); box(c, '#4fa3e0', -9, -46, 14, 17, 5); disc(c, '#f3c398', -2, -53, 8); disc(c, '#e8503f', -2, -57, 9, 5); c.restore(); }
    for (let i = 0; i < 8; i++) { const x = -112 + i * 32, y = -4 + Math.sin(i / 7 * Math.PI) * 18; box(c, '#fff', x - 3, y - 22, 6, 24, 2); if (i) line(c, '#fff', 4, [x, y - 16], [x - 32, -4 + Math.sin((i - 1) / 7 * Math.PI) * 18 - 16]); }
  },
  lighthouse(c, t) {
    shadow(c, 0, 2, 70, 14); disc(c, '#b8b0a4', 0, -6, 66, 16); disc(c, '#d9d2c6', 0, -11, 58, 13); for (let i = 0; i < 5; i++) { const w = 36 - i * 4, y = -10 - i * 34; tri(c, i % 2 ? '#fff6e6' : '#e8503f', [-w, y], [-w + 4, y - 34], [w - 4, y - 34], [w, y]); } door(c, 0, -8); win(c, -8, -106, 16, 18); box(c, '#3b3f4a', -25, -188, 50, 8, 3); box(c, '#fff3b0', -14, -212, 28, 24, 3); tri(c, '#a93a2b', [-22, -210], [0, -234], [22, -210]);
    const a = Math.sin(t * 0.9), k = Math.abs(Math.cos(t * 0.9)); c.globalAlpha = 0.22 + 0.2 * k; tri(c, '#fff3b0', [0, -200], [a * 230, -226], [a * 230, -170]); c.globalAlpha = 1; disc(c, '#fffbe0', 0, -200, 7 + 3 * k);
  },
  turtles(c, t) {
    sprite(c, 'tu|1', 0, 0, -130, -120, 260, 132, (g) => { disc(g, '#e8cf98', 0, -10, 118, 32); disc(g, '#52b8dc', 16, -16, 78, 21); disc(g, '#7fd0f0', 16, -14, 68, 16); wall(g, -112, -72, 62, 70, '#e6f4f5', '#b8d8dc'); roof(g, -112, -70, 62, 30, '#2f7f96', '#57b3bf'); win(g, -92, -52); box(g, '#fff6e6', -20, -106, 120, 26, 8); label(g, 'TURTLE CARE', 40, -92, 14, '#2f7f96'); for (const x of [-10, 84]) box(g, '#8c5a2d', x, -82, 6, 40, 2); });
    for (let i = 0; i < 3; i++) { const a = t * 0.4 + i * 2.1, x = 16 + Math.cos(a) * 52, y = -16 + Math.sin(a) * 10, d = Math.sin(a) > 0 ? -1 : 1, p = Math.sin(t * 5 + i) * 4; c.save(); c.translate(x, y); c.scale(d, 1); for (const [fx, fy] of [[-10, 5], [10, 5]]) disc(c, '#8fc06a', fx + p * 0.5, fy, 7, 3.5); disc(c, '#8fc06a', 17, -3, 6, 5); disc(c, '#2e221c', 19, -4, 1.2); disc(c, '#4f8a4a', 0, -3, 14, 9); disc(c, '#76b365', -2, -5, 9, 5.5); c.restore(); }
  },
  golf(c, t) {
    sprite(c, 'gf|1', 0, 0, -130, -130, 260, 142, (g) => { box(g, '#8c5a2d', -118, -44, 236, 50, 22); box(g, '#5fb35c', -112, -40, 224, 42, 18); box(g, '#74c96b', -106, -36, 212, 16, 9); disc(g, '#2e4a2c', 84, -18, 8, 4); box(g, '#fff', 83, -76, 3, 58, 1); tri(g, '#fff6e6', [-34, -26], [-24, -92], [8, -92], [18, -26]); tri(g, '#e8503f', [-32, -90], [-8, -116], [16, -90]); box(g, '#3d2b20', -16, -44, 16, 19, 7); disc(g, '#e0c98a', 40, -30, 17, 6); });
    tri(c, '#e8503f', [86, -76], [108 + Math.sin(t * 4) * 3, -68], [86, -60]); c.save(); c.translate(-8, -82); c.rotate(t * 1.1); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); box(c, '#fff', -4, -46, 8, 44, 2); box(c, '#4fa3e0', -4, -46, 8, 12, 2); } c.restore(); disc(c, '#3d2b20', -8, -82, 4);
    const q = (t * 0.3) % 1, x = q < 0.8 ? -78 + (q / 0.8) * 162 : 84; if (q < 0.82) disc(c, '#fff', x, -20, 4.5); person(c, -92, -8, 2, { t, s: 0.68, fx: 0.7, up: q < 0.08 });
  },
};
/** A picture for the shop. */
export function paintProject(c, id, w, h, t = 0.5) {
  const s = Math.min(w / 250, h / (id === 'lighthouse' || id === 'tower' ? 240 : 160)); c.save(); c.translate(w / 2, h - 8); c.scale(s, s); PROJECT[id](c, t); c.restore();
}

export class Meadow {
  constructor(farm) { Object.assign(this, { f: farm, age: {} }); }
  get world() { return this.f.world; }
  get gifts() { return townOf(this.f.def.id).filter((id) => this.world.chest.town[id]); }
  spot(id) { return id === 'house' ? HOUSE_AT : giftAt(this.f.def, townOf(this.f.def.id).indexOf(id)); }
  /** Where the gifts to the town stand. */
  get gifted() { return townOf(this.f.def.id).map((id, i) => (this.world.chest.town[id] ? giftAt(this.f.def, i) : null)).filter(Boolean); }
  /** Rose's house stands in Iowa. What it gives to the workers counts everywhere. */
  get house() { return this.world.tale.picture === 'photo' ? this.world.chest.own.house || 0 : 0; }
  /** Whether anything stands across the road. */
  get open() { return !this.f.def.beach && (this.house > 0 || this.gifts.length > 0 || this.f.toys.across || (this.f.shops >= 2 && this.world.tale.picture === 'photo') || this.f.unlocked.has('meadow')); }
  /** Whether the beach behind the garden is open: as soon as something stands there. */
  get beach() { return !!this.f.def.beach && (this.f.unlocked?.has('square') || this.f.toys.beach || this.gifts.some((id) => this.spot(id).x > 1900)); }
  pop(id) { this.age[id] = 0; }
  update(dt) {
    for (const id in this.age) if ((this.age[id] += dt) > 1) delete this.age[id];
    if (this.house > 1 && (this.smoke = (this.smoke || 0) - dt) <= 0) { this.smoke = 0.5; const [x, y] = [[0, 0], [52, -142], [-49, -206], [-49, -206]][this.house - 1]; this.f.steam(HOUSE_AT.x + x, HOUSE_AT.y + y); }
  }
  /** What stands in the way of somebody on foot. */
  get solids() {
    if (this.open === this.was && this.sum === this.gifts.length * 9 + this.house) return this.list;
    this.was = this.open; this.sum = this.gifts.length * 9 + this.house; this.list = [];
    if (this.house) this.list.push({ x: HOUSE_AT.x - 100, y: HOUSE_AT.y - 70, w: 200, h: 72 });
    townOf(this.f.def.id).forEach((id, i) => { if (this.world.chest.town[id]) this.list.push({ x: giftAt(this.f.def, i).x - 90, y: giftAt(this.f.def, i).y - 44, w: 180, h: 46 }); });
    return this.list;
  }
  collect(add, ctx, vis) {
    const t = this.world.calm ? 0.4 : this.f.time, at = (p, id, fn) => { if (vis(p.x, p.y - 80, 260)) add(p.y, () => { const s = this.age[id] === undefined ? 1 : elastic(this.age[id]); ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s); fn(); ctx.restore(); }); };
    if (this.house) at(HOUSE_AT, 'house', () => sprite(ctx, `rosehouse|${this.house}`, 0, 0, -170, -270, 340, 312, (c) => paintHouse(c, this.house)));
    townOf(this.f.def.id).forEach((id, i) => { if (this.world.chest.town[id]) at(giftAt(this.f.def, i), id, () => { if (id === 'lighthouse') foam(ctx, t); PROJECT[id](ctx, t); }); });
  }
  lamps() {
    const out = [], { x, y } = HOUSE_AT;
    if (this.house) out.push([x - 40, y - 40, 60], [x + 40, y - 40, 60]); if (this.house > 2) out.push([x - 20, y - 106, 84]);
    townOf(this.f.def.id).forEach((id, i) => { if (this.world.chest.town[id]) out.push([giftAt(this.f.def, i).x, giftAt(this.f.def, i).y - (id === 'lighthouse' ? 190 : 40), 90]); });
    return out;
  }
}
