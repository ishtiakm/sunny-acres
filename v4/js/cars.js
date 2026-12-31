// Order cars: one turns in from the road, parks at the loading place and shows what it wants. Somebody carries the
// goods there, and they land in the open trunk one after the other. When it is full it pays at once. When the time is
// up it pays for what it got, and nobody is angry.

import { TAU, box, clamp, dist, drawIcon, label, pick, rand } from './entities.js';
import { CARS } from './rules.js';
import { LANE, Ride } from './vehicles.js';

const NEAR = LANE - 38;
/** The two places to park. The second one lies in Rose's back field. */
export const LOTS = [{ x: 1756, y: 1010 }, { x: 1962, y: 1010 }];
/** Where the lot lets cars through the front fence. */
export const GATE = (lot) => [lot.x - 86, lot.x + 86];
const TINTS = [['#2f6fae', '#5aa7e8'], ['#3f8a4d', '#7cc77f'], ['#c2447c', '#ff8fb5'], ['#cf8f0d', '#ffc93d'], ['#6a4bb0', '#9d7be0']];
/** How far behind the middle the trunk is. */
const REAR = { car: 58, van: 66, lorry: 104 };

/** One kind of goods that a car waits for. It takes deliveries like a crate at a machine. */
class Want {
  constructor(car, type, n, got = 0) { Object.assign(this, { car, type, needs: type, n, got, reach: 118 }); }
  get inX() { return this.car.x - REAR[this.car.kind] + 6; }
  get inY() { return this.car.y - 4; }
  get space() { return this.car.open ? this.n - this.got : 0; }
  accept(w, a, far) {
    const p = a.take(this.type);
    if (!p) return;
    const c = this.car, n = a.streak++;
    this.got++;
    if (a === w.player) c.byMe = (c.byMe || 0) + 1;
    w.send(this.type, p.x, p.y, () => ({ x: this.inX, y: this.inY - 34 }), () => { c.trunk.push(this.type); c.ride.bump = 1; w.sfx('pop', n, far ? 0.3 : 1); }, { h: 80 });
    if (c.wants.every((o) => o.got >= o.n)) c.full();
    if (a === w.player) w.world.hand.car(c);
  }
  /** Where the next piece can come from: a crate `m`, the shelf `s` or a field `p`. A helper who was not sent leaves shelves half full. */
  source(w, sent) {
    const t = this.type, m = w.machines.find((k) => k.makes === t), s = w.shelves[t], keep = sent ? 0 : Math.floor(s.cap / 2);
    if (!sent && s.count <= keep) return null;
    return s.count > keep ? 's' : m?.output > 0 ? 'm' : w.plots[t]?.ripeCount > 0 ? 'p' : null;
  }
}

class OrderCar {
  constructor(cars, o) {
    Object.assign(this, { cars, state: 'in', trunk: [], leg: 0, spot: 0, kind: 'car', tint: 0, left: 75, time: 75, t: 0 }, o);
    this.wants = o.wants.map((q) => new Want(this, q.type, q.n, q.got));
    this.ride = new Ride(this.kind, 0, NEAR, { tint: TINTS[this.tint % TINTS.length], icon: 'basket' });
    const lot = LOTS[this.spot];
    this.way = [{ x: lot.x - 210, y: NEAR }, { x: lot.x - 60, y: 1110 }, { x: lot.x, y: lot.y }];
    this.x = -160; this.y = NEAR;
    if (o.parked) { this.state = 'wait'; this.x = lot.x; this.y = lot.y; for (const q of this.wants) for (let i = 0; i < q.got; i++) this.trunk.push(q.type); }
    this.sync();
  }
  get open() { return this.state === 'wait' && this.left > 0; }
  get total() { return this.wants.reduce((a, o) => a + o.n, 0); }
  get got() { return this.wants.reduce((a, o) => a + o.got, 0); }
  sync() { const r = this.ride; r.x = this.x; r.y = this.y; r.state = this.state === 'wait' ? 'stop' : 'in'; }
  move(dt) {
    const to = this.way[0], slow = this.state === 'in' && this.way.length < 3, v = slow ? clamp(dist(this.x, this.y, this.way.at(-1).x, this.way.at(-1).y) * 1.8, 70, 330) : 470;
    if (!to) return true;
    const d = dist(this.x, this.y, to.x, to.y), s = Math.min(d, v * dt);
    if (d > 0.01) { this.x += (to.x - this.x) / d * s; this.y += (to.y - this.y) / d * s; }
    this.ride.wheel += s / 13;
    if (d <= s + 0.5) this.way.shift();
    return !this.way.length;
  }
  update(dt) {
    const W = this.cars.w, f = W.farm;
    this.t += dt; this.ride.bump = Math.max(0, this.ride.bump - dt * 5);
    if (this.state === 'in' && this.move(dt)) { this.state = 'wait'; this.t = 0; f.sfx('horn'); W.events.push({ type: 'carIn', wants: this.wants.map((o) => ({ type: o.type, n: o.n })), first: !W.marks.has('car') }); W.mark('car'); }
    else if (this.state === 'wait') { this.left -= dt; if (this.left <= 0) this.leave(); }
    else if (this.state === 'thanks' && this.t > 1.5) this.go();
    else if (this.state === 'out') this.move(dt);
    this.sync();
  }
  /** Everything is in: the horn, a wave, and the money at once. */
  full() {
    const W = this.cars.w, d = W.farm.today, secs = this.time - this.left, quick = this.left > this.time * CARS.quick, worth = this.value();
    const pay = Math.round(worth * (1 + CARS.pay)), tip = quick ? Math.max(1, Math.round(worth * CARS.tip)) : 0;
    this.state = 'thanks'; this.t = 0; this.ride.wave = 1;
    d.carsFull++; d.carFast = d.carFast ? Math.min(d.carFast, secs) : secs; d.carBig = Math.max(d.carBig, this.total);
    this.cars.earn(this, pay + tip);
    W.confetti(this.x, this.y - 70, 34); W.farm.sfx('horn');
    W.events.push({ type: 'carDone', pay, tip, secs });
  }
  value() { const f = this.cars.w.farm; return this.wants.reduce((a, o) => a + o.got * f.price(o.type), 0); }
  /** The time is up, or the sun goes down: it pays for what it got. No fine, nothing is taken away. */
  leave() {
    if (this.state === 'in') { this.go(); return; }
    if (this.state !== 'wait') return;
    const pay = this.value(), W = this.cars.w;
    this.left = 0;
    if (pay) { W.farm.today.carsPart++; this.cars.earn(this, pay); }
    W.events.push({ type: 'carLeft', pay, got: this.got, n: this.total });
    this.go();
  }
  go() { this.state = 'out'; this.t = 0; this.way = [{ x: this.x + 62, y: 1112 }, { x: this.x + 230, y: NEAR }, { x: 2900, y: NEAR }]; }
  /** The ring on the ground shows how long it still waits. */
  drawFloor(ctx) {
    if (this.state !== 'wait') return;
    const k = clamp(this.left / this.time, 0, 1), rx = REAR[this.kind] + 26, col = k > 0.5 ? '#35b35b' : k > 0.22 ? '#ffb01f' : '#e8503f';
    ctx.lineCap = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(this.x, this.y - 6, rx, 40, 0, 0, TAU); ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = col; ctx.beginPath(); ctx.ellipse(this.x, this.y - 6, rx, 40, 0, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.stroke();
  }
  draw(ctx, f) {
    this.ride.draw(ctx, f);
    // The open trunk: a box at the back, with everything that is in already.
    const x = this.x - REAR[this.kind] - 4, y = this.y - 6;
    box(ctx, '#7a4f2a', x - 20, y - 22, 42, 24, 5); box(ctx, '#c98a4c', x - 17, y - 19, 36, 18, 4);
    this.trunk.slice(-9).forEach((t, i) => drawIcon(ctx, t, x - 11 + (i % 3) * 12, y - 22 - Math.floor(i / 3) * 10, 0.7));
  }
  drawOver(ctx, time) {
    if (this.state !== 'wait' && this.state !== 'thanks') return;
    const list = this.state === 'thanks' ? [] : this.wants, w = Math.max(64, list.length * 74 + 14), x = this.x, y = this.y - (this.kind === 'lorry' ? 142 : 122) + Math.sin(time * 3) * 2;
    box(ctx, 'rgba(58,48,16,.2)', x - w / 2, y - 19, w, 46, 20); box(ctx, '#fff', x - w / 2, y - 23, w, 46, 20);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 9, y + 22); ctx.lineTo(x + 9, y + 22); ctx.lineTo(x, y + 34); ctx.fill();
    if (!list.length) { drawIcon(ctx, 'heart', x, y, 1.3); return; }
    list.forEach((o, i) => { const q = x - w / 2 + 28 + i * 74, n = o.n - o.got; drawIcon(ctx, o.type, q, y, 1.15); if (n) label(ctx, `${n}`, q + 29, y + 1, 22, '#4a3526'); else label(ctx, '✓', q + 29, y + 1, 22, '#23854a'); });
  }
  pack() { return this.state === 'wait' ? { spot: this.spot, kind: this.kind, tint: this.tint, left: this.left, time: this.time, wants: this.wants.map((o) => ({ type: o.type, n: o.n, got: o.got })) } : null; }
}

export class Cars {
  constructor(w) { this.w = w; this.list = []; this.next = rand(...CARS.first); }
  /** How many can wait at the same time. */
  get most() { return this.w.farm.fieldOpen && Object.keys(this.w.farm.shelves).length >= CARS.two ? 2 : 1; }
  /** The one that waits, with the least time left. */
  get waiting() { return this.list.filter((c) => c.open).sort((a, b) => a.left - b.left)[0] || null; }
  update(dt) {
    const w = this.w;
    for (const c of this.list) c.update(dt);
    this.list = this.list.filter((c) => c.state !== 'out' || c.x < 2800);
    if (!w.trading || w.guided || w.day < CARS.from || w.eventOn || w.dayLen - w.t < CARS.last) return;
    if (this.list.filter((c) => c.state !== 'out').length >= this.most || (this.next -= dt) > 0) return;
    this.next = rand(...CARS.gap);
    const spot = [0, 1].find((i) => !this.list.some((c) => c.spot === i && c.state !== 'out')), wants = this.wish();
    if (wants) this.list.push(this.make(spot, wants));
  }
  make(spot, wants) {
    const total = wants.reduce((a, o) => a + o.n, 0), time = Math.min((CARS.time + Math.max(0, total - CARS.small) * CARS.each) * (1 + this.w.farm.charm('patience')), this.w.dayLen - this.w.t - 4);
    return new OrderCar(this, { spot, wants, time, left: time, tint: Math.floor(rand(0, TINTS.length)), kind: total <= CARS.small ? 'car' : total <= CARS.van ? 'van' : 'lorry' });
  }
  /** What a car asks for: only what is there already, or what the farm can really make in that time. */
  wish() {
    const f = this.w.farm, types = Object.keys(f.shelves), most = clamp(CARS.base + types.length * CARS.goods + f.team.length * CARS.hands, 4, CARS.most);
    const can = (t) => { const m = f.machines.find((k) => k.makes === t); return f.shelves[t].count * 0.5 + (m ? m.output : f.plots[t]?.ripeCount || 0) + f.capacity(t) / this.w.dayLen * CARS.time * (m && m.lacks ? 0.05 : CARS.share); };
    const list = types.map((t) => ({ t, can: Math.floor(can(t)) })).filter((o) => o.can >= 2).map((o) => ({ ...o, by: o.can * rand(0.3, 1) })).sort((a, b) => b.by - a.by).slice(0, types.length < 3 ? 1 : types.length < 6 ? 2 : pick([2, 3, 3]));
    if (!list.length) return null;
    const goal = Math.round(rand(0.55, 1) * most);
    return list.map((o) => ({ type: o.t, n: clamp(Math.round(goal / list.length * rand(0.7, 1.3)), 2, Math.min(9, o.can)) }));
  }
  /** The money flies to the farmer and counts at once. */
  earn(c, n) {
    const w = this.w, f = w.farm;
    w.money += n; f.today.earned += n; f.today.carsPay += n; w.lv.earned += n;
    for (const o of c.wants) if (o.got) { f.today.sold[o.type] = (f.today.sold[o.type] || 0) + o.got; w.lv.sold[o.type] = (w.lv.sold[o.type] || 0) + o.got; }
    w.float(`+$${n}`, c.x, c.y - 150, '#23854a', 32);
    for (let i = 0; i < 9; i++) w.send('coin', c.x, c.y - 50, () => ({ x: w.player.x, y: w.player.y - 50 }), () => {}, { delay: i * 0.04, h: 90 });
  }
  /** Everything a car still waits for, as places to deliver to. */
  get wants() { return this.list.flatMap((c) => (c.open ? c.wants : [])); }
  /** What this helper can bring next, or null. `sent` ones may empty the shelves. */
  task(h, sent, only) {
    const f = this.w.farm; let best = null, top = 0;
    for (const o of only ? only.wants : this.wants) {
      const heading = f.workers.reduce((a, x) => a + (x !== h && x.task?.to === o ? Math.max(x.load, 3) : 0), 0), need = o.space - heading;
      if (need <= 0 || !o.source(f, sent)) continue;
      const v = 1 + need * 0.3 - o.car.left * 0.004;
      if (v > top) { top = v; best = { type: o.type, to: o, kind: 'shop', m: null, focused: true, sent }; }
    }
    return best;
  }
  /** Sends the nearest free helper to this car. Returns the helper, or null. */
  call(c) {
    const f = this.w.farm, free = f.team.filter((x) => !x.dayOff && !x.away && !x.driving && x.job?.k !== 'till' && x.job?.k !== 'angler' && x.sentTo !== c);
    const far = (x) => dist(x.x, x.y, c.x, c.y) + (x.load ? 700 : 0) + (x.atTill ? 1500 : 0) + (x.job?.k === 'stock' ? -300 : 0), h = free.sort((a, b) => far(a) - far(b))[0];
    if (!h || !c.open) return null;
    h.sentTo = c; h.happyT = Math.max(h.happyT, 0.8);
    if (!h.load) { h.release(); h.task = null; h.think = 0; }
    return h;
  }
  at(x, y) { return this.list.find((c) => c.state === 'wait' && Math.abs(x - c.x) < REAR[c.kind] + 24 && y > c.y - 172 && y < c.y + 42) || null; }
  /** Sunset. */
  close() { for (const c of this.list) c.leave(); this.next = rand(...CARS.first); }
  pack() { return this.list.map((c) => c.pack()).filter(Boolean); }
  load(list) {
    const f = this.w.farm, n = (v, m) => (Number.isFinite(v) ? clamp(v, 0, m) : 0);
    for (const s of Array.isArray(list) ? list.slice(0, 2) : []) {
      const wants = (Array.isArray(s?.wants) ? s.wants : []).filter((o) => f.shelves[o?.type] && n(o.n, 30) > 0).slice(0, 3).map((o) => ({ type: o.type, n: Math.floor(n(o.n, 30)), got: Math.floor(n(o.got, o.n)) }));
      if (!wants.length || !['car', 'van', 'lorry'].includes(s.kind) || !LOTS[s.spot] || (s.spot && !f.fieldOpen)) continue;
      this.list.push(new OrderCar(this, { spot: s.spot, kind: s.kind, tint: n(s.tint, 9), left: n(s.left, 600), time: Math.max(1, n(s.time, 600)), wants, parked: true }));
    }
  }
}
