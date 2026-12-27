// Everything that lives in the world, and the vector art that draws it.
// Entities receive the Farm they belong to as `w`, so this file has no dependency on world.js.
// Sounds go through w.sfx(), which stays silent for farms the player is not on.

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
const sprites = new Map();
export function setPixelScale(px) { if (px !== pixelScale) { pixelScale = px; sprites.clear(); } }

/** Draws `fn` (which paints around 0,0) at (x, y). Bounds are l/t/w/h relative to the origin. */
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
  const [a, b, c] = LEAF[v], w = 0;
  box(ctx, '#8d5f3b', x - 6 * s, y - 34 * s, 12 * s, 36 * s, 4 * s);
  disc(ctx, a, x + w * 0.5, y - 56 * s, 37 * s, 33 * s);
  disc(ctx, b, x - 3 * s + w, y - 63 * s, 31 * s, 27 * s);
  disc(ctx, c, x - 11 * s + w, y - 72 * s, 14 * s, 11 * s);
}
export function drawFenceH(ctx, x0, x1, y) {
  const w = x1 - x0;
  sprite(ctx, `fh|${w}`, x0, y, -8, -34, w + 16, 42, (c) => paintFenceH(c, 0, w, 0));
}
export function drawFenceV(ctx, x, y0, y1) {
  const h = y1 - y0;
  sprite(ctx, `fv|${h}`, x, y0, -8, -34, 20, h + 40, (c) => paintFenceV(c, 0, 0, h));
}
export function paintFenceH(ctx, x0, x1, y) {
  ctx.fillStyle = 'rgba(58,48,16,.16)'; ctx.fillRect(x0, y - 1, x1 - x0, 5);
  box(ctx, '#c48b51', x0, y - 24, x1 - x0, 7, 3); box(ctx, '#c48b51', x0, y - 11, x1 - x0, 7, 3);
  const n = Math.max(1, Math.round((x1 - x0) / 46));
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); box(ctx, '#b0763f', x - 5.5, y - 32, 11, 35, 5); box(ctx, '#e0ab6d', x - 5.5, y - 32, 11, 31, 5); }
}
export function paintFenceV(ctx, x, y0, y1) {
  ctx.fillStyle = 'rgba(58,48,16,.16)'; ctx.fillRect(x + 3, y0, 7, y1 - y0);
  box(ctx, '#c48b51', x - 3, y0 - 22, 6, y1 - y0, 3);
  const n = Math.max(1, Math.round((y1 - y0) / 46));
  for (let i = 0; i < n; i++) { const y = lerp(y0, y1, i / n); box(ctx, '#b0763f', x - 5.5, y - 32, 11, 35, 5); box(ctx, '#e0ab6d', x - 5.5, y - 32, 11, 31, 5); }
}

/* ================================================================== people */

const SKINS = ['#ffd9b8', '#f3c398', '#d9a071', '#a86f48', '#7d4f33'];
const HAIR = ['#3a2a20', '#6b4226', '#a4632c', '#e0b04a', '#8d8d96', '#c4553a'];
const SHIRTS = ['#5aa7e8', '#f08a5d', '#9d7be0', '#f2b33d', '#55c1a7', '#e86f9a', '#7d92b5'];

/** A chibi person with feet at (x, y). `pose.up` raises the arms to hold a stack. */
function drawPerson(ctx, p, k, up) {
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
    const hx = up ? side * 15 : side * (14 + m), hy = up ? -51 : -15 + s * side * 5 * m;
    ctx.beginPath(); ctx.moveTo(side * 10, -25); ctx.quadraticCurveTo(side * 17, up ? -36 : -22, hx, hy); ctx.stroke();
    disc(ctx, k.skin, hx, hy, 4.4);
  };
  if (back) { arm(-1); arm(1); }
  box(ctx, k.shirt, -12.5, -31, 25, 26, 10);
  if (k.apron) {
    box(ctx, k.apron, -9 + p.fx * 2, back ? -17 : -23, 18, back ? 12 : 18, 5);
    if (!back) { ctx.strokeStyle = k.apron; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-7 + p.fx * 2, -21); ctx.lineTo(-7, -30); ctx.moveTo(7 + p.fx * 2, -21); ctx.lineTo(7, -30); ctx.stroke(); }
  }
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
  } else if (k.hat === 'cap') {
    ctx.fillStyle = k.band; ctx.beginPath(); ctx.ellipse(0, -45, 15, 13, 0, Math.PI, TAU); ctx.fill();
    if (!back) box(ctx, k.band, fx - 11, -47.5, 22, 5, 2.5);
  }
  if (!back) { arm(-1); arm(1); }
  ctx.restore();
}

/** Shared movement, animation and carrying for every character. */
class Actor {
  constructor(x, y) {
    Object.assign(this, { x, y, vx: 0, vy: 0, fx: 0, fy: 1, r: 15, walk: 0, moveAmt: 0, squash: 0, age: 0, phase: rand(0, 6), swx: 0, swv: 0, swy: 0, swvy: 0 });
    this.stack = [];
    this.incoming = 0;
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
    this.incoming++;
    const n = this.load;
    w.send(type, x, y, () => this.slot(this.stack.length), () => {
      this.incoming--;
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
        if (only && only !== k) continue;
        for (const c of w.plots[k].crops) {
          const d = dist(this.x, this.y, c.x, c.y);
          if (c.ripe && !c.by && d < best) { best = d; this.crop = c; }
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

const MANAGER_LOOK = { skin: '#f3c398', hair: '#5a3a24', shirt: '#4c6190', sleeve: '#4c6190', shoes: '#2f3542', hat: 'cap', band: '#3a4a68' };
/** Banks the takings, so a managed farm pays into the wallet wherever the player is. */
export class Manager extends Actor {
  constructor(x, y, tx, ty) { super(x, y); this.look = MANAGER_LOOK; this.to = [tx, ty]; }
  update(dt) { this.vx = this.vy = 0; this.ready = this.walkTo(dt, this.to[0], this.to[1], 160); this.animate(dt); }
  draw(ctx) { drawPerson(ctx, this, this.look, false); }
}

export class Player extends Actor {
  constructor(x, y) {
    super(x, y);
    this.look = { skin: '#f8cda4', hair: '#7a4a28', shirt: '#e8503f', apron: '#4579c4', shoes: '#6b4430', hat: 'straw', band: '#d8503f' };
    this.maxT = 0;
  }
  update(dt, w) {
    this.cap = 6 + w.up.carry * 2;
    const sp = w.playerSpeed, k = 1 - Math.exp(-15 * dt);
    this.vx = lerp(this.vx, w.input.x * sp, k); this.vy = lerp(this.vy, w.input.y * sp, k);
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.animate(dt);
    this.harvest(w, dt, w.harvestRate, 98); // reaches a whole plot from its middle
    if (!this.xfer) this.transfer(w);
    const full = this.stack.length >= this.cap;
    if (full && !this.maxT) w.sfx('full');
    this.maxT = full ? this.maxT + dt : 0;
  }
  transfer(w) {
    const step = 0.085 / (1 + w.up.harvest * 0.12);
    for (const k in w.shelves) {
      const s = w.shelves[k];
      if (s.space > 0 && s.near(this) && this.stack.includes(k)) { s.accept(w, this); this.xfer = step; return; }
    }
    for (const t of w.targets()) {
      if (dist(this.x, this.y, t.inX, t.inY) < (t.reach || 50) && t.space > 0 && this.stack.includes(t.needs)) { t.accept(w, this); this.xfer = step; return; }
    }
    for (const m of w.machines) {
      if (!this.full && m.output > 0 && dist(this.x, this.y, m.outX, m.outY) < 54) { m.give(w, this); this.xfer = step; return; }
    }
  }
  draw(ctx) { drawPerson(ctx, this, this.look, this.stack.length > 0); this.drawStack(ctx); }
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

/* ================================================================== helpers */

/** Picks the most useful job, gathers a load, delivers it, repeats. */
export class FarmerHelper extends Actor {
  constructor(w, x, y, n) {
    super(x, y);
    const shirts = ['#4fae6a', '#e59a3c', '#9d7be0'], skins = ['#d9a071', '#ffd9b8', '#a86f48'];
    this.look = { skin: skins[n % 3], hair: HAIR[n % 3], shirt: shirts[n % 3], apron: '#7a5638', shoes: '#4e3527', hat: 'straw', band: shirts[n % 3] };
    this.home = { x: w.ox + 548 + (n % 6) * 52, y: 812 + Math.floor(n / 6) * 34 };
    this.job = null;
    this.wait = 0;
    this.think = 0;
    this.route = null;
  }

  /** Walks there along waypoints that keep clear of the shelves. */
  goto(w, dt, x, y) {
    const r = this.route;
    if (!r || Math.abs(r.x - x) > 3 || Math.abs(r.y - y) > 3) this.route = { x, y, via: w.waypoints(this.x, this.y, x, y) };
    const speed = 165 * w.helperRate, via = this.route.via[0];
    if (via) { if (this.walkTo(dt, via.x, via.y + (this.phase - 3) * 5, speed)) this.route.via.shift(); return false; }
    return this.walkTo(dt, x, y, speed);
  }

  choose(w) {
    const others = w.helpers.filter((h) => h !== this && h.job);
    let best = null, top = 0;
    const consider = (type, to, score) => {
      const n = w.supply(type);
      if (!n) return;
      for (const h of others) { if (h.job.type === type) score -= 0.9; if (h.job.to === to) score -= 0.5; }
      score += Math.min(n, this.cap) * 0.06 - dist(this.x, this.y, to.x ?? to.inX, to.y ?? to.inY) * 0.0002;
      if (score > top) { top = score; best = { type, to }; }
    };
    for (const k in w.shelves) {
      const s = w.shelves[k];
      const heading = others.reduce((a, h) => a + (h.job.to === s ? h.load : 0), 0), space = s.space - heading;
      if (space < 2) continue;
      consider(k, s, 1 + (space / s.cap) * 1.6 + (w.demand(k) > s.count ? 1.4 : 0));
    }
    for (const m of w.machines) {
      for (const p of m.ports) {
        if (p.space < 3) continue;
        const sh = w.shelves[m.makes], want = 1 - Math.min(1, (m.output + p.count) / 8);
        consider(p.needs, p, (m.slow ? 0.5 : 1.3) + want * 1.4 + (w.demand(m.makes) > sh.count + m.output + p.count ? 1.9 : 0));
      }
    }
    if (w.unlocked.has('loader') && w.truck) for (const l of w.truck.lines) if (l.space > 0) consider(l.needs, l, 6);
    return best;
  }

  update(dt, w) {
    this.cap = 4 + w.up.helper;
    this.vx = this.vy = 0;
    if (!this.job && !this.load) {
      this.think -= dt;
      if (this.think <= 0) { this.think = 0.35; this.job = this.choose(w); this.phaseNow = 'gather'; this.wait = 0; }
      if (!this.job) this.goto(w, dt, this.home.x, this.home.y);
    } else if (!this.job) {
      this.job = this.redirect(w); this.phaseNow = 'deliver';
    } else if (this.phaseNow === 'gather') this.gather(w, dt);
    else this.deliver(w, dt);
    this.animate(dt);
  }

  gather(w, dt) {
    const { type, to } = this.job, plot = w.plots[type];
    const done = this.full || (this.load && this.load >= to.space);
    if (done) { this.release(); if (!this.incoming) { this.phaseNow = 'deliver'; this.wait = 0; } return; }
    if (plot) {
      let c = this.crop;
      if (!c) {
        let best = 1e9;
        for (const k of plot.crops) { const d = dist(this.x, this.y, k.x, k.y + 12); if (k.ripe && !k.by && d < best) { best = d; c = k; } }
      }
      if (c) {
        this.wait = 0;
        if (this.goto(w, dt, c.x, c.y + 12)) this.harvest(w, dt, 0.55 * w.helperRate, 30, type);
        return;
      }
    } else {
      const m = w.machines.find((k) => k.makes === type);
      if (this.goto(w, dt, m.outX, m.outY + 10) && m.output > 0) {
        this.wait = 0;
        if (!this.xfer) { m.give(w, this); this.xfer = 0.16; }
        return;
      }
      if (m.output > 0) return;
    }
    // Nothing left to pick: leave with what we have, or look for another job.
    this.wait += dt;
    if (this.wait > 0.7 && !this.incoming) {
      this.wait = 0;
      if (this.stack.length) this.phaseNow = 'deliver'; else this.job = null;
    }
  }

  deliver(w, dt) {
    const { to } = this.job, isShelf = to instanceof Shelf;
    if (!this.stack.length) { if (!this.incoming) { this.job = null; this.think = 0; } return; }
    if (!this.goto(w, dt, isShelf ? to.x : to.inX, isShelf ? to.y - 48 : to.inY + 10)) return;
    if (to.space > 0) {
      this.wait = 0;
      if (!this.xfer) { to.accept(w, this, true); this.xfer = 0.15; }
      return;
    }
    // Target filled up meanwhile. Try elsewhere, then give the load up rather than block forever.
    this.wait += dt;
    if (this.wait > 1.5) {
      const alt = this.redirect(w);
      if (alt && alt.to !== to) { this.job = alt; this.wait = 0; }
      else if (this.wait > 9) { const p = this.take(); w.puff(p.x, p.y, 5); this.wait = 8.6; }
    }
  }

  redirect(w) {
    const type = this.stack[this.stack.length - 1];
    if (!type) return null;
    const s = w.shelves[type];
    if (!s) return { type, to: this.job?.to || Object.values(w.shelves)[0] };
    if (s.space > 0) return { type, to: s };
    return { type, to: w.targets().find((t) => t.needs === type && t.space > 0 && (!t.truck || w.unlocked.has('loader'))) || s };
  }

  draw(ctx) { drawPerson(ctx, this, this.look, this.stack.length > 0); this.drawStack(ctx); }
  drawOverlay(ctx) { this.drawRing(ctx); }
}

export class CashierHelper extends Actor {
  constructor(x, y) {
    super(x, y);
    this.look = { skin: '#d9a071', hair: '#3a2a20', shirt: '#fff4e0', apron: '#d8503f', shoes: '#3c3f4a', hat: 'cap', band: '#d8503f' };
    this.ready = false;
  }
  update(dt, w) {
    this.vx = this.vy = 0;
    this.ready = this.walkTo(dt, w.register.x + 26, w.register.y - 34, 170);
    this.animate(dt);
    if (this.ready) { this.fx = lerp(this.fx, 0.75, dt * 8); this.fy = lerp(this.fy, 0.5, dt * 8); }
  }
  draw(ctx) { drawPerson(ctx, this, this.look, false); }
}

/* ================================================================ customers */

export class Customer extends Actor {
  constructor(w, x, y, rush = false) {
    super(x, y);
    this.look = { skin: pick(SKINS), hair: pick(HAIR), shirt: pick(SHIRTS), shoes: pick(['#5a4636', '#3f4757', '#8a4b3a']), bun: Math.random() < 0.25, long: Math.random() < 0.3 };
    this.speed = rand(150, 182) * (rush ? 1.15 : 1);
    this.lane = w.doorIn + rand(-24, 24);
    this.path = rush ? [{ x: this.lane, y: 1142 }, { x: this.lane, y: 560 }] : [{ x: y > 1000 ? this.lane : x, y: 560 }];
    this.rush = rush;               // came by bus: pays more, waits less
    this.state = 'enter';
    this.wants = this.makeOrder(w);
    this.at = 0;
    this.wait = 0;
    this.total = 0;
    this.mood = '';
    this.gone = false;
    this.atSpot = false;
    this.age = 0.7;
  }
  get shopping() { return this.state === 'enter' || this.state === 'browse'; }

  makeOrder(w) {
    const types = Object.keys(w.shelves);
    if (types.length === 1) return [{ type: types[0], n: w.stats.served < 4 ? 2 : 1 + (Math.random() < 0.65), got: 0 }];
    const a = pick(types), out = [{ type: a, n: 1 + (Math.random() < 0.5) + (Math.random() < w.lv.ads * 0.2), got: 0 }];
    if (Math.random() < 0.4) { const b = pick(types.filter((t) => t !== a)); out.push({ type: b, n: 1 + (Math.random() < 0.25), got: 0 }); }
    return out;
  }

  update(dt, w) {
    this.vx = this.vy = 0;
    this[this.state](dt, w);
    this.animate(dt);
  }

  enter(dt, w) {
    if (this.walkTo(dt, this.path[0].x, this.path[0].y, this.speed)) { this.path.shift(); if (!this.path.length) this.startShelf(w); }
  }

  startShelf(w) {
    const o = this.wants[this.at];
    if (!o) { this.finishShopping(w); return; }
    this.state = 'browse';
    this.shelf = w.shelves[o.type];
    this.wait = 0;
    const used = new Set(w.customers.filter((c) => c !== this && c.state === 'browse' && c.shelf === this.shelf).map((c) => c.place));
    this.place = 0;
    while (used.has(this.place)) this.place++;
  }

  /** Stands at the shelf, takes items as they appear, and eventually loses patience. */
  browse(dt, w) {
    const col = [0, -1, 1][this.place % 3], row = Math.floor(this.place / 3), o = this.wants[this.at];
    if (!this.walkTo(dt, this.shelf.x + col * 54, this.shelf.y + 64 + row * 44, this.speed)) return;
    this.fx = lerp(this.fx, 0, dt * 9); this.fy = lerp(this.fy, -0.5, dt * 9);
    if (o.got >= o.n) { if (!this.incoming) { this.at++; this.startShelf(w); } return; }
    if (this.shelf.count > 0) {
      this.wait = 0;
      if (this.xfer) return;
      this.xfer = 0.22;
      const p = this.shelf.itemPos(this.shelf.count - 1);
      this.shelf.count--;
      o.got++;
      this.total += w.prices[o.type];
      this.receive(w, o.type, p.x, p.y, true);
      return;
    }
    this.wait += dt;
    if (this.wait > (w.inTutorial ? 90 : this.rush ? 24 : 32)) { this.at++; this.startShelf(w); }
  }

  finishShopping(w) {
    this.shelf = null;
    if (this.wants.some((o) => o.got)) { this.state = 'queue'; w.queue.push(this); }
    else { this.mood = 'sad'; this.look.sad = true; if (this.rush) w.bus?.result(w, false); this.exit(w); }
  }

  exit(w) { this.state = 'leave'; this.path = w.pathOut(this.x); this.moodT = 0; }

  queue(dt, w) {
    const i = w.queue.indexOf(this), s = w.queueSpot(i);
    this.atSpot = this.walkTo(dt, s.x, s.y, this.speed) && !this.incoming;
    if (this.atSpot) { this.fx = lerp(this.fx, -1, dt * 9); this.fy = lerp(this.fy, 0.25, dt * 9); }
  }

  leave(dt) {
    this.moodT += dt;
    if (this.walkTo(dt, this.path[0].x, this.path[0].y, this.speed * 1.08)) { this.path.shift(); if (!this.path.length) this.gone = true; }
  }

  draw(ctx) {
    drawPerson(ctx, this, this.look, false);
    const n = this.stack.length;
    if (!n) return;
    // Shopping basket held in front.
    const bob = Math.abs(Math.sin(this.walk)) * 4.5 * this.moveAmt, bx = this.x + this.fx * 12, by = this.y - 13 - bob;
    ctx.strokeStyle = '#9a6330'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(bx, by - 3, 11, Math.PI, 0); ctx.stroke();
    for (let i = 0; i < Math.min(n, 4); i++) drawIcon(ctx, this.stack[i], bx - 7 + (i % 3) * 7, by - 7 - Math.floor(i / 3) * 7, 0.66);
    box(ctx, '#c58446', bx - 14, by - 4, 28, 13, 4); box(ctx, '#dea263', bx - 14, by - 4, 28, 4, 2);
  }
  slot() { return { x: this.x + this.fx * 12, y: this.y - 20 }; }

  drawBubble(ctx, w) {
    let rows = null;
    if (this.shopping) rows = this.wants.filter((o, i) => o.got < o.n && (this.state === 'enter' || i === this.at)).map((o) => [o.type, `${o.n - o.got}`]);
    else if (this.state === 'queue' && w.queue[0] === this && this.atSpot) rows = [['cash', '']];
    else if (this.state === 'leave' && this.moodT < 2) rows = [[this.mood === 'sad' ? 'sad' : 'heart', '']];
    if (!rows?.length) return;
    const cw = rows.map((r) => (r[1] ? 42 : 28)), W = cw.reduce((a, b) => a + b, 0) + 12, H = 34;
    const x = this.x, y = this.y - 82 + Math.sin(this.age * 2.4 + this.phase) * 1.6;
    const late = this.state === 'browse' && this.wait > 18;
    ctx.fillStyle = 'rgba(58,48,16,.16)'; rr(ctx, x - W / 2, y - H / 2 + 3, W, H, 16); ctx.fill();
    ctx.fillStyle = late ? '#ffe1d6' : this.rush ? '#fff3c4' : '#fff';
    rr(ctx, x - W / 2, y - H / 2, W, H, 16); ctx.fill();
    disc(ctx, ctx.fillStyle, x - 3, y + H / 2 + 3, 4.6); disc(ctx, ctx.fillStyle, x - 1, y + H / 2 + 10, 2.6);
    let cx = x - W / 2 + 6;
    rows.forEach(([t, n], i) => {
      drawIcon(ctx, t, cx + 14, y, 0.95);
      if (n) label(ctx, n, cx + 33, y + 1, 17, '#4a3526');
      cx += cw[i];
    });
  }
}

/* ==================================================================== crops */

const TREES = new Set(['apple', 'orange']);
const CROP_ART = { wheat: 'wheat', tomato: 'bush', coffee: 'bush', strawberry: 'low', corn: 'corn', carrot: 'rooted', pumpkin: 'patch', grape: 'vine' };
const fruit = (c, type, x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); ICONS[type](c); c.restore(); };

class Crop {
  constructor(type, x, y, grow, g) { Object.assign(this, { type, x, y, grow, g, by: null, pop: 1, sway: rand(0, 6) }); }
  get ripe() { return this.g >= 1; }
  pick(w) { this.g = 0; this.pop = 0; w.puff(this.x, this.y - 18, 4, this.type === 'wheat' ? '#ffd35c' : '#a5dd7c'); }
  update(dt, dry) {
    const was = this.stage;
    if (this.g < 1 && !dry) this.g = Math.min(1, this.g + dt / this.grow);
    if (this.stage !== was) this.pop = 0;
    this.pop = Math.min(1, this.pop + dt / 0.6);
  }
  get stage() { return this.g < 0.38 ? 0 : this.g < 1 ? 1 : 2; }

  draw(ctx, w) {
    const { x, y } = this, s = 0.55 + 0.45 * elastic(this.pop), st = this.stage;
    const near = clamp(1 - dist(x, y, w.player.x, w.player.y) / 40, 0, 1);
    const lean = Math.sin(w.time * 1.8 + this.sway) * 0.045 + (x < w.player.x ? -1 : 1) * near * 0.28;
    ctx.save(); ctx.translate(x, y); ctx.scale(2 - s > 1.3 ? 1.3 : 2 - s, s);
    const tree = TREES.has(this.type);
    shadow(ctx, 0, 0, tree ? 14 + st * 7 : st ? 19 : 9, tree ? 5 + st * 2 : st ? 7 : 4, 0.22);
    ctx.rotate(tree ? lean * 0.3 : lean);
    sprite(ctx, `crop|${this.type}|${st}`, 0, 0, -36, -76, 72, 82, (c) => this.paint(c, st), false);
    ctx.restore();
  }
  paint(ctx, st) {
    if (TREES.has(this.type)) this.tree(ctx, st);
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
  low(ctx, st) {
    const k = st === 2 ? 1 : 0.7;
    disc(ctx, '#3f9a4b', -9 * k, -9 * k, 12 * k, 9 * k); disc(ctx, '#3f9a4b', 9 * k, -9 * k, 12 * k, 9 * k); disc(ctx, '#5cb85c', 0, -16 * k, 14 * k, 11 * k); disc(ctx, '#83d078', -4 * k, -20 * k, 6 * k, 4 * k);
    if (st === 2) { fruit(ctx, 'strawberry', -11, -8, 0.6); fruit(ctx, 'strawberry', 11, -8, 0.6); fruit(ctx, 'strawberry', 0, -14, 0.66); } else for (const [a, b] of [[-7, -9], [6, -12]]) disc(ctx, '#fff', a, b, 2.6);
  }
  corn(ctx, st) {
    const h = st === 2 ? 58 : 34;
    ctx.lineCap = 'round'; ctx.strokeStyle = '#4fa14b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    ctx.fillStyle = '#6cc04a';
    for (const [y, d] of [[0.15, 1], [0.3, -1], [0.5, 1], [0.68, -1]]) { ctx.beginPath(); ctx.moveTo(0, -h * y); ctx.quadraticCurveTo(d * 13, -h * y - 17, d * 21, -h * y - 2); ctx.quadraticCurveTo(d * 11, -h * y - 6, 0, -h * y + 4); ctx.fill(); }
    if (st === 2) { fruit(ctx, 'corn', -7, -33, 0.72); fruit(ctx, 'corn', 7, -42, 0.72); }
    ctx.strokeStyle = '#e8c65a'; ctx.lineWidth = 2; ctx.beginPath(); for (const o of [-5, 0, 5]) { ctx.moveTo(0, -h); ctx.lineTo(o, -h - 8); } ctx.stroke();
  }
  rooted(ctx, st) {
    const k = st === 2 ? 1 : 0.6;
    if (st === 2) disc(ctx, '#7b4d2c', 0, 0, 15, 6);
    if (st === 2) { disc(ctx, '#d96a18', 0, -5, 9, 8); disc(ctx, '#f78a2e', -0.8, -6, 7.5, 6.5); }
    ctx.lineCap = 'round'; ctx.lineWidth = 4;
    for (const [o, c] of [[-13, '#4fa14b'], [13, '#4fa14b'], [-6, '#6cc04a'], [6, '#6cc04a'], [0, '#83d078']]) { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(0, -8 * k); ctx.quadraticCurveTo(o * 0.4 * k, -26 * k, o * k, -34 * k + Math.abs(o) * 0.5); ctx.stroke(); }
  }
  patch(ctx, st) {
    disc(ctx, '#3f8f45', -13, -5, 13, 7); disc(ctx, '#3f8f45', 13, -5, 13, 7); disc(ctx, '#5cb85c', 0, -11, 12, 7);
    if (st === 2) fruit(ctx, 'pumpkin', 0, -16, 1.45); else { disc(ctx, '#ffc93d', -6, -12, 4); disc(ctx, '#86bf4a', 7, -9, 6, 5); }
  }
  vine(ctx, st) {
    const k = st === 2 ? 1 : 0.75;
    box(ctx, '#a5713e', -17, -46, 4, 47, 2); box(ctx, '#a5713e', 13, -46, 4, 47, 2); box(ctx, '#bd8850', -20, -44, 40, 4, 2);
    for (const [a, b, r] of [[-12, -38, 11], [11, -38, 11], [0, -44, 12]]) disc(ctx, '#4a9c4c', a, b, r * k, r * 0.8 * k);
    disc(ctx, '#74c96a', -3, -47, 8 * k, 5 * k);
    if (st === 2) { fruit(ctx, 'grape', -10, -24, 0.78); fruit(ctx, 'grape', 10, -23, 0.78); }
  }
  bush(ctx, st) {
    if (this.type !== 'tomato') {
      const k = st === 2 ? 1 : 0.7;
      disc(ctx, '#2f7f46', 0, -15 * k, 20 * k, 16 * k); disc(ctx, '#46a05a', -1, -26 * k, 16 * k, 14 * k); disc(ctx, '#6cc07a', -6 * k, -32 * k, 7 * k, 5 * k);
      if (st === 2) for (const [a, b] of [[-11, -13], [-4, -21], [8, -17], [2, -9], [6, -29], [-8, -29]]) { disc(ctx, '#a32a1f', a, b, 4); disc(ctx, '#d94a35', a - 0.6, b - 0.6, 2.8); }
      else for (const [a, b] of [[-7, -12], [6, -17]]) disc(ctx, '#fff', a, b, 2.6);
      return;
    }
    const k = st === 2 ? 1 : 0.72;
    box(ctx, '#b98148', -2, -50 * k, 4, 50 * k, 2);
    disc(ctx, '#3f9a4b', 0, -16 * k, 21 * k, 16 * k); disc(ctx, '#54b058', -1, -28 * k, 17 * k, 15 * k); disc(ctx, '#74c96a', -6 * k, -34 * k, 8 * k, 6 * k);
    if (st === 2) for (const [a, b, r] of [[-10, -14, 7], [9, -20, 7.4], [-3, -31, 6.4]]) { disc(ctx, '#d93a28', a, b, r); disc(ctx, '#f7604a', a - 1, b - 1, r * 0.76); disc(ctx, 'rgba(255,255,255,.6)', a - 2.4, b - 2.4, 1.6); }
    else for (const [a, b] of [[-7, -12], [6, -19]]) disc(ctx, '#ffe27a', a, b, 2.7);
  }
  tree(ctx, st) {
    const k = [0.45, 0.74, 1][st];
    box(ctx, '#93623b', -5 * k, -30 * k, 10 * k, 31 * k, 3);
    disc(ctx, '#3f9152', 0, -44 * k, 29 * k, 26 * k); disc(ctx, '#58ad62', -2 * k, -49 * k, 25 * k, 21 * k); disc(ctx, '#83cd80', -9 * k, -57 * k, 10 * k, 7 * k);
    if (st === 1) for (const [a, b] of [[-12, -36], [9, -30], [4, -46]]) disc(ctx, '#ffd9e6', a, b, 3);
    if (st === 2) for (const [a, b] of [[-14, -38], [12, -36], [1, -54], [0, -31]]) { const o = this.type === 'orange'; disc(ctx, o ? '#dd7413' : '#b3173a', a, b, 6.4); disc(ctx, o ? '#fba03a' : '#e8405c', a - 0.9, b - 0.9, 4.8); disc(ctx, 'rgba(255,255,255,.65)', a - 2.2, b - 2.2, 1.4); }
  }
}

const GRID = [[3, 2], [4, 2], [4, 3], [5, 3]];
export class CropPlot {
  constructor(type, x, y, w, h, grow, g0, level, instant = true) {
    Object.assign(this, { type, x, y, w, h, grow, g0, age: instant ? 9 : 0, crops: [], water: 1, incoming: 0, needs: 'water', inX: x, inY: y + 20, reach: 130 });
    this.resize(level);
  }
  /** Adds crops for a field level. Existing ones keep growing and just shuffle along. */
  resize(level) {
    const [cols, rows] = GRID[level], step = Math.min(0.31, 0.93 / cols);
    for (let i = 0; i < cols * rows; i++) {
      const x = this.x + (i % cols - (cols - 1) / 2) * this.w * step, r = Math.floor(i / cols);
      const y = this.y + this.h * (rows === 2 ? (r ? 0.35 : -0.07) : -0.17 + r * 0.275);
      if (this.crops[i]) Object.assign(this.crops[i], { x, y });
      else this.crops.push(new Crop(this.type, x, y, this.grow * rand(0.9, 1.12), this.g0));
    }
  }
  get ripeCount() { let n = 0; for (const c of this.crops) if (c.ripe) n++; return n; }
  /** Only farms in a drought ever need water. */
  get space() { return this.water + this.incoming < 0.6 ? 1 : 0; }
  accept(w, a) {
    const p = a.take('water');
    if (!p) return;
    this.incoming++;
    w.send('water', p.x, p.y, { x: this.x, y: this.y }, () => {
      this.incoming--; this.water = 1; w.stats.watered++;
      w.sfx('pop', 4);
      for (const c of this.crops) w.puff(c.x, c.y - 14, 4, '#7cd0f5');
    }, { h: 70, s: 1.3 });
  }
  update(dt, w) {
    this.age += dt;
    if (w.dry) this.water = Math.max(0, this.water - dt / 48); else this.water = 1;
    for (const c of this.crops) c.update(dt, this.water <= 0);
  }
  drawThirst(ctx, w) {
    if (this.water >= 0.35) return;
    const y = this.y - this.h / 2 - 12 + Math.sin(w.time * 5) * 4;
    box(ctx, this.water <= 0 ? '#e8503f' : '#fff', this.x - 46, y - 19, 92, 38, 19);
    drawIcon(ctx, 'water', this.x - 25, y, 1); label(ctx, this.water <= 0 ? 'DRY!' : 'Thirsty', this.x + 13, y + 1, this.water <= 0 ? 17 : 13, this.water <= 0 ? '#fff' : '#2b7fae');
  }
  drawSoil(ctx) {
    const { x, y, w, h } = this, s = elastic(this.age / 0.8);
    scaled(ctx, x, y, s, s, () => sprite(ctx, `soil|${this.type}`, x, y, -w / 2 - 8, -h / 2 - 8, w + 16, h + 22, (c) => { c.translate(-x, -y); this.paintSoil(c); }));
    if (this.water < 0.5) { ctx.globalAlpha = (0.5 - this.water) * 1.1; box(ctx, '#d9b98a', x - w / 2, y - h / 2, w, h, 15); ctx.globalAlpha = 1; }
  }
  paintSoil(ctx) {
    const { x, y, w, h } = this;
    const L = x - w / 2, T = y - h / 2;
    if (TREES.has(this.type)) {
      box(ctx, '#7cbf58', L, T, w, h, 26); box(ctx, '#a0db78', L + 5, T + 5, w - 10, h - 10, 22);
      for (const c of this.crops) disc(ctx, '#b98556', c.x, c.y + 1, 25, 11);
      return;
    }
    box(ctx, 'rgba(58,48,16,.18)', L - 4, T + 2, w + 8, h + 8, 20);
    box(ctx, '#c08a50', L - 5, T - 5, w + 10, h + 10, 20);
    box(ctx, '#94613a', L, T, w, h, 15);
    for (let i = 0; i < 5; i++) box(ctx, '#a77246', L + 12, T + 12 + i * (h - 24) / 5, w - 24, (h - 24) / 5 - 9, 8);
  }
  collect(add, ctx, w) { if (this.age > 0.25) for (const c of this.crops) add(c.y, () => c.draw(ctx, w)); }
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

/** Turns one of each ingredient into an output item. With `slow` set it also works, slower, on its own. */
class Machine {
  constructor(o, instant) {
    Object.assign(this, { output: 0, inCap: 10, outCap: 10, t: 0, age: instant ? 9 : 0, steamT: 0, hop: 0, slow: 0, rate: 2, ports: [] }, o);
  }
  get busy() { return this.ports.length > 0 && this.ports.every((p) => p.count > 0) && this.output < this.outCap; }
  give(w, a) { this.output--; a.receive(w, this.makes, this.outX, this.outY - 22, a !== w.player); }
  finish(w) {
    this.output++;
    this.hop = 1;
    w.sfx('ding');
    w.puff(this.outX, this.outY - 18, 4, '#fff3d0');
  }
  update(dt, w) {
    this.age += dt;
    this.inCap = this.outCap = 10 + w.lv.machines * 5;
    this.hop = Math.max(0, this.hop - dt * 3);
    for (const p of this.ports) p.bump = Math.max(0, p.bump - dt * 5);
    const time = this.busy ? this.rate : this.slow && this.output < 6 + w.lv.machines * 2 ? this.slow : 0;
    if (!time) { this.t = 0; return; }
    this.t += dt / time * (1 + w.lv.machines * 0.35);
    if (this.t >= 1) { this.t = 0; if (this.busy) for (const p of this.ports) p.count--; this.finish(w); }
  }
  drawZones(ctx) {
    for (const p of this.ports) this.zone(ctx, p.inX, p.inY, `${p.needs.toUpperCase()} IN`);
    this.zone(ctx, this.outX, this.outY, `${this.makes.toUpperCase()} OUT`);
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
  bar(ctx, x, y) {
    if (!this.t) return;
    box(ctx, 'rgba(66,46,32,.75)', x - 25, y - 5, 50, 10, 5); box(ctx, '#7ee08f', x - 23, y - 3, Math.max(6, 46 * clamp(this.t, 0, 1)), 6, 3);
  }
}

export class House extends Machine {
  constructor(id, def, x, y, instant) {
    super({ id, x, y, look: def.look, makes: def.makes, rate: def.rate, outX: x + 128, outY: y + 8 }, instant);
    this.ports = def.needs.map((n, i) => new Port(this, n, x - 128 - i * 104, y + 8));
    this.solid = { x: x - 74, y: y - 74, w: 148, h: 74 };
  }
  update(dt, w) {
    super.update(dt, w);
    this.steamT -= dt;
    if (this.busy && this.steamT <= 0) { this.steamT = 0.2; w.steam(this.x + 46, this.y - 146); }
  }
  drawFloor(ctx) { this.drawZones(ctx); }
  collect(add, ctx, w) {
    const s = elastic(this.age / 0.8);
    add(this.y, () => scaled(ctx, this.x, this.y, s, s, () => this.house(ctx, w)));
    this.collectCrates(add, ctx, (fn) => () => scaled(ctx, this.x, this.y, s, s, fn));
  }
  house(ctx, w) {
    const { x, y } = this, b = this.busy ? Math.sin(w.time * 15) * 0.022 : 0, h = Math.sin(this.hop * Math.PI) * 0.09;
    shadow(ctx, x + 6, y + 1, 92, 15);
    scaled(ctx, x, y, 1 - b + h * 0.5, 1 + b - h, () => {
      sprite(ctx, `house|${this.id}`, x, y, -104, -152, 208, 158, (c) => { c.translate(-x, -y); this.paintHouse(c); });
      if (this.busy) { const g = 0.75 + Math.sin(w.time * 11) * 0.25; box(ctx, `rgba(255,140,40,${g})`, x - 18, y - 32, 36, 23, 9); box(ctx, `rgba(255,222,110,${g})`, x - 11, y - 23, 22, 13, 6); }
    });
    this.bar(ctx, x, y + 11);
  }
  paintHouse(ctx) {
    const { x, y } = this, [wall, roof, stripe] = this.look;
    box(ctx, '#a9563f', x + 34, y - 146, 24, 50, 4); box(ctx, '#c46a50', x + 31, y - 149, 30, 10, 4);
    box(ctx, '#e8c491', x - 76, y - 84, 152, 86, 10); box(ctx, wall, x - 76, y - 86, 152, 80, 10);
    // Roof.
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x - 90, y - 74); ctx.lineTo(x - 62, y - 120); ctx.lineTo(x + 62, y - 120); ctx.lineTo(x + 90, y - 74); ctx.closePath(); ctx.fill();
    // Striped awning.
    for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#fff6e6' : stripe; const ax = x - 90 + i * 20; ctx.fillRect(ax, y - 80, 20.4, 13); ctx.beginPath(); ctx.arc(ax + 10, y - 67, 10, 0, Math.PI); ctx.fill(); }
    // Oven with a glowing mouth.
    box(ctx, '#8d8078', x - 30, y - 52, 60, 52, 14); box(ctx, '#4a302a', x - 22, y - 43, 44, 36, 12);
    box(ctx, '#9ed8ee', x - 64, y - 47, 24, 24, 5); box(ctx, '#9ed8ee', x + 40, y - 47, 24, 24, 5);
    ctx.fillStyle = '#fff'; for (const o of [-64, 40]) { ctx.fillRect(x + o + 10.5, y - 47, 3, 24); ctx.fillRect(x + o, y - 36.5, 24, 3); }
    disc(ctx, '#8c5a2d', x, y - 104, 23); disc(ctx, '#fff6e0', x, y - 105, 20); drawIcon(ctx, this.makes, x, y - 105, 1.15);
  }
}

/** Cow pen, chicken coop or beehives. */
export class Pen extends Machine {
  constructor(id, def, x, y, instant) {
    super({ id, kind: def.kind, x, y, makes: def.makes, rate: def.rate, slow: def.slow, outX: x + 170, outY: y + 62 }, instant);
    this.ports = def.needs.map((n) => new Port(this, n, x + 170, y - 38));
    this.solid = { x: x - 122, y: y - 86, w: 244, h: 172 };
    this.animals = Array.from({ length: { cow: 2, coop: 6, hives: 4 }[def.kind] }, (_, i) => {
      const ax = def.kind === 'hives' ? x - 72 + (i % 2) * 144 * 0.5 + 36 * (i > 1) : x + rand(-80, 80), ay = def.kind === 'hives' ? y - 10 + Math.floor(i / 2) * 62 : y + rand(-20, 60);
      return { x: ax, y: ay, tx: ax, ty: ay, d: i % 2 ? 1 : -1, p: i * 1.7, s: 0 };
    });
  }
  update(dt, w) {
    super.update(dt, w);
    if (this.kind !== 'hives') for (const c of this.animals) {
      const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy);
      c.s = 0;
      if (d > 2) { c.s = 1; c.x += dx / d * 26 * dt; c.y += dy / d * 26 * dt; if (Math.abs(dx) > 1) c.d = Math.sign(dx); c.p += dt * 7; }
      else if (Math.random() < dt * 0.3) { c.tx = this.x + rand(-76, 76); c.ty = this.y + rand(-22, 62); }
    }
  }
  drawFloor(ctx) {
    const s = elastic(this.age / 0.8), { x, y } = this;
    scaled(ctx, x, y, s, s, () => sprite(ctx, 'pen', x, y, -124, -88, 248, 176, (c) => {
      box(c, '#d8bd80', -122, -86, 244, 172, 18); box(c, '#e8d296', -114, -78, 228, 156, 14);
      for (let i = 0; i < 9; i++) disc(c, '#dcc284', -92 + (i * 67) % 190, -50 + (i * 43) % 118, 11, 5);
    }));
    this.drawZones(ctx);
  }
  collect(add, ctx, w) {
    const s = elastic(this.age / 0.8), { x, y } = this, wrap = (fn) => () => scaled(ctx, x, y, s, s, fn);
    add(y - 80, wrap(() => { drawFenceH(ctx, x - 120, x + 120, y - 80); }));
    for (const c of this.animals) add(c.y, wrap(() => this[this.kind](ctx, c, w)));
    add(y + 85, wrap(() => { drawFenceV(ctx, x - 120, y - 80, y + 85); drawFenceV(ctx, x + 120, y - 80, y + 85); drawFenceH(ctx, x - 120, x + 120, y + 85); this.bar(ctx, x, y + 99); }));
    this.collectCrates(add, ctx, wrap);
  }
  coop(ctx, c, w) {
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
  hives(ctx, c, w) {
    const b = 1 + Math.sin(w.time * 6 + c.p) * 0.02 + Math.sin(this.hop * Math.PI) * 0.06;
    shadow(ctx, c.x, c.y, 27, 8);
    scaled(ctx, c.x, c.y, b, 2 - b, () => sprite(ctx, 'hive', c.x, c.y, -28, -62, 56, 66, (g) => {
      box(g, '#8f5a27', -20, -6, 40, 8, 3);
      [[23, -16], [25, -27], [22, -38], [15, -48]].forEach(([r, y], i) => { box(g, i % 2 ? '#e8a628' : '#d99318', -r, y, r * 2, 13, 6.5); box(g, i % 2 ? '#ffcc55' : '#f7b93a', -r, y, r * 2, 8, 4); });
      disc(g, '#5b3a1c', 0, -16, 6, 6);
    }));
    for (let i = 0; i < 2; i++) {
      const a = w.time * (2.2 + i * 0.7) + c.p * 3 + i * 3, bx = c.x + Math.cos(a) * 34, by = c.y - 34 + Math.sin(a * 1.7) * 18;
      disc(ctx, 'rgba(255,255,255,.8)', bx, by - 3.5, 3, 2.4); disc(ctx, '#ffc93d', bx, by, 4, 3); ctx.fillStyle = '#3d2b20'; ctx.fillRect(bx - 0.8, by - 2.6, 1.8, 5.2);
    }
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

const SHELF_TINT = {
  wheat: '#e6b23c', tomato: '#e8604c', bread: '#cf8240', milk: '#5b9fdf', apple: '#d2405a',
  corn: '#eab92f', egg: '#d9a86c', popcorn: '#e8503f', carrot: '#f08430', cake: '#ec7fa6',
  strawberry: '#e23b56', jam: '#b5243f', orange: '#f59a35', juice: '#f0832a', grape: '#8b55cc',
  pumpkin: '#ea7f22', honey: '#eeb02c', pie: '#c9803a', coffee: '#7d4c2e', latte: '#b98250',
};

export class Shelf {
  constructor(type, x, y, instant) {
    Object.assign(this, { type, x, y, cap: 10, count: 0, incoming: 0, age: instant ? 9 : 0, bump: 0 });
    this.solid = { x: x - 58, y: y - 22, w: 116, h: 46 };
  }
  get space() { return this.cap - this.count - this.incoming; }
  near(a) { const s = this.solid; return dist(a.x, a.y, clamp(a.x, s.x, s.x + s.w), clamp(a.y, s.y, s.y + s.h)) < 44; }
  /** Two rows of five; bigger shelves stack further layers on top. */
  itemPos(i) { const z = Math.floor(i / 10), k = i % 10; return { x: this.x - 42 + (k % 5) * 21 + (z % 2) * 3, y: this.y - 20 + Math.floor(k / 5) * 18 - z * 9 }; }
  accept(w, a, far) {
    const p = a.take(this.type);
    if (!p) return;
    const to = this.itemPos(this.count + this.incoming), n = a.streak++;
    this.incoming++;
    w.send(this.type, p.x, p.y, to, () => { this.incoming--; this.count = Math.min(this.cap, this.count + 1); this.bump = 1; w.sfx('pop', n, far ? 0.18 : 1); });
  }
  update(dt) { this.age += dt; this.bump = Math.max(0, this.bump - dt * 6); }
  draw(ctx, w) {
    const { x, y } = this, s = elastic(this.age / 0.8), b = this.bump * 0.05;
    scaled(ctx, x, y + 24, s * (1 + b), s * (1 - b), () => {
      sprite(ctx, `shelf|${this.type}`, x, y, -68, -92, 136, 130, (c) => { c.translate(-x, -y); this.paint(c); });
      for (let row = 0; row < 2; row++) for (let i = 0; i < this.count; i++) { if (Math.floor(i % 10 / 5) !== row) continue; const p = this.itemPos(i); drawIcon(ctx, this.type, p.x, p.y, 0.92); }
      sprite(ctx, `shelfF|${this.type}`, x, y, -62, 3, 124, 23, (c) => { box(c, '#b67a42', -61, 4, 122, 21, 7); box(c, SHELF_TINT[this.type], -61, 4, 122, 7, 3.5); });
      if (!this.count && w.demand(this.type) && Math.sin(w.time * 5) > -0.3) label(ctx, 'EMPTY', x, y - 12, 15, '#fff', '#c94a38', 5);
    });
  }
  paint(ctx) {
    const { x, y } = this;
    shadow(ctx, x, y + 26, 66, 10);
    box(ctx, '#a86f3b', x - 3, y - 66, 6, 40, 2); 
    box(ctx, '#8c5a2d', x - 23, y - 88, 46, 38, 11); box(ctx, SHELF_TINT[this.type], x - 21, y - 88, 42, 34, 10); box(ctx, 'rgba(255,255,255,.82)', x - 17, y - 84, 34, 26, 8);
    drawIcon(ctx, this.type, x, y - 71, 0.92);
    // Slanted display.
    box(ctx, '#9a6330', x - 60, y - 36, 120, 60, 9); box(ctx, '#d9a05f', x - 56, y - 33, 112, 40, 6); ctx.fillStyle = '#c58c4d'; ctx.fillRect(x - 56, y - 14, 112, 3);
  }
}

export class Register {
  constructor(x, y) {
    Object.assign(this, { x, y, prog: 0, bump: 0 });
    this.solid = { x: x - 62, y: y - 24, w: 124, h: 50 };
  }
  manned(w) { return w.cashier?.ready || dist(w.player.x, w.player.y, this.x, this.y - 50) < 92; }
  update(dt, w) {
    this.bump = Math.max(0, this.bump - dt * 4);
    const c = w.queue[0];
    if (!c?.atSpot || !this.manned(w)) { this.prog = Math.max(0, this.prog - dt * 2); return; }
    const byPlayer = dist(w.player.x, w.player.y, this.x, this.y - 50) < 92;
    this.prog += dt / (byPlayer ? 0.5 : 0.95 / w.helperRate) * (w.unlocked.has('express') ? 2 : 1);
    if (this.prog < 1) return;
    this.prog = 0; this.bump = 1;
    w.queue.shift();
    w.stats.served++;
    if (c.rush) w.bus?.result(w, true);
    w.cash.pay(w, Math.round(c.total * (c.rush ? 1.5 : 1)), c.x, c.y - 24);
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
    sprite(ctx, 'counter', x, y, -72, -36, 144, 76, (c) => {
      shadow(c, 0, 27, 70, 10);
      box(c, '#9a4b3c', -63, -28, 126, 55, 10); box(c, '#d9644f', -63, -10, 126, 36, 9); box(c, '#ffe6bb', -66, -34, 132, 28, 9);
      for (let i = 0; i < 5; i++) box(c, '#e88470', -52 + i * 22, 1, 15, 18, 5);
      box(c, '#5d6573', 12, -29, 48, 17, 5); // conveyor
    });
    scaled(ctx, x - 26, y - 14, 1 + b, 1 - b, () => sprite(ctx, 'till', x, y, -50, -64, 48, 54, (c) => {
      box(c, '#4b5566', -48, -40, 44, 28, 6); box(c, '#66738a', -48, -42, 44, 23, 6);
      box(c, '#37404f', -42, -62, 32, 19, 5); box(c, '#8df0a8', -39, -59, 26, 13, 3); drawLabel(c, '$', -26, -52, 12, '#1f6b3a');
      for (let i = 0; i < 6; i++) box(c, '#fff', -43 + (i % 3) * 12, -38 + Math.floor(i / 3) * 8, 9, 5, 2);
    }));
  }
  drawProgress(ctx) {
    if (this.prog <= 0) return;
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
    const n = clamp(Math.round(total / w.k / 2.5), 2, 12);
    for (let i = 0; i < n; i++) {
      const v = Math.floor(total / n) + (i < total % n ? 1 : 0), p = this.spot(Math.min(PILE_MAX - 1, this.list.length + this.incoming));
      this.incoming++;
      w.send('cash', x, y, { x: p.x, y: p.y - p.z }, () => { this.incoming--; this.drop(v); }, { delay: i * 0.04, h: 60 });
    }
  }
  /** Tall piles stop growing; further notes add their value to the top bundle. */
  drop(v) { if (this.list.length >= PILE_MAX) this.list[this.list.length - 1] += v; else this.list.push(v); }
  restore(v, k) { this.value = v; const n = clamp(Math.round(v / k / 2.5), 1, Math.min(v, PILE_MAX)); for (let i = 0; i < n; i++) this.list.push(Math.floor(v / n) + (i < v % n ? 1 : 0)); }
  update(dt, w) {
    this.quiet += dt;
    if (this.sum && this.quiet > 0.22) { w.float(`+$${this.sum.toLocaleString('en-US')}`, w.player.x, w.player.y - 84, '#2f9e55', 25); this.sum = 0; this.n = 0; }
    if (w.manager?.ready && this.list.length) {
      this.bankT = (this.bankT || 0) + dt;
      if (this.bankT > 1.5) {
        this.bankT = 0;
        const v = this.list.reduce((a, b) => a + b, 0);
        this.list.length = 0; this.value -= v; w.money += v;
        w.float(`+$${v.toLocaleString('en-US')}`, w.manager.x, w.manager.y - 80, '#2f9e55', 21);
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
    const q = p.take();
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
    Object.assign(this, { def, id: def.id, x: def.x, y: def.y, paid, age: instant ? 9 : -0.35, dwell: 0, acc: 0, coinT: 0, press: 0, draining: false, armed: false });
  }
  get remaining() { return this.def.cost - this.paid; }
  update(dt, w) {
    this.age += dt;
    const p = w.player, on = this.age > 0.4 && Math.abs(p.x - this.x) < 66 && Math.abs(p.y - this.y) < 44;
    // A pad that appears under the player waits until they step off it first.
    if (!on && this.age > 0.4) this.armed = true;
    this.press = lerp(this.press, on ? 1 : 0, 1 - Math.exp(-14 * dt));
    this.dwell = on && this.armed ? this.dwell + dt : 0;
    // A short dwell avoids spending money when merely running across.
    this.draining = this.dwell > 0.18 && w.money > 0;
    if (!this.draining) { this.acc = 0; return; }
    this.acc += dt * Math.max(45, this.def.cost * 0.75);
    const n = Math.min(Math.floor(this.acc), w.money, this.remaining);
    this.acc -= Math.floor(this.acc);
    w.money -= n; this.paid += n;
    this.coinT -= dt;
    if (this.coinT <= 0) {
      this.coinT = 0.045;
      w.send('coin', p.x + rand(-8, 8), p.y - 34, { x: this.x + rand(-34, 34), y: this.y + rand(-18, 18) }, () => {}, { dur: 0.34, h: 56, s: 0.72 });
    }
    w.sfx('tick', this.paid / this.def.cost);
    if (this.remaining <= 0) w.unlockPad(this);
  }
  draw(ctx, w) {
    const { x, y } = this, s = elastic(this.age / 0.8);
    if (s <= 0) return;
    const can = w.money >= this.remaining, pulse = can ? 0.5 + Math.sin(w.time * 5) * 0.5 : 0.15;
    scaled(ctx, x, y, s, s, () => {
      const W = 146 + pulse * 5 - this.press * 7, H = 98 + pulse * 5 - this.press * 7, L = x - W / 2, T = y - H / 2;
      ctx.fillStyle = `rgba(150,255,150,${0.2 + pulse * 0.25})`; rr(ctx, L - 9, T - 9, W + 18, H + 18, 28); ctx.fill();
      box(ctx, 'rgba(58,190,92,.78)', L, T, W, H, 21);
      // The pad fills from the bottom as money goes in.
      const f = this.paid / this.def.cost;
      if (f > 0) { ctx.save(); rr(ctx, L, T, W, H, 21); ctx.clip(); ctx.fillStyle = '#ffd04a'; ctx.fillRect(L, T + H * (1 - f), W, H * f); ctx.restore(); }
      ctx.setLineDash([14, 10]); ctx.lineDashOffset = -w.time * 16; ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; rr(ctx, L + 5, T + 5, W - 10, H - 10, 17); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0;
      disc(ctx, 'rgba(255,255,255,.92)', x, y - 4, 27); drawIcon(ctx, this.def.icon, x, y - 4, 1.4);
      const text = `${this.def.label} - $${this.remaining.toLocaleString('en-US')}`;
      ctx.font = `800 16px ${FONT}`;
      const tw = ctx.measureText(text).width + 26;
      box(ctx, 'rgba(50,36,24,.2)', x - tw / 2, y + 31, tw, 30, 15); box(ctx, '#fffaf0', x - tw / 2, y + 28, tw, 30, 15);
      label(ctx, text, x, y + 44, 16, can ? '#23854a' : '#4a3526');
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
