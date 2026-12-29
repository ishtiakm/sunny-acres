// Everything that drives in on the road: the school bus, the merchant's wagon, and the vans and
// trucks of customers. All are painted in code, facing right, with their wheels at (0, 0).

import { TAU, box, clamp, disc, drawIcon, drawPerson, label, scaled, shadow, sprite } from './entities.js';

const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
export const LANE = 1236;
const GLASS = '#bfe6f5';

const PAINT = {
  bus(c) {
    box(c, '#cf8f0d', -108, -86, 216, 76, 16); box(c, '#ffc93d', -108, -90, 216, 70, 16); box(c, '#fff3c4', -100, -88, 200, 7, 3.5);
    for (let i = 0; i < 5; i++) box(c, GLASS, -98 + i * 34, -74, 27, 25, 5);
    box(c, GLASS, 74, -74, 28, 32, 6); box(c, '#e8503f', -108, -40, 216, 7, 0); label(c, 'SCHOOL BUS', -14, -28, 15, '#6b4a10'); disc(c, '#fff', 104, -26, 4, 6); box(c, '#98a1ad', -110, -15, 220, 7, 3.5);
    disc(c, '#e8503f', -60, -92, 5); disc(c, '#e8503f', 60, -92, 5);
  },
  wagon(c) {
    // A painted caravan with a round roof.
    box(c, '#6e3d8f', -66, -78, 118, 66, 8); box(c, '#8d55b3', -66, -78, 118, 54, 8); c.fillStyle = '#2f9e8f'; c.beginPath(); c.moveTo(-76, -74); c.quadraticCurveTo(-7, -124, 62, -74); c.closePath(); c.fill();
    c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(-76, -74); c.lineTo(62, -74); c.lineTo(62, -69); c.lineTo(-76, -69); c.fill();
    for (let i = 0; i < 7; i++) { disc(c, i % 2 ? '#ffd34d' : '#fff', -66 + i * 19.6, -66, 5); }
    box(c, '#ffd34d', -50, -58, 52, 32, 5); box(c, '#3d2550', -46, -54, 44, 25, 3); box(c, '#ffd34d', 14, -58, 26, 46, 10); box(c, '#5b2f77', 17, -55, 20, 43, 8); disc(c, '#ffd34d', 33, -34, 2);
    drawIcon(c, 'gift', -36, -40, 0.72); drawIcon(c, 'apple', -14, -40, 0.72); box(c, '#a5753f', 52, -24, 34, 7, 3);
  },
  van(c, o) {
    const [a, b] = o.tint;
    box(c, a, -62, -68, 88, 58, 9); box(c, b, -62, -70, 88, 48, 9); box(c, a, 18, -56, 42, 46, 12); box(c, b, 18, -58, 40, 42, 12); box(c, GLASS, 28, -52, 24, 19, 6); box(c, 'rgba(255,255,255,.35)', -56, -67, 76, 6, 3);
    disc(c, '#fff', -20, -45, 17); if (o.icon) drawIcon(c, o.icon, -20, -45, 1); disc(c, '#ffe58a', 58, -26, 4); box(c, '#98a1ad', -64, -15, 128, 6, 3);
  },
  car(c, o) {
    const [a, b] = o.tint;
    c.fillStyle = a; c.beginPath(); c.moveTo(-34, -34); c.quadraticCurveTo(-26, -62, -8, -62); c.lineTo(12, -62); c.quadraticCurveTo(26, -60, 34, -34); c.fill();
    c.fillStyle = GLASS; c.beginPath(); c.moveTo(-25, -36); c.quadraticCurveTo(-20, -55, -8, -55); c.lineTo(0, -55); c.lineTo(0, -36); c.fill(); c.beginPath(); c.moveTo(5, -36); c.lineTo(5, -55); c.lineTo(11, -55); c.quadraticCurveTo(20, -53, 26, -36); c.fill();
    box(c, a, -56, -38, 114, 30, 11); box(c, b, -56, -40, 114, 24, 11); box(c, 'rgba(255,255,255,.35)', -48, -37, 96, 5, 2.5); disc(c, '#ffe58a', 53, -27, 4); box(c, '#98a1ad', -56, -14, 114, 6, 3);
    // The lid of the trunk stands open.
    c.save(); c.translate(-44, -38); c.rotate(-0.5); box(c, a, -30, -7, 32, 8, 4); c.restore();
  },
  food(c, o) {
    const [a, b] = o.tint;
    PAINT.van(c, { ...o, icon: null }); box(c, '#5b3a2a', -52, -52, 58, 22, 4); drawIcon(c, o.icon || 'pan', -36, -40, 0.78); drawIcon(c, 'juice', -12, -40, 0.74);
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff6e6' : a; const ax = -58 + i * 11.4; c.fillRect(ax, -64, 11.6, 8); c.beginPath(); c.arc(ax + 5.7, -56, 5.7, 0, Math.PI); c.fill(); } disc(c, b, -20, -80, 12); disc(c, '#fff', -20, -80, 9); drawIcon(c, 'star', -20, -80, 0.6);
  },
  lorry(c, o) {
    const [a, b] = o.tint;
    box(c, a, -100, -92, 134, 80, 7); box(c, b, -100, -94, 134, 70, 7); box(c, 'rgba(255,255,255,.35)', -94, -91, 122, 6, 3); disc(c, '#fff', -33, -58, 24); if (o.icon) drawIcon(c, o.icon, -33, -58, 1.45);
    box(c, '#5d6573', 34, -30, 8, 16, 2); box(c, a, 40, -68, 50, 56, 12); box(c, b, 40, -70, 48, 50, 12); box(c, GLASS, 54, -62, 28, 22, 6); disc(c, '#ffe58a', 88, -28, 4.5); box(c, '#98a1ad', -102, -15, 192, 6, 3);
  },
  trailer(c, o) {
    c.save(); c.translate(76, 0); PAINT.lorry(c, o); c.restore();
    const [a, b] = o.tint;
    box(c, a, -178, -88, 128, 76, 7); box(c, b, -178, -90, 128, 66, 7); box(c, '#fff', -170, -66, 112, 18, 6); label(c, o.sign || 'BIG ORDER', -114, -56, 14, a); box(c, '#5d6573', -52, -22, 30, 6, 2); box(c, '#98a1ad', -180, -15, 132, 6, 3);
  },
};
const WHEELS = { car: [[-32, 11], [34, 11]], bus: [[-68, 13], [66, 13]], wagon: [[-40, 15], [28, 15]], van: [[-38, 12], [38, 12]], food: [[-38, 12], [38, 12]], lorry: [[-74, 13], [-44, 13], [62, 13]], trailer: [[-154, 13], [-124, 13], [2, 13], [32, 13], [138, 13]] };
const SIZE = { car: [-84, -76, 150, 82], bus: [-116, -104, 232, 112], wagon: [-82, -112, 174, 120], van: [-70, -80, 138, 88], food: [-70, -98, 138, 106], lorry: [-108, -102, 204, 110], trailer: [-184, -102, 360, 110] };
const DRIVER = { skin: '#d9a071', hair: '#3a2a20', shirt: '#5aa7e8', shoes: '#4e3527', hat: 'cap', band: '#e8503f' };
export const MERCHANT = { name: 'Barnaby', look: { skin: '#f3c398', hair: '#8d8d96', shirt: '#8d55b3', shoes: '#4e3527', hat: 'straw', band: '#2f9e8f' } };

/** Something that drives in, stops and drives off again. */
export class Ride {
  /** `o` = { tint: [dark, light], icon, sign }. */
  constructor(kind, stop, y = LANE, o = {}) { Object.assign(this, { kind, stop, y, o: { tint: ['#a93a2b', '#e36350'], ...o }, x: stop - 1500, v: 0, state: 'in', t: 0, wheel: 0, bump: 0, wave: 0 }); }
  get stopped() { return this.state === 'stop'; }
  get gone() { return this.state === 'gone'; }
  /** The rear door, where goods and children go in and out. */
  get door() { return { x: this.x + ({ bus: 88, trailer: -20 }[this.kind] ?? -40), y: this.y - 40 }; }
  leave(wave = 0) { this.wave = wave; this.state = 'out'; this.t = 0; }
  update(dt) {
    this.t += dt; this.bump = Math.max(0, this.bump - dt * 5);
    const x0 = this.x;
    if (this.state === 'in') { this.x += clamp((this.stop - this.x) * 2.2, 75, 620) * dt; if (this.x >= this.stop - 1) { this.x = this.stop; this.state = 'stop'; this.t = 0; } }
    else if (this.state === 'out') { this.v = Math.min(560, this.v + 260 * dt); this.x += this.v * dt; if (this.x > 2800) this.state = 'gone'; }
    this.wheel += (this.x - x0) / 13;
  }
  draw(ctx, w) {
    const { x, y, kind } = this, moving = this.state !== 'stop', hop = moving ? Math.abs(Math.sin(this.wheel * 1.4)) * 1.5 : 0, b = 1 + this.bump * 0.04, [l, t, W, H] = SIZE[kind];
    shadow(ctx, x, y + 2, W / 2 - 10, 9, 0.24);
    scaled(ctx, x, y, b, 2 - b, () => sprite(ctx, `ride|${kind}|${this.o.tint[1]}|${this.o.icon}|${this.o.sign}`, x, y - hop, l, t, W, H, (c) => PAINT[kind](c, this.o), false));
    if (kind === 'bus') this.children(ctx, w, hop);
    else {
      // The driver leans out and waves on the way off.
      const px = x + { car: 14, van: 40, food: 40, lorry: 68, trailer: 144, wagon: 70 }[kind], py = y - { car: 20, van: 22, food: 22, lorry: 30, trailer: 30, wagon: 14 }[kind];
      ctx.save(); ctx.translate(px, py); ctx.scale(0.62, 0.62);
      if (kind !== 'wagon') { ctx.beginPath(); ctx.rect(-19, -58, 38, 37); ctx.clip(); }
      drawPerson(ctx, { x: 0, y: 0, vx: 0, vy: 0, fx: 0.35, fy: 0.4, walk: 0, moveAmt: 0, squash: 0, age: 9 + w.time, phase: 1 }, kind === 'wagon' ? MERCHANT.look : { ...DRIVER, band: this.o.tint[0], shirt: this.o.tint[1] }, kind === 'wagon' && this.stopped);
      ctx.restore();
      if (this.wave > 0) wavingHand(ctx, px + 18, py - 26, w.time, '#d9a071');
    }
    for (const [wx, r] of WHEELS[kind]) { const X = x + wx, Y = y - r + 3; disc(ctx, '#3b3f4a', X, Y, r); disc(ctx, kind === 'wagon' ? '#ffd34d' : '#dfe3e8', X, Y, r * 0.5); ctx.strokeStyle = '#98a1ad'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X - Math.cos(this.wheel) * r * 0.45, Y - Math.sin(this.wheel) * r * 0.45); ctx.lineTo(X + Math.cos(this.wheel) * r * 0.45, Y + Math.sin(this.wheel) * r * 0.45); ctx.stroke(); }
    if (moving && Math.random() < 0.12) w.puff(x + l + 6, y - 8, 1, '#e4e0d6');
  }
  children(ctx, w, hop) {
    for (let i = 0; i < 5; i++) {
      if (i >= (this.seats ?? 5)) continue;
      const cx = this.x - 84 + i * 34, cy = this.y - 55 - hop - (this.wave ? Math.abs(Math.sin(w.time * 8 + i)) * 4 : 0);
      disc(ctx, ['#a86f48', '#ffd9b8', '#7d4f33', '#f3c398', '#d9a071'][i], cx, cy, 8, 7); ctx.fillStyle = ['#3a2a20', '#e0b04a', '#3a2a20', '#a4632c', '#6b4226'][i]; ctx.beginPath(); ctx.ellipse(cx, cy - 2, 8.4, 7, 0, Math.PI, TAU); ctx.fill();
      disc(ctx, '#3d2b20', cx - 2.6, cy + 1, 1.2); disc(ctx, '#3d2b20', cx + 2.6, cy + 1, 1.2);
      if (this.wave) wavingHand(ctx, cx + 11, cy - 8, w.time + i, ['#a86f48', '#ffd9b8', '#7d4f33', '#f3c398', '#d9a071'][i]);
    }
  }
}
function wavingHand(ctx, x, y, t, skin) { ctx.save(); ctx.translate(x, y + 9); ctx.rotate(Math.sin(t * 12) * 0.5); box(ctx, skin, -2.5, -15, 5, 15, 2.5); disc(ctx, skin, 0, -16, 4.6); ctx.restore(); }
