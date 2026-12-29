// Big orders and deliveries, out in the open: the loading bay beside the road, the customers who
// come to pick up what they ordered, and the van that brings extra crates. World inherits from Orders.
// All of it is only for show: money and goods count at once, so nothing is lost on a reload.

import { box, clamp, disc, drawIcon, drawPerson, label, shadow, sprite } from './entities.js';
import { Plans } from './sea.js';
import { LANE, Ride } from './vehicles.js';

export const YARD = { x: 760, y: 1028 };
const NEAR_LANE = LANE - 38, PIER = { x: 118, y: 872 };

/** What each customer drives. Big orders need something bigger. */
const DRIVES = {
  'Hotel Rosa': { kind: 'van', tint: ['#b8476b', '#ef7fa0'], icon: 'heart' },
  'The sailing club': { kind: 'boat', tint: ['#2f5f9c', '#fffaf0'], icon: 'star' },
  'Sunset Cruises': { kind: 'van', tint: ['#c9641f', '#f59a35'], icon: 'sun' },
  'The beach school': { kind: 'bus', tint: ['#cf8f0d', '#ffc93d'], icon: 'bus' },
  'Cafe Flamingo': { kind: 'food', tint: ['#c2447c', '#ff8fb5'], icon: 'juice' },
  'The lighthouse': { kind: 'van', tint: ['#a93a2b', '#e8503f'], icon: 'star' },
};
export function driveFor(who, n) {
  const d = DRIVES[who] || { kind: 'van', tint: ['#2f7f96', '#57b3bf'], icon: 'gift' }, size = n >= 32 ? 2 : n >= 18 ? 1 : 0;
  return { ...d, size, kind: d.kind === 'boat' ? 'boat' : size === 2 ? 'trailer' : size && d.kind !== 'bus' ? 'lorry' : d.kind, sign: who.replace('The ', '').toUpperCase() };
}

/** A sailing boat that comes to the pier. It behaves like a Ride. */
class Sailer {
  constructor(o) { Object.assign(this, { kind: 'boat', o, x: -190, y: PIER.y + 74, state: 'in', t: 0, bump: 0, wave: 0, s: [1, 1.2, 1.45][o.size] }); }
  get stopped() { return this.state === 'stop'; }
  get gone() { return this.state === 'gone'; }
  get stop() { return PIER.x; }
  get door() { return { x: this.x, y: this.y - 26 }; }
  leave(wave = 0) { this.wave = wave; this.state = 'out'; this.t = 0; }
  update(dt) {
    this.t += dt; this.bump = Math.max(0, this.bump - dt * 5);
    if (this.state === 'in') { this.x += clamp((PIER.x - this.x) * 1.5, 55, 170) * dt; if (this.x >= PIER.x - 1) { this.state = 'stop'; this.t = 0; } }
    else if (this.state === 'out') { this.x -= Math.min(170, 40 + this.t * 70) * dt; if (this.x < -260) this.state = 'gone'; }
  }
  draw(ctx, w) {
    const { x, s, o } = this, t = w.time, y = this.y + Math.sin(t * 1.7) * 2.5, dir = this.state === 'out' ? -1 : 1;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.4) * 0.03); ctx.scale(dir * s, s * (1 - this.bump * 0.05));
    sprite(ctx, `sailer|${o.tint[0]}`, 0, 0, -76, -132, 152, 152, (c) => {
      disc(c, 'rgba(20,70,110,.25)', 0, 12, 64, 9);
      c.fillStyle = o.tint[1]; c.beginPath(); c.moveTo(-62, -14); c.lineTo(66, -18); c.quadraticCurveTo(54, 15, 36, 15); c.lineTo(-40, 15); c.quadraticCurveTo(-58, 8, -62, -14); c.fill();
      c.fillStyle = o.tint[0]; c.beginPath(); c.moveTo(-59, -3); c.lineTo(62, -7); c.lineTo(59, 1); c.lineTo(-56, 4); c.fill();
      box(c, '#7a5636', -5, -126, 5, 112, 2); c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(3, -122); c.quadraticCurveTo(58, -70, 50, -28); c.lineTo(3, -24); c.fill(); c.fillStyle = o.tint[0]; c.beginPath(); c.moveTo(-8, -112); c.quadraticCurveTo(-46, -64, -44, -28); c.lineTo(-8, -26); c.fill();
      drawIcon(c, 'star', 22, -56, 1.1); box(c, '#ffc93d', -3, -131, 18, 9, 2);
    }, false);
    ctx.restore();
    const px = x - 34 * dir * s;
    ctx.save(); ctx.translate(px, y - 8 * s); ctx.scale(0.62, 0.62);
    drawPerson(ctx, { x: 0, y: 0, vx: 0, vy: 0, fx: 0.4 * dir, fy: 0.4, walk: 0, moveAmt: 0, squash: 0, age: 9 + t, phase: 1 }, { skin: '#f3c398', hair: '#e0b04a', shirt: '#fff', apron: o.tint[0], shoes: '#4e3527', hat: 'cap', band: o.tint[0] }, this.wave > 0);
    ctx.restore();
  }
}

/** The place where a big order grows on a pallet. Workers and machines deliver here like to a kitchen. */
export class Yard {
  constructor(world) { Object.assign(this, { world, inX: YARD.x - 8, inY: YARD.y - 86, incoming: 0, air: 0, bump: 0, show: null }); }
  get order() { return this.world.contract; }
  get needs() { return this.order?.type || null; }
  get count() { return this.order?.got || 0; }
  set count(v) { const c = this.order; if (!c) return; if (v > c.n) this.world.farm.putBack(c.type); c.got = Math.min(c.n, v); if (c.got >= c.n) this.world.fulfil(); }
  get space() {
    const c = this.order, s = c && this.world.farm.shelves[c.type];
    return c && (c.first || !s || s.count >= s.cap * 0.5) ? Math.max(0, c.n - c.got - this.incoming) : 0;
  }
  accept(w, a, far) {
    const type = this.needs, p = type && a.take(type);
    if (!p) return;
    const n = a.streak++;
    this.incoming++;
    w.send(type, p.x, p.y, { x: YARD.x, y: YARD.y - 40 }, () => { this.incoming--; if (this.needs === type) this.count++; else w.putBack(type); this.bump = 1; w.sfx('pop', n, far ? 0.18 : 1); });
  }
  /** Goods that were on their way to the shelf fly on to the pallet. */
  hop(type, x, y, delay = 0) { this.air++; this.world.send(type, x, y, { x: YARD.x, y: YARD.y - 40 }, () => { this.air--; this.bump = 1; }, { dur: 0.85, h: 150, delay }); }
  update(dt) { this.bump = Math.max(0, this.bump - dt * 6); }

  /* What stands on the pallet: the order that is picked up right now, or the one that is being packed. */
  get pile() {
    const p = this.show, c = this.order;
    if (p) return { who: p.who, type: p.type, n: p.n, got: p.left, done: true };
    return c && { who: c.who, type: c.type, n: c.n, got: Math.max(0, c.got - this.air), late: c.until === this.world.day };
  }
  drawFloor(ctx) {
    const { x, y } = YARD;
    sprite(ctx, 'yard', x, y, -100, -66, 200, 112, (c) => {
      box(c, '#b8ae98', -92, -56, 184, 94, 12); box(c, '#cfc6b2', -89, -53, 178, 88, 10);
      c.setLineDash([12, 9]); c.lineWidth = 4; c.strokeStyle = '#f2b33d'; c.strokeRect(-78, -42, 156, 66); c.setLineDash([]);
      label(c, 'LOADING BAY', 0, 30, 12, '#8a7f68');
    });
  }
  collect(add, ctx) {
    const { x, y } = YARD, o = this.pile;
    add(y + 14, () => {
      sprite(ctx, 'pallet', x, y, -76, -10, 152, 28, (c) => { shadow(c, 0, 12, 70, 6); box(c, '#a5753f', -70, 4, 140, 9, 2); for (let i = 0; i < 5; i++) box(c, '#c99a63', -70 + i * 29, -4, 24, 10, 2); });
      if (!o) return;
      const slots = Math.min(12, o.n), each = o.n / slots, cols = Math.min(4, slots), b = this.bump * 0.05;
      ctx.save(); ctx.translate(x, y); ctx.scale(1 + b, 1 - b);
      for (let i = 0; i < slots; i++) {
        const cx = (i % cols - (cols - 1) / 2) * 33, cy = -Math.floor(i / cols) * 25, k = clamp((o.got - i * each) / each, 0, 1);
        if (k >= 1) sprite(ctx, `crate|${o.type}`, cx, cy, -18, -28, 36, 32, (c) => { box(c, '#a86f3b', -15, -23, 30, 24, 4); box(c, '#d9a05f', -13, -21, 26, 20, 3); box(c, '#c48a4a', -13, -12, 26, 2, 0); drawIcon(c, o.type, 0, -13, 0.78); });
        else {
          ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(120,84,44,.6)'; ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.roundRect(cx - 14, cy - 22, 28, 22, 4); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
          if (k > 0) { box(ctx, '#a86f3b', cx - 15, cy - 1 - 22 * k, 30, 24 * k, 3); box(ctx, '#d9a05f', cx - 13, cy + 1 - 22 * k, 26, 20 * k, 2); }
        }
      }
      ctx.restore();
      // The customer's sign.
      const name = o.who.replace(/^The (.)/, (m, a) => a.toUpperCase()), W = Math.max(92, name.length * 9.6 + 36), top = y - Math.ceil(slots / cols) * 25 - 44, tint = driveFor(o.who, 1).tint[0];
      box(ctx, '#8c5a2d', x - 84, top + 10, 5, y - top - 4, 2);
      box(ctx, '#fff', x - 92, top - 14, W, 28, 8); box(ctx, tint, x - 89, top - 11, W - 6, 22, 6); drawIcon(ctx, o.type, x - 76, top, 0.66); label(ctx, name, x - 92 + W / 2 + 10, top + 1, 14, '#fff');
      if (!o.done) { box(ctx, o.late ? '#d9594a' : '#3d2b20', x + 36, y + 8, 56, 26, 13); label(ctx, `${Math.floor(o.got)}/${o.n}`, x + 64, y + 22, 15, '#fff'); }
    });
  }
}

export class Orders extends Plans {
  setupOrders() {
    this.yard = this.has('contracts') ? new Yard(this) : null;
    this.road = [];                  // what comes next on the near lane
    this.visit = null;               // what is there right now
  }
  /** Extra crates of a type that a van still has on board. */
  coming(type) { return [this.visit, ...this.road].reduce((a, v) => a + (v?.goods?.filter((t) => t === type).length || 0), 0); }
  /** A van brings goods to the shelves: { fish: 10 }. */
  deliver(list) { this.road.unshift({ goods: Object.entries(list).flatMap(([t, n]) => Array(n).fill(t)) }); }
  /** Whether a customer is still on the way or loading. */
  get pickingUp() { return !!this.visit?.who || this.road.some((v) => v.who); }

  packs(type, shelf) {
    if (!super.packs(type, shelf)) return false;
    this.yard?.hop(type, shelf.x, shelf.y - 20);
    return true;
  }
  packShelf() {
    const c = this.contract, s = c && this.farm.shelves[c.type], n = c?.got;
    super.packShelf();
    if (s && this.yard) for (let i = 0; i < c.got - n; i++) this.yard.hop(c.type, s.x - 40 + (i % 5) * 20, s.y - 16, i * 0.05);
  }
  fulfil() {
    const c = this.contract;
    super.fulfil();
    this.fetch(c, true);
  }
  contractNight() {
    const c = this.contract;
    super.contractNight();
    if (!c || this.contract) return;
    this.fetch(c, false);
    const s = this.farm.shelves[c.type];     // what was packed goes back to the shelf
    if (s && (c.type !== 'fish' || this.farm.perk('ice'))) s.back = Math.min(60, s.back + c.got);
  }
  /** The customer comes for an order, or leaves with an empty van. */
  fetch(c, ok) {
    if (!this.yard) return;
    const v = { who: c.who, type: c.type, n: c.n, pay: c.pay, ok, left: ok ? c.n : 0 };
    this.road.push(v);
    if (ok && !this.yard.show) this.yard.show = v;
  }
  updateRoad(dt) {
    this.yard?.update(dt);
    const v = this.visit, f = this.farm;
    if (!v) { if (this.road.length && this.t > 0.6 && !this.rides.some((r) => r.near && r.x < 1500)) this.arrive(this.road.shift()); return; }
    const r = v.ride;
    if (!r.stopped) return;
    v.t = (v.t || 0) - dt;
    if (v.t > 0) return;
    if (v.goods) {
      if (v.goods.length) { const t = v.goods.shift(), s = f.shelves[t]; v.t = v.pace; if (s) { r.bump = 1; s.coming = (s.coming || 0) + 1; this.send(t, r.door.x, r.door.y, { x: s.x + 77, y: s.y }, () => { s.coming--; s.back++; f.sfx('pop', s.back % 12, 0.5); }, { dur: 0.8, h: 150 }); } return; }
    } else if (v.ok) {
      if (!v.honk) { v.honk = true; f.sfx('horn'); v.t = 0.45; return; }
      if (v.left > 0) {
        const n = Math.min(v.left, Math.ceil(v.n / 12));
        v.left -= n; v.t = 0.13;
        this.send(v.type, YARD.x, YARD.y - 40, r.door, () => { r.bump = 1; f.sfx('pop', v.left % 12); }, { dur: 0.6, h: 110, s: 1.35 });
        return;
      }
      if (!v.paid) { v.paid = true; v.t = 0.75; this.coins(r.door.x, r.door.y - 20, 22); f.sfx('cash', 5); this.float(`+$${v.pay}`, YARD.x, YARD.y - 130, '#2f9e55', 30); return; }
      f.sfx('horn');
    } else if (!v.sad) { v.sad = true; v.t = 1.3; f.sfx('sad'); this.float(':(', r.x, r.y - 110, '#c94a38', 30); return; }
    r.leave(v.goods || v.ok ? 1 : 0);
    this.visit = null;
    if (this.yard?.show === v) this.yard.show = this.road.find((x) => x.ok) || null;
  }
  arrive(v) {
    const f = this.farm;
    if (v.goods) {
      const types = [...new Set(v.goods)], x = types.reduce((a, t) => a + (f.shelves[t]?.x || 1300), 0) / types.length;
      v.pace = Math.min(0.11, 1.8 / v.goods.length);
      v.ride = new Ride('van', Math.min(1500, x + 40), NEAR_LANE, { tint: ['#3f8a4d', '#7cc77f'], icon: 'basket' });
    } else {
      const d = driveFor(v.who, v.n);
      v.ride = d.kind === 'boat' && f.bay ? new Sailer(d) : new Ride(d.kind, YARD.x + (d.kind === 'bus' ? 30 : 60), NEAR_LANE, d);
    }
    v.ride.near = v.ride.kind !== 'boat';
    this.visit = v;
    this.rides.push(v.ride);
    const boat = v.ride.kind === 'boat';
    this.events.push({ type: 'road', ride: v.ride, at: boat ? { x: PIER.x + 90, y: PIER.y } : { x: v.goods ? v.ride.stop : YARD.x + 20, y: 1120, road: true } });
  }
  /** Closing time: whatever is still on board is put on the shelves. */
  clearRoad() {
    for (const v of [this.visit, ...this.road]) for (const t of v?.goods?.splice(0) || []) { const s = this.farm.shelves[t]; if (s) { if (s.count < s.cap) s.count++; else s.back++; } }
    this.road = this.road.filter((v) => v.who);
  }
}
