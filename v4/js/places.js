// Things on the land besides fields and kitchens: empty plots, special buildings, warning signs,
// Rose's truck and the decorations for a big event.

import { TAU, box, clamp, disc, drawIcon, elastic, label, rr, scaled, shadow, sprite } from './entities.js';

const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };

/* ------------------------------------------------------------- empty plots */

/** An empty plot in Texas. Standing on it, or tapping it, asks what to build. */
export class Lot {
  constructor(def, x, y, instant) { Object.assign(this, { def, id: def.id, x, y, age: instant ? 9 : -0.3, dwell: 0, armed: false }); }
  update(dt, w) {
    this.age += dt;
    const p = w.player, on = Math.abs(p.x - this.x) < 62 && Math.abs(p.y - this.y) < 42;
    if (!on) { this.armed = true; this.dwell = 0; return; }
    this.dwell += dt;
    if (this.armed && this.dwell > 0.55 && Math.hypot(p.vx, p.vy) < 60) { this.armed = false; w.events.push({ type: 'lot', id: this.id }); }
  }
  draw(ctx, w) {
    const { x, y } = this, s = elastic(this.age / 0.8), k = 0.5 + Math.sin(w.time * 4) * 0.5;
    scaled(ctx, x, y, s, s, () => {
      sprite(ctx, 'lot', x, y, -86, -62, 172, 124, (c) => {
        box(c, 'rgba(58,48,16,.16)', -82, -54, 164, 116, 22); box(c, '#c9a36a', -82, -58, 164, 114, 22); box(c, '#dcbb82', -75, -51, 150, 100, 17);
        for (let i = 0; i < 9; i++) disc(c, '#cda66d', -60 + (i * 47) % 122, -36 + (i * 31) % 74, 8, 4);
      });
      ctx.setLineDash([14, 10]); ctx.lineDashOffset = -w.time * 14; ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,255,255,${0.6 + k * 0.4})`; rr(ctx, x - 70, y - 46, 140, 90, 16); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      disc(ctx, '#fff', x, y - 6, 25); label(ctx, '+', x, y - 5, 38, '#23854a');
      box(ctx, '#fffaf0', x - 62, y + 28, 124, 27, 13); label(ctx, 'Build here', x, y + 42, 16, '#4a3526');
    });
  }
}

/* ------------------------------------------------------- special buildings */

export class Perk {
  constructor(id, def, x, y, instant) {
    Object.assign(this, { id, kind: 'perk', name: def.name, icon: def.icon, x, y, age: instant ? 9 : 0 });
    const [w, h] = { ponies: [200, 110], windmill: [70, 40], billboard: [150, 24] }[id] || [140, 70];
    this.solid = id === 'sign' ? null : { x: x - w / 2, y: y - h + (id === 'ponies' ? 40 : 0), w, h };
  }
  update(dt) { this.age += dt; }
  collect(add, ctx, w) {
    const s = elastic(this.age / 0.8), { x, y } = this;
    add(y + (this.id === 'ponies' ? 40 : 0), () => scaled(ctx, x, y, s, s, () => { ctx.save(); ctx.translate(x, y); ART[this.id](ctx, w.time); ctx.restore(); }));
  }
}
const ART = {
  sign(ctx) {
    sprite(ctx, 'p-sign', 0, 0, -70, -118, 140, 124, (c) => { shadow(c, 0, 1, 46, 8); box(c, '#8c5a2d', -38, -60, 9, 62, 3); box(c, '#8c5a2d', 29, -60, 9, 62, 3); box(c, '#8c5a2d', -64, -114, 128, 64, 12); box(c, '#e8503f', -59, -110, 118, 54, 10); label(c, 'FRESH', 0, -94, 21, '#fff'); label(c, 'BREAD', 0, -72, 21, '#ffe58a'); });
  },
  billboard(ctx, t) {
    sprite(ctx, 'p-bill', 0, 0, -112, -160, 224, 170, (c) => {
      shadow(c, 0, 1, 90, 11); for (const x of [-62, 50]) box(c, '#7a5636', x, -66, 12, 68, 3);
      box(c, '#7a5636', -106, -156, 212, 98, 12); box(c, '#8fd0ea', -100, -150, 200, 86, 9); disc(c, '#ffc93d', 70, -128, 13);
      poly(c, '#e59a4a', [[-100, -64], [-100, -84], [-40, -100], [20, -80], [100, -92], [100, -64]]);
      drawIcon(c, 'tortilla', -66, -104, 1.7); drawIcon(c, 'cheese', -30, -100, 1.5); label(c, 'STOP HERE!', 28, -112, 22, '#fff', '#a93a2b', 6);
    });
    for (let i = 0; i < 7; i++) disc(ctx, (i + Math.floor(t * 3)) % 2 ? '#fff3b0' : '#ffb01f', -90 + i * 30, -154, 4);
  },
  windmill(ctx, t) {
    sprite(ctx, 'p-mill', 0, 0, -60, -150, 120, 158, (c) => { shadow(c, 0, 1, 44, 9); poly(c, '#a86f3b', [[-10, -124], [10, -124], [30, 2], [-30, 2]]); poly(c, '#c98a4c', [[-10, -124], [2, -124], [6, 2], [-30, 2]]); for (const y of [-90, -58, -26]) box(c, '#8c5a2d', -20 - (y + 90) * 0.1, y, 40 + (y + 90) * 0.2, 5, 2); });
    ctx.save(); ctx.translate(0, -124); ctx.rotate(t * 1.3);
    for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); poly(ctx, i % 2 ? '#fff6e0' : '#ee6a55', [[-3, -6], [3, -6], [11, -54], [-7, -54]]); }
    ctx.restore(); disc(ctx, '#7a4a35', 0, -124, 8);
  },
  bunkhouse(ctx) {
    sprite(ctx, 'p-bunk', 0, 0, -100, -128, 200, 136, (c) => {
      shadow(c, 4, 1, 92, 13); box(c, '#a86f3b', -80, -72, 160, 74, 6); for (let y = -66; y < 0; y += 14) box(c, '#c98a4c', -80, y, 160, 9, 3);
      poly(c, '#4f7f8f', [[-96, -66], [-66, -116], [66, -116], [96, -66]]); poly(c, '#6aa3b5', [[-84, -70], [-60, -110], [60, -110], [84, -70]]);
      box(c, '#5b3a2a', -16, -48, 32, 50, 5); for (const x of [-62, 34]) { box(c, '#fff3dc', x, -52, 28, 26, 4); box(c, '#ffe58a', x + 3, -49, 22, 20, 3); } drawIcon(c, 'zzz', 0, -92, 1.3);
    });
  },
  ponies(ctx, t) {
    sprite(ctx, 'p-ring', 0, 0, -120, -74, 240, 130, (c) => { c.fillStyle = 'rgba(58,48,16,.16)'; c.beginPath(); c.ellipse(0, 2, 112, 54, 0, 0, TAU); c.fill(); disc(c, '#d9b27a', 0, -4, 108, 50); disc(c, '#e8c994', 0, -5, 98, 43); disc(c, '#7cbf58', 0, -6, 46, 18); });
    const list = [0, 1, 2].map((i) => t * 0.7 + i * TAU / 3).map((a) => ({ a, x: Math.cos(a) * 74, y: Math.sin(a) * 32 })).sort((a, b) => a.y - b.y);
    rail(ctx, -1);
    for (const p of list) { ctx.save(); ctx.translate(p.x, p.y - Math.abs(Math.sin(t * 6 + p.a)) * 5); ctx.scale(Math.sin(p.a) > 0 ? -1 : 1, 1); pony(ctx); ctx.restore(); }
    rail(ctx, 1);
  },
  ice(ctx) {
    sprite(ctx, 'p-ice', 0, 0, -88, -128, 176, 136, (c) => {
      shadow(c, 4, 1, 76, 12); box(c, '#9fd3e8', -66, -74, 132, 76, 10); box(c, '#d9f3ff', -66, -76, 132, 70, 10); poly(c, '#5b9fc0', [[-80, -66], [-52, -108], [52, -108], [80, -66]]); poly(c, '#fff', [[-80, -66], [-52, -108], [52, -108], [80, -66], [62, -72], [46, -62], [28, -74], [8, -62], [-14, -74], [-36, -62], [-58, -73]]);
      box(c, '#4b8fae', -20, -48, 40, 50, 6); box(c, '#fff', 9, -26, 4, 12, 2); drawIcon(c, 'fish', -43, -36, 1.1); drawIcon(c, 'ice', 43, -36, 1.1);
    });
  },
};
function rail(ctx, side) { ctx.lineWidth = 5; ctx.strokeStyle = '#fff6e0'; ctx.beginPath(); ctx.ellipse(0, -14, 106, 48, 0, side > 0 ? 0.05 : Math.PI + 0.05, side > 0 ? Math.PI - 0.05 : TAU - 0.05); ctx.stroke(); }
export function pony(c) {
  shadow(c, 0, 0, 20, 6); for (const x of [-11, -4, 6, 12]) box(c, '#7a4a22', x - 2, -14, 5, 14, 2);
  box(c, '#b97a3a', -17, -30, 34, 19, 9); poly(c, '#b97a3a', [[9, -26], [18, -44], [27, -40], [18, -18]]); box(c, '#b97a3a', 18, -46, 16, 11, 5); poly(c, '#4a2f1a', [[10, -28], [17, -47], [21, -46], [14, -24]]);
  box(c, '#e8503f', -8, -34, 14, 9, 3); disc(c, '#2e221c', 25, -42, 1.7); c.strokeStyle = '#4a2f1a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-16, -26); c.quadraticCurveTo(-25, -22, -23, -10); c.stroke();
}

/* ----------------------------------------------------------- warning signs */

/** A small sign on a building that people are leaving because of. `spot` says where it stands. */
export function drawSign(ctx, s, t) {
  const y = s.y + Math.sin(t * 4) * 3, k = elastic(clamp(s.age / 0.5, 0, 1));
  scaled(ctx, s.x, y, k, k, () => {
    disc(ctx, 'rgba(58,48,16,.25)', s.x, y + 4, 27); poly(ctx, '#e8412f', [[s.x - 9, y + 20], [s.x + 9, y + 20], [s.x, y + 36]]);
    disc(ctx, '#e8412f', s.x, y, 26); disc(ctx, '#fff', s.x, y, 21.5); drawIcon(ctx, s.icon, s.x, y, 1.25);
    disc(ctx, '#e8412f', s.x + 19, y - 17, 10.5); label(ctx, '!', s.x + 19, y - 16, 17, '#fff');
  });
}

/* ------------------------------------------------------------ Rose's truck */

/** The old food truck, on the farm and on the map. It is about 120 units long. */
export function drawTruck(ctx, x, y, s = 1, t = 0, dir = 1, [dark, bright] = ['#c9543f', '#ee7a5f']) {
  ctx.save(); ctx.translate(x, y - Math.abs(Math.sin(t * 9)) * 1.6 * s); ctx.scale(dir * s, s);
  sprite(ctx, `rose-truck|${dark}`, 0, 0, -66, -88, 134, 96, (c) => {
    shadow(c, 0, 0, 62, 8); box(c, dark, -60, -66, 82, 58, 9); box(c, '#fff6e6', -60, -66, 82, 22, 9); box(c, bright, -60, -48, 82, 6, 0);
    box(c, dark, 20, -48, 40, 40, 9); box(c, bright, 20, -26, 42, 8, 3); box(c, '#bfe6f5', 28, -43, 24, 17, 5);
    box(c, '#5b3a2a', -48, -46, 50, 22, 4); drawIcon(c, 'bread', -34, -32, 0.8); drawIcon(c, 'apple', -12, -32, 0.8);
    for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff6e6' : '#4fa3a8'; const ax = -54 + i * 10.4; c.fillRect(ax, -58, 10.6, 8); c.beginPath(); c.arc(ax + 5.2, -50, 5.2, 0, Math.PI); c.fill(); }
    label(c, 'Rose\'s', -20, -76, 17, dark, '#fff6e6', 5);
    for (const x of [-38, 40]) { disc(c, '#3b3f4a', x, -6, 12); disc(c, '#dfe3e8', x, -6, 5.4); } disc(c, '#ffe58a', 60, -22, 4);
  }, false);
  ctx.restore();
}

/* ------------------------------------------------------------ event decor */

const FLAGS = ['#e8503f', '#ffc93d', '#4fa3e0', '#5fc873', '#e86f9a'];
/** Little flags on a string that swings in the wind. */
export function drawFlags(ctx, x0, y0, x1, y1, t) {
  const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 34), at = (k) => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * 34];
  ctx.strokeStyle = '#8c5a2d'; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
  for (let i = 0; i < n; i++) { const [x, y] = at((i + 0.5) / n), w = Math.sin(t * 3 + i) * 3; poly(ctx, FLAGS[i % 5], [[x - 11, y - 1], [x + 11, y - 1], [x + w, y + 22]]); }
}
/** The big attraction of each finale, about 200 units wide, feet at (x, y). */
export const ATTRACTION = {
  iowa(ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y); shadow(ctx, 0, 0, 90, 14); poly(ctx, '#8c5a2d', [[-58, 0], [-46, 0], [5, -112], [-5, -112]]); poly(ctx, '#8c5a2d', [[58, 0], [46, 0], [-5, -112], [5, -112]]);
    ctx.translate(0, -112); ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 82, 0, TAU); ctx.stroke(); ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) { const a = t * 0.5 + i * TAU / 8, cx = Math.cos(a) * 82, cy = Math.sin(a) * 82; ctx.strokeStyle = '#fff6e0'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cx, cy); ctx.stroke(); box(ctx, FLAGS[i % 5], cx - 14, cy, 28, 18, 7); box(ctx, '#fff', cx - 16, cy - 4, 32, 6, 3); }
    disc(ctx, '#ffc93d', 0, 0, 12); ctx.restore();
  },
  texas(ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y); shadow(ctx, 0, 0, 104, 18); box(ctx, '#a86f3b', -104, -30, 208, 34, 6); box(ctx, '#c98a4c', -104, -34, 208, 14, 6);
    for (const s of [-1, 1]) { box(ctx, '#8c5a2d', s * 96 - 5, -146, 10, 118, 4); } box(ctx, '#e8503f', -104, -158, 208, 34, 10); label(ctx, 'RODEO', 0, -140, 25, '#fff');
    for (let i = 0; i < 3; i++) { const px = -56 + i * 56, hop = Math.abs(Math.sin(t * 6 + i)) * 10; ctx.save(); ctx.translate(px, -36 - hop); ctx.scale(i % 2 ? -1 : 1, 1); pony(ctx); disc(ctx, '#f3c398', 0, -52, 8); disc(ctx, '#e5b44b', 0, -57, 14, 4); box(ctx, '#f5ca63', -7, -66, 14, 9, 4); box(ctx, FLAGS[i], -7, -45, 14, 14, 5); ctx.restore(); }
    ctx.restore();
  },
  florida(ctx, x, y, t) {
    ctx.save(); ctx.translate(x, y); shadow(ctx, 0, 0, 104, 18); box(ctx, '#8c6a4a', -104, -26, 208, 30, 6); box(ctx, '#c9a36a', -104, -30, 208, 12, 6);
    for (const s of [-1, 1]) { box(ctx, '#a5713e', s * 92 - 5, -118, 10, 94, 4); for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(s * 92, -118); ctx.rotate(i * 1.25 + Math.sin(t + i) * 0.06); disc(ctx, '#4fa556', 24, 0, 25, 7); ctx.restore(); } }
    const hop = Math.abs(Math.sin(t * 5)) * 7; ctx.save(); ctx.translate(0, -66 - hop); ctx.scale(4.2, 4.2); drawIcon(ctx, 'fish', 0, 0, 1); ctx.restore();
    for (let i = 0; i < 6; i++) disc(ctx, `rgba(255,214,90,${0.6 + 0.4 * Math.sin(t * 4 + i)})`, -75 + i * 30, -122 + Math.sin(i / 5 * Math.PI) * 16, 7); ctx.restore();
  },
};
