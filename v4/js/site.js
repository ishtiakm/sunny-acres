// A big building goes up in front of the player: a fence, two builders, scaffolding, and boards from Rose's truck.
// Then a ribbon waits until somebody looks. Only one big building at a time.

import { audio } from './audio.js';
import { BUILD } from './rules.js';
import { TAU, box, clamp, disc, dist, drawIcon, drawPerson, elastic, rand, rr, shadow } from './entities.js';
import { CREW } from './looks.js';
import { drawTruck } from './places.js';
import { LANE } from './vehicles.js';
import { truckTint } from './toys.js';

/** Whether a site of the farm is one of the big ones. Tables and people are not. */
export const isBig = (d) => d.cost >= BUILD.big && !d.groups && d.id !== 'manager' && d.icon !== 'cooler';

const line = (c, col, w, a, b) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };

export class Site {
  constructor(pad) {
    Object.assign(this, { pad, id: pad.id, icon: pad.def.icon, x: pad.x, y: pad.y, t: 0, stage: 0, hit: 0, cutT: 0, ready: false, look: 0 });
    this.w = ['field', 'meadow', 'square', 'terrace'].includes(pad.id) ? 250 : 196;
  }
  /** From 0 to 1. */
  get part() { return Math.min(1, this.t / BUILD.time); }
  /** Where the truck is: it drives along the road, stops below the site, and leaves again. */
  get truck() {
    const t = this.t, stop = this.x, from = Math.max(-120, stop - 1300);
    const come = BUILD.time * 0.28; if (t < come) { const k = t / come; return { x: from + (stop - from) * (1 - (1 - k) ** 2), run: true }; }
    if (t < BUILD.time * 0.78) return { x: stop, run: false };
    const k = t - BUILD.time * 0.78;
    return k < 5 ? { x: stop + 60 * k * k + 40 * k, run: true } : null;
  }
  update(dt, f) {
    const W = f.world;
    if (this.ready) {
      // The ribbon is cut as soon as somebody can see it.
      if (!this.cutT) { if (W.eye === undefined || W.eye && (this.x > W.eye.x + 50 && this.x < W.eye.x + W.eye.w - 50 && this.y > W.eye.y + 60 && this.y < W.eye.y + W.eye.h - 40)) this.look += dt; else this.look = 0; if (this.look > 0.5) { this.cutT = 0.001; f.sfx('chime'); } return; }
      if ((this.cutT += dt) > 1.3) f.openSite();
      return;
    }
    this.t += dt;
    if ((this.hit -= dt) <= 0) { this.hit = rand(0.45, 0.8); if (this.t > BUILD.time * 0.35) { if (W.eye && this.x > W.eye.x && this.x < W.eye.x + W.eye.w) audio.hammer(); f.puff(this.x + rand(-70, 70), this.y - rand(0, 60), 2, '#efe0bd'); } }
    // Boards fly over from the truck, three loads of them.
    const at = [BUILD.time * 0.3, BUILD.time * 0.48, BUILD.time * 0.66][this.stage];
    if (at && this.t >= at) {
      this.stage++;
      for (let i = 0; i < 5; i++) f.send('plank', this.x + rand(-30, 30), LANE - 50, { x: this.x + rand(-60, 60), y: this.y - rand(0, 30) }, () => f.sfx('pop', i + 2, 0.4), { dur: 0.9, h: 150, delay: i * 0.22 });
    }
    if (this.t >= BUILD.time) { this.ready = true; f.dust?.(this.x, this.y); }
  }
  collect(add, ctx, time) {
    const { x, y, w } = this, up = clamp((this.t - BUILD.time * 0.3) / (BUILD.time * 0.6), 0, 1), H = 24 + up * 112, q = this.truck;
    if (q && !this.ready) add(LANE, () => drawTruck(ctx, q.x, LANE, 1, q.run ? time : 0, 1, this.tint));
    add(y - 60, () => {
      // The new walls behind a cloth.
      ctx.save(); shadow(ctx, x, y + 34, w * 0.52, 14);
      rr(ctx, x - w / 2 + 18, y + 26 - H, w - 36, H, 8); ctx.fillStyle = '#f3e2bd'; ctx.fill(); ctx.clip();
      for (let i = 0; i * 26 < w; i++) { ctx.fillStyle = i % 2 ? 'rgba(180,140,80,.16)' : 'rgba(255,255,255,.3)'; ctx.fillRect(x - w / 2 + 18 + i * 26, y + 26 - H, 13, H); }
      ctx.restore();
      if (up > 0.6) { const s = Math.min(1, (up - 0.6) * 4); disc(ctx, '#fffaf0', x, y - 52, 25 * s, 25 * s); if (s === 1) drawIcon(ctx, this.icon, x, y - 52, 1.25); }
    });
    add(y + 30, () => {
      // Scaffolding grows with the walls.
      const rows = Math.ceil(up * 3);
      for (let i = 0; i <= 3; i++) line(ctx, '#c98a4c', 5, [x - w / 2 + 10 + i * (w - 20) / 3, y + 30], [x - w / 2 + 10 + i * (w - 20) / 3, y + 16 - H]);
      for (let r = 0; r < rows; r++) box(ctx, '#dba767', x - w / 2, y - 14 - r * 40, w, 8, 3);
      if (up > 0.3) line(ctx, '#b97b40', 4, [x - w / 2 + 14, y + 26], [x - w / 2 + 14 + (w - 28) / 3, y - 12]);
    });
    if (!this.ready) CREW.forEach((look, i) => {
      const s = i ? 1 : -1, a = Math.sin(time * 9 + i * 2), high = i && up > 0.45, px = x + s * w * 0.3 + Math.sin(time * 0.5 + i * 2) * 16, py = high ? y - 14 : y + 44;
      add(y + 45 + i, () => {
        drawPerson(ctx, { x: px, y: py, vx: 0, vy: 0, fx: -s, fy: 0.4, walk: time * 9, moveAmt: 0.12, squash: Math.max(0, a) * 0.2, age: 9 + time, phase: i }, look, false);
        ctx.save(); ctx.translate(px - s * 15, py - 28); ctx.rotate(-s * (0.5 + a * 0.75)); box(ctx, '#8c5a2d', -2, -22, 4, 24, 2); box(ctx, '#5d6573', -8, -29, 16, 9, 3); ctx.restore();
      });
    });
    // A low fence in front.
    add(y + 62, () => {
      const k = elastic(this.t / 0.7);
      for (let i = 0; i <= 5; i++) box(ctx, '#fff6e6', x - w / 2 - 10 + i * (w + 14) / 5, y + 60 - 26 * k, 7, 28 * k, 2);
      ctx.save(); rr(ctx, x - w / 2 - 12, y + 60 - 22 * k, w + 24, 11, 4); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.clip();
      for (let i = 0; i < 14; i++) { ctx.fillStyle = '#f0803c'; ctx.beginPath(); const q = x - w / 2 - 20 + i * 24; ctx.moveTo(q, y + 60); ctx.lineTo(q + 10, y + 60); ctx.lineTo(q + 20, y + 36); ctx.lineTo(q + 10, y + 36); ctx.fill(); }
      ctx.restore();
      if (this.ready) this.ribbon(ctx, time);
    });
  }
  /** A red ribbon with a bow. When it is cut, both halves fall. */
  ribbon(c, time) {
    const { x, y, w } = this, k = clamp((this.cutT - 0.55) / 0.5, 0, 1), yy = y + 8, L = w / 2 + 6;
    c.strokeStyle = '#e8404a'; c.lineWidth = 13; c.lineCap = 'butt';
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * L, yy); c.quadraticCurveTo(x + s * L * 0.5, yy + 12 + k * 20, x + s * (4 + k * 50), yy + 6 + k * 46); c.stroke(); }
    if (k < 1) { const b = 1 + Math.sin(time * 4) * 0.05; c.save(); c.translate(x, yy + 6 + k * 30); c.scale(b, b); c.globalAlpha = 1 - k; for (const s of [-1, 1]) { c.fillStyle = '#ff6b6f'; c.beginPath(); c.ellipse(s * 17, -5, 17, 11, s * 0.35, 0, TAU); c.fill(); c.fillStyle = '#c92f3d'; c.beginPath(); c.ellipse(s * 15, -5, 8, 5, s * 0.35, 0, TAU); c.fill(); } disc(c, '#e8404a', 0, -3, 8); c.restore(); }
    if (this.cutT) { const o = this.cutT < 0.55 ? 0.6 - this.cutT * 0.5 : 0.05; c.save(); c.translate(x, yy - 24 + Math.min(1, this.cutT * 2) * 14); for (const s of [-1, 1]) { c.save(); c.rotate(s * o); box(c, '#dfe6ec', -2, -4, 5, 34, 2); disc(c, '#5a86c8', s * 5, -10, 8); disc(c, '#fff', s * 5, -10, 4); c.restore(); } c.restore(); }
  }
  /** The first loaf or plate goes to somebody who stands nearby. */
  first(f, type) {
    const who = [...f.customers.filter((c) => c.state !== 'leave'), f.player].sort((a, b) => dist(a.x, a.y, this.x, this.y) - dist(b.x, b.y, this.x, this.y))[0];
    if (!who || !type) return;
    f.send(type, this.x, this.y - 30, () => ({ x: who.x, y: who.y - 54 }), () => { who.squash = 1; f.world.float('♥', who.x, who.y - 88, '#f0607f', 26); f.sfx('pop', 6); }, { dur: 1, h: 90, s: 1.5, delay: 0.7 });
  }
}
/** The truck wears the color that the player picked. */
export const newSite = (pad, w) => Object.assign(new Site(pad), { tint: truckTint(w) });
