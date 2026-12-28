// Rose's catalog: things that are only there for fun. They belong to the journey, like the machines.
// To add one: a line in TOYS (rules.js), a picture in ART, and, if it moves, a line in Toys.update.

import { TAU, box, clamp, disc, dist, drawPerson, elastic, rand, shadow, sprite } from './entities.js';
import { drawTruck } from './places.js';
import { TOYS } from './rules.js';

/** Free places that every farm has. */
export const PLACES = {
  a: { x: 975, y: 935, name: 'By the way out', floor: true }, b: { x: 1360, y: 900, name: 'In the middle', floor: true }, c: { x: 1420, y: 640, name: 'Behind the line', floor: true }, d: { x: 1700, y: 610, name: 'At the wall', floor: true },
  e: { x: 610, y: 955, name: 'By the road' }, f: { x: 1510, y: 195, name: 'Behind the market' }, g: { x: 1690, y: 195, name: 'In the far corner' }, h: { x: 105, y: 450, name: 'On the meadow' },
  till: { x: 1062, y: 712, up: 60, name: 'On the counter' }, truck: { x: 470, y: 993, up: 62, name: 'On the truck' },
  shop: { x: 1300, y: 560, name: 'Over the market' }, fields: { x: 660, y: 560, name: 'Over the fields' }, road: { x: 1300, y: 1050, name: 'Along the road' },
};
const FLOOR = ['a', 'b', 'c', 'd'], OUT = ['f', 'e', 'g', 'h'];
export const PAINTS = { red: ['#c9543f', '#ee7a5f'], blue: ['#2f6fae', '#5aa7e8'], green: ['#3f8a4d', '#7cc77f'], pink: ['#c2447c', '#ff8fb5'], purple: ['#6a4bb0', '#9d7be0'], yellow: ['#cf8f0d', '#ffc93d'] };
export const HATS = { cowboy: 'Cowboy hats', chef: 'Chef hats', flower: 'Flower crowns', party: 'Party hats', crown: 'Golden crowns' };
/** Where a thing can go, the best place first. */
export function placesFor(id) {
  const w = TOYS[id].where;
  return w === 'floor' ? [...FLOOR, ...OUT] : w === 'sky' ? [...OUT, ...FLOOR] : w === 'cat' ? ['till', 'truck', ...FLOOR, 'e'] : w === 'lights' ? ['shop', 'fields', 'road'] : w === 'paint' ? Object.keys(PAINTS) : Object.keys(HATS);
}
/** Places that no other thing has taken. */
export const freePlaces = (toys, id) => placesFor(id).filter((p) => !PLACES[p] || p === toys[id] || !Object.keys(toys).some((o) => o !== id && toys[o] === p));
/** A place for everything that is owned; an unknown one from a save gets a free one. */
export function tidyToys(toys) { for (const id in toys) { if (!TOYS[id]) delete toys[id]; else if (!placesFor(id).includes(toys[id])) toys[id] = freePlaces(toys, id)[0]; } return toys; }
export const truckTint = (chest) => PAINTS[chest.toys.paint] || PAINTS.red;
/** The hat that the whole team wears. */
export const teamHat = (chest, look) => (chest.toys.hats ? { ...look, hat: chest.toys.hats, band: '#d8503f' } : look);

/* ----------------------------------------------------------------- pictures */

const line = (c, color, w, ...p) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const tri = (c, color, ...p) => { c.fillStyle = color; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };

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
    if (t > 0) { c.globalAlpha = 0.75; c.fillStyle = '#5b6b8c'; c.font = '800 13px sans-serif'; const k = t * 0.5 % 1; c.globalAlpha = 1 - k; c.fillText('z', -14 + k * 9, -28 - k * 18); c.globalAlpha = 1; }
  },
  fountain(c, t) {
    shadow(c, 0, 2, 60, 15); disc(c, '#a9a39a', 0, -8, 56, 19); disc(c, '#d9d2c6', 0, -14, 56, 18); disc(c, '#4fb3dc', 0, -14, 47, 13.5); disc(c, '#8fd6ef', 0, -16, 34, 8);
    box(c, '#bcb5a8', -6, -52, 12, 40, 5); disc(c, '#a9a39a', 0, -50, 25, 8); disc(c, '#d9d2c6', 0, -53, 25, 7.5); disc(c, '#8fd6ef', 0, -54, 19, 5);
    for (let i = 0; i < 14; i++) { const k = (t * 0.9 + i / 14) % 1, s = i % 2 ? 1 : -1, r = 9 + (i % 7) * 4.6; disc(c, 'rgba(225,246,255,.95)', s * r * k * 1.5, -56 - Math.sin(k * Math.PI) * 34 + k * k * 40, 3.4 - k); }
    line(c, 'rgba(255,255,255,.7)', 2, [-28 + Math.sin(t * 2) * 4, -13], [-14 + Math.sin(t * 2) * 4, -13]); line(c, 'rgba(255,255,255,.7)', 2, [12 - Math.sin(t * 2) * 4, -9], [26 - Math.sin(t * 2) * 4, -9]);
  },
  balloon(c, t) {
    const y = -46 + Math.sin(t * 0.9) * 9, x = Math.sin(t * 0.6) * 7;
    shadow(c, 0, 0, 26, 7, 0.18); line(c, '#8c5a2d', 2.5, [-20, 0], [x - 11, y - 6]); line(c, '#8c5a2d', 2.5, [20, 0], [x + 11, y - 6]); box(c, '#8c5a2d', -23, -5, 7, 7, 2); box(c, '#8c5a2d', 16, -5, 7, 7, 2);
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
  goose(c, t) {
    shadow(c, 0, 0, 30, 8); box(c, '#a9a39a', -27, -17, 54, 18, 5); box(c, '#d9d2c6', -23, -23, 46, 10, 4);
    disc(c, '#e0a020', 0, -38, 25, 16); disc(c, '#ffd75a', -2, -41, 23, 13); tri(c, '#e0a020', [-20, -44], [-36, -54], [-22, -33]); line(c, '#ffcf45', 11, [14, -45], [19, -60], [16, -72]); disc(c, '#ffd75a', 17, -75, 9); tri(c, '#f08a3d', [24, -78], [37, -73], [24, -70]); disc(c, '#3d2b20', 19, -77, 2);
    const k = t * 0.7 % 1; if (k < 0.3) { c.globalAlpha = Math.sin(k / 0.3 * Math.PI); line(c, '#fff', 2.5, [-12, -58], [-12, -44]); line(c, '#fff', 2.5, [-19, -51], [-5, -51]); c.globalAlpha = 1; }
  },
  pinwheels(c, t) {
    shadow(c, 0, 0, 38, 7);
    [[-26, -52, '#e86f9a', 1], [0, -74, '#4fa3e0', -1.3], [26, -56, '#ffc93d', 1.6]].forEach(([x, y, col, v]) => { box(c, '#fff6e6', x - 2, y, 4, -y, 2); c.save(); c.translate(x, y); c.rotate(t * 2.4 * v); for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); tri(c, i % 2 ? col : '#fff', [0, 0], [19, -11], [17, 6]); } disc(c, '#e8503f', 0, 0, 3.5); c.restore(); });
  },
  lights(c, t) { bulbs(c, -52, -66, 0, -58, t, 1); bulbs(c, 0, -58, 52, -66, t + 1, 1); for (const s of [-52, 52]) box(c, '#8c5a2d', s - 3, -72, 6, 72, 3); },
  paint(c, t, o = {}) { drawTruck(c, -2, 0, 0.88, 0, 1, PAINTS[o.at] || PAINTS.blue); },
  hats(c, t, o = {}) { drawPerson(c, { x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 0.4, walk: 0, moveAmt: 0, squash: 0, age: 9, phase: 1 }, { skin: '#f3c398', hair: '#6b4226', shirt: '#5aa7e8', apron: '#fff', shoes: '#4e3527', hat: o.at || 'cowboy', band: '#d8503f' }, false); },
};
const COLORS = ['#ffd75a', '#ff8f6b', '#8fd6ef', '#a5e07f', '#ff9fc4'];
/** Colored bulbs on a string. `glow` goes from 0 by day to 1 in the evening. */
function bulbs(c, x0, y0, x1, y1, t, glow) {
  const n = Math.max(3, Math.round(Math.abs(x1 - x0) / 34)), at = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * Math.min(26, n * 3)];
  c.strokeStyle = '#4e5a4a'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
  for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n), k = 0.75 + 0.25 * Math.sin(t * 2.5 + i * 1.9), col = COLORS[i % 5]; c.globalAlpha = (0.16 + glow * 0.3) * k; disc(c, col, x, y + 6, 15); c.globalAlpha = 1; disc(c, col, x, y + 6, 5, 6.5); disc(c, 'rgba(255,255,255,.75)', x - 1.4, y + 4, 1.6, 2); }
}
const STRINGS = { shop: [[880, 520, 1310, 500], [1310, 500, 1745, 520], [880, 985, 1085, 975], [1215, 975, 1515, 975], [1645, 975, 1745, 985]], fields: [[505, 290, 850, 290], [505, 552, 850, 552], [505, 838, 850, 838]], road: [[430, 1052, 760, 1052], [760, 1052, 1085, 1052], [1215, 1052, 1515, 1052], [1645, 1052, 1850, 1052]] };
/** A picture for the catalog. */
export function paintToy(c, id, at, w, h) {
  const s = { fountain: 0.62, balloon: 0.56, goose: 0.86, pinwheels: 0.82, fireworks: 0.96, dog: 1.25, cat: 1.4, hats: 1.05, paint: 0.62, lights: 0.72 }[id] * Math.min(w, h) / 74;
  c.save(); c.translate(w / 2, h - 7); c.scale(s, s); ART[id](c, id === 'cat' ? 0 : 0.4, { at }); c.restore();
}

/* ------------------------------------------------------------- on the farm */

export class Toys {
  constructor(w) { Object.assign(this, { w, dog: null, bursts: [], burstT: 0, pops: {} }); tidyToys(w.world.chest.toys); }
  get own() { return this.w.world.chest.toys; }
  spot(id) { return PLACES[this.own[id]]; }
  pop(id) { this.pops[id] = 0; }
  update(dt) {
    const w = this.w, W = w.world, own = this.own;
    for (const id in this.pops) if ((this.pops[id] += dt) > 1) delete this.pops[id];
    if (own.dog) this.walkDog(dt);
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
  /** The dog runs to people who come in, and home again. */
  walkDog(dt) {
    const p = this.spot('dog'), d = (this.dog ||= { x: p.x, y: p.y, dir: 1, t: 0 });
    if (d.home !== p) Object.assign(d, { home: p, x: p.x, y: p.y, who: null });
    if (d.happy > 0) { d.happy -= dt; return; }
    if (p.floor && !d.who && (d.t -= dt) <= 0) { d.who = this.w.customers.find((c) => c.state === 'enter' && !c.dog && c.y < 1010 && c.y > 700) || null; if (!d.who) d.t = 0.3; }
    if (d.who && (d.who.gone || d.who.state === 'leave')) d.who = null;
    const to = d.who || p, k = dist(d.x, d.y, to.x, to.y), stop = d.who ? 44 : 4;
    d.run = k > stop;
    if (d.run) { const v = Math.min(k, (d.who ? 285 : 150) * dt); d.x += (to.x - d.x) / k * v; d.y += (to.y - d.y) / k * v; if (Math.abs(to.x - d.x) > 4) d.dir = to.x > d.x ? 1 : -1; }
    else if (d.who) { d.who.dog = true; d.who.happyT = 1; d.happy = 0.9; d.t = 1.5; this.w.world.float('♥', d.x, d.y - 56, '#f0607f', 22); d.who = null; }
  }
  collect(add, ctx) {
    const w = this.w, t = w.world.calm ? 0.4 : w.time;
    for (const id in this.own) {
      const p = id === 'dog' && this.dog ? this.dog : this.spot(id);
      if (!p || id === 'lights') continue;
      add(p.y + (p.up || 0) + 0.5, () => {
        const s = this.pops[id] === undefined ? 1 : elastic(this.pops[id]);
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s);
        if (id === 'fireworks') sprite(ctx, 'toy|fireworks', 0, 0, -34, -72, 68, 82, (c) => ART.fireworks(c));
        else ART[id](ctx, t + (id === 'cat' ? 0.01 : 0), id === 'dog' ? { run: p.run, happy: p.happy > 0, dir: p.dir } : {});
        ctx.restore();
      });
    }
  }
  drawOver(ctx) {
    const w = this.w, W = w.world, t = W.calm ? 0.4 : w.time;
    if (this.own.lights) { const g = clamp((W.t / W.dayLen - 0.5) * 2, 0, 1); for (const s of STRINGS[this.own.lights]) bulbs(ctx, ...s, t, W.phase === 'day' ? g : 1); }
    for (const b of this.bursts) {
      if (b.t < 0.6) { const k = b.t / 0.6; disc(ctx, '#fff1b8', b.x0 + (b.x - b.x0) * k, b.y0 + (b.y - b.y0) * k * (2 - k), 4); continue; }
      const k = (b.t - 0.6) / 1.3, r = 84 * (1 - (1 - k) ** 3);
      ctx.globalAlpha = 1 - k * k;
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = i % 2 ? 1 : 0.6; disc(ctx, i % 2 ? b.c : '#fff', b.x + Math.cos(a) * r * q, b.y + Math.sin(a) * r * q + k * k * 34, 5 - k * 3); }
      ctx.globalAlpha = 1;
    }
  }
}
