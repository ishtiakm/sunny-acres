// What makes each later farm different: trucks with deadlines, busloads of hurried shoppers,
// a well for the drought, and the landmarks that go with them.

import { TAU, rr, clamp, rand, pick, box, disc, shadow, label, scaled, sprite, drawIcon, Customer } from './entities.js';

const STOP_X = 1365, LANE_Y = 1214;
const roll = (v, to, dt) => v + Math.min(460, Math.abs(to - v) * 2.4 + 26) * dt;

/** One product on a truck's order. Works like any other drop-off point. */
class OrderLine {
  constructor(truck, needs, n, x) { Object.assign(this, { truck, needs, n, got: 0, incoming: 0, inX: x, inY: 1034, reach: 84 }); }
  get space() { return this.truck.state === 'wait' ? this.n - this.got - this.incoming : 0; }
  accept(w, a, far) {
    const p = a.take(this.needs);
    if (!p) return;
    this.incoming++;
    const n = a.streak++;
    w.send(this.needs, p.x, p.y, { x: this.truck.x - 34 + rand(-18, 18), y: LANE_Y - 50 }, () => { this.incoming--; this.got++; this.truck.bump = 1; w.sfx('pop', n, far ? 0.18 : 1); }, { h: 80, dur: 0.42 });
  }
}

export class Truck {
  constructor(w) { Object.assign(this, { stop: w.ox + STOP_X, x: -9999, state: 'gone', t: 6, left: 0, time: 1, lines: [], bump: 0, wheel: 0 }); }

  update(dt, w) {
    this.bump = Math.max(0, this.bump - dt * 5);
    const x0 = this.x;
    this[this.state](dt, w);
    if (this.state !== 'gone') this.wheel += (this.x - x0) / 14;
  }
  gone(dt, w) {
    this.t -= dt;
    if (this.t > 0) return;
    const types = Object.keys(w.shelves), a = pick(types), b = pick(types.filter((k) => k !== a));
    const size = 4 + Math.min(5, Math.floor(w.stats.trucks / 2));
    this.lines = [[a, size]].concat(b && w.stats.trucks ? [[b, Math.ceil(size * 0.7)]] : []).map(([k, n]) => new OrderLine(this, k, n, this.stop));
    this.time = this.left = 62 + this.lines.reduce((s, l) => s + l.n, 0) * 3.5;
    this.x = this.stop - 1100;
    this.state = 'come';
    w.toast('A truck is on its way!');
    w.sfx('horn');
  }
  come(dt) { this.x = roll(this.x, this.stop, dt); if (this.x >= this.stop - 2) this.state = 'wait'; }
  wait(dt, w) {
    this.left -= dt;
    if (this.lines.some((l) => l.incoming)) return;
    const full = this.lines.every((l) => l.got >= l.n);
    if (!full && this.left > 0) return;
    const worth = this.lines.reduce((s, l) => s + l.got * w.price(l.needs), 0);
    if (full) { w.stats.trucks++; w.toast(`Truck filled! +$${Math.round(worth * 1.6).toLocaleString('en-US')}`); w.confetti(this.x, LANE_Y - 60, 26); w.sfx('upgrade'); }
    else w.toast('The truck could not wait any longer');
    if (worth) { const pay = Math.round(full ? worth * 1.6 : worth); w.today.earned += pay; w.cash.pay(w, pay, this.x, LANE_Y - 60); }
    this.lines = [];
    this.state = 'go';
  }
  go(dt) { this.x += clamp((this.x - this.stop) * 1.6 + 40, 40, 480) * dt; if (this.x > this.stop + 1100) { this.state = 'gone'; this.t = rand(30, 50); } }

  status() {
    if (this.state === 'wait') return `Truck waiting: ${Math.max(0, Math.ceil(this.left))}s`;
    return this.state === 'come' ? 'A truck is arriving' : '';
  }
  drawFloor(ctx, w) {
    const x = this.stop, y = 1034, on = this.state === 'wait';
    sprite(ctx, `dock|${on}`, x, y, -106, -44, 212, 88, (c) => {
      c.fillStyle = on ? 'rgba(46,196,214,.42)' : 'rgba(46,196,214,.2)'; rr(c, -98, -36, 196, 72, 16); c.fill();
      c.setLineDash([16, 10]); c.lineWidth = 5; c.strokeStyle = on ? '#fff' : '#22b8cc'; c.stroke();
    });
    label(ctx, 'LOAD', x, y + 1, 30, '#fff', '#1f7f95', 7);
  }
  collect(add, ctx) {
    if (this.state === 'gone') return;
    add(LANE_Y + 4, () => {
      const { x } = this, b = 1 + this.bump * 0.03;
      shadow(ctx, x, LANE_Y + 2, 84, 11, 0.26);
      scaled(ctx, x, LANE_Y, b, 2 - b, () => {
        this.lines.forEach((l, k) => { for (let i = 0; i < Math.min(l.got, 8); i++) drawIcon(ctx, l.needs, x - 64 + (i % 4) * 13 + k * 8, LANE_Y - 48 - Math.floor(i / 4) * 10 - k * 8, 0.9); });
        sprite(ctx, 'truck', x, LANE_Y, -84, -80, 170, 84, paintTruck);
        wheels(ctx, [x - 48, x + 46], this.wheel);
      });
    });
  }
  drawOverlay(ctx) {
    if (this.state !== 'wait') return;
    const W = this.lines.length * 78 + 14, x = this.x, y = LANE_Y - 122, k = clamp(this.left / this.time, 0, 1);
    box(ctx, 'rgba(58,48,16,.2)', x - W / 2, y - 23, W, 54, 16); box(ctx, '#fff', x - W / 2, y - 26, W, 54, 16);
    this.lines.forEach((l, i) => { const lx = x - W / 2 + 24 + i * 78; drawIcon(ctx, l.needs, lx, y - 6, 1.1); label(ctx, `${l.got}/${l.n}`, lx + 34, y - 4, 16, l.got >= l.n ? '#23854a' : '#4a3526'); });
    box(ctx, '#e8dcc6', x - W / 2 + 10, y + 14, W - 20, 7, 3.5); box(ctx, k < 0.3 ? '#e8503f' : '#35b35c', x - W / 2 + 10, y + 14, Math.max(7, (W - 20) * k), 7, 3.5);
  }
}

export class Bus {
  constructor(w) { Object.assign(this, { stop: w.ox + STOP_X, x: -9999, state: 'gone', t: 45, n: 0, out: 0, ok: 0, bad: 0, busy: false, gap: 0, wheel: 0 }); }
  update(dt, w) {
    const x0 = this.x;
    this[this.state](dt, w);
    if (this.state !== 'gone') this.wheel += (this.x - x0) / 14;
  }
  gone(dt, w) {
    if (this.busy) return;                 // the last load is still shopping
    const before = this.t;
    this.t -= dt;
    if (before > 12 && this.t <= 12) w.toast('A bus is coming: fill the shelves!');
    if (this.t > 0) return;
    Object.assign(this, { state: 'come', x: this.stop - 1100, n: 6 + Math.min(4, w.stats.buses), out: 0, ok: 0, bad: 0, busy: true });
    w.sfx('horn');
  }
  come(dt) { this.x = roll(this.x, this.stop, dt); if (this.x >= this.stop - 2) this.state = 'unload'; }
  unload(dt, w) {
    this.gap -= dt;
    if (this.gap > 0) return;
    this.gap = 0.32;
    if (this.out < this.n) { this.out++; w.customers.push(new Customer(w, this.x + 60, 1146, true)); }
    else this.state = 'go';
  }
  go(dt) { this.x += clamp((this.x - this.stop) * 1.6 + 40, 40, 480) * dt; if (this.x > this.stop + 1100) this.state = 'gone'; }
  /** The market closed: nobody from the bus is left. */
  reset() { if (this.busy) Object.assign(this, { busy: false, state: 'gone', t: 45 }); }
  /** Called once for every bus shopper, served or not. */
  result(w, ok) {
    if (ok) this.ok++; else this.bad++;
    if (this.ok + this.bad < this.n) return;
    this.busy = false;
    this.t = 55;
    if (this.ok >= Math.ceil(this.n * 0.7)) {
      w.stats.buses++;
      const tip = Math.round(w.k * 25);
      w.toast(`Happy bus! ${this.ok} of ${this.n} served, +$${tip.toLocaleString('en-US')} tip`);
      w.today.earned += tip;
      w.cash.pay(w, tip, w.register.x + 90, w.register.y);
      w.sfx('upgrade');
    } else w.toast(`Only ${this.ok} of ${this.n} bus shoppers were served`);
  }
  status() {
    if (this.busy) return this.state === 'come' ? 'The bus is arriving' : `Rush hour: ${this.ok} of ${this.n} served`;
    return `Next bus in ${Math.max(0, Math.ceil(this.t))}s`;
  }
  drawFloor(ctx) {
    sprite(ctx, 'busstop', this.stop, 1140, -40, -70, 80, 76, (c) => { shadow(c, 0, 0, 16, 5); box(c, '#7d8590', -3, -46, 6, 46, 3); box(c, '#2b7de0', -17, -68, 34, 30, 7); drawIcon(c, 'bus', 0, -53, 0.95); });
  }
  collect(add, ctx) {
    if (this.state === 'gone') return;
    add(LANE_Y + 4, () => { shadow(ctx, this.x, LANE_Y + 2, 112, 12, 0.26); sprite(ctx, 'bus', this.x, LANE_Y, -112, -96, 224, 100, paintBus); wheels(ctx, [this.x - 66, this.x + 66], this.wheel); });
  }
  drawOverlay() {}
}

function wheels(ctx, xs, a) {
  for (const x of xs) {
    disc(ctx, '#343843', x, LANE_Y - 6, 14); disc(ctx, '#dfe3e8', x, LANE_Y - 6, 7);
    ctx.strokeStyle = '#98a1ad'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 6, LANE_Y - 6 - Math.sin(a) * 6); ctx.lineTo(x + Math.cos(a) * 6, LANE_Y - 6 + Math.sin(a) * 6); ctx.stroke();
  }
}
function paintTruck(c) {
  box(c, '#a93a2b', -80, -42, 94, 32, 6); box(c, '#d8503f', -80, -42, 94, 25, 6); box(c, '#f0705c', -80, -42, 94, 6, 3);
  box(c, '#a93a2b', 8, -72, 50, 62, 12); box(c, '#d8503f', 8, -74, 48, 60, 12); box(c, '#d8503f', 30, -44, 50, 32, 11); box(c, '#f0705c', 34, -43, 42, 7, 3.5);
  box(c, '#bfe6f5', 18, -66, 32, 23, 6); box(c, '#fff', 22, -63, 6, 16, 3);
  disc(c, '#ffe58a', 77, -30, 4.5, 6); box(c, '#98a1ad', -84, -15, 168, 7, 3.5);
}
function paintBus(c) {
  box(c, '#cf8f0d', -108, -84, 216, 74, 16); box(c, '#ffc93d', -108, -88, 216, 68, 16); box(c, '#fff3c4', -100, -86, 200, 7, 3.5);
  for (let i = 0; i < 5; i++) { box(c, '#bfe6f5', -98 + i * 34, -72, 27, 25, 5); disc(c, ['#a86f48', '#ffd9b8', '#7d4f33', '#f3c398', '#d9a071'][i], -84 + i * 34, -53, 7, 6); }
  box(c, '#bfe6f5', 74, -72, 28, 32, 6); box(c, '#e8503f', -108, -38, 216, 7, 0); disc(c, '#fff', 104, -25, 4, 6); box(c, '#98a1ad', -110, -15, 220, 7, 3.5);
}

/** Hands out a bucket at a time while any field nearby is thirsty. */
export class Well {
  constructor(x, y) { Object.assign(this, { x, y, t: 0, bump: 0 }); this.solid = { x: x - 40, y: y - 34, w: 80, h: 36 }; }
  update(dt, w) {
    this.bump = Math.max(0, this.bump - dt * 4);
    this.t = Math.max(0, this.t - dt);
    const p = w.player, thirsty = Object.values(w.plots).filter((k) => k.water < 0.6).length;
    if (this.t || p.full || w.world.farm !== w || Math.hypot(p.x - this.x, p.y - this.y + 10) > 88) return;
    if (p.stack.filter((k) => k === 'water').length + p.incoming >= thirsty) return;
    this.t = 0.35; this.bump = 1;
    p.receive(w, 'water', this.x, this.y - 34);
  }
  draw(ctx, w) {
    const { x, y } = this, b = this.bump * 0.06;
    scaled(ctx, x, y, 1 + b, 1 - b, () => sprite(ctx, 'well', x, y, -56, -112, 112, 122, (c) => {
      shadow(c, 2, 0, 52, 13);
      box(c, '#8c949e', -41, -36, 82, 38, 14); box(c, '#b4bcc6', -41, -40, 82, 28, 14); disc(c, '#4fb7ea', 0, -30, 31, 9); disc(c, '#8fd6f7', -6, -31, 14, 3.5);
      for (const [a, d] of [[-30, -10], [-6, -7], [18, -10]]) box(c, '#9aa3ad', a, d, 18, 7, 3);
      box(c, '#93623b', -38, -86, 7, 56, 3); box(c, '#93623b', 31, -86, 7, 56, 3);
      c.fillStyle = '#c94f3d'; c.beginPath(); c.moveTo(-52, -80); c.lineTo(0, -110); c.lineTo(52, -80); c.closePath(); c.fill(); box(c, '#e36350', -52, -84, 104, 8, 4);
      box(c, '#6b4a30', -1, -80, 2, 28, 1); drawIcon(c, 'water', 0, -50, 0.9);
    }));
    label(ctx, w.dry ? 'WELL' : 'OLD WELL', x, y + 15, 13, '#fff', 'rgba(74,53,38,.75)', 4);
  }
}

export function drawWindmill(ctx, x, y, t) {
  sprite(ctx, 'mill', x, y, -62, -150, 124, 162, (c) => {
    shadow(c, 4, 0, 54, 13);
    c.fillStyle = '#e8d8bb'; c.beginPath(); c.moveTo(-40, 0); c.lineTo(-25, -104); c.lineTo(25, -104); c.lineTo(40, 0); c.closePath(); c.fill();
    c.fillStyle = '#fff6e4'; c.beginPath(); c.moveTo(-36, 0); c.lineTo(-22, -104); c.lineTo(12, -104); c.lineTo(20, 0); c.closePath(); c.fill();
    c.fillStyle = '#c4523f'; c.beginPath(); c.moveTo(-32, -100); c.lineTo(0, -144); c.lineTo(32, -100); c.closePath(); c.fill();
    box(c, '#8f5a27', -12, -30, 24, 31, 10); box(c, '#9ed8ee', -8, -74, 16, 18, 8);
  });
  ctx.save(); ctx.translate(x, y - 104); ctx.rotate(t * 0.7);
  for (let i = 0; i < 4; i++) { ctx.rotate(TAU / 4); box(ctx, '#a5713e', -2.5, -76, 5, 76, 2); box(ctx, '#fffaf0', 3, -74, 17, 50, 3); }
  disc(ctx, '#7a4a22', 0, 0, 7); ctx.restore();
}

export function drawStatue(ctx, x, y, t) {
  sprite(ctx, 'statue', x, y, -76, -190, 152, 204, (c) => {
    shadow(c, 4, 0, 72, 15);
    box(c, '#a9b0b9', -66, -30, 132, 32, 8); box(c, '#ced5dc', -66, -34, 132, 24, 8); box(c, '#b9c1ca', -46, -58, 92, 28, 7); box(c, '#e4e9ee', -46, -60, 92, 20, 7);
    label(c, 'FARMER OF THE YEAR', 0, -20, 10, '#5d6573');
    const g = '#d6930f', h = '#ffd042';
    box(c, g, -20, -78, 15, 24, 6); box(c, g, 5, -78, 15, 24, 6); box(c, g, -26, -122, 52, 54, 20); box(c, h, -24, -122, 36, 50, 18);
    c.strokeStyle = g; c.lineWidth = 13; c.lineCap = 'round'; c.beginPath(); c.moveTo(20, -108); c.quadraticCurveTo(42, -122, 40, -152); c.moveTo(-20, -108); c.quadraticCurveTo(-40, -98, -34, -82); c.stroke();
    disc(c, g, 0, -142, 25, 23); disc(c, h, -2, -143, 22, 20); disc(c, g, 0, -156, 37, 10); disc(c, h, -1, -158, 35, 8.5); box(c, h, -19, -178, 38, 23, 10); box(c, g, -19, -165, 38, 6, 0);
    drawIcon(c, 'wheat', 42, -164, 1.4);
  });
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.6 + i / 4) % 1, sx = x + [-40, 34, -12, 46][i], sy = y - [120, 90, 170, 150][i], s = Math.sin(k * Math.PI) * 7;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(sx, sy - s); ctx.lineTo(sx + s * 0.25, sy - s * 0.25); ctx.lineTo(sx + s, sy); ctx.lineTo(sx + s * 0.25, sy + s * 0.25); ctx.lineTo(sx, sy + s); ctx.lineTo(sx - s * 0.25, sy + s * 0.25); ctx.lineTo(sx - s, sy); ctx.lineTo(sx - s * 0.25, sy - s * 0.25); ctx.fill();
  }
}
