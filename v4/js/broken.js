// What is broken on Rose's farm, and what it looks like while it comes back, one repair after the other.

import { CropPlot, House, Pen, box, disc, drawIcon, label, rr, scaled, shadow, sprite } from './entities.js';
import { ATTRACTION, Perk } from './places.js';
import { signOf } from './story.js';
import { HOUSE_AT, paintHouse } from './meadow.js';

const DUST = 'rgba(158,138,112,.62)';
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const line = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
/** Paints something as if nobody had touched it for twenty years. */
function old(ctx, key, x, y, l, t, w, h, fn) {
  sprite(ctx, `old|${key}`, x, y, l, t, w, h, (c) => { fn(c); c.globalCompositeOperation = 'source-atop'; c.fillStyle = DUST; c.fillRect(l, t, w, h); c.globalCompositeOperation = 'source-over'; });
}
const weed = (c, x, y, k = 1) => { for (const [a, h] of [[-0.5, 15], [-0.15, 22], [0.25, 18], [0.6, 12]]) line(c, a > 0 ? '#7f9a4c' : '#6b8a42', 3 * k, [[x, y], [x + Math.sin(a) * h * k * 0.6, y - h * k * 0.6], [x + Math.sin(a) * h * k * 1.3, y - h * k]]); };
const plank = (c, x, y, a, w = 60, col = '#a97a4a') => { c.save(); c.translate(x, y); c.rotate(a); box(c, 'rgba(58,48,16,.18)', -w / 2 + 2, -3, w, 10, 3); box(c, col, -w / 2, -5, w, 10, 3); box(c, 'rgba(255,255,255,.2)', -w / 2 + 3, -4, w - 6, 3, 2); c.restore(); };

/* ----------------------------------------------------- one drawing per thing */

const cold = new House('bakery', { look: ['#ffe6bb', '#b5533d', '#ea6a55'], makes: 'bread', rate: 2, needs: [] }, 0, 0, true);

function oven(c, n) {
  shadow(c, 4, 2, 70, 13);
  box(c, '#a5583f', -58, -30, 116, 32, 6); for (let i = 0; i < 5; i++) box(c, '#bf6c4f', -54 + i * 22, -26 + (i % 2) * 10, 19, 8, 2);
  disc(c, '#a5583f', 0, -30, 56, 48); disc(c, '#c9785a', -4, -34, 48, 41);
  for (const [x, y] of [[-34, -50], [-8, -64], [20, -58], [34, -40], [-20, -38]]) box(c, 'rgba(120,58,40,.35)', x, y, 15, 6, 2);
  box(c, '#8a4a36', 14, -98, 20, 34, 3); box(c, '#a5583f', 10, -102, 28, 9, 3);
  disc(c, '#3b2721', -4, -22, 25, 20); box(c, '#3b2721', -29, -22, 50, 20, 2);
  if (n > 0) { disc(c, '#ff9a3d', -4, -12, 17, 11); disc(c, '#ffd75e', -4, -9, 9, 7); }
  else { line(c, '#4a2c22', 5, [[12, -82], [4, -64], [18, -52], [8, -36], [22, -24]]); disc(c, '#7a6a5c', -4, -8, 16, 6); }
}
function bench(c, n) {
  const col = n > 2 ? '#e8705a' : '#b98a55', dark = n > 2 ? '#b94a38' : '#8c6238';
  shadow(c, 0, 2, 46, 8);
  for (const x of [-34, 28]) box(c, dark, x, -20, 7, 22, 2);
  box(c, col, -42, -24, 84, 9, 4); box(c, col, -42, -42, 84, 9, 4); for (const x of [-34, 28]) box(c, dark, x, -42, 6, 24, 2);
}
/** The bread corner of the school children. */
function school(add, ctx, x, y, n) {
  add(y + 40, () => {
    const paint = n > 2;
    if (n > 0) sprite(ctx, `s-oven|${n}`, x, y + 40, -80, -112, 160, 124, (c) => oven(c, n)); else old(ctx, 's-oven', x, y + 40, -80, -112, 160, 124, (c) => oven(c, 0));
    if (paint) sprite(ctx, 's-roof', x, y + 40, -96, -170, 192, 180, (c) => { for (const s of [-84, 76]) box(c, '#fff6e0', s, -120, 8, 122, 3); for (let i = 0; i < 8; i++) { box(c, i % 2 ? '#fff6e0' : '#e8705a', -92 + i * 23, -140, 23, 24, 2); disc(c, i % 2 ? '#fff6e0' : '#e8705a', -80.5 + i * 23, -116, 11.5, 8); } label(c, 'WARM BREAD', 0, -152, 17, '#fff', '#b94a38', 5); });
  });
  if (n > 1) add(y + 104, () => sprite(ctx, `s-bench|${n}`, x + 6, y + 104, -50, -50, 100, 60, (c) => bench(c, n)));
  else add(y + 100, () => old(ctx, 's-planks', x + 6, y + 100, -60, -30, 120, 44, (c) => { plank(c, -14, -4, 0.18, 74); plank(c, 16, -9, -0.3, 60); weed(c, 44, 0); weed(c, -48, 2, 0.8); }));
}
/** The beds where the ribbon tomatoes grew. The real field takes their place in the end. */
function garden(add, ctx, x, y, n, time) {
  const W = 236, H = 176, l = x - W / 2, t = y - H / 2;
  add(t - 40, () => sprite(ctx, `g-soil|${n > 1}`, x, y, -W / 2 - 14, -H / 2 - 14, W + 28, H + 30, (c) => {
    box(c, 'rgba(58,48,16,.13)', -W / 2, -H / 2 + 6, W, H, 22); box(c, n > 1 ? '#a8784a' : '#a59a6c', -W / 2, -H / 2, W, H, 22);
    for (let i = 0; i < 4; i++) box(c, n > 1 ? '#8d6039' : '#978c60', -W / 2 + 16, -H / 2 + 17 + i * 38, W - 32, 22, 10);
  }));
  if (n < 2) for (let i = 0; i < 16; i++) { const wx = l + 24 + (i * 53) % (W - 44), wy = t + 34 + ((i * 37) % 4) * 36; add(wy, () => sprite(ctx, `weed|${i % 3}`, wx, wy, -26, -40, 52, 44, (c) => { weed(c, 0, 0, 1.2 + (i % 3) * 0.2); if (i % 3 === 0) disc(c, '#efe6c8', 6, -27, 5); })); }
  // The fence: broken in front, then white and straight.
  const rail = (yy, whole) => () => sprite(ctx, `g-fence|${whole}`, x, yy, -W / 2 - 24, -44, W + 48, 56, (c) => {
    const col = whole ? '#fff6e0' : '#b39a74', dark = whole ? '#e3cfa2' : '#8f7a58';
    for (let i = 0; i <= 6; i++) { if (!whole && (i === 2 || i === 5)) continue; const px = -W / 2 - 10 + i * (W + 20) / 6; c.save(); c.translate(px, 4); if (!whole) c.rotate([0.1, -0.16, 0, 0.3, -0.08, 0, 0.12][i]); box(c, dark, -4, -36, 10, 38, 3); box(c, col, -6, -38, 10, 38, 3); c.restore(); }
    if (whole) { box(c, col, -W / 2 - 12, -30, W + 24, 6, 3); box(c, col, -W / 2 - 12, -15, W + 24, 6, 3); } else { plank(c, -70, -18, 0.12, 74, col); plank(c, 66, -4, -0.2, 70, col); }
  });
  if (n < 3) add(y + H / 2 + 26, rail(y + H / 2 + 26, n > 0));
}
/** The barn yard: a gate, and no cows yet. */
function yard(add, ctx, x, y, n) {
  add(y - 100, () => old(ctx, 'm-yard', x, y, -140, -104, 280, 214, (c) => { box(c, '#b9a06a', -122, -84, 244, 176, 20); box(c, '#cbb27c', -114, -76, 228, 160, 16); for (let i = 0; i < 9; i++) disc(c, '#a8905c', -92 + (i * 61) % 190, -54 + (i * 43) % 120, 12, 5); }));
  const post = (px, py) => add(py, () => sprite(ctx, 'm-post', px, py, -10, -44, 20, 48, (c) => { box(c, '#8c5a2d', -6, -38, 12, 40, 4); box(c, '#c98a4c', -6, -40, 12, 7, 3); }));
  for (const px of [x - 118, x - 40, x + 40, x + 118]) { post(px, y - 78); if (px !== x + 40 || n > 1) post(px, y + 92); }
  add(y - 77, () => sprite(ctx, 'm-rail', x, y - 78, -122, -34, 244, 34, (c) => { for (const q of [-30, -16]) box(c, '#c98a4c', -118, q, 236, 7, 3); }));
  add(y + 93, () => (n > 1 ? sprite(ctx, 'm-gate', x, y + 92, -122, -40, 244, 44, (c) => { for (const q of [-30, -16]) box(c, '#c98a4c', -118, q, 236, 7, 3); box(c, '#fff6e0', -36, -36, 72, 6, 3); box(c, '#fff6e0', -36, -12, 72, 6, 3); line(c, '#fff6e0', 6, [[-32, -12], [32, -32]]); })
    : old(ctx, 'm-gate', x, y + 92, -122, -40, 244, 60, (c) => { for (const q of [-30, -16]) box(c, '#c98a4c', -118, q, 100, 7, 3); plank(c, 34, 0, 0.14, 90); plank(c, 40, 8, -0.1, 84); weed(c, 96, 4, 1.2); weed(c, -4, 2); })));
}
/** The hole in the roof of the red barn, with the sky in it. */
function hole(ctx, x, y) {
  sprite(ctx, 'm-hole', x, y, -60, -150, 120, 110, (c) => {
    poly(c, '#4a2f28', [[-34, -118], [-12, -128], [14, -122], [32, -104], [20, -84], [-4, -78], [-28, -88]]); poly(c, '#6b463a', [[-26, -112], [-10, -120], [10, -115], [22, -103], [12, -90], [-4, -86], [-20, -93]]);
    plank(c, -22, -94, 0.7, 44); plank(c, 22, -112, -0.5, 40); line(c, '#e8d9a8', 2, [[2, -140], [-6, -104]]); line(c, '#e8d9a8', 2, [[12, -136], [4, -100]]);
  });
}
/** A small brook with the bridge to the apple trees. */
function orchard(add, ctx, x, y, n, time) {
  const bx = x + 156;
  add(y - 130, () => {
    sprite(ctx, 'o-brook', bx, y, -40, -120, 80, 250, (c) => { c.strokeStyle = '#c9b377'; c.lineWidth = 38; c.lineCap = 'round'; c.beginPath(); c.moveTo(-4, -96); c.quadraticCurveTo(16, -40, 0, 0); c.quadraticCurveTo(-14, 50, 4, 104); c.stroke(); c.strokeStyle = '#63bfe0'; c.lineWidth = 27; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 3; c.setLineDash([12, 22]); c.stroke(); c.setLineDash([]); });
    if (n > 0) sprite(ctx, 'o-bridge', bx, y, -50, -36, 100, 72, (c) => { box(c, 'rgba(58,48,16,.2)', -44, -20, 88, 48, 5); for (let i = 0; i < 8; i++) box(c, i % 2 ? '#c98a4c' : '#b97b40', -44 + i * 11, -24, 10, 46, 2); box(c, '#8c5a2d', -46, -28, 92, 7, 3); box(c, '#8c5a2d', -46, 20, 92, 7, 3); });
    else old(ctx, 'o-bridge', bx, y, -56, -40, 112, 84, (c) => { for (const i of [0, 1, 6, 7]) box(c, '#b97b40', -44 + i * 11, -24 + (i % 3) * 3, 10, 44, 2); plank(c, -4, 14, 0.9, 50); plank(c, 14, -12, -0.4, 40); });
  });
  if (n > 1) return;
  for (let i = 0; i < 6; i++) { const tx = x - 78 + (i % 3) * 78, ty = y - 30 + Math.floor(i / 3) * 84; add(ty, () => old(ctx, `o-tree|${i % 2}`, tx, ty, -44, -84, 88, 92, (c) => { shadow(c, 0, 1, 26, 7); line(c, '#8a6038', 11, [[0, 0], [-2, -34]]); line(c, '#8a6038', 6, [[-2, -32], [-20, -58]]); line(c, '#8a6038', 6, [[-2, -34], [16, -62]]); line(c, '#8a6038', 4, [[-12, -48], [-26, -50]]); line(c, '#8a6038', 4, [[8, -50], [24, -50]]); if (i % 2) disc(c, '#a3a85c', 18, -64, 12, 9); })); }
}
function mill(add, ctx, x, y) {
  add(y, () => old(ctx, 'w-mill', x, y, -64, -154, 130, 166, (c) => {
    shadow(c, 0, 1, 44, 9); poly(c, '#a86f3b', [[-10, -124], [10, -124], [30, 2], [-30, 2]]); poly(c, '#c98a4c', [[-10, -124], [2, -124], [6, 2], [-30, 2]]); for (const q of [-90, -58, -26]) box(c, '#8c5a2d', -20 - (q + 90) * 0.1, q, 40 + (q + 90) * 0.2, 5, 2);
    line(c, '#8c5a2d', 5, [[0, -124], [-34, -146]]); line(c, '#8c5a2d', 5, [[0, -124], [28, -104]]); plank(c, 42, -2, 0.3, 40); weed(c, -38, 2);
  }));
}
/** The old way into the fair: an arch over the path through the meadow. */
function arch(c, whole) {
  for (const px of [-112, 104]) { shadow(c, px + 6, 2, 20, 6); box(c, whole ? '#e8705a' : '#a97a4a', px - 6, -128, 24, 130, 5); for (let i = 0; whole && i < 5; i++) box(c, '#fff6e0', px - 6, -118 + i * 26, 24, 11, 2); }
  if (!whole) return;
  c.fillStyle = '#3f7fb5'; rr(c, -128, -168, 256, 48, 14); c.fill(); c.lineWidth = 5; c.strokeStyle = '#fff6e0'; c.stroke();
  label(c, 'COUNTY FAIR', 0, -143, 26, '#fff', '#2a5d88', 6);
  for (const px of [-112, 104]) { line(c, '#fff6e0', 4, [[px + 6, -128], [px + 6, -186]]); poly(c, px < 0 ? '#ffc93d' : '#7ed957', [[px + 8, -186], [px + 42, -176], [px + 8, -164]]); }
}
function meadow(add, ctx, x, y, n, time) {
  if (n > 1) {
    add(y, () => { sprite(ctx, 'f-arch', x, y, -150, -196, 310, 210, (c) => arch(c, true)); for (let i = 0; i < 9; i++) disc(ctx, (i + Math.floor(time * 3)) % 2 ? '#fff3b0' : '#ffb01f', x - 116 + i * 29, y - 171, 4.5); });
    return;
  }
  add(y, () => old(ctx, `f-arch|${n}`, x, y, -170, -150, 340, 175, (c) => { arch(c, false); c.save(); c.translate(-10, 6); c.rotate(0.05); box(c, '#3f7fb5', -100, -26, 200, 34, 10); label(c, 'COUNTY FAIR', 0, -9, 21, '#fff', '#2a5d88', 5); c.restore(); }));
  if (n < 1) for (let i = 0; i < 22; i++) { const wx = 480 + (i * 211) % 1250, wy = 1370 + (i * 97) % 430; add(wy, () => old(ctx, `f-bush|${i % 3}`, wx, wy, -44, -50, 88, 60, (c) => { if (i % 3) { disc(c, '#7f9a4c', -10, -14, 24, 17); disc(c, '#8fab58', 10, -18, 20, 16); weed(c, 28, 0, 1.3); } else { plank(c, 0, -4, 0.3, 70); weed(c, -24, 2, 1.4); weed(c, 22, 0, 1.2); } })); }
}
/** A small wooden sign that says: this is broken. It glows a little when the money is there. */
function sign(ctx, x, y, icon, ready, time) {
  const s = ready ? 1 + Math.sin(time * 4) * 0.045 : 1;
  scaled(ctx, x, y, s, s, () => {
    sprite(ctx, `r-sign|${icon}|${ready}`, x, y, -34, -78, 68, 84, (c) => {
      shadow(c, 2, 1, 18, 5); box(c, '#8c5a2d', -4, -40, 9, 42, 3); box(c, 'rgba(58,48,16,.25)', -27, -71, 56, 42, 9); box(c, ready ? '#2f9e55' : '#a8743f', -29, -74, 58, 42, 9); box(c, '#fff3d8', -25, -70, 50, 34, 7);
      c.save(); c.globalAlpha = ready ? 1 : 0.8; drawIcon(c, icon, -7, -53, 0.95); c.restore(); disc(c, ready ? '#2f9e55' : '#c97a3a', 15, -46, 9); label(c, '!', 15, -45, 13, '#fff');
    });
  });
}

/* ------------------------------------------------------------ on the farm */

/** What Rose's photo shows of things that are not back yet: the farm as it once was. */
let ghosts = null;
function collectGhosts(add, ctx, w) {
  const f = w.farm, t = 0.4, whole = (id) => w.whole(id), crop = (type, at, k) => { const p = new CropPlot(type, at[0], at[1], 236, 176, 1, 1, k); for (const c of p.crops) c.pop = 1; return p; };
  ghosts = ghosts || { bakery: cold, garden: crop('tomato', [660, 690], 1), orchard: crop('apple', [350, 420], 0), milk: new Pen('cow', { kind: 'cow', needs: ['wheat'], makes: 'milk', rate: 1 }, 316, 690, true), windmill: new Perk('windmill', { name: '', icon: 'wheat' }, 590, 250, true) };
  const field = (p) => { add(p.y - 200, () => p.drawSoil(ctx)); p.collect(add, ctx, f); };
  if (!whole('bakery')) add(236, () => { ctx.save(); ctx.translate(840, 240); cold.house(ctx, f); ctx.restore(); });
  const [sx, sy] = w.thing('school').at; school(add, ctx, sx, sy, 3);
  if (!whole('garden')) field(ghosts.garden);
  if (!whole('orchard')) field(ghosts.orchard);
  orchard(add, ctx, 350, 420, 2, t);
  if (!whole('milk')) { add(490, () => ghosts.milk.drawFloor(ctx)); ghosts.milk.collect(add, ctx, f); }
  if (!whole('windmill')) ghosts.windmill.collect(add, ctx, { time: t });
  meadow(add, ctx, ...w.thing('meadow').at, 2, t);
  if (!f.meadow.house) add(HOUSE_AT.y, () => { ctx.save(); ctx.translate(HOUSE_AT.x, HOUSE_AT.y); paintHouse(ctx, 1); ctx.restore(); });
  add(1560, () => ATTRACTION.iowa(ctx, 790, 1560, t));
}
/** Everything of the story that stands on the farm. `add` sorts it with the rest by the y of its feet. */
export function collectStory(add, ctx, w) {
  if (!w.things.length) return;
  if (w.photoAll) { collectGhosts(add, ctx, w); return; }
  const f = w.farm, t = w.calm ? 0 : w.time, n = (id) => w.stepsDone(id), at = (id) => w.thing(id).at, pop = (id, fn) => fn(...at(id), n(id), t);
  if (!f.unlocked.has('bakery')) add(236, () => { ctx.save(); ctx.translate(840, 240); old(ctx, 'bakery', 0, 0, -130, -190, 260, 210, (c) => cold.house(c, f)); ctx.restore(); });
  pop('school', (x, y, k) => school(add, ctx, x, y, k));
  if (!w.whole('garden')) pop('garden', (x, y, k) => garden(add, ctx, x, y, k, t));
  if (!w.whole('milk')) pop('milk', (x, y, k) => yard(add, ctx, x, y, k));
  if (n('milk') < 1) add(250.5, () => hole(ctx, 330, 250));
  pop('orchard', (x, y, k) => orchard(add, ctx, x, y, k, t));
  if (!w.whole('windmill')) mill(add, ctx, 590, 250);
  if (f.meadow.open) {
    pop('meadow', (x, y, k) => meadow(add, ctx, x, y, k, t));
    if (!f.meadow.house) add(1560, () => old(ctx, 'house', 240, 1560, -170, -270, 340, 312, (c) => paintHouse(c, 1)));
  }
  if (!w.has('repairs') || w.hideSigns || w.show) return;
  for (const q of w.things) if (q.sign && w.mayRepair(q.id)) { const [x, y] = signOf(w, q); add(y, () => sign(ctx, x, y, q.icon, w.money >= w.repair(q.id).cost, t)); }
}
