// The small round plus signs beside every field, kitchen, shelf and the register: what could grow next.
// At most three of them shine at the same time, the ones that can be paid for now or very soon.
// Whoever stands still on one pays for it, coin after coin. What was paid stays in.

import { FONT, box, disc, elastic, label, rand, scaled } from './entities.js';

const usd = (n) => `$${n.toLocaleString('en-US')}`;
/** Shines when this share of the price is there. */
const NEARLY = 0.6, MOST = 3;
/** Only somebody who really stands still pays: this many seconds, with nothing else to do. */
export const STILL = 0.5;

/** Coins fly out of the player's pocket into something that costs money. Returns how much went in during this step. */
export function pour(w, s, x, y, cost, left, dt) {
  const p = w.player;
  s.acc = (s.acc || 0) + dt * cost / Math.min(3.2, Math.max(1.1, 0.9 + cost / 500));
  const n = Math.min(Math.floor(s.acc), w.money, left);
  s.acc -= Math.floor(s.acc);
  if (n) w.world.spend(n);
  if ((s.coinT = (s.coinT || 0) - dt) <= 0) { s.coinT = 0.05; w.send('coin', p.x + rand(-8, 8), p.y - 34, { x: x + rand(-22, 22), y: y + rand(-12, 12) }, () => {}, { dur: 0.34, h: 56, s: 0.72 }); }
  w.sfx('tick', 1 - (left - n) / cost);
  return n;
}

export class Spots {
  constructor(farm) { Object.assign(this, { f: farm, list: [], wait: 0 }); }
  /** Where the sign of a building stands: beside it, never on a way that people walk. */
  place(key) {
    const f = this.f, b = f.building(key), k = f.kindOf(key);
    if (k === 'till') return [b.x + 114, b.y - 100];
    if (k === 'shelf') return [b.x - 82, b.y - 48];
    // The orchard lies right at the front fence, so its sign stands beside it.
    if (k === 'field' && b.y + b.h / 2 > 1040) return [b.x + b.w / 2 + 34, b.y + b.h / 2 - 74];
    if (k === 'field') return [b.x + b.w / 2 - 24, b.y + b.h / 2 + 22];
    if (k === 'table') return [b.x + 66, b.y + 40];
    if (k === 'pass') return [b.x - 150, b.y + 26];
    if (b.station) return [b.x + 4, b.y + 100];
    if (k === 'store') return [b.x + 4, b.y + 176];
    return k === 'house' ? [b.x + 4, b.y + 52] : [b.x - 60, b.y + 112];
  }
  update(dt) {
    const f = this.f, w = f.world, p = w.player;
    for (const s of this.list) s.age += dt;
    if ((this.wait -= dt) <= 0) this.sort();
    // Whoever stands still on a sign pays for it.
    let on = null, d = 34;
    for (const s of this.list) { const q = Math.hypot(p.x - s.x, p.y - s.y); if (q < d) { d = q; on = s; } }
    if (this.on !== on?.key) { this.on = on?.key; this.asked = false; }
    for (const s of this.list) s.here = s === on;
    // After a step is finished the next one waits until the player has walked away once.
    if (this.done) { const [x, y] = this.place(this.done); if (w.errand || Math.hypot(p.x - x, p.y - y) > 40) this.done = null; }
    if (!on || this.done === on.key || p.stillT < STILL) return;
    const id = f.nextUp(on.key);
    if (!id) { if (!this.asked) { this.asked = true; w.events.push({ type: 'choose', key: on.key }); } return; }
    const cost = f.upCost(on.key, id), left = cost - (f.upPaid[on.key] || 0);
    if (w.money > 0 && left > 0) f.upPaid[on.key] = (f.upPaid[on.key] || 0) + pour(f, this, on.x, on.y, cost, left, dt);
    on.left = Math.max(0, cost - (f.upPaid[on.key] || 0));
    if (!on.left) { f.finishUp(on.key, id); this.list = this.list.filter((s) => s !== on); this.wait = 1.6; this.done = on.key; }
  }
  /** Decides which signs shine. */
  sort() {
    const f = this.f, w = f.world;
    this.wait = 0.4;
    if (w.guided) { this.list = []; return; }
    const old = Object.fromEntries(this.list.map((s) => [s.key, s])), miss = new Set(Object.values(f.signs).map((s) => s.key));
    this.list = f.keys().filter((k) => f.cheapest(k) !== null && f.kindOf(k) !== 'dock' && !f.building(k).work).map((key) => { const [x, y] = this.place(key), left = f.cheapest(key); return { ...(old[key] || { age: -Math.random() * 0.4 }), key, x, y, left, part: (f.upPaid[key] || 0) / (left + (f.upPaid[key] || 0)), on: false, can: w.money >= left }; });
    // First what helps against a problem, then what can be paid for, then the cheapest.
    const near = this.list.filter((s) => w.money >= s.left * NEARLY).sort((a, b) => miss.has(b.key) - miss.has(a.key) || b.can - a.can || a.left - b.left);
    for (const s of near.slice(0, MOST)) s.on = true;
  }
  /** The sign under a finger, or null. */
  at(x, y, r) { let best = null, d = r; for (const s of this.list) { const q = Math.hypot(x - s.x, y - s.y) + (s.on ? 0 : 12); if (q < d) { d = q; best = s.key; } } return best; }
  draw(ctx) {
    const f = this.f, t = f.time;
    for (const s of this.list) {
      // Signs that cannot be paid for yet show up only near the player, so the market stays easy to read.
      if (!s.on && !s.here && f.def.terrace && Math.hypot(f.player.x - s.x, f.player.y - s.y) > 130) continue;
      const lit = s.on || s.here, k = elastic(s.age / 0.7) * (s.here ? 1.35 : s.on ? 1 + Math.sin(t * 4 + s.x) * 0.04 : 0.72);
      if (k <= 0) continue;
      ctx.globalAlpha = lit ? 1 : 0.5;
      scaled(ctx, s.x, s.y, k, k, () => {
        disc(ctx, 'rgba(58,48,16,.2)', s.x, s.y + 3, 21, 19); disc(ctx, '#fffaf0', s.x, s.y, 21, 19); disc(ctx, lit && s.can ? '#3fb565' : lit ? '#e0a63a' : '#b9ab90', s.x, s.y, 17, 15);
        const part = s.here && f.upPaid[s.key] ? f.upPaid[s.key] / (f.upPaid[s.key] + s.left) : s.part;
        if (part > 0) { ctx.save(); ctx.beginPath(); ctx.ellipse(s.x, s.y, 17, 15, 0, 0, 7); ctx.clip(); ctx.fillStyle = '#ffd04a'; ctx.fillRect(s.x - 18, s.y + 15 - 30 * part, 36, 30 * part + 1); ctx.restore(); }
        box(ctx, '#fff', s.x - 9, s.y - 2.5, 18, 5, 2); box(ctx, '#fff', s.x - 2.5, s.y - 9, 5, 18, 2);
      });
      ctx.globalAlpha = 1;
      if (!lit) continue;
      const id = f.nextUp(s.key), name = s.here ? (id ? f.option(s.key, id).name : 'Choose one of two') : '', text = `${name && id ? `${name}: ` : ''}${id || !name ? usd(s.left) : name}`;
      ctx.font = `800 14px ${FONT}`;
      const w = ctx.measureText(text).width + 18, y = s.y + (s.here ? 22 : 16);
      box(ctx, '#fffaf0', s.x - w / 2, y, w, 21, 10); label(ctx, text, s.x, y + 11, 14, s.can ? '#23854a' : '#7a5b2c');
    }
  }
}
