// Everything that lives in the world, and the vector art that draws it.
// Entities receive the Farm they belong to as `w`, so this file has no dependency on world.js.
// Sounds go through w.sfx(), which stays silent for farms the player is not on.

import { EFFECT, MARKET } from './rules.js';
import { GOODS } from './levels.js';

/** How buildings look at each stage. looks.js fills this in. */
export const LOOKS = {};

/* ================================================================= helpers */

export const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif';
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const elastic = (t) => (t >= 1 ? 1 : t <= 0 ? 0 : 1 - Math.cos(t * 11) * Math.exp(-5.5 * t));

export function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
/* Rasterising hundreds of small paths per frame is slow, so artwork that does not change is
   drawn once per device-pixel scale and then blitted 1:1. It stays exactly as sharp. */
let pixelScale = 2;
/** Painted pictures for the two sizes used last: the camera goes in and out at the restaurant all the time. */
const shelfOf = new Map();
let sprites = new Map();
export function setPixelScale(px) {
  if (px === pixelScale) return;
  shelfOf.set(pixelScale, sprites); pixelScale = px;
  sprites = shelfOf.get(px) || new Map(); shelfOf.delete(px);
  while (shelfOf.size > 1) shelfOf.delete(shelfOf.keys().next().value);
}

/** Draws `fn` (which paints around 0,0) at (x, y). Bounds are l/t/w/h relative to the origin. */
const lk = (b) => LOOKS.key(b);
export function sprite(ctx, key, x, y, l, t, w, h, fn, snap = true) {
  let c = sprites.get(key);
  if (!c) {
    if (sprites.size > 500) sprites.clear();
    c = document.createElement('canvas');
    c.width = Math.ceil(w * pixelScale); c.height = Math.ceil(h * pixelScale);
    const g = c.getContext('2d');
    g.setTransform(pixelScale, 0, 0, pixelScale, -l * pixelScale, -t * pixelScale);
    fn(g);
    sprites.set(key, c);
  }
  x += l; y += t;
  if (snap) { x = Math.round(x * pixelScale) / pixelScale; y = Math.round(y * pixelScale) / pixelScale; }
  ctx.drawImage(c, x, y, c.width / pixelScale, c.height / pixelScale);
}
export const box = (ctx, c, x, y, w, h, r) => { ctx.fillStyle = c; rr(ctx, x, y, w, h, r); ctx.fill(); };
export const disc = (ctx, c, x, y, r, ry = r) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, r, ry, 0, 0, TAU); ctx.fill(); };
export const shadow = (ctx, x, y, rx, ry, a = 0.2) => disc(ctx, `rgba(58,48,16,${a})`, x, y, rx, ry);
export function label(ctx, text, x, y, size, color, stroke, sw = 4) {
  const w = String(text).length * size * 0.95 + 16;
  sprite(ctx, `t|${text}|${size}|${color}|${stroke}`, x, y, -w / 2, -size, w, size * 2, (c) => drawLabel(c, text, 0, 0, size, color, stroke, sw));
}
function drawLabel(ctx, text, x, y, size, color, stroke, sw) {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = sw; ctx.strokeStyle = stroke; ctx.strokeText(text, x, y); }
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}
/** Runs `fn` scaled about (x, y); used by every pop-in and bounce. */
export function scaled(ctx, x, y, sx, sy, fn) {
  if (sx <= 0.001 || sy <= 0.001) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); ctx.translate(-x, -y); fn(); ctx.restore();
}

/* =================================================================== icons */

export const ICONS = {
  wheat(c) {
    c.lineCap = 'round'; c.strokeStyle = '#d99a22'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(-3, 11); c.lineTo(-6, -3); c.moveTo(0, 11); c.lineTo(0, -5); c.moveTo(3, 11); c.lineTo(6, -3); c.stroke();
    for (const [x, y, a] of [[-6.5, -4, -0.25], [6.5, -4, 0.25], [0, -6, 0]]) {
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = '#e8a92c'; c.beginPath();
      for (let i = 0; i < 3; i++) { c.moveTo(1, 4 - i * 4); c.ellipse(-2.1, 3 - i * 4, 2, 3, -0.5, 0, TAU); c.moveTo(4, 3 - i * 4); c.ellipse(2.1, 3 - i * 4, 2, 3, 0.5, 0, TAU); }
      c.fill();
      c.fillStyle = '#ffd35c'; c.beginPath(); c.ellipse(0, -7, 2, 3.4, 0, 0, TAU);
      for (let i = 0; i < 2; i++) { c.moveTo(1.5, 1 - i * 4); c.ellipse(0, 1 - i * 4, 1.5, 2.6, 0, 0, TAU); }
      c.fill(); c.restore();
    }
    c.fillStyle = '#d65a46'; rr(c, -5, 3.5, 10, 3.6, 1.8); c.fill();
  },
  tomato(c) {
    c.fillStyle = '#d93a28'; c.beginPath(); c.ellipse(0, 1.5, 11, 9.5, 0, 0, TAU); c.fill();
    c.fillStyle = '#f4553f'; c.beginPath(); c.ellipse(-0.8, 0.4, 9.4, 8, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-5, -1.5, 2.2, 3.2, 0.6, 0, TAU); c.fill();
    c.fillStyle = '#3f9d46'; c.beginPath();
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * TAU; c.moveTo(0, -6); c.quadraticCurveTo(Math.cos(a + 0.4) * 4, -6 + Math.sin(a + 0.4) * 2.6, Math.cos(a) * 7.5, -6 + Math.sin(a) * 4.2); c.quadraticCurveTo(Math.cos(a - 0.4) * 4, -6 + Math.sin(a - 0.4) * 2.6, 0, -6); }
    c.fill(); c.fillRect(-1.1, -11, 2.2, 5);
  },
  milk(c) {
    c.fillStyle = '#c4d9ea'; rr(c, -6.8, -4, 13.6, 16, 4); c.fill(); rr(c, -3.9, -9, 7.8, 8, 2); c.fill();
    c.fillStyle = '#fff'; rr(c, -5.6, -3, 11.2, 14, 3.2); c.fill(); rr(c, -2.8, -8, 5.6, 8, 1.6); c.fill();
    c.fillStyle = '#3f8fe0'; rr(c, -4.6, -12, 9.2, 4.4, 1.8); c.fill();
    c.fillStyle = '#6db4f2'; rr(c, -5.6, 1.5, 11.2, 5.4, 0.5); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 4.2, 1.7, 0, TAU); c.fill();
  },
  bread(c) {
    c.fillStyle = '#a9622a'; rr(c, -12, -6, 24, 15, 7); c.fill();
    c.fillStyle = '#dd9445'; rr(c, -11, -6.6, 22, 13, 6.4); c.fill();
    c.fillStyle = '#efb365'; rr(c, -9, -5.8, 18, 6, 3); c.fill();
    c.strokeStyle = '#fbe0ae'; c.lineWidth = 2.1; c.lineCap = 'round';
    c.beginPath(); for (const x of [-5.5, 0, 5.5]) { c.moveTo(x + 1.6, -4); c.lineTo(x - 1.4, 2); } c.stroke();
  },
  apple(c) {
    c.fillStyle = '#a81433'; c.beginPath(); c.moveTo(0, -5.5); c.bezierCurveTo(6, -10, 12.5, -5, 10.5, 2.5); c.bezierCurveTo(9, 9, 4.5, 12.5, 0, 10.5); c.bezierCurveTo(-4.5, 12.5, -9, 9, -10.5, 2.5); c.bezierCurveTo(-12.5, -5, -6, -10, 0, -5.5); c.fill();
    c.save(); c.translate(-0.6, -0.2); c.scale(0.86, 0.87);
    c.fillStyle = '#d6284a'; c.beginPath(); c.moveTo(0, -5.5); c.bezierCurveTo(6, -10, 12.5, -5, 10.5, 2.5); c.bezierCurveTo(9, 9, 4.5, 12.5, 0, 10.5); c.bezierCurveTo(-4.5, 12.5, -9, 9, -10.5, 2.5); c.bezierCurveTo(-12.5, -5, -6, -10, 0, -5.5); c.fill(); c.restore();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-5, -1, 1.9, 3.3, 0.5, 0, TAU); c.fill();
    c.strokeStyle = '#6b4020'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -5); c.quadraticCurveTo(0, -9, 1.6, -11.5); c.stroke();
    c.fillStyle = '#6cc04a'; c.beginPath(); c.moveTo(1, -7.5); c.quadraticCurveTo(4, -14, 11, -11.5); c.quadraticCurveTo(8, -5.5, 1, -7.5); c.fill();
  },
  cash(c) {
    c.fillStyle = '#23854a'; rr(c, -13, -5, 26, 13, 3); c.fill();
    c.fillStyle = '#45bd6c'; rr(c, -13, -8, 26, 13, 3); c.fill();
    c.fillStyle = '#8be8a4'; rr(c, -10.8, -6, 21.6, 9, 2); c.fill();
    c.fillStyle = '#2f9e55'; c.beginPath(); c.ellipse(0, -1.5, 3.8, 3.4, 0, 0, TAU); c.fill();
    c.fillStyle = '#fff1b8'; c.fillRect(-8.2, -8, 3, 16);
  },
  coin(c) {
    c.fillStyle = '#d6930f'; c.beginPath(); c.arc(0, 1, 9, 0, TAU); c.fill();
    c.fillStyle = '#ffd042'; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill();
    c.fillStyle = '#ffe58a'; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill();
    c.fillStyle = '#d6930f'; rr(c, -1.3, -4, 2.6, 8, 1.3); c.fill();
  },
  heart(c) { c.fillStyle = '#ff5f7e'; c.beginPath(); c.moveTo(0, 9); c.bezierCurveTo(-15, -2, -7, -12, 0, -5); c.bezierCurveTo(7, -12, 15, -2, 0, 9); c.fill(); },
  sad(c) {
    c.fillStyle = '#ffc93d'; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill();
    c.fillStyle = '#5a3d1e'; c.beginPath(); c.arc(-3.6, -2, 1.5, 0, TAU); c.arc(3.6, -2, 1.5, 0, TAU); c.fill();
    c.strokeStyle = '#5a3d1e'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.arc(0, 7.5, 4, Math.PI * 1.2, Math.PI * 1.8); c.stroke();
  },
  farmer(c) {
    c.fillStyle = '#f3c398'; c.beginPath(); c.arc(0, 2, 8, 0, TAU); c.fill();
    c.fillStyle = '#4a3526'; c.beginPath(); c.arc(-3, 3, 1.2, 0, TAU); c.arc(3, 3, 1.2, 0, TAU); c.fill();
    c.fillStyle = '#e5b44b'; c.beginPath(); c.ellipse(0, -3.5, 13, 3.8, 0, 0, TAU); c.fill();
    c.fillStyle = '#f5ca63'; rr(c, -7, -11, 14, 8.5, 4); c.fill(); c.fillStyle = '#d65a46'; c.fillRect(-7, -5.6, 14, 2.4);
  },
  cashier(c) {
    c.fillStyle = '#d9a071'; c.beginPath(); c.arc(0, 2, 8, 0, TAU); c.fill();
    c.fillStyle = '#4a3526'; c.beginPath(); c.arc(-3, 3, 1.2, 0, TAU); c.arc(3, 3, 1.2, 0, TAU); c.fill();
    c.fillStyle = '#d8503f'; c.beginPath(); c.arc(0, 0, 8.6, Math.PI, 0); c.fill(); rr(c, -9, -1.6, 21, 3.6, 1.8); c.fill();
  },
};
/** Draws an icon centred on (x, y). At s = 1 it is about 24 units across. */
export function drawIcon(ctx, type, x, y, s = 1, rot = 0) {
  if (!rot) {
    sprite(ctx, `i|${type}|${s}`, x, y, -16 * s, -16 * s, 32 * s, 32 * s, (c) => { c.scale(s, s); ICONS[type](c); });
    return;
  }
  // Tilted or resizing icons share one slightly oversized sprite.
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s / 1.2, s / 1.2);
  sprite(ctx, `i|${type}|1.2`, 0, 0, -19.2, -19.2, 38.4, 38.4, (c) => { c.scale(1.2, 1.2); ICONS[type](c); }, false);
  ctx.restore();
}

/* ================================================================= scenery */

/* Leaf sets by theme, three each: spring, summer, lush, autumn. */
const LEAF = [['#4a9c4c', '#63b95c', '#86d175'], ['#3f9152', '#58ad62', '#7cc87c'], ['#67a53f', '#82c04f', '#a4d868'],
  ['#7aa53a', '#98bf4a', '#bcd968'], ['#5f9a45', '#7cb557', '#a0d177'], ['#d58fa8', '#eeb0c4', '#fbd0dd'],
  ['#2f8a5c', '#46a872', '#70c994'], ['#3a8f49', '#54ad5e', '#80cb80'], ['#2f7f6a', '#469c85', '#6fbfa6'],
  ['#c96f22', '#e58f35', '#f7b45c'], ['#b9462c', '#d86440', '#ee8d62'], ['#c99a26', '#e3b83c', '#f5d568']];
export function drawTree(ctx, x, y, s, v, t) {
  shadow(ctx, x + 6 * s, y, 34 * s, 11 * s);
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.9 + x) * 0.016);
  sprite(ctx, `tree|${v}|${s}`, 0, 0, -42 * s, -94 * s, 84 * s, 100 * s, (c) => paintTree(c, 0, 0, s, v), false);
  ctx.restore();
}
function paintTree(ctx, x, y, s, v) {
  if (v > 5) { ctx.save(); ctx.translate(x, y); ctx.scale(s * 1.18, s * 1.18); LOOKS.palm(ctx, 2); ctx.restore(); return; }   // the beach has palms
  const [a, b, c] = LEAF[v], w = 0;
  box(ctx, '#8d5f3b', x - 6 * s, y - 34 * s, 12 * s, 36 * s, 4 * s);
  disc(ctx, a, x + w * 0.5, y - 56 * s, 37 * s, 33 * s);
  disc(ctx, b, x - 3 * s + w, y - 63 * s, 31 * s, 27 * s);
  disc(ctx, c, x - 11 * s + w, y - 72 * s, 14 * s, 11 * s);
}
let RAIL = ['#c48b51', '#b0763f', '#e0ab6d'];
/** The colors of the fence: rails, the dark and the light side of a post. */
export function fenceColors(c) { RAIL = c || ['#c48b51', '#b0763f', '#e0ab6d']; }
export function drawFenceH(ctx, x0, x1, y) {
  const w = x1 - x0;
  sprite(ctx, `fh|${w}|${RAIL[0]}`, x0, y, -8, -34, w + 16, 42, (c) => paintFenceH(c, 0, w, 0));
}
export function drawFenceV(ctx, x, y0, y1) {
  const h = y1 - y0;
  sprite(ctx, `fv|${h}|${RAIL[0]}`, x, y0, -8, -34, 20, h + 40, (c) => paintFenceV(c, 0, 0, h));
}
export function paintFenceH(ctx, x0, x1, y) {
  ctx.fillStyle = 'rgba(58,48,16,.16)'; ctx.fillRect(x0, y - 1, x1 - x0, 5);
  box(ctx, RAIL[0], x0, y - 24, x1 - x0, 7, 3); box(ctx, RAIL[0], x0, y - 11, x1 - x0, 7, 3);
  const n = Math.max(1, Math.round((x1 - x0) / 46));
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); box(ctx, RAIL[1], x - 5.5, y - 32, 11, 35, 5); box(ctx, RAIL[2], x - 5.5, y - 32, 11, 31, 5); }
}
export function paintFenceV(ctx, x, y0, y1) {
  ctx.fillStyle = 'rgba(58,48,16,.16)'; ctx.fillRect(x + 3, y0, 7, y1 - y0);
  box(ctx, RAIL[0], x - 3, y0 - 22, 6, y1 - y0, 3);
  const n = Math.max(1, Math.round((y1 - y0) / 46));
  for (let i = 0; i < n; i++) { const y = lerp(y0, y1, i / n); box(ctx, RAIL[1], x - 5.5, y - 32, 11, 35, 5); box(ctx, RAIL[2], x - 5.5, y - 32, 11, 31, 5); }
}

/* ================================================================== people */

export const SKINS = ['#ffd9b8', '#f3c398', '#d9a071', '#a86f48', '#7d4f33'];
export const HAIR = ['#3a2a20', '#6b4226', '#a4632c', '#e0b04a', '#8d8d96', '#c4553a'];
export const SHIRTS = ['#5aa7e8', '#f08a5d', '#9d7be0', '#f2b33d', '#55c1a7', '#e86f9a', '#7d92b5'];

/** A chibi person with feet at (x, y). `pose.up` raises the arms to hold a stack. */
export function drawPerson(ctx, p, k, up) {
  const m = p.moveAmt, s = Math.sin(p.walk), bob = Math.abs(s) * 4.5 * m;
  const breathe = Math.sin(p.age * 2.6 + p.phase) * 0.012 * (1 - m);
  const sy = 1 + Math.cos(p.walk * 2) * -0.05 * m + breathe - p.squash * 0.22, sx = 1 + (1 - sy) * 0.8;
  const pop = elastic(p.age / 0.7);
  shadow(ctx, p.x, p.y, (17 - bob * 0.5) * pop, 7 * pop, 0.24);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(sx * pop, sy * pop);
  // Feet.
  const st = 6 * m;
  disc(ctx, k.shoes, -6 + s * st * p.fx * 0.8, -3 - Math.max(0, s) * 5 * m, 6, 4.2);
  disc(ctx, k.shoes, 6 - s * st * p.fx * 0.8, -3 - Math.max(0, -s) * 5 * m, 6, 4.2);
  ctx.translate(0, -bob);
  ctx.rotate(clamp(p.vx * 0.00035, -0.12, 0.12));
  const back = p.fy < -0.55, fx = p.fx * 5;
  const arm = (side) => {
    ctx.strokeStyle = k.sleeve || k.shirt; ctx.lineWidth = 7.5; ctx.lineCap = 'round';
    const high = up || (k.wave !== undefined && side === 1) || k.five === side;
    const hx = k.clap ? side * (2.5 + k.clap * 4.5) + fx : k.five === side ? side * 17 : k.wave !== undefined && side === 1 ? 18 + k.wave * 5 : up ? side * 15 : side * (14 + m), hy = k.clap ? -24 : high ? -51 : -15 + s * side * 5 * m;
    ctx.beginPath(); ctx.moveTo(side * 10, -25); ctx.quadraticCurveTo(side * 17, high ? -36 : -22, hx, hy); ctx.stroke();
    disc(ctx, k.skin, hx, hy, 4.4);
  };
  if (back) { arm(-1); arm(1); }
  box(ctx, k.shirt, -12.5, -31, 25, 26, 10);
  if (k.apron) {
    box(ctx, k.apron, -9 + p.fx * 2, back ? -17 : -23, 18, back ? 12 : 18, 5);
    if (!back) { ctx.strokeStyle = k.apron; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-7 + p.fx * 2, -21); ctx.lineTo(-7, -30); ctx.moveTo(7 + p.fx * 2, -21); ctx.lineTo(7, -30); ctx.stroke(); }
  }
  // The badge of a rank: green, silver or gold.
  if (k.badge && !back) { const x = 7 + p.fx * 2; disc(ctx, '#fff', x, -21, 4.6); disc(ctx, ['#5cb85c', '#9fb2c4', '#f2a81d'][k.badge - 1], x, -21, 3.5); }
  // Head.
  disc(ctx, k.skin, 0, -41, 14.5, 13.8);
  if (k.hair) {
    ctx.fillStyle = k.hair; ctx.beginPath();
    if (back) ctx.ellipse(0, -42, 15, 14, 0, 0, TAU);
    else { ctx.ellipse(-fx * 0.35, -44, 15.2, 12.8, 0, Math.PI * 0.97, Math.PI * 2.03); ctx.quadraticCurveTo(fx, -50, -14, -44); }
    ctx.fill();
    if (k.bun) disc(ctx, k.hair, -fx * 0.6, -57, 6);
    if (k.long && !back) { box(ctx, k.hair, -16 - fx * 0.2, -46, 6, 20, 3); box(ctx, k.hair, 10 - fx * 0.2, -46, 6, 20, 3); }
  }
  if (!back) {
    const ey = -40 + p.fy * 1.6, blink = (p.age + p.phase) % 3.4 < 0.12 ? 0.15 : 1;
    disc(ctx, '#3d2b20', fx - 4.8, ey, 2, 2.7 * blink); disc(ctx, '#3d2b20', fx + 4.8, ey, 2, 2.7 * blink);
    disc(ctx, 'rgba(240,110,90,.35)', fx - 8, ey + 4.6, 2.6, 1.8); disc(ctx, 'rgba(240,110,90,.35)', fx + 8, ey + 4.6, 2.6, 1.8);
    ctx.strokeStyle = '#3d2b20'; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    ctx.beginPath();
    if (k.sad) ctx.arc(fx, ey + 8.5, 2.6, Math.PI * 1.2, Math.PI * 1.8); else ctx.arc(fx, ey + 3.4, 2.8, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }
  if (k.hat === 'straw') {
    disc(ctx, '#d29c37', 0, -48.5, 20.5, 7); disc(ctx, '#f3c75f', 0, -49.5, 20.5, 6.6);
    box(ctx, '#f8d57c', -11, -60, 22, 13, 7); ctx.fillStyle = k.band; ctx.fillRect(-11, -52.5, 22, 3.8);
  } else if (k.hat === 'cowboy') {
    disc(ctx, '#8c5a2d', 0, -48.5, 22, 6.5); disc(ctx, '#b0763f', 0, -50, 21, 5.6); box(ctx, '#b0763f', -11, -64, 22, 16, 7); ctx.fillStyle = '#5b3a2a'; ctx.fillRect(-11, -53.5, 22, 3.6);
  } else if (k.hat === 'master') {
    disc(ctx, '#c98a14', 0, -48.5, 22, 6.8); disc(ctx, '#ffd75a', 0, -50, 21, 6); box(ctx, '#ffd75a', -11, -65, 22, 17, 7); ctx.fillStyle = '#d8503f'; ctx.fillRect(-11, -54, 22, 4); disc(ctx, '#fff', 0, -58, 3.6); disc(ctx, '#d8503f', 0, -58, 1.8);
  } else if (k.hat === 'chef') {
    disc(ctx, '#fff', -7, -63, 8); disc(ctx, '#fff', 7, -63, 8); disc(ctx, '#fff', 0, -67, 9); box(ctx, '#e6e1d8', -11, -56, 22, 9, 3); box(ctx, '#fff', -11, -58, 22, 8, 3);
  } else if (k.hat === 'flower') {
    ['#ff8fb5', '#ffd75a', '#fff', '#ff8f6b', '#c9a4f0'].forEach((q, i) => { const a = Math.PI * (1.02 + i * 0.24), x = Math.cos(a) * 14, y = -48 + Math.sin(a) * 8; disc(ctx, '#6fbf5a', x + 2, y + 2, 4); disc(ctx, q, x, y, 4.8); disc(ctx, '#f2a81d', x, y, 1.7); });
  } else if (k.hat === 'party') {
    ctx.fillStyle = '#4fa3e0'; ctx.beginPath(); ctx.moveTo(-10, -51); ctx.lineTo(10, -51); ctx.lineTo(1, -76); ctx.fill(); disc(ctx, '#ffd75a', -3, -56, 2.4); disc(ctx, '#ff8fb5', 4, -60, 2.4); disc(ctx, '#ffd75a', 1, -76, 4);
  } else if (k.hat === 'crown') {
    ctx.fillStyle = '#f2b33d'; ctx.beginPath(); ctx.moveTo(-12, -49); ctx.lineTo(-14, -65); ctx.lineTo(-6, -57); ctx.lineTo(0, -68); ctx.lineTo(6, -57); ctx.lineTo(14, -65); ctx.lineTo(12, -49); ctx.fill(); disc(ctx, '#e8503f', 0, -54, 2.6); disc(ctx, '#fff', -7, -53, 1.6); disc(ctx, '#fff', 7, -53, 1.6);
  } else if (k.hat === 'cap') {
    ctx.fillStyle = k.band; ctx.beginPath(); ctx.ellipse(0, -45, 15, 13, 0, Math.PI, TAU); ctx.fill();
    if (!back) box(ctx, k.band, fx - 11, -47.5, 22, 5, 2.5);
  }
  if (!back) { arm(-1); arm(1); }
  ctx.restore();
}

/** Shared movement, animation and carrying for every character. */
export class Actor {
  constructor(x, y) {
    Object.assign(this, { x, y, vx: 0, vy: 0, fx: 0, fy: 1, r: 15, walk: 0, moveAmt: 0, squash: 0, age: 0, phase: rand(0, 6), swx: 0, swv: 0, swy: 0, swvy: 0 });
    this.stack = [];
    this.incoming = 0; this.air = [];      // on the way into the hands
    this.cap = 6;
    this.xfer = 0;
    this.streak = 0;
    this.streakT = 0;
    this.crop = null;
    this.prog = 0;
  }
  get load() { return this.stack.length + this.incoming; }
  get full() { return this.load >= this.cap; }

  animate(dt) {
    this.age += dt;
    const sp = Math.hypot(this.vx, this.vy);
    this.moveAmt = lerp(this.moveAmt, clamp(sp / 110, 0, 1), 1 - Math.exp(-14 * dt));
    this.walk += sp * dt * 0.062;
    if (sp > 12) {
      const k = 1 - Math.exp(-12 * dt);
      this.fx = lerp(this.fx, this.vx / sp, k); this.fy = lerp(this.fy, this.vy / sp, k);
    }
    this.squash = Math.max(0, this.squash - dt * 6);
    // The stack leans on an under-damped spring, so it trails in turns and wobbles on a stop.
    const K = 95, C = 8.5;
    this.swv += ((-this.vx * 0.062 - this.swx) * K - this.swv * C) * dt; this.swx += this.swv * dt;
    this.swvy += ((-this.vy * 0.022 - this.swy) * K - this.swvy * C) * dt; this.swy += this.swvy * dt;
    this.xfer = Math.max(0, this.xfer - dt);
    this.streakT -= dt;
    if (this.streakT <= 0) this.streak = 0;
  }

  /** Steers in a straight line. Returns true on arrival. */
  walkTo(dt, x, y, speed) {
    const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy);
    if (d <= speed * dt || d < 1) { this.x = x; this.y = y; this.vx = 0; this.vy = 0; return true; }
    this.vx = dx / d * speed; this.vy = dy / d * speed;
    this.x += this.vx * dt; this.y += this.vy * dt;
    return false;
  }

  /** Screen position of the i-th carried item. */
  slot(i) {
    const gap = Math.min(13.5, 165 / Math.max(1, this.stack.length)), q = Math.pow(i / 7, 1.35);
    const bob = Math.abs(Math.sin(this.walk - i * 0.12)) * 4.5 * this.moveAmt;
    return { x: this.x + clamp(this.swx * q, -46, 46), y: this.y - 67 - i * gap - bob + clamp(this.swy * q, -14, 14) };
  }

  receive(w, type, x, y, far) {
    this.incoming++; this.air.push(type);
    const n = this.load;
    w.send(type, x, y, () => this.slot(this.stack.length), () => {
      this.incoming--; this.air.splice(this.air.indexOf(type), 1);
      this.stack.push(type);
      this.squash = Math.min(1, this.squash + 0.45);
      w.sfx('pop', n - 1, far ? 0.18 : 1);
    });
  }

  /** Removes the topmost item of a type; returns where it was, or null. */
  take(type) {
    const i = type ? this.stack.lastIndexOf(type) : this.stack.length - 1;
    if (i < 0) return null;
    const pos = this.slot(i);
    pos.type = this.stack.splice(i, 1)[0];
    this.streakT = 0.7;
    return pos;
  }

  /** Harvests one crop at a time within reach. */
  harvest(w, dt, rate, reach, only) {
    if (this.crop && (!this.crop.ripe || this.full || dist(this.x, this.y, this.crop.x, this.crop.y) > reach + 10)) this.release();
    if (this.full) return;
    if (!this.crop) {
      let best = reach;
      for (const k in w.plots) {
        if (only && only !== k || this === w.player && w.fussy && w.room(k) <= this.stack.filter((t) => t === k).length) continue;
        for (const c of w.plots[k].crops) {
          const d = dist(this.x, this.y, c.x, c.y);
          if (c.ripe && !c.by && !c.gold && d < best) { best = d; this.crop = c; }
        }
      }
      if (!this.crop) return;
      this.crop.by = this;
      this.prog = 0;
    }
    this.prog += dt * rate / 0.3;
    if (this.prog >= 1) {
      const c = this.crop;
      this.release();
      c.pick(w);
      this.receive(w, c.type, c.x, c.y - 26, this !== w.player);
    }
  }
  release() { if (this.crop) this.crop.by = null; this.crop = null; this.prog = 0; }

  drawStack(ctx) {
    if (!this.stack.length) return;
    const b = this.slot(0);
    box(ctx, '#a86f3b', b.x - 15, b.y + 9, 30, 5, 2.5);
    for (let i = 0; i < this.stack.length; i++) {
      const s = this.slot(i);
      drawIcon(ctx, this.stack[i], s.x, s.y, 1.06, clamp(this.swx * i * 0.0022, -0.3, 0.3));
    }
  }
  drawRing(ctx) {
    const c = this.crop;
    if (!c) return;
    ctx.lineCap = 'round';
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(70,50,30,.35)'; ctx.beginPath(); ctx.arc(c.x, c.y - 22, 21, 0, TAU); ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(c.x, c.y - 22, 21, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(this.prog, 0.02, 1)); ctx.stroke();
  }
}

export class Player extends Actor {
  constructor(x, y) {
    super(x, y);
    this.look = { skin: '#f8cda4', hair: '#7a4a28', shirt: '#e8503f', apron: '#4579c4', shoes: '#6b4430', hat: 'straw', band: '#d8503f' };
    this.maxT = 0; this.stillT = 0;
  }
  update(dt, w) {
    this.cap = 6 + w.up.carry * 2;
    const sp = w.playerSpeed, k = 1 - Math.exp(-15 * dt);
    this.vx = lerp(this.vx, w.input.x * sp, k); this.vy = lerp(this.vy, w.input.y * sp, k);
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.animate(dt);
    // Seconds of standing still with nothing else to do.
    this.stillT = Math.hypot(this.vx, this.vy) > 14 || w.input.x || w.input.y || this.crop || this.xfer || w.world.trading && this.incoming ? 0 : this.stillT + dt;
    this.riding = w.tractor?.rider === this;
    // Outside the market nothing is picked up or put down by walking past.
    w.rest?.rest(this);
    if (!w.world.trading) { this.release(); this.maxT = 0; return; }
    if (w.world.hand.busy) { this.release(); this.maxT = 0; return; }           // both hands are full
    if (!this.riding) this.harvest(w, dt, w.harvestRate, 98); // reaches a whole plot from its middle
    if (!w.rest?.player(this, dt) && !this.xfer) this.transfer(w);
    const full = this.stack.length >= this.cap;
    if (full && !this.maxT) w.sfx('full');
    this.maxT = full ? this.maxT + dt : 0;
  }
  /** At the ice house and the storehouse you put down what you bring. Come with free hands and stand still, and you take something out. */
  atIce(w) {
    const bins = [...(w.ice?.bins || []), ...(w.store?.bins || [])], b = bins.reduce((a, q) => (dist(this.x, this.y, q.inX, q.inY) < dist(this.x, this.y, a.inX, a.inY) ? q : a), bins[0]);
    if (!b || dist(this.x, this.y, b.inX, b.inY) > 62) { this.iceTake = null; return null; }
    this.iceTake ??= !this.stack.some((t) => b.m.bin(t));
    return b;
  }
  transfer(w) {
    const step = 0.085, bin = this.atIce(w);
    if (bin && this.iceTake) { if (this.stillT > 0.25 && bin.count && !this.full) { bin.give(w, this); this.xfer = 0.14; } return; }
    for (const k in w.shelves) {
      const s = w.shelves[k];
      if (s.space > 0 && s.near(this) && this.stack.includes(k)) { s.accept(w, this); this.xfer = step; return; }
    }
    for (const t of w.targets()) {
      if (!t.plate && dist(this.x, this.y, t.inX, t.inY) < (t.reach || 52) && t.space > 0 && this.stack.includes(t.needs)) { t.accept(w, this); this.xfer = step; return; }
    }
    for (const m of w.machines) {
      // In the kitchen yard nobody picks up plates by walking past: stand in front of them.
      if (m.kind === 'drinks' || m.kind === 'platter' || (m.station && this.stillT < 0.15)) continue;
      if (!this.full && m.output > 0 && dist(this.x, this.y, m.outX, m.outY) < 54) { m.give(w, this); this.xfer = step; return; }
    }
  }
  draw(ctx, w) {
    if (this.riding) return;
    const look = w?.teamLook ? w.teamLook(this.look) : this.look;
    if (w?.rest?.drawRest(ctx, this, look)) return;
    const hand = w?.world?.hand; drawPerson(ctx, this, hand?.five ? { ...look, five: hand.five.side } : look, this.stack.length > 0 && !hand?.busy);
    if (!(w?.rest?.open && w.rest.near(this.x) && w.rest.drawTray(ctx, this))) this.drawStack(ctx);
  }
  drawOverlay(ctx) {
    this.drawRing(ctx);
    if (this.maxT) {
      const t = this.slot(this.stack.length), y = t.y - 14 + Math.sin(this.age * 6) * 2.5, s = elastic(this.maxT / 0.5);
      scaled(ctx, t.x, y, s, s, () => {
        box(ctx, '#fff', t.x - 29, y - 14, 58, 28, 14); box(ctx, '#e8412f', t.x - 26, y - 11, 52, 22, 11);
        label(ctx, 'MAX', t.x, y + 1, 15, '#fff');
      });
    }
  }
}

/* ================================================================ customers */

export class Customer extends Actor {
  constructor(w, x, y, wants) {
    super(x, y);
    this.look = { skin: pick(SKINS), hair: pick(HAIR), shirt: pick(SHIRTS), shoes: pick(['#5a4636', '#3f4757', '#8a4b3a']), bun: Math.random() < 0.25, long: Math.random() < 0.3, hat: w.def.id === 'texas' && Math.random() < 0.55 ? 'straw' : '', band: '#8c5a2d' };
    this.speed = rand(...MARKET.walk);
    this.lane = w.doorIn + rand(-24, 24);
    this.path = [{ x: y > 1000 ? this.lane : x, y: 560 }];
    this.state = 'enter';
    this.wants = wants;
    this.at = 0;
    this.pat = 1;                   // patience, from 1 down to 0
    this.waited = 0;
    this.total = 0;
    this.why = '';                  // what went wrong: 'empty', 'queue' or 'price'
    this.mood = '';
    this.gone = false;
    this.atSpot = false;
    this.arrived = false;
    this.age = 0.7;
    this.clapT = 0;
  }
  get shopping() { return this.state === 'enter' || this.state === 'browse'; }

  update(dt, w) {
    this.vx = this.vy = 0; this.waveT = Math.max(0, (this.waveT || 0) - dt);
    if (!this.held) this[this.state](dt, w);
    this.animate(dt);
    this.clapT -= dt;
  }
  /** Turns to something wonderful and claps for a moment. */
  clap(at, t = 1.7) { this.clapT = t + rand(0, 0.4); const d = Math.max(1, dist(this.x, this.y, at.x, at.y)); this.clapX = (at.x - this.x) / d; this.clapY = Math.max(-0.45, (at.y - this.y) / d); }

  enter(dt, w) {
    if (this.walkTo(dt, this.path[0].x, this.path[0].y, this.speed * (this.y > 1290 ? 1.5 : 1))) { this.path.shift(); if (!this.path.length) this.startShelf(w); }
  }

  startShelf(w) {
    const o = this.wants[this.at];
    if (!o) { this.finishShopping(w); return; }
    // Nobody joins a crowd in front of an empty shelf.
    if (!w.shelves[o.type] || w.blocked(o.type)) { w.wanted(o); w.missed(o, 'empty'); this.why = 'empty'; this.next(w); return; }
    this.state = 'browse';
    this.shelf = w.shelves[o.type];
    this.arrived = false;
    const used = new Set(w.customers.filter((c) => c !== this && c.state === 'browse' && c.shelf === this.shelf).map((c) => c.place));
    this.place = 0;
    while (used.has(this.place)) this.place++;
  }

  /** Stands at the shelf, takes items as they appear, and eventually loses patience. */
  browse(dt, w) {
    const col = [0, -1, 1][this.place % 3], row = Math.floor(this.place / 3), o = this.wants[this.at];
    if (!this.walkTo(dt, this.shelf.x + col * 54, this.shelf.y + 64 + row * 44, this.speed)) return;
    this.fx = lerp(this.fx, 0, dt * 9); this.fy = lerp(this.fy, -0.5, dt * 9);
    if (!this.arrived) {
      this.arrived = true;
      w.wanted(o);
      if (w.refuses(o.type)) { w.missed(o, 'price'); this.why = 'price'; this.priceT = 1.4; this.next(w); return; }
    }
    if (o.got >= o.n) { if (!this.incoming) this.next(w); return; }
    if (this.shelf.count > 0) {
      if (this.xfer) return;
      this.xfer = 0.22;
      const p = this.shelf.itemPos(this.shelf.count - 1);
      this.shelf.count--;
      o.got++;
      this.total += w.price(o.type);
      if (this.shelf.gold > 0) { this.shelf.gold--; this.total += w.price(o.type); w.float('×2', p.x, p.y - 26, '#d9930f', 20); }      // from a golden batch
      // It smells wonderful: a small smile.
      if (o.got === 1 && w.count(w.keyOf(o.type), 'quality') && Math.random() < 0.6) { this.squash = 1; w.steam(this.x + 14, this.y - 70); w.float('♥', this.x + 16, this.y - 84, '#f0607f', 20); }
      this.pat = Math.min(1, this.pat + 0.12);
      this.receive(w, o.type, p.x, p.y, true);
      return;
    }
    this.lose(dt / this.shelf.waits, w);
    if (this.pat <= 0) { w.missed(o, 'empty'); this.why = 'empty'; this.pat = 0.4; this.next(w); }
  }
  /** Patience runs down while waiting. */
  lose(dt, w) { this.waited += dt; this.pat -= dt / w.patience(); }
  next(w) { this.at++; this.startShelf(w); }

  finishShopping(w) {
    this.shelf = null;
    if (this.wants.some((o) => o.got)) { if (w.queue.length < MARKET.line) this.line(w); else { this.state = 'stroll'; this.seeT = 0; } }
    else if (!this.second && this.why === 'empty' && this.other(w)) this.startShelf(w);
    else { w.lost(this, this.why); this.exit(w); }
  }

  line(w) { this.state = 'queue'; this.pat = Math.max(this.pat, 0.75); w.queue.push(this); }
  /** What they came for is gone, so they look for something else once. */
  other(w) {
    const t = Object.keys(w.shelves).filter((k) => w.shelves[k].count > 2 && !this.wants.some((o) => o.type === k)).sort((a, b) => w.shelves[b].count - w.shelves[a].count)[0];
    this.second = true;
    if (t) this.wants.push({ type: t, n: 1, got: 0 });
    return !!t;
  }
  /** The line is long. They look around until there is room, and lose no patience. */
  stroll(dt, w) {
    if (w.queue.length < MARKET.line && w.customers.find((c) => c.state === 'stroll') === this) { this.line(w); return; }
    if (!this.see || (this.seeT -= dt) <= 0) { this.see = { x: rand(1190, 1770), y: rand(860, 968) }; this.seeT = rand(5, 9); this.look0 = rand(-1, 1); }
    if (this.walkTo(dt, this.see.x, this.see.y, this.speed * 0.8)) { this.fx = lerp(this.fx, this.look0, dt * 4); this.fy = lerp(this.fy, 0.3, dt * 4); }
  }

  exit(w) { this.state = 'leave'; this.path = w.pathOut(this.x); this.moodT = 0; }

  queue(dt, w) {
    const i = w.queue.indexOf(this), s = w.queueSpot(i);
    this.atSpot = this.walkTo(dt, s.x, s.y, this.speed) && !this.incoming;
    if (!this.atSpot) return;
    this.fx = lerp(this.fx, -1, dt * 9); this.fy = lerp(this.fy, 0.25, dt * 9);
    if ((i === 0 && w.register.prog > 0) || this.paid > 0) return;   // being served right now
    this.lose(dt / (1.35 * w.register.waits), w);
    if (this.pat > 0) return;
    w.queue.splice(i, 1);
    for (const t of this.stack.splice(0)) w.putBack(t);
    this.why = 'queue';
    w.lost(this, 'queue');
    this.exit(w);
  }

  leave(dt) {
    this.moodT += dt;
    if (this.stopT > 0) { this.stopT -= dt; return; }       // looks at something nice
    if (this.walkTo(dt, this.path[0].x, this.path[0].y, this.speed * (this.y > 1290 ? 1.5 : 1))) { this.path.shift(); if (!this.path.length) this.gone = true; }
  }

  draw(ctx) {
    if (this.clapT > 0) {
      const { fx, fy } = this;
      this.fx = this.clapX; this.fy = this.clapY; this.look.clap = 1 + Math.sin(this.age * 22);
      drawPerson(ctx, this, this.look, false);
      this.fx = fx; this.fy = fy; this.look.clap = 0;
      return;
    }
    drawPerson(ctx, this, this.waveT > 0 ? { ...this.look, wave: Math.sin(this.age * 14) } : this.look, false);
    const n = this.held ? 0 : this.stack.length;
    // Whoever has paid carries it home in a paper bag.
    if (n && this.state === 'leave') {
      const x = this.x + (this.fx < 0 ? -1 : 1) * 15, y = this.y - 5 - Math.abs(Math.sin(this.walk)) * 4 * this.moveAmt;
      ctx.strokeStyle = '#a5753f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 21, 5, Math.PI, 0); ctx.stroke();
      drawIcon(ctx, this.stack[n - 1], x + 2, y - 23, 0.6); box(ctx, '#d9b07a', x - 10, y - 20, 20, 20, 3); box(ctx, '#e8c795', x - 10, y - 20, 20, 5, 2); disc(ctx, '#e8503f', x, y - 9, 3.6);
      return;
    }
    if (!n) return;
    // Shopping basket held in front.
    const bob = Math.abs(Math.sin(this.walk)) * 4.5 * this.moveAmt, bx = this.x + this.fx * 12, by = this.y - 13 - bob;
    ctx.strokeStyle = '#9a6330'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(bx, by - 3, 11, Math.PI, 0); ctx.stroke();
    for (let i = 0; i < Math.min(n, 4); i++) drawIcon(ctx, this.stack[i], bx - 7 + (i % 3) * 7, by - 7 - Math.floor(i / 3) * 7, 0.66);
    box(ctx, '#c58446', bx - 14, by - 4, 28, 13, 4); box(ctx, '#dea263', bx - 14, by - 4, 28, 4, 2);
  }
  slot() { return { x: this.x + this.fx * 12, y: this.y - 20 }; }
  drawPatience(ctx, x, y) {
    const k = clamp(this.pat, 0, 1);
    box(ctx, '#6b5a48', x - 19, y - 3, 38, 8, 4);
    box(ctx, k > 0.6 ? '#5fc873' : k > 0.35 ? '#ffc93d' : '#f0604c', x - 17, y - 1, Math.max(4, 34 * k), 4, 2);
  }

  drawBubble(ctx, w) {
    let rows = null;
    if (this.state === 'queue' && w.queue[0] !== this && this.atSpot && this.pat < 0.9 && w.world.has('patience')) this.drawPatience(ctx, this.x, this.y - 68);
    if (this.shopping) rows = this.wants.filter((o, i) => o.got < o.n && (this.state === 'enter' || i === this.at)).map((o) => [o.type, `${o.n - o.got}`]);
    else if (this.state === 'queue' && w.queue[0] === this && this.atSpot) rows = [['cash', '']];
    else if (this.state === 'leave' && this.moodT < 3 && !this.held) rows = [[this.mood === 'sad' ? { empty: 'noshelf', queue: 'clock', price: 'tag' }[this.why] || 'sad' : this.why ? 'meh' : 'heart', '']];
    if (!rows?.length) return;
    const cw = rows.map((r) => (r[1] ? 42 : 28)), W = cw.reduce((a, b) => a + b, 0) + 12, H = 34;
    const x = this.x, y = this.y - 82 + Math.sin(this.age * 2.4 + this.phase) * 1.6;
    const late = this.pat < 0.35 || (this.mood === 'sad' && this.state === 'leave');
    ctx.fillStyle = 'rgba(58,48,16,.16)'; rr(ctx, x - W / 2, y - H / 2 + 3, W, H, 16); ctx.fill();
    ctx.fillStyle = late ? '#ffe1d6' : '#fff';
    rr(ctx, x - W / 2, y - H / 2, W, H, 16); ctx.fill();
    disc(ctx, ctx.fillStyle, x - 3, y + H / 2 + 3, 4.6); disc(ctx, ctx.fillStyle, x - 1, y + H / 2 + 10, 2.6);
    let cx = x - W / 2 + 6;
    rows.forEach(([t, n], i) => {
      drawIcon(ctx, t, cx + 14, y, 0.95);
      if (n) label(ctx, n, cx + 33, y + 1, 17, '#4a3526');
      cx += cw[i];
    });
    // The patience bar appears once the shopper has really started waiting.
    if (w.world.has('patience') && this.pat < 0.9 && (this.state === 'browse' || this.state === 'queue')) this.drawPatience(ctx, x, y + H / 2 - 1);
  }
}

/* ==================================================================== crops */

export const TREES = new Set(['apple', 'orange', 'lime', 'coconut']);
/** What lives in the water. */
export const WET = new Set(['fish', 'shrimp', 'crab']);
const FRUIT = { apple: ['#b3173a', '#e8405c'], orange: ['#dd7413', '#fba03a'], lime: ['#4c9a2a', '#a5dc55'] };
const CROP_ART = { wheat: 'wheat', tomato: 'bush', chili: 'chili', corn: 'corn' };
const fruit = (c, type, x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); ICONS[type](c); c.restore(); };

class Crop {
  constructor(type, x, y, grow, g) { Object.assign(this, { type, x, y, grow, g, by: null, pop: 1, gold: 0, sway: rand(0, 6) }); }
  get ripe() { return this.g >= 1; }
  pick(w) { this.g = 0; this.pop = 0; w.made(this.type); const wet = WET.has(this.type); w.puff(this.x, this.y - (wet ? 4 : 18), wet ? 7 : 4, wet ? '#e4fbff' : this.type === 'wheat' ? '#ffd35c' : '#a5dd7c'); if (wet) w.sfx('pop', 0, 0.5); }
  update(dt) {
    const was = this.stage;
    if (this.g < 1) this.g = Math.min(1, this.g + dt / this.grow);
    if (this.stage !== was && this.pop > 0) this.pop = 0;
    this.pop = Math.min(1, this.pop + dt / 0.6);
  }
  get stage() { return this.g < 0.38 ? 0 : this.g < 1 ? 1 : 2; }

  draw(ctx, w) {
    if (this.pop < 0) return;       // not planted yet
    const { x, y } = this, s = 0.55 + 0.45 * elastic(this.pop), st = this.stage;
    if (WET.has(this.type)) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); LOOKS.wet(ctx, this, w); ctx.restore();
      if (this.by && this.type !== 'crab') LOOKS.net(ctx, x, y, this.by.x + (this.by.x < x ? 10 : -10), this.by.y, this.by.prog || 0, this.type);
      if (this.gold > 0) this.glow(ctx, w.time, false);
      return;
    }
    const near = clamp(1 - dist(x, y, w.player.x, w.player.y) / 40, 0, 1);
    const lean = Math.sin(w.time * 1.8 + this.sway) * 0.045 + (x < w.player.x ? -1 : 1) * near * 0.28;
    ctx.save(); ctx.translate(x, y); ctx.scale(2 - s > 1.3 ? 1.3 : 2 - s, s);
    const tree = TREES.has(this.type);
    shadow(ctx, 0, 0, tree ? 14 + st * 7 : st ? 19 : 9, tree ? 5 + st * 2 : st ? 7 : 4, 0.22);
    ctx.rotate(tree ? lean * 0.3 : lean);
    sprite(ctx, `crop|${this.type}|${st}|${this.type === 'spice' ? this.hue : ''}`, 0, 0, -38, -84, 78, 92, (c) => this.paint(c, st), false);
    ctx.restore();
    if (this.gold > 0) this.glow(ctx, w.time, tree);
  }
  /** The golden crop. */
  glow(ctx, t, tree) {
    const { x } = this, y = this.y - (tree ? 44 : 24), k = Math.min(1, this.gold);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 4, x, y, 58 + Math.sin(t * 5) * 6);
    g.addColorStop(0, `rgba(255,205,60,${0.75 * k})`); g.addColorStop(1, 'rgba(255,190,40,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 70, y - 70, 140, 140); ctx.restore();
    ctx.fillStyle = '#fff8d0';
    for (let i = 0; i < 6; i++) { const a = t * 1.4 + i * 1.05, r = 26 + Math.sin(t * 3 + i * 2) * 8, s = 3 + Math.sin(t * 7 + i) * 2, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * 0.8; ctx.beginPath(); for (let j = 0; j < 8; j++) { const q = j * TAU / 8, d = j % 2 ? s * 0.5 : s * 1.8; ctx.lineTo(X + Math.cos(q) * d, Y + Math.sin(q) * d); } ctx.fill(); }
    drawIcon(ctx, 'star', x, y - 44 + Math.sin(t * 4) * 4, 1.05);
  }
  paint(ctx, st) {
    if (this.type === 'coconut') LOOKS.palm(ctx, st, st === 2);
    else if (this.type === 'spice') LOOKS.spices(ctx, st, this.hue || 0);
    else if (WET.has(this.type)) { ctx.save(); LOOKS.wet(ctx, { type: this.type, stage: st, sway: 0.31 }, { time: 0.4 }); ctx.restore(); }
    else if (TREES.has(this.type)) this.tree(ctx, st);
    else if (st === 0) {
      ctx.fillStyle = '#6cc04a';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-13, -5, -11, -15); ctx.quadraticCurveTo(-2, -12, 0, 0); ctx.quadraticCurveTo(13, -7, 10, -18); ctx.quadraticCurveTo(1, -13, 0, 0); ctx.fill();
    } else (this[CROP_ART[this.type]])(ctx, st);
  }
  wheat(ctx, st) {
    const ready = st === 2, h = ready ? 42 : 27;
    ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = ready ? '#d99a22' : '#6db748';
    ctx.beginPath();
    for (const o of [-13, -6.5, 0, 6.5, 13]) { ctx.moveTo(o * 0.7, 0); ctx.quadraticCurveTo(o * 0.8, -h * 0.5, o * 1.15, -h + Math.abs(o) * 0.45); }
    ctx.stroke();
    for (const o of [-13, 13, -6.5, 6.5, 0]) {
      const ex = o * 1.15, ey = -h + Math.abs(o) * 0.45;
      if (!ready) { disc(ctx, '#93d05f', ex, ey, 2.7, 5.4); continue; }
      disc(ctx, '#e0a02a', ex, ey - 2, 5, 11); disc(ctx, '#ffcf52', ex - 0.8, ey - 4, 3.3, 8.6);
      ctx.strokeStyle = '#e9b03a'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(ex - 3.6, ey - 3); ctx.lineTo(ex, ey); ctx.lineTo(ex + 3.4, ey - 3); ctx.moveTo(ex - 3.4, ey + 2.6); ctx.lineTo(ex, ey + 5.6); ctx.lineTo(ex + 3.2, ey + 2.6); ctx.stroke();
    }
  }
  corn(ctx, st) {
    const h = st === 2 ? 58 : 34;
    ctx.lineCap = 'round'; ctx.strokeStyle = '#4fa14b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    ctx.fillStyle = '#6cc04a';
    for (const [y, d] of [[0.15, 1], [0.3, -1], [0.5, 1], [0.68, -1]]) { ctx.beginPath(); ctx.moveTo(0, -h * y); ctx.quadraticCurveTo(d * 13, -h * y - 17, d * 21, -h * y - 2); ctx.quadraticCurveTo(d * 11, -h * y - 6, 0, -h * y + 4); ctx.fill(); }
    if (st === 2) { fruit(ctx, 'corn', -7, -33, 0.72); fruit(ctx, 'corn', 7, -42, 0.72); }
    ctx.strokeStyle = '#e8c65a'; ctx.lineWidth = 2; ctx.beginPath(); for (const o of [-5, 0, 5]) { ctx.moveTo(0, -h); ctx.lineTo(o, -h - 8); } ctx.stroke();
  }
  bush(ctx, st) {
    const k = st === 2 ? 1 : 0.72;
    box(ctx, '#b98148', -2, -50 * k, 4, 50 * k, 2);
    disc(ctx, '#3f9a4b', 0, -16 * k, 21 * k, 16 * k); disc(ctx, '#54b058', -1, -28 * k, 17 * k, 15 * k); disc(ctx, '#74c96a', -6 * k, -34 * k, 8 * k, 6 * k);
    if (st === 2) for (const [a, b, r] of [[-10, -14, 7], [9, -20, 7.4], [-3, -31, 6.4]]) { disc(ctx, '#d93a28', a, b, r); disc(ctx, '#f7604a', a - 1, b - 1, r * 0.76); disc(ctx, 'rgba(255,255,255,.6)', a - 2.4, b - 2.4, 1.6); }
    else for (const [a, b] of [[-7, -12], [6, -19]]) disc(ctx, '#ffe27a', a, b, 2.7);
  }
  chili(ctx, st) {
    const k = st === 2 ? 1 : 0.7;
    disc(ctx, '#2f7f46', 0, -14 * k, 20 * k, 14 * k); disc(ctx, '#46a05a', -1, -25 * k, 16 * k, 13 * k); disc(ctx, '#6cc07a', -6 * k, -31 * k, 7 * k, 5 * k);
    if (st === 2) for (const [a, b, z] of [[-12, -12, 0.55], [9, -14, 0.58], [-2, -26, 0.52], [3, -4, 0.5]]) fruit(ctx, 'chili', a, b, z);
    else for (const [a, b] of [[-7, -12], [6, -17]]) disc(ctx, '#fff', a, b, 2.6);
  }
  tree(ctx, st) {
    const k = [0.45, 0.74, 1][st];
    box(ctx, '#93623b', -5 * k, -30 * k, 10 * k, 31 * k, 3);
    disc(ctx, '#3f9152', 0, -44 * k, 29 * k, 26 * k); disc(ctx, '#58ad62', -2 * k, -49 * k, 25 * k, 21 * k); disc(ctx, '#83cd80', -9 * k, -57 * k, 10 * k, 7 * k);
    if (st === 1) for (const [a, b] of [[-12, -36], [9, -30], [4, -46]]) disc(ctx, '#ffd9e6', a, b, 3);
    if (st === 2) for (const [a, b] of [[-14, -38], [12, -36], [1, -54], [0, -31]]) { const [dark, light] = FRUIT[this.type]; disc(ctx, dark, a, b, 6.4); disc(ctx, light, a - 0.9, b - 0.9, 4.8); disc(ctx, 'rgba(255,255,255,.65)', a - 2.2, b - 2.2, 1.4); }
  }
}

const GRID = [[3, 2], [3, 3], [4, 3]];
export class CropPlot {
  constructor(type, x, y, w, h, grow, g0, level, instant = true) {
    Object.assign(this, { type, x, y, w, h, grow, g0, age: instant ? 9 : 0, crops: [] });
    this.resize(level);
  }
  /** Adds crops for a field level. Existing ones keep growing and just shuffle along. */
  resize(level) {
    this.level = level;
    const [cols, rows] = GRID[clamp(level, 0, 2)], step = Math.min(0.31, 0.93 / cols);
    for (let i = 0; i < cols * rows; i++) {
      const x = this.x + (i % cols - (cols - 1) / 2) * this.w * step, r = Math.floor(i / cols);
      const y = this.y + this.h * (rows === 2 ? (r ? 0.35 : -0.07) : -0.17 + r * 0.275);
      if (this.crops[i]) Object.assign(this.crops[i], { x, y });
      else this.crops.push(new Crop(this.type, x, y, this.grow * rand(0.9, 1.12), this.g0));
      this.crops[i].hue = r;
    }
  }
  get ripeCount() { let n = 0; for (const c of this.crops) if (c.ripe && !c.gold) n++; return n; }
  update(dt, w) {
    this.age += dt;
    const speed = dt * w.growth(this.type);
    for (const c of this.crops) c.update(speed);
  }
  drawSoil(ctx) {
    const { x, y, w, h } = this, s = elastic(this.age / 0.8);
    scaled(ctx, x, y, s, s, () => sprite(ctx, `soil|${this.type}|${w}|${lk(this)}|${this.crops.length}`, x, y, -w / 2 - 18, -h / 2 - 18, w + 36, h + 40, (c) => LOOKS.soil(c, this)));
  }
  collect(add, ctx, w) {
    if (this.age > 0.25) for (const c of this.crops) add(c.y, () => c.draw(ctx, w));
    const { x, y } = this, s = elastic(this.age / 0.8), l = this.w / 2 + 46;
    if (this.lv || this.opt) LOOKS.fieldTop(this).forEach(([fy, fn], i) => add(y + fy, () => scaled(ctx, x, y, s, s, () => sprite(ctx, `ftop|${this.type}|${this.w}|${i}|${lk(this)}`, x, y + fy, -l, -84, l * 2, 96, (c) => { c.translate(0, -fy); fn(c); }))));
  }
}

/* ================================================================= machines */

/** One ingredient's drop-off point. */
class Port {
  constructor(m, needs, inX, inY) { Object.assign(this, { m, needs, inX, inY, count: 0, incoming: 0, bump: 0 }); }
  get space() { return this.m.inCap - this.count - this.incoming; }
  accept(w, a, far) {
    const p = a.take(this.needs);
    if (!p) return;
    this.incoming++;
    const n = a.streak++;
    w.send(this.needs, p.x, p.y, { x: this.inX, y: this.inY - 14 }, () => { this.incoming--; this.count++; this.bump = 1; w.sfx('pop', n, far ? 0.18 : 1); });
  }
}

/** Turns one of each ingredient into an output item. */
export class Machine {
  constructor(o, instant) {
    Object.assign(this, { output: 0, inCap: 10, outCap: 10, t: 0, age: instant ? 9 : 0, steamT: 0, hop: 0, rate: 2, speed: 1, thrift: 0, spare: 0, ports: [] }, o);
  }
  /** Has everything it needs and room for the result. */
  get busy() { return this.output < this.outCap && this.ports.every((p) => p.count > 0); }
  give(w, a) { this.output--; a.receive(w, this.makes, this.outX, this.outY - 22, a !== w.player); }
  finish(w) {
    this.output++;
    this.hop = 1;
    w.sfx('ding');
    w.puff(this.outX, this.outY - 18, 4, '#fff3d0');
  }
  /** Outside the market: it stands there and settles. */
  idle(dt) { this.age += dt; this.hop = Math.max(0, this.hop - dt * 3); }
  update(dt, w) {
    this.age += dt;
    this.hop = Math.max(0, this.hop - dt * 3);
    for (const p of this.ports) p.bump = Math.max(0, p.bump - dt * 5);
    this.lackT = this.output < this.outCap - 1 && this.ports.some((p) => !p.count) ? (this.lackT || 0) + dt : 0;
    if (!this.busy) { this.t = Math.min(this.t, 0.5); return; }
    this.t += dt / this.rate * w.hurry(this);
    if (this.t < 1) return;
    this.t = 0;
    // A thrifty recipe now and then needs nothing at all.
    this.spare += this.thrift;
    if (this.spare >= 1) this.spare -= 1; else for (const p of this.ports) p.count--;
    this.finish(w);
    w.made(this.makes);
  }
  drawZones(ctx) {
    for (const p of this.ports) this.zone(ctx, p.inX, p.inY, `${GOODS[p.needs].toUpperCase()} IN`);
    this.zone(ctx, this.outX, this.outY, GOODS[this.makes].length > 8 ? 'OUT' : `${GOODS[this.makes].toUpperCase()} OUT`);
  }
  collectCrates(add, ctx, wrap) {
    for (const p of this.ports) add(p.inY, wrap(() => this.crate(ctx, p.inX, p.inY, p.needs, p.count, '#b67a42', p.bump)));
    add(this.outY, wrap(() => this.crate(ctx, this.outX, this.outY, this.makes, this.output, '#d98a5b', 0)));
  }
  zone(ctx, x, y, text) {
    const s = elastic(this.age / 0.8);
    scaled(ctx, x, y, s, s, () => {
      sprite(ctx, 'zone', x, y, -47, -26, 94, 62, (c) => {
        c.fillStyle = 'rgba(255,255,255,.34)'; c.beginPath(); c.ellipse(0, 4, 43, 27, 0, 0, TAU); c.fill();
        c.setLineDash([9, 7]); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke();
      });
      label(ctx, text, x, y + 42, 13, '#fff', 'rgba(74,53,38,.75)', 4);
    });
  }
  /** Crate of items, three across; very full crates stop growing on screen. */
  crate(ctx, x, y, type, n, color, bump) {
    const b = 1 + bump * 0.12;
    scaled(ctx, x, y, b, 2 - b, () => {
      shadow(ctx, x, y + 1, 32, 8);
      box(ctx, color, x - 28, y - 17, 56, 18, 5);
      for (let i = 0; i < Math.min(n, 15); i++) drawIcon(ctx, type, x - 17 + (i % 3) * 17 + (Math.floor(i / 3) % 2) * 3, y - 20 - Math.floor(i / 3) * 10, 0.86);
      ctx.fillStyle = 'rgba(255,255,255,.22)'; rr(ctx, x - 28, y - 17, 56, 5, 3); ctx.fill();
    });
  }
  /** The ingredient that has been missing for a while, or null. */
  get lacks() { return this.lackT > 10 ? this.ports.find((p) => !p.count)?.needs || null : null; }
  /** Says clearly what the building waits for. */
  drawLack(ctx, w) {
    const type = this.lacks;
    if (!type || !w.world.trading) return;
    const text = `Needs ${GOODS[type]}`; ctx.font = `800 15px ${FONT}`;
    const tw = ctx.measureText(text).width + 52, x = this.x, y = this.y - (this.kind === 'house' ? 62 : 46) + Math.sin(w.time * 4) * 2;
    box(ctx, 'rgba(58,48,16,.22)', x - tw / 2, y - 14, tw, 34, 17); box(ctx, '#fffaf0', x - tw / 2, y - 17, tw, 34, 17);
    drawIcon(ctx, type, x - tw / 2 + 20, y, 0.9); label(ctx, text, x + 14, y + 1, 15, '#b0503a');
  }
  bar(ctx, x, y) {
    if (!this.t) return;
    box(ctx, 'rgba(66,46,32,.75)', x - 25, y - 5, 50, 10, 5); box(ctx, '#7ee08f', x - 23, y - 3, Math.max(6, 46 * clamp(this.t, 0, 1)), 6, 3);
  }
}

export class House extends Machine {
  constructor(id, def, x, y, instant) {
    super({ id, x, y, look: def.look, hut: def.hut, flames: !!def.flames, makes: def.makes, rate: def.rate, outX: x + 128, outY: y + 8 }, instant);
    this.ports = def.needs.map((n, i) => new Port(this, n, x - 128 - i * 104, y + 8));
    this.solid = { x: x - 74, y: y - 74, w: 148, h: 74 };
  }
  update(dt, w) {
    super.update(dt, w);
    this.steamT -= dt;
    if (this.busy && this.steamT <= 0 && this.t) { this.steamT = 0.2; const [cx, cy] = LOOKS.chimney(this); w.steam(this.x + cx, this.y + cy); if (this.lv) w.steam(this.x - 50, this.y + cy + 8); }
    // Fish on a hot grill can be heard from close by.
    if (this.busy && this.hut && (this.hissT = (this.hissT || 0) - dt) <= 0) { this.hissT = rand(0.9, 1.8); const p = w.world.player; if (dist(p.x, p.y, this.x, this.y) < 380) w.sfx('sizzle'); }
  }
  /** The oven stays warm in the evening. */
  idle(dt, w) { super.idle(dt); if ((this.steamT -= dt) <= 0 && !this.work) { this.steamT = 0.55; const [cx, cy] = LOOKS.chimney(this); w.steam(this.x + cx, this.y + cy); } }
  drawFloor(ctx) { this.drawZones(ctx); }
  collect(add, ctx, w) {
    const s = elastic(this.age / 0.8);
    add(this.y, () => scaled(ctx, this.x, this.y, s, s, () => this.house(ctx, w)));
    this.collectCrates(add, ctx, (fn) => () => scaled(ctx, this.x, this.y, s, s, fn));
  }
  /** The crab kitchen has a grill on each side, with real flames. */
  fire(ctx, t) {
    for (const s of [-1, 1]) {
      const x = this.x + s * 98, y = this.y - 4;
      box(ctx, '#4b4650', x - 17, y - 18, 34, 15, 5); box(ctx, '#2f2b34', x - 13, y - 4, 4, 10, 1); box(ctx, '#2f2b34', x + 9, y - 4, 4, 10, 1);
      for (let i = -1; i <= 1; i++) { const h = 15 + Math.sin(t * 13 + i * 2.1 + s) * 7 + (i ? 0 : 9), q = x + i * 9; for (const [col, k] of [['#ff7a2e', 1], ['#ffd34d', 0.55]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(q - 7 * k, y - 15); ctx.quadraticCurveTo(q - 6 * k, y - 15 - h * k * 0.6, q + Math.sin(t * 9 + i) * 3, y - 15 - h * k * 1.4); ctx.quadraticCurveTo(q + 7 * k, y - 15 - h * k * 0.6, q + 7 * k, y - 15); ctx.fill(); } }
    }
  }
  house(ctx, w) {
    const { x, y } = this, b = this.busy ? Math.sin(w.time * 15) * 0.022 : 0, h = Math.sin(this.hop * Math.PI) * 0.09;
    shadow(ctx, x + 6, y + 1, 92, 15);
    scaled(ctx, x, y, 1 - b + h * 0.5, 1 + b - h, () => {
      sprite(ctx, `house|${this.id}|${lk(this)}`, x, y, ...LOOKS.houseSize, (c) => LOOKS.house(c, this));
      if (this.busy) for (const [ox, ow] of LOOKS.ovens(this)) { const g = 0.75 + Math.sin(w.time * 11 + ox) * 0.25, a = ow * 0.6; box(ctx, `rgba(255,140,40,${g})`, x + ox - a / 2, y - 32, a, 23, 8); box(ctx, `rgba(255,222,110,${g})`, x + ox - a * 0.3, y - 23, a * 0.6, 13, 5); }
      if (this.flames && this.busy) this.fire(ctx, w.time);
    });
    this.bar(ctx, x, y + 11);
  }
}

/** A pen with cows. */
export class Pen extends Machine {
  constructor(id, def, x, y, instant) {
    super({ id, kind: def.kind, x, y, makes: def.makes, rate: def.rate, outX: x + 170, outY: y + 62 }, instant);
    this.ports = def.needs.map((n) => new Port(this, n, x + 170, y - 38));
    this.solid = { x: x - 122, y: y - 86, w: 244, h: 172 };
    this.animals = [];
    this.grow(0);
  }
  /** Each "more" upgrade adds a cow, or two hens. */
  grow(more) {
    const { x, y } = this, n = this.kind === 'coop' ? 5 + more * 2 : 2 + more;
    while (this.animals.length < n) {
      const i = this.animals.length, ax = x + rand(-80, 80), ay = y + rand(-20, 60);
      this.animals.push({ x: ax, y: ay, tx: ax, ty: ay, d: i % 2 ? 1 : -1, p: i * 1.7, s: 0 });
    }
    this.animals.length = n;
  }
  update(dt, w) { super.update(dt, w); this.wander(dt); }
  idle(dt) { super.idle(dt); this.wander(dt); }
  wander(dt) {
    for (const c of this.animals) {
      const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
      c.s = 0;
      if (d > 2) { c.s = 1; c.x += dx / d * 26 * dt; c.y += dy / d * 26 * dt; if (Math.abs(dx) > 1) c.d = Math.sign(dx); c.p += dt * 7; }
      else if (Math.random() < dt * 0.3) { c.tx = this.x + rand(-76, 76); c.ty = this.y + rand(-22, 62); }
    }
  }
  drawFloor(ctx) {
    const s = elastic(this.age / 0.8), { x, y } = this;
    scaled(ctx, x, y, s, s, () => sprite(ctx, `pen|${lk(this)}`, x, y, ...LOOKS.penSize, (c) => LOOKS.penFloor(c, this)));
    this.drawZones(ctx);
  }
  collect(add, ctx, w) {
    const s = elastic(this.age / 0.8), { x, y } = this, wrap = (fn) => () => scaled(ctx, x, y, s, s, fn);
    add(y - 80, wrap(() => sprite(ctx, `penB|${lk(this)}`, x, y, ...LOOKS.penSize, (c) => LOOKS.penBack(c, this))));
    for (const c of this.animals) add(c.y, wrap(() => (this.kind === 'coop' ? this.hen(ctx, c, w) : this.cow(ctx, c, w))));
    add(y + 85, wrap(() => { sprite(ctx, `penF|${lk(this)}`, x, y, ...LOOKS.penSize, (c) => LOOKS.penFront(c, this)); this.bar(ctx, x, y + 99); }));
    this.collectCrates(add, ctx, wrap);
  }
  hen(ctx, c, w) {
    const peck = c.s ? 0 : Math.max(0, Math.sin(w.time * 5 + c.p)) * 5, hop = Math.sin(this.hop * Math.PI) * 8 + Math.abs(Math.sin(c.p)) * 2 * c.s;
    shadow(ctx, c.x, c.y, 15, 5);
    ctx.save(); ctx.translate(c.x, c.y - hop); ctx.scale(c.d, 1);
    ctx.strokeStyle = '#e59a2c'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-4, -8); ctx.lineTo(-4, 0); ctx.moveTo(4, -8); ctx.lineTo(4, 0); ctx.stroke();
    disc(ctx, '#e6d3b8', -13, -21, 6, 8); disc(ctx, '#fff8ea', -1, -16, 14, 11); disc(ctx, '#ecdcc0', -3, -15, 7, 5.5);
    disc(ctx, '#e8412f', 11, -35 + peck, 4, 4.5); disc(ctx, '#fff8ea', 10, -27 + peck, 8, 8.5);
    ctx.fillStyle = '#f0a22e'; ctx.beginPath(); ctx.moveTo(17, -29 + peck); ctx.lineTo(24, -26 + peck); ctx.lineTo(17, -24 + peck); ctx.fill();
    disc(ctx, '#e8412f', 15, -21 + peck, 2.4, 3.4); disc(ctx, '#2e221c', 12.5, -29 + peck, 1.6, 2);
    ctx.restore();
  }
  cow(ctx, c, w) {
    const b = Math.sin(c.p) * 1.4 * c.s, chew = c.s ? 0 : Math.sin(w.time * 4 + c.p) * 1.5, hop = Math.sin(this.hop * Math.PI) * 7;
    shadow(ctx, c.x, c.y, 34, 10);
    ctx.save(); ctx.translate(c.x, c.y - hop); ctx.scale(c.d, 1);
    for (const [lx, o] of [[-19, 0], [-8, 1], [9, 1], [18, 0]]) { const l = Math.sin(c.p + o * Math.PI) * 3 * c.s; box(ctx, '#e6ddd2', lx - 4 + l, -15, 8, 14, 3); box(ctx, '#5b463c', lx - 4 + l, -4, 8, 5, 2); }
    ctx.strokeStyle = '#e6ddd2'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-27, -34); ctx.quadraticCurveTo(-37, -28, -34 + Math.sin(w.time * 3 + c.p) * 3, -15); ctx.stroke();
    box(ctx, '#fffaf2', -29, -42 + b, 56, 31, 15);
    disc(ctx, '#4d4039', -14, -33 + b, 9.5, 7); disc(ctx, '#4d4039', 8, -22 + b, 8, 6);
    disc(ctx, '#ffb3bb', -4, -12 + b, 8, 4.5);
    ctx.translate(30, -42 + b + chew);
    ctx.fillStyle = '#e9d9a8'; ctx.beginPath(); ctx.ellipse(-8, -14, 3, 6, -0.4, 0, TAU); ctx.ellipse(8, -14, 3, 6, 0.4, 0, TAU); ctx.fill();
    disc(ctx, '#4d4039', -14, -5, 7, 4); disc(ctx, '#fffaf2', 14, -5, 7, 4);
    box(ctx, '#fffaf2', -12, -14, 24, 26, 11); disc(ctx, '#4d4039', -6, -5, 6, 7);
    box(ctx, '#ffb3bb', -11, 3, 22, 12, 6);
    disc(ctx, '#c9737f', -4, 8, 1.7, 2.2); disc(ctx, '#c9737f', 4, 8, 1.7, 2.2); disc(ctx, '#2e221c', -5, -3, 2.1, 2.7); disc(ctx, '#fff', -5.6, -4, 0.8); disc(ctx, '#2e221c', 6, -3, 2.1, 2.7);
    ctx.restore();
  }
}

/* =================================================================== market */

export const SHELF_TINT = {
  wheat: '#e6b23c', tomato: '#e8604c', bread: '#cf8240', milk: '#5b9fdf', apple: '#d2405a', egg: '#d9a86c', pizza: '#d9713a', pie: '#c9803a', cake: '#ec7fa6', corn: '#eab92f', tortilla: '#d99a48',
  cheese: '#f0b429', chili: '#d9382c', shrimp: '#f08a6e', coconut: '#9a6b45', spice: '#e0a02c', crab: '#d9482f', cshrimp: '#f2a04c', scrab: '#c93a24', orange: '#f59a35', juice: '#f0832a', fish: '#3f97b0', grill: '#c9702a', lime: '#7fc241',
};

export class Shelf {
  constructor(type, x, y, instant) {
    Object.assign(this, { type, x, y, cap: EFFECT.shelf, waits: 1, count: 0, incoming: 0, back: 0, backT: 0, age: instant ? 9 : 0, bump: 0 });
    this.solid = { x: x - 58, y: y - 22, w: 116, h: 46 };
  }
  get space() { return this.cap - this.count - this.incoming; }
  near(a) { const s = this.solid; return dist(a.x, a.y, clamp(a.x, s.x, s.x + s.w), clamp(a.y, s.y, s.y + s.h)) < 62; }
  /** Two rows of five; bigger shelves stack further layers on top. */
  itemPos(i) { const z = Math.floor(i / 10), k = i % 10; return { x: this.x - 42 + (k % 5) * 21 + (z % 2) * 3, y: this.y - 20 + Math.floor(k / 5) * 18 - z * 9 }; }
  accept(w, a, far) {
    const p = a.take(this.type);
    if (!p) return;
    const to = this.itemPos(this.count + this.incoming), n = a.streak++;
    this.incoming++;
    w.send(this.type, p.x, p.y, to, () => { this.incoming--; if (w.world.packs(this.type, this)) { w.puff(to.x, to.y, 5, '#ffe58a'); return; } this.count = Math.min(this.cap, this.count + 1); this.bump = 1; w.sfx('pop', n, far ? 0.18 : 1); });
  }
  update(dt, w) {
    this.age += dt; this.bump = Math.max(0, this.bump - dt * 6);
    // Extra crates for a news day top the shelf up by themselves.
    if (this.back && this.space > 0 && (this.backT += dt) > 0.4) { this.backT = 0; this.back--; if (!w?.world?.packs(this.type, this)) this.count++; this.bump = 0.6; }
  }
  draw(ctx, w) {
    const { x, y } = this, s = elastic(this.age / 0.8), b = this.bump * 0.05;
    if (this.back) { box(ctx, '#a86f3b', x + 60, y - 8, 34, 30, 5); box(ctx, '#d9a05f', x + 63, y - 5, 28, 24, 4); drawIcon(ctx, this.type, x + 77, y - 4, 0.8); label(ctx, `+${this.back}`, x + 77, y + 32, 14, '#fff', '#5a3d28', 4); }
    scaled(ctx, x, y + 24, s * (1 + b), s * (1 - b), () => {
      sprite(ctx, `shelf|${this.type}|${lk(this)}`, x, y, ...LOOKS.shelfSize, (c) => LOOKS.shelf(c, this));
      for (let row = 0; row < 2; row++) for (let i = 0; i < this.count; i++) { if (Math.floor(i % 10 / 5) !== row) continue; const p = this.itemPos(i); drawIcon(ctx, this.type, p.x, p.y, 0.92); }
      sprite(ctx, `shelfF|${this.type}|${lk(this)}`, x, y, ...LOOKS.shelfSize, (c) => LOOKS.shelfFront(c, this));
      // Finer goods shine.
      if (this.count && w.count(w.keyOf(this.type), 'quality')) for (let i = 0; i < 2; i++) { const k = (w.time * 0.55 + i * 0.5) % 1, p = this.itemPos((Math.floor(w.time * 0.55 + i * 0.5) * 7 + i * 3) % Math.min(10, this.count)), a = Math.sin(k * Math.PI) * 7; for (const [dx, dy] of [[a, 1.6], [1.6, a]]) { ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.ellipse(p.x + 5, p.y - 7, dx, dy, 0, 0, 7); ctx.fill(); } }
      if (!this.count && w.demand(this.type) && Math.sin(w.time * 5) > -0.3) label(ctx, 'EMPTY', x, y - 12, 15, '#fff', '#c94a38', 5);
    });
  }
}

export class Register {
  constructor(x, y) {
    Object.assign(this, { x, y, prog: 0, more: [], bump: 0, speed: 1, lanes: 1, waits: 1, tips: 0 });
    this.solid = { x: x - 62, y: y - 24, w: 124, h: 50 };
  }
  helping(w) { return dist(w.player.x, w.player.y, this.x, this.y - 50) < 92; }
  manned(w) { return !!w.cashier || this.helping(w); }
  update(dt, w) {
    this.bump = Math.max(0, this.bump - dt * 4);
    const you = this.helping(w) ? 1.1 : 0, clerk = w.cashier ? w.cashier.tillSpeed(w) : 0, go = this.manned(w) ? dt * Math.max(you, clerk) / MARKET.sale * this.speed : 0;
    // One more register: the next people in line pay at the same time.
    for (let i = this.lanes - (this.second ? 0 : 1); i > 0; i--) {
      const c = w.queue[i];
      if (!c?.atSpot || !go) { c && (c.paid = 0); continue; }
      if ((c.paid = (c.paid || 0) + go) >= 1) this.sell(w, i);
    }
    const c = w.queue[0];
    if (!c?.atSpot || !go) { this.prog = Math.max(0, this.prog - dt * 2); return; }
    if (c.paid) { this.prog = Math.max(this.prog, c.paid); c.paid = 0; }
    this.prog += go;
    if (this.prog < 1) return;
    this.prog = 0;
    this.sell(w, 0);
  }
  sell(w, i) {
    const c = w.queue.splice(i, 1)[0];
    this.bump = 1;
    w.checkout(c);
    c.exit(w);
    w.sfx('chime');
  }
  /** The painted SELL pad behind the counter. It lights up while a shopper is waiting. */
  drawFloor(ctx, w) {
    const { x, y } = this, on = w.queue[0]?.atSpot && !this.manned(w), k = on ? 0.5 + Math.sin(w.time * 7) * 0.5 : 0;
    ctx.fillStyle = `rgba(46,196,214,${0.3 + k * 0.45})`; rr(ctx, x - 72, y - 122, 144, 98, 18); ctx.fill();
    ctx.setLineDash([16, 10]); ctx.lineDashOffset = on ? -w.time * 22 : 0;
    ctx.lineWidth = 5; ctx.strokeStyle = on ? '#fff' : '#22b8cc'; rr(ctx, x - 68, y - 118, 136, 90, 15); ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
    label(ctx, 'SELL', x, y - 89, 36, '#fff', '#1f7f95', 7);
  }
  draw(ctx) {
    const { x, y } = this, b = Math.sin(this.bump * Math.PI) * 0.1;
    sprite(ctx, `counter|${lk(this)}`, x, y, -96, -122, 192, 160, (c) => LOOKS.counter(c, this));
    scaled(ctx, x - 26, y - 14, 1 + b, 1 - b, () => sprite(ctx, `till|${lk(this)}`, x, y, -50, -76, 60, 66, (c) => LOOKS.till(c, this)));
    if (this.opt) sprite(ctx, `tillX|${lk(this)}`, x, y, -70, -64, 130, 56, (c) => LOOKS.tillExtras(c, this));
  }
  drawProgress(ctx, w) {
    if (this.prog <= 0) return;
    // What this shopper buys lies on the counter, one piece after the other.
    const buys = w.queue[0]?.stack || [];
    for (let i = 0; i < Math.min(6, buys.length); i++) if (this.prog > i * 0.11) drawIcon(ctx, buys[i], this.x + 10 + (i % 3) * 18, this.y - 26 - Math.floor(i / 3) * 13, 0.82);
    const x = this.x + 36, y = this.y - 56;
    disc(ctx, 'rgba(66,46,32,.8)', x, y, 17);
    ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = '#7ee08f'; ctx.beginPath(); ctx.arc(x, y, 12, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, this.prog)); ctx.stroke();
  }
}

const PILE_MAX = 162;
/** Notes stacked on a floor tray beside the register. */
export class CashPile {
  constructor(x, y) { Object.assign(this, { x, y, list: [], incoming: 0, value: 0, t: 0, sum: 0, n: 0, quiet: 0 }); }
  /** Nine columns, three by three, that grow upwards. */
  spot(i) { return { x: this.x + (i % 3 - 1) * 28, y: this.y - 24 + (Math.floor(i / 3) % 3) * 21, z: Math.floor(i / 9) * 8 }; }
  pay(w, total, x, y) {
    this.value += total;
    const n = clamp(Math.round(total / w.k / 3), 2, 12);
    for (let i = 0; i < n; i++) {
      const v = Math.floor(total / n) + (i < total % n ? 1 : 0), p = this.spot(Math.min(PILE_MAX - 1, this.list.length + this.incoming));
      this.incoming++;
      w.send('cash', x, y, { x: p.x, y: p.y - p.z }, () => { this.incoming--; this.drop(v); }, { delay: i * 0.04, h: 60 });
    }
  }
  /** Tall piles stop growing; further notes add their value to the top bundle. */
  drop(v) { if (this.list.length >= PILE_MAX) this.list[this.list.length - 1] += v; else this.list.push(v); }
  /** Everything on the tray goes into the wallet. */
  bank(w) { const v = this.list.reduce((a, b) => a + b, 0); this.list.length = 0; this.value -= v; w.money += v; return v; }
  restore(v, k) { this.value = v; const n = clamp(Math.round(v / k / 2.5), 1, Math.min(v, PILE_MAX)); for (let i = 0; i < n; i++) this.list.push(Math.floor(v / n) + (i < v % n ? 1 : 0)); }
  update(dt, w) {
    this.quiet += dt;
    if (this.sum && this.quiet > 0.22) { w.float(`+$${this.sum.toLocaleString('en-US')}`, w.player.x, w.player.y - 84, '#2f9e55', 25); this.sum = 0; this.n = 0; }
    const keeper = w.cashier;          // staff put the money away by themselves
    if (keeper && this.list.length) {
      this.bankT = (this.bankT || 0) + dt;
      if (this.bankT > 1.5) {
        this.bankT = 0;
        const v = this.bank(w);
        w.float(`+$${v.toLocaleString('en-US')}`, keeper.x, keeper.y - 80, '#2f9e55', 21);
        w.sfx('cash', 2);
      }
    }
    if (dist(w.player.x, w.player.y, this.x, this.y) > 112) return;
    this.t -= dt;
    while (this.t <= 0 && this.list.length) {
      this.t += clamp(0.5 / this.list.length, 0.006, 0.026); // big piles pour in, small ones trickle
      const p = this.spot(this.list.length - 1), v = this.list.pop();
      w.send('cash', p.x, p.y - p.z, () => ({ x: w.player.x, y: w.player.y - 26 }), () => {
        w.money += v; this.value -= v; this.sum += v; this.quiet = 0;
        w.sfx('cash', this.n++);
        w.events.push({ type: 'money' });
      }, { dur: 0.3, h: 30, pull: true });
    }
    this.t = Math.max(this.t, 0);
  }
  drawFloor(ctx) {
    sprite(ctx, 'tray', this.x, this.y, -52, -50, 104, 100, (c) => {
      box(c, '#22c3da', -50, -46, 100, 92, 16); box(c, '#fff', -47, -43, 94, 86, 13); box(c, '#8b9a86', -44, -40, 88, 80, 11);
    });
    if (!this.list.length) { ctx.globalAlpha = 0.45; drawIcon(ctx, 'cash', this.x, this.y, 1.5); ctx.globalAlpha = 1; }
  }
  collect(add, ctx) {
    for (let k = 0; k < Math.min(9, this.list.length); k++) {
      add(this.spot(k).y + 6 + k * 0.001, () => { for (let i = k; i < this.list.length; i += 9) { const p = this.spot(i); drawIcon(ctx, 'cash', p.x, p.y - p.z, 1.08); } });
    }
  }
}

/** Standing here empties the stack, so a load nobody wants can never trap the player. */
export class Compost {
  constructor(x, y) { Object.assign(this, { x, y, dwell: 0, bump: 0 }); this.solid = { x: x - 19, y: y - 16, w: 38, h: 18 }; }
  update(dt, w) {
    const p = w.player;
    this.bump = Math.max(0, this.bump - dt * 5);
    const still = Math.hypot(p.vx, p.vy) < 40;
    this.dwell = still && dist(p.x, p.y, this.x, this.y - 6) < 44 ? this.dwell + dt : 0;
    if (this.dwell < 0.6) return;
    this.dwell = 0.5;
    const spare = w.fussy ? p.stack.findLast((t) => w.room(t) <= 0) : p.stack.at(-1);
    const q = spare && p.take(spare);
    if (q) w.send(q.type, q.x, q.y, { x: this.x, y: this.y - 34 }, () => { this.bump = 1; w.sfx('pop', 0, 0.5); w.puff(this.x, this.y - 34, 3, '#a5dd7c'); });
  }
  draw(ctx) {
    const { x, y } = this, b = this.bump * 0.12;
    scaled(ctx, x, y, 1 + b, 1 - b, () => {
      shadow(ctx, x, y + 1, 26, 8);
      box(ctx, '#4d8f57', x - 20, y - 34, 40, 36, 7); box(ctx, '#66ad6e', x - 17, y - 32, 34, 31, 6); box(ctx, '#3f7848', x - 23, y - 40, 46, 9, 4.5);
      ctx.fillStyle = '#d8f5c4'; ctx.beginPath(); ctx.moveTo(x - 9, y - 9); ctx.quadraticCurveTo(x - 9, y - 25, x + 9, y - 25); ctx.quadraticCurveTo(x + 9, y - 9, x - 9, y - 9); ctx.fill();
    });
    label(ctx, 'COMPOST', x, y + 13, 11, '#fff', 'rgba(74,53,38,.75)', 4);
  }
}

/* ============================================================= unlock pads */

export class Pad {
  constructor(def, paid, instant) {
    Object.assign(this, { def, id: def.id, x: def.x, y: def.y, paid, age: instant ? 9 : -0.35, press: 0, armed: false });
  }
  get remaining() { return this.def.cost - this.paid; }
  /** Works the same in the market and in the calm time: whoever stands still on it pays. `pour` moves the coins (spots.js). */
  update(dt, w, pour, still) {
    this.age += dt;
    const p = w.player, on = this.age > 0.4 && Math.abs(p.x - this.x) < 66 && Math.abs(p.y - this.y) < 44;
    // A site that appears under the player waits until they step off it first.
    if (!on && this.age > 0.4) this.armed = true;
    this.press = lerp(this.press, on ? 1 : 0, 1 - Math.exp(-14 * dt));
    this.lock = w.padLock(this);
    if (this.remaining <= 0) { if (!this.lock) w.unlockPad(this); return; }        // paid, and now everything else is there too
    if (!on || this.lock || !this.armed || p.stillT < still || w.money <= 0) return;
    this.paid += pour(w, this, this.x, this.y, this.def.cost, this.remaining, dt);
    if (this.remaining <= 0 && w.padFree(this)) w.unlockPad(this);
  }
  draw(ctx, w) {
    const { x, y } = this, s = elastic(this.age / 0.8);
    if (s <= 0) return;
    // One big thing at a time: the next site is only an outline.
    if (this.lock && w.site && !this.def.groups) { ctx.setLineDash([12, 11]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.75)'; rr(ctx, x - 68, y - 44, 136, 88, 18); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 0.55; drawIcon(ctx, this.def.icon, x, y, 1.2); ctx.globalAlpha = 1; return; }
    const lock = this.lock, can = !lock && w.money >= this.remaining, pulse = can ? 0.5 + Math.sin(w.time * 5) * 0.5 : 0.15;
    scaled(ctx, x, y, s, s, () => {
      const W = 146 + pulse * 5 - this.press * 7, H = 98 + pulse * 5 - this.press * 7, L = x - W / 2, T = y - H / 2;
      ctx.fillStyle = lock ? 'rgba(255,255,255,.2)' : `rgba(150,255,150,${0.2 + pulse * 0.25})`; rr(ctx, L - 9, T - 9, W + 18, H + 18, 28); ctx.fill();
      box(ctx, lock ? 'rgba(150,146,132,.72)' : 'rgba(58,190,92,.78)', L, T, W, H, 21);
      // The pad fills from the bottom as money goes in.
      const f = this.paid / this.def.cost;
      if (f > 0) { ctx.save(); rr(ctx, L, T, W, H, 21); ctx.clip(); ctx.fillStyle = '#ffd04a'; ctx.fillRect(L, T + H * (1 - f), W, H * f); ctx.restore(); }
      ctx.setLineDash([14, 10]); ctx.lineDashOffset = -w.time * 16; ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; rr(ctx, L + 5, T + 5, W - 10, H - 10, 17); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      disc(ctx, 'rgba(255,255,255,.92)', x, y - 4, 27); drawIcon(ctx, this.def.icon, x, y - 4, 1.4);
      const text = lock ? (this.def.groups ? `${this.def.label}: ${lock}` : lock) : `${this.def.label}: $${this.remaining.toLocaleString('en-US')}`;
      ctx.font = `800 16px ${FONT}`;
      const tw = ctx.measureText(text).width + 26;
      box(ctx, 'rgba(50,36,24,.2)', x - tw / 2, y + 31, tw, 30, 15); box(ctx, '#fffaf0', x - tw / 2, y + 28, tw, 30, 15);
      label(ctx, text, x, y + 44, 16, can ? '#23854a' : '#4a3526');
      // The sign of a shop shows its recipe: egg + milk = cake.
      const r = this.def.recipe;
      if (r) {
        const rw = 34 * (r.length + 1) + 18 * r.length + 14; let q = x - rw / 2 + 24;
        box(ctx, 'rgba(50,36,24,.2)', x - rw / 2, y - 93, rw, 36, 12); box(ctx, '#fff3d8', x - rw / 2, y - 96, rw, 36, 12);
        r.forEach((t, i) => { if (i) { label(ctx, '+', q - 26, y - 77, 18, '#8c5a2d'); } drawIcon(ctx, t, q, y - 78, 0.95); q += 52; });
        label(ctx, '=', q - 26, y - 77, 18, '#8c5a2d'); drawIcon(ctx, this.def.icon, q, y - 78, 1.05);
      }
    });
  }
}

/* ================================================================== effects */

/** An item travelling along a parabola to a fixed or moving target. */
export class FlyItem {
  constructor(type, x, y, to, onLand, { dur = 0.27, h = 44, s = 1, delay = 0, pull = false } = {}) {
    Object.assign(this, { type, x0: x, y0: y, x, y, onLand, dur, h, s, pull, t: -delay / dur });
    this.to = typeof to === 'function' ? to : () => to;
  }
  update(dt) {
    this.t += dt / this.dur;
    if (this.t < 0) return true;
    if (this.t >= 1) { this.onLand(); return false; }
    const g = this.to(), k = this.pull ? this.t * this.t : this.t;
    this.x = lerp(this.x0, g.x, k); this.y = lerp(this.y0, g.y, k) - 4 * this.h * this.t * (1 - this.t);
    return true;
  }
  draw(ctx) { if (this.t >= 0) drawIcon(ctx, this.type, this.x, this.y, this.s * (1 + Math.sin(this.t * Math.PI) * 0.22), Math.sin(this.t * Math.PI) * 0.35); }
}

export class FloatText {
  constructor(text, x, y, color = '#4a3526', size = 20) { Object.assign(this, { text, x, y, color, size, t: 0 }); }
  update(dt) { this.t += dt; this.y -= 46 * dt * Math.max(0.2, 1 - this.t); return this.t < 1.1; }
  draw(ctx) {
    ctx.globalAlpha = clamp((1.1 - this.t) / 0.35, 0, 1);
    const s = elastic(this.t / 0.45);
    scaled(ctx, this.x, this.y, s, s, () => label(ctx, this.text, this.x, this.y, this.size, this.color, '#fff', 6));
    ctx.globalAlpha = 1;
  }
}

export class Particle {
  constructor(x, y, o) { Object.assign(this, { x, y, kind: 'dot', t: 0, rot: rand(0, TAU), vr: rand(-9, 9) }, o); }
  update(dt) {
    this.t += dt;
    this.vy += this.g * dt;
    this.x += this.vx * dt; this.y += this.vy * dt; this.rot += this.vr * dt;
    return this.t < this.life;
  }
  draw(ctx) {
    const k = 1 - this.t / this.life;
    if (this.kind === 'steam') { ctx.globalAlpha = k * 0.6; disc(ctx, this.color, this.x, this.y, this.size * (1.9 - k)); }
    else if (this.kind === 'ring') { ctx.globalAlpha = k; ctx.lineWidth = 12 * k; ctx.strokeStyle = this.color; ctx.beginPath(); ctx.ellipse(this.x, this.y, this.size * (1 - k * k), this.size * 0.7 * (1 - k * k), 0, 0, TAU); ctx.stroke(); }
    else if (this.kind === 'confetti') { ctx.globalAlpha = Math.min(1, k * 3); ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.rot); ctx.scale(1, Math.cos(this.rot * 2)); ctx.fillStyle = this.color; ctx.fillRect(-this.size / 2, -this.size / 3, this.size, this.size * 0.66); ctx.restore(); }
    else { ctx.globalAlpha = Math.min(1, k * 2); disc(ctx, this.color, this.x, this.y, this.size * (0.4 + k * 0.6)); }
    ctx.globalAlpha = 1;
  }
}
