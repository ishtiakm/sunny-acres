// What is left of Rose's old farm. It is only decoration, and it disappears for free when something is built there.

import { CropPlot, House, Pen, box, disc, label, rr, shadow, sprite } from './entities.js';
import { ATTRACTION, Perk } from './places.js';
import { HOUSE_AT, paintHouse } from './meadow.js';
import { STATES } from './levels.js';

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

const IOWA = STATES[0], SPOT = { bakery: [840, 240], pizza: [1300, 240], pie: [2310, 760], cake: [700, 965] };
/** The buildings of the state as they once were, by the id of their site. The photo and the cards paint them. */
const models = {};
export function model(id) {
  const home = STATES.find((s) => !s.soon && (s.machines[id] || s.crops[id]) && (s === IOWA || s.fresh));
  if (!home) return null;
  const m = home.machines[id], c = home.crops[id];
  return models[id] ||= m?.kind === 'house' || m?.kind === 'kitchen' ? new House(id, m, ...(SPOT[id] || [0, 0]), true) : m && !m.needs.length ? null : m ? new Pen(id, m, 316, m.kind === 'coop' ? 420 : 690, true) : c ? field(id, ...({ apple: [2250, 965, 270, 200], shrimp: [0, 0, 270, 200], coconut: [0, 0, 270, 200], spice: [0, 0, 270, 176], crab: [0, 0, 236, 150] }[id] || [660, 690, 236, 176])) : null;
}
function field(type, x, y, w, h) { const p = new CropPlot(type, x, y, w, h, 1, 1, 0); for (const c of p.crops) c.pop = 1; return p; }
/** A shop with cold ovens. */
const ruin = (add, ctx, id, f) => { const m = model(id); add(m.y - 4, () => { ctx.save(); ctx.translate(m.x, m.y); old(ctx, id, 0, 0, -130, -200, 260, 220, (c) => { const { x, y } = m; m.x = m.y = 0; m.house(c, f); m.x = x; m.y = y; plank(c, -20, -34, 0.25, 74); plank(c, 14, -24, -0.3, 66); weed(c, -84, 4, 1.2); weed(c, 78, 5); }); ctx.restore(); }); };

/** The beds where the ribbon tomatoes grew. The real field takes their place in the end. */
function garden(add, ctx, x, y) {
  const n = 0, W = 236, H = 176, l = x - W / 2, t = y - H / 2;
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
/** What the hens left behind: a hut that leans to one side, and an empty yard. */
function henhouse(add, ctx, x, y) {
  add(y - 100, () => old(ctx, 'c-yard', x, y, -140, -104, 280, 214, (c) => { box(c, '#b9a06a', -116, -70, 232, 152, 20); box(c, '#cbb27c', -108, -62, 216, 136, 16); for (let i = 0; i < 8; i++) disc(c, '#a8905c', -84 + (i * 61) % 180, -40 + (i * 43) % 100, 10, 4); }));
  add(y + 8, () => old(ctx, 'c-hut', x, y + 8, -110, -110, 220, 130, (c) => { shadow(c, -20, 2, 48, 9); c.save(); c.translate(-20, 0); c.rotate(-0.09); box(c, '#a86f3b', -40, -52, 80, 54, 4); box(c, '#5b3a2a', -10, -34, 22, 28, 5); poly(c, '#8f2c20', [[-52, -48], [0, -88], [52, -48]]); poly(c, '#b5533d', [[-40, -52], [0, -82], [40, -52]]); c.restore(); plank(c, 58, -4, 0.4, 62); weed(c, 40, 4, 1.2); weed(c, -76, 2); }));
  add(y + 80, () => old(ctx, 'c-rail', x, y + 80, -130, -40, 260, 56, (c) => { for (const px of [-112, -40, 104]) box(c, '#8c5a2d', px, -34, 9, 36, 3); box(c, '#c98a4c', -112, -26, 80, 6, 3); plank(c, 40, -2, 0.12, 90); weed(c, 78, 2); }));
}
/** Trees that have slept for a long time. */
function bare(add, ctx, x, y) {
  for (let i = 0; i < 6; i++) { const tx = x - 84 + (i % 3) * 84, ty = y - 30 + Math.floor(i / 3) * 84; add(ty, () => old(ctx, `o-tree|${i % 2}`, tx, ty, -44, -84, 88, 92, (c) => { shadow(c, 0, 1, 26, 7); line(c, '#8a6038', 11, [[0, 0], [-2, -34]]); line(c, '#8a6038', 6, [[-2, -32], [-20, -58]]); line(c, '#8a6038', 6, [[-2, -34], [16, -62]]); line(c, '#8a6038', 4, [[-12, -48], [-26, -50]]); line(c, '#8a6038', 4, [[8, -50], [24, -50]]); if (i % 2) disc(c, '#a3a85c', 18, -64, 12, 9); })); }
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
function entrance(add, ctx, x, y, whole, time) {
  if (whole) { add(y, () => { sprite(ctx, 'f-arch', x, y, -150, -196, 310, 210, (c) => arch(c, true)); for (let i = 0; i < 9; i++) disc(ctx, (i + Math.floor(time * 3)) % 2 ? '#fff3b0' : '#ffb01f', x - 116 + i * 29, y - 171, 4.5); }); return; }
  add(y, () => old(ctx, 'f-arch|0', x, y, -170, -150, 340, 175, (c) => { arch(c, false); c.save(); c.translate(-10, 6); c.rotate(0.05); box(c, '#3f7fb5', -100, -26, 200, 34, 10); label(c, 'COUNTY FAIR', 0, -9, 21, '#fff', '#2a5d88', 5); c.restore(); }));
}

/* ------------------------------------------------------------ on the farm */

/** What Rose's photo shows of things that are not back yet: the farm as it once was. */
let turning = null;
function collectGhosts(add, ctx, w) {
  const f = w.farm, t = 0.4;
  turning ||= new Perk('windmill', { name: '', icon: 'wheat' }, 590, 250, true);
  for (const { id } of w.things) {
    const m = w.whole(id) ? null : model(id);
    if (!m) continue;
    if (m.crops) { add(m.y - 200, () => m.drawSoil(ctx)); m.collect(add, ctx, f); }
    else if (m.animals) { add(m.y - 200, () => m.drawFloor(ctx)); m.collect(add, ctx, f); }
    else add(m.y - 4, () => m.house(ctx, f));
  }
  if (!w.whole('windmill')) turning.collect(add, ctx, { time: t });
  entrance(add, ctx, ...w.thing('meadow').at, true, t);
  if (!f.meadow.house) add(HOUSE_AT.y, () => { ctx.save(); ctx.translate(HOUSE_AT.x, HOUSE_AT.y); paintHouse(ctx, 1); ctx.restore(); });
  add(1560, () => ATTRACTION.iowa(ctx, 790, 1560, t));
}
/** Everything old that stands on the farm. `add` sorts it with the rest by the y of its feet. */
export function collectStory(add, ctx, w) {
  if (w.tale.picture !== 'photo') return;      // only Iowa is full of ruins
  if (w.photoAll) { collectGhosts(add, ctx, w); return; }
  const f = w.farm, t = w.calm ? 0 : w.time, gone = (id) => !w.whole(id), at = (id) => w.thing(id).at;
  // Old ground lies under its building site.
  const under = (id) => { const p = f.pads.find((q) => q.id === id); return p ? (y, fn) => add(Math.min(y, p.y - 42), fn) : add; };
  for (const id of ['bakery', 'pizza', 'cake']) if (gone(id)) ruin(add, ctx, id, f);
  if (gone('tomato')) garden(under('tomato'), ctx, ...at('tomato'));
  if (gone('coop')) henhouse(under('coop'), ctx, ...at('coop'));
  if (gone('cow')) { yard(under('cow'), ctx, ...at('cow'), 0); add(250.5, () => hole(ctx, 330, 250)); }
  if (gone('windmill')) mill(add, ctx, 590, 250);
  if (f.fieldOpen) { if (gone('pie')) ruin(add, ctx, 'pie', f); if (gone('apple')) bare(under('apple'), ctx, ...at('apple')); }
  if (f.meadow.open) {
    entrance(add, ctx, ...at('meadow'), !gone('meadow'), t);
    if (!f.meadow.house) add(1560, () => old(ctx, 'house', 240, 1560, -170, -270, 340, 312, (c) => paintHouse(c, 1)));
  }
}
