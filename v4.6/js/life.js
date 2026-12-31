// Light and small life: the color of the hour, lamps and windows, fireflies, butterflies, birds and passing cars.
// Everything here is only to look at. It never changes what the farm earns.

import { TAU, box, clamp, disc, dist, pick, rand, shadow, sprite } from './entities.js';
import { LIGHT } from './rules.js';
import { LANE } from './vehicles.js';

/** How far the day is, 0 to 1. A long event day has the same light, only slower. */
/** What time it looks like, from 0 (sunrise) over 1 (sunset) to 1.2 (night). It glides, so the light never jumps. */
const aim = (w) => (w.show && w.farm.rest?.open ? 1.08 : w.phase === 'evening' ? (w.moon ? 1.2 : 0.9) : w.phase === 'morning' ? 0.06 : w.guided ? 0.1 : w.eventOn ? 0.74 + 0.2 * w.t / w.dayLen : 0.03 + 0.87 * w.t / w.dayLen);
export const hour = (w) => w.life?.hour ?? aim(w);
const ramp = (x, a, b) => clamp((x - a) / (b - a), 0, 1);
/** The veil of color over the farm: a list of [css color]. Morning is golden, the evening orange, the night blue. */
export function veil(w) {
  const h = hour(w), out = [], gold = 1 - ramp(h, 0.02, LIGHT.morning), red = ramp(h, LIGHT.sunset, 1), dusk = ramp(h, 0.9, 1.0);
  const night = ramp(h, 1, 1.2);
  if (gold > 0) out.push(`rgba(255,206,110,${(0.24 * gold).toFixed(3)})`);
  if (red > 0) out.push(`rgba(242,120,48,${(0.34 * red * (1 - night)).toFixed(3)})`);
  if (dusk > 0) out.push(`rgba(70,50,130,${(0.17 * dusk * (1 - night)).toFixed(3)})`);
  if (night > 0) out.push(`rgba(24,30,84,${(0.52 * night).toFixed(3)})`);
  return out;
}

let halo = null;
/** A soft round light, painted once. */
function glow(ctx, x, y, r, a) {
  if (!halo) { halo = document.createElement('canvas'); halo.width = halo.height = 64; const g = halo.getContext('2d'), s = g.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, 'rgba(255,226,140,1)'); s.addColorStop(0.35, 'rgba(255,196,90,.5)'); s.addColorStop(1, 'rgba(255,180,70,0)'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); }
  ctx.globalAlpha = a; ctx.drawImage(halo, x - r, y - r, r * 2, r * 2);
}

const CARS = [['#4fa3e0', '#3a83bd'], ['#e8503f', '#bb3a2c'], ['#ffc93d', '#d99a1d'], ['#7ac46f', '#559c4c'], ['#f4efe4', '#cbc3b0'], ['#9d7be0', '#7a59bd']];
const PERCH = [[560, 1062], [760, 1062], [1310, 1062], [1700, 1062], [250, 1062], [520, 262], [760, 268], [1000, 270], [1420, 1000], [330, 120], [1690, 300], [470, 560], [820, 860]];
const WINGS = ['#ff9f5a', '#8fc7f5', '#fff2a8', '#f59ac0', '#fff'];

export class Life {
  constructor(world) {
    this.w = world; this.hour = aim(world); this.t = rand(0, 50); this.cars = []; this.carT = 3;
    this.butterflies = Array.from({ length: LIGHT.butterflies }, (_, i) => ({ x: rand(100, 1800), y: rand(130, 1050), p: rand(0, 9), c: WINGS[i % WINGS.length], to: null, rest: 0 }));
    this.birds = Array.from({ length: LIGHT.birds }, (_, i) => ({ on: false, wait: 1 + i * 2.4, c: ['#5b7fb8', '#c96f4a', '#6d6a75'][i % 3], x: 0, y: 0, p: rand(0, 9), hop: 0 }));
    this.flies = Array.from({ length: LIGHT.fireflies }, () => ({ x: rand(60, 1840), y: rand(120, 1080), p: rand(0, 20), v: rand(0.5, 1.1) }));
  }
  update(dt) {
    const w = this.w, to = aim(w), step = dt * (to < this.hour ? 1.6 : 0.3);
    this.hour += clamp(to - this.hour, -step, step);
    if (w.calm) dt *= 0.25;
    this.t += dt;
    for (const b of this.butterflies) {
      if (b.rest > 0) { b.rest -= dt; continue; }
      if (!b.to || dist(b.x, b.y, b.to.x, b.to.y) < 14) { if (b.to && Math.random() < 0.6) b.rest = rand(0.8, 2.4); const g = pick(w.farm.greens.length ? [...w.farm.greens, null, null] : [null]); b.to = g ? { x: g.x + rand(-20, 20), y: g.y - 20 } : { x: clamp(b.x + rand(-260, 260), 70, 1830), y: clamp(b.y + rand(-200, 200), 110, 1060) }; continue; }
      const d = dist(b.x, b.y, b.to.x, b.to.y), v = 62 * dt;
      b.x += (b.to.x - b.x) / d * v + Math.cos(this.t * 3 + b.p) * 34 * dt; b.y += (b.to.y - b.y) / d * v + Math.sin(this.t * 4.3 + b.p) * 40 * dt;
    }
    for (const b of this.birds) this.bird(b, dt);
    this.traffic(dt);
  }
  /** Lands somewhere quiet, pecks a little, and flies off when somebody comes close. */
  bird(b, dt) {
    const w = this.w, p = w.player;
    if (!b.on) { if ((b.wait -= dt) > 0 || hour(w) > 0.93) return; const [x, y] = pick(PERCH); if (dist(p.x, p.y, x, y) < 190) { b.wait = 1; return; } const s = Math.random() < 0.5 ? -1 : 1; Object.assign(b, { on: true, state: 'in', tx: x + rand(-20, 20), ty: y, x: x - s * 520, y: y - 330, dir: s, stay: rand(5, 13) }); return; }
    if (b.state === 'in') { const d = dist(b.x, b.y, b.tx, b.ty), v = Math.min(d, (90 + d * 0.9) * dt); if (d < 3) { b.state = 'sit'; b.y = b.ty; } else { b.x += (b.tx - b.x) / d * v; b.y += (b.ty - b.y) / d * v; } }
    else if (b.state === 'sit') { b.stay -= dt; if (Math.random() < dt * 0.9) { b.hop = 0.3; b.dir = Math.random() < 0.3 ? -b.dir : b.dir; } if (b.hop > 0) { b.hop -= dt; b.x += b.dir * 26 * dt; } if (b.stay < 0 || dist(p.x, p.y, b.x, b.y) < 105) b.state = 'out'; }
    else { b.x += b.dir * 330 * dt; b.y -= 215 * dt; if (b.y < -160 || b.x < -120 || b.x > 2020) { b.on = false; b.wait = rand(2, 7); } }
  }
  /** Cars drive by, and stop when somebody wants to cross the road. */
  traffic(dt) {
    const w = this.w;
    if ((this.carT -= dt) <= 0) { this.carT = rand(...LIGHT.cars); if (!w.rides.length && this.cars.length < 3 ) { const [a, b] = pick(CARS); this.cars.push({ x: -140, v: 0, a, b, top: rand(210, 300), kind: Math.random() < 0.3 ? 'pickup' : 'car' }); } }
    let ahead = Infinity;
    for (const c of this.cars) {
      let stop = ahead - 170;
      for (const door of [1150, 1580]) if (c.x + 70 < door && w.farm.customers.some((k) => Math.abs(k.x - door) < 60 && k.y > 1165 && k.y < 1290)) stop = Math.min(stop, door - 118);
      for (const r of w.rides) if (r.x > c.x) stop = Math.min(stop, r.x - 210);
      const want = clamp((stop - c.x) * 1.8, 0, c.top); c.v += clamp(want - c.v, -900 * dt, 260 * dt); c.x += Math.max(0, c.v) * dt; ahead = c.x;
    }
    this.cars = this.cars.filter((c) => c.x < w.width + 160);
  }
  /** What stands or drives among the people. */
  collect(add, ctx, vis) {
    for (const c of this.cars) if (vis(c.x, LANE, 120)) add(LANE, () => this.car(ctx, c));
    for (const b of this.birds) if (b.on && b.state === 'sit' && vis(b.x, b.y, 30)) add(b.y, () => this.drawBird(ctx, b));
  }
  drawOver(ctx) {
    for (const b of this.birds) if (b.on && b.state !== 'sit') this.drawBird(ctx, b);
    if (hour(this.w) > 0.9) return;
    for (const b of this.butterflies) {
      const f = b.rest > 0 ? 0.35 + Math.abs(Math.sin(this.t * 2 + b.p)) * 0.4 : Math.abs(Math.sin(this.t * 13 + b.p));
      ctx.fillStyle = 'rgba(60,50,20,.14)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 22, 5, 2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = b.c; ctx.beginPath(); ctx.ellipse(b.x - 5 * f - 0.6, b.y - 2, 5 * f + 1, 6.4, -0.4, 0, TAU); ctx.ellipse(b.x + 5 * f + 0.6, b.y - 2, 5 * f + 1, 6.4, 0.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4a3526'; ctx.fillRect(b.x - 1, b.y - 5, 2, 9);
    }
  }
  drawBird(c, b) {
    const fly = b.state !== 'sit', flap = Math.sin(this.t * 24 + b.p), peck = !fly && Math.sin(this.t * 2.2 + b.p) > 0.75 ? 5 : 0, up = b.hop > 0 ? Math.sin(b.hop / 0.3 * Math.PI) * 9 : 0;
    if (!fly) shadow(c, b.x, b.y, 9, 3, 0.2);
    c.save(); c.translate(b.x, b.y - up); c.scale(b.dir, 1);
    disc(c, b.c, 0, -8, 9, 7); disc(c, '#fff3df', 2, -5, 6, 4); disc(c, b.c, 8, -14 + peck * 1.6, 5.4); c.fillStyle = '#f2a81d'; c.beginPath(); c.moveTo(12, -16 + peck * 1.6); c.lineTo(19, -13 + peck * 1.6); c.lineTo(12, -11 + peck * 1.6); c.fill(); disc(c, '#2f2620', 9.4, -15 + peck * 1.6, 1.2);
    c.fillStyle = b.c; c.beginPath(); c.moveTo(-7, -9); c.lineTo(-18, -12); c.lineTo(-15, -6); c.fill();
    if (fly) { c.fillStyle = '#46546e'; c.beginPath(); c.moveTo(-5, -10); c.quadraticCurveTo(-7, -14 - flap * 17, 1, -13 - flap * 21); c.quadraticCurveTo(6, -13, 5, -9); c.fill(); } else disc(c, 'rgba(40,40,60,.35)', -2, -8, 6, 3.6);
    c.restore();
  }
  car(c, k) {
    shadow(c, k.x, LANE + 2, 58, 8, 0.24);
    sprite(c, `car|${k.kind}|${k.a}`, k.x, LANE - Math.abs(Math.sin(k.x / 21)) * 1.2, -66, -58, 132, 62, (g) => {
      if (k.kind === 'pickup') { box(g, k.a, -2, -50, 40, 30, 9); box(g, '#cdeaf7', 4, -45, 15, 15, 4); box(g, '#cdeaf7', 22, -45, 12, 15, 4); box(g, '#8c5a2d', -52, -36, 48, 10, 3); for (let i = 0; i < 4; i++) disc(g, ['#7ac46f', '#ffc93d', '#e8503f'][i % 3], -44 + i * 11, -38, 7); }
      else { box(g, k.a, -36, -51, 66, 32, 14); box(g, '#cdeaf7', -29, -45, 25, 15, 5); box(g, '#cdeaf7', 0, -45, 22, 15, 5); }
      box(g, k.a, -58, -31, 116, 23, 9); box(g, k.b, -58, -16, 116, 8, 4); disc(g, '#fff2a8', 54, -23, 5, 4.4); box(g, '#e8503f', -59, -26, 5, 8, 2);
    }, false);
    for (const x of [-34, 34]) { disc(c, '#3b3f4a', k.x + x, LANE - 7, 11); disc(c, '#dfe3e8', k.x + x, LANE - 7, 5.5); c.fillStyle = '#98a1ad'; const a = k.x / 11; c.fillRect(k.x + x + Math.cos(a) * 3 - 1, LANE - 7 + Math.sin(a) * 3 - 1, 2.4, 2.4); }
  }
  /** Windows and lamps go on one by one. Drawn over the veil, in world units. */
  shine(ctx) {
    const w = this.w, f = w.farm, h = hour(w), on = [];
    if (h < LIGHT.lamps) return;
    for (const g of f.greens) if (g.k === 'lamp') on.push([g.x, g.y - 62, 78]);
    for (const m of f.machines) if (m.kind === 'house') on.push([m.x - 38, m.y - 62, 40], [m.x + 38, m.y - 62, 40]); else if (m.kind === 'kitchen') on.push([m.x, m.y - 40, 44]); else if (m.kind === 'cow' || m.kind === 'coop') on.push([m.x - 60, m.y - 70, 44]);
    on.push([330, 214, 62], [f.register.x, f.register.y - 40, 84], [540, 1034, 40], [1150, 1006, 58], [1580, 1006, 58], [890, 420, 60], [1735, 420, 60], [1312, 340, 84]);
    if (f.rest) on.push(...f.rest.lamps);
    on.push(...f.toys.lamps(), ...f.meadow.lamps());
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    on.forEach(([x, y, r], i) => { const k = ramp(h, LIGHT.lamps + i * 0.18 / on.length, LIGHT.lamps + i * 0.18 / on.length + 0.012); if (k) glow(ctx, x, y, r * (0.7 + 0.3 * k), (h > 1 ? 0.75 : 0.42) * k); });
    for (const c of this.cars) glow(ctx, c.x + 82, LANE - 18, 44, 0.6);
    const n = ramp(h, 0.82, 0.96);
    if (n) for (const q of this.flies) { const a = Math.max(0, Math.sin(this.t * q.v * 1.7 + q.p)) ** 2 * n, x = q.x + Math.sin(this.t * q.v * 0.6 + q.p) * 46, y = q.y + Math.cos(this.t * q.v * 0.8 + q.p * 2) * 30; if (a > 0.03) { glow(ctx, x, y, 15, a); ctx.globalAlpha = a; disc(ctx, '#f8ffb0', x, y, 2.4); } }
    ctx.restore();
  }
}
