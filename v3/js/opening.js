// The grand opening: Rose cuts a ribbon, the whole team and the town stand together, and somebody takes a photo.
// It is only for show. The farm waits meanwhile.

import { audio } from './audio.js';
import { HAIR, SHIRTS, SKINS, TAU, box, clamp, disc, drawPerson, pick, rand } from './entities.js';

/** Where it happens: the open floor in the middle of the market. */
export const STAGE = { x: 1312, y: 640, w: 640, h: 430 };
const CUT = 3.4, FLASH = 6.6, END = 8.8;
const COLORS = ['#e8503f', '#ffc93d', '#4fa3e0', '#7ac46f', '#ff8fb5', '#9d7be0'];
const body = (x, y, look, o = {}) => ({ x, y, vx: 0, vy: 0, fx: 0, fy: 0.5, walk: rand(0, 6), moveAmt: 0, squash: 0, age: 9, phase: rand(0, 6), look, ...o });

export class Opening {
  constructor(world, rose) {
    const f = world.farm, team = [world.player, ...f.workers];
    this.t = 0; this.cut = false; this.shot = false;
    this.rose = body(STAGE.x, 610, { ...rose }, { to: { x: STAGE.x, y: 676 } });
    // The team stands in front, the town behind it. Everybody walks to their place.
    const place = (i, n, y, gap) => ({ x: STAGE.x + (i - (n - 1) / 2) * gap, y });
    this.people = [this.rose];
    team.forEach((p, i) => { const side = i % 2 ? 1 : -1, k = Math.floor(i / 2) + 1; this.people.push(body(p.x, p.y, p.look, { to: { x: STAGE.x + side * k * 52, y: 676 } })); });
    for (let r = 0; r < 2; r++) { const n = 8 - r; for (let i = 0; i < n; i++) { const c = pick(SHIRTS), at = place(i, n, 622 - r * 46, 62), left = i < n / 2; this.people.push(body(left ? 930 : 1720, 560 + rand(-40, 220), { skin: pick(SKINS), hair: pick(HAIR), shirt: c, band: c, shoes: '#4e3527', bun: Math.random() < 0.3, long: Math.random() < 0.4, hat: Math.random() < 0.3 ? 'cap' : '' }, { to: at })); } }
    this.balloons = Array.from({ length: world.calm ? 6 : 16 }, (_, i) => ({ x: STAGE.x + rand(-330, 330), y: 760 + rand(0, 120), v: rand(38, 70), wait: rand(0, 5), c: COLORS[i % 6], p: rand(0, 6) }));
  }
  /** Ends the show at once, for whoever taps. The photo is taken all the same. */
  skip() { if (this.t > 0.6) this.t = Math.max(this.t, this.shot ? END : FLASH); }
  update(dt, world) {
    this.t += dt;
    for (const p of this.people) {
      const dx = p.to.x - p.x, dy = p.to.y - p.y, d = Math.hypot(dx, dy), v = Math.min(d, 260 * dt);
      p.age += dt;
      p.moveAmt = clamp(d / 12, 0, 1);
      if (d > 1) { p.x += dx / d * v; p.y += dy / d * v; p.walk += dt * 13; p.fx = dx / d * p.moveAmt; }
      else p.fx *= 0.9;
    }
    for (const b of this.balloons) if (this.t > b.wait) b.y -= b.v * dt;
    if (!this.cut && this.t >= CUT) { this.cut = true; audio.fanfare(); world.confetti(STAGE.x - 120, 640, 40); world.confetti(STAGE.x + 120, 640, 40); }
    if (!this.shot && this.t >= FLASH) { this.shot = true; world.events.push({ type: 'flash' }); }
    return this.t < END;
  }
  /** Everybody is drawn together with the farm, sorted by their feet. */
  collect(add, ctx) {
    const joy = this.cut;
    for (const p of this.people) {
      add(p.y, () => {
        const hop = joy && this.t < FLASH - 0.7 ? Math.abs(Math.sin(this.t * 8 + p.phase)) * 9 : 0;
        ctx.save(); ctx.translate(0, -hop);
        drawPerson(ctx, p, p.look, joy || p === this.rose && this.t > CUT - 0.8);
        ctx.restore();
      });
    }
    add(714, () => this.ribbon(ctx));
  }
  ribbon(c) {
    const y = 700, a = STAGE.x - 236, b = STAGE.x + 236, k = clamp((this.t - CUT) * 1.6, 0, 1);
    for (const x of [a, b]) {
      disc(c, 'rgba(60,50,20,.2)', x, y + 12, 24, 7); box(c, '#a86f3b', x - 5, y - 62, 10, 74, 4); disc(c, '#ffc93d', x, y - 66, 8);
      [[-13, -92, 0], [12, -98, 2], [0, -114, 4]].forEach(([dx, dy, i]) => { c.strokeStyle = 'rgba(90,80,60,.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - 62); c.lineTo(x + dx, y + dy + 14); c.stroke(); balloon(c, x + dx + Math.sin(this.t * 1.5 + i) * 2, y + dy, COLORS[i], 1); });
    }
    c.strokeStyle = '#e8503f'; c.lineWidth = 11; c.lineCap = 'round';
    if (k < 1) {
      const m = STAGE.x, gap = k * 150;
      c.beginPath(); c.moveTo(a, y - 48); c.quadraticCurveTo((a + m) / 2 - gap / 2, y - 34 + k * 60, m - gap, y - 34 + k * 46); c.stroke();
      c.beginPath(); c.moveTo(b, y - 48); c.quadraticCurveTo((b + m) / 2 + gap / 2, y - 34 + k * 60, m + gap, y - 34 + k * 46); c.stroke();
      if (!k) for (const s of [-1, 1]) { c.fillStyle = '#c93b2c'; c.beginPath(); c.ellipse(m + s * 17, y - 38, 17, 10, s * 0.4, 0, TAU); c.fill(); }
      if (!k) disc(c, '#ffc93d', m, y - 36, 8);
    }
  }
  drawOver(c) { for (const b of this.balloons) if (this.t > b.wait) { const x = b.x + Math.sin(this.t * 1.2 + b.p) * 10; c.strokeStyle = 'rgba(90,80,60,.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, b.y + 18); c.quadraticCurveTo(x + 6, b.y + 34, x, b.y + 48); c.stroke(); balloon(c, x, b.y, b.c, 1.25); } }
}
function balloon(c, x, y, col, s) { disc(c, col, x, y, 12 * s, 15 * s); disc(c, 'rgba(255,255,255,.45)', x - 4 * s, y - 6 * s, 3 * s, 4.5 * s); c.fillStyle = col; c.beginPath(); c.moveTo(x, y + 14 * s); c.lineTo(x - 4 * s, y + 20 * s); c.lineTo(x + 4 * s, y + 20 * s); c.fill(); }
