// The small round plus signs beside every field, kitchen, shelf and the register: what could grow next.
// At most three of them shine at the same time, the ones that can be paid for now or very soon.

import { FONT, box, disc, elastic, label, scaled } from './entities.js';

const usd = (n) => `$${n.toLocaleString('en-US')}`;
/** Shines when this share of the price is there. */
const NEARLY = 0.6, MOST = 3;

export class Spots {
  constructor(farm) { Object.assign(this, { f: farm, list: [], wait: 0 }); }
  /** Where the sign of a building stands: beside it, never on a way that people walk. */
  place(key) {
    const f = this.f, b = f.building(key), k = f.kindOf(key);
    if (k === 'till') return [b.x + 114, b.y - 100];
    if (k === 'shelf') return [b.x - 82, b.y - 48];
    if (k === 'field') return [b.x + b.w / 2 - 24, b.y + b.h / 2 + 22];
    return k === 'house' ? [b.x + 4, b.y + 52] : [b.x - 60, b.y + 112];
  }
  /** What is still to pay for the next step. */
  left(key) { return this.f.cheapest(key); }
  update(dt) {
    const f = this.f, w = f.world;
    for (const s of this.list) s.age += dt;
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.4;
    if (w.guided) { this.list = []; return; }
    const old = Object.fromEntries(this.list.map((s) => [s.key, s])), miss = new Set(Object.values(f.signs).map((s) => s.key));
    this.list = f.keys().filter((k) => f.cheapest(k) && f.kindOf(k) !== 'dock').map((key) => { const [x, y] = this.place(key), left = this.left(key); return { ...(old[key] || { age: -Math.random() * 0.4 }), key, x, y, left, on: false, can: w.money >= left }; });
    // First what helps against a problem, then what can be paid for, then the cheapest.
    const near = this.list.filter((s) => w.money >= s.left * NEARLY).sort((a, b) => miss.has(b.key) - miss.has(a.key) || b.can - a.can || a.left - b.left);
    for (const s of near.slice(0, MOST)) s.on = true;
  }
  /** The sign under a finger, or null. */
  at(x, y, r) { let best = null, d = r; for (const s of this.list) { const q = Math.hypot(x - s.x, y - s.y) + (s.on ? 0 : 12); if (q < d) { d = q; best = s.key; } } return best; }
  draw(ctx) {
    const t = this.f.time;
    for (const s of this.list) {
      const k = elastic(s.age / 0.7) * (s.on ? 1 + Math.sin(t * 4 + s.x) * 0.04 : 0.72);
      if (k <= 0) continue;
      ctx.globalAlpha = s.on ? 1 : 0.5;
      scaled(ctx, s.x, s.y, k, k, () => {
        disc(ctx, 'rgba(58,48,16,.2)', s.x, s.y + 3, 21, 19); disc(ctx, '#fffaf0', s.x, s.y, 21, 19); disc(ctx, s.on && s.can ? '#3fb565' : s.on ? '#e0a63a' : '#b9ab90', s.x, s.y, 17, 15);
        box(ctx, '#fff', s.x - 9, s.y - 2.5, 18, 5, 2); box(ctx, '#fff', s.x - 2.5, s.y - 9, 5, 18, 2);
      });
      ctx.globalAlpha = 1;
      if (!s.on) continue;
      ctx.font = `800 14px ${FONT}`;
      const text = usd(s.left), w = text.length * 8.4 + 16;
      box(ctx, '#fffaf0', s.x - w / 2, s.y + 16, w, 21, 10); label(ctx, text, s.x, s.y + 27, 14, s.can ? '#23854a' : '#7a5b2c');
    }
  }
}
