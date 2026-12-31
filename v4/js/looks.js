// How every building looks at its four stages: new, and after each of its three upgrades.
// All of it is painted in code and cached as sprites. Entities call LOOKS.<kind>, and a building
// carries `lv` (0 to 3) and `opt` (how often each option was bought), set by applyUps in upgrades.js.

import { CropPlot, LOOKS, Pen, SHELF_TINT, TAU, TREES, WET, box, disc, drawIcon, drawPerson, label, rr, shadow } from './entities.js';

const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const GOLD = '#f5b921', GOLD2 = '#ffe07a', DARK = '#8c5a2d', WOOD = '#b98148', PALE = '#d9a86c';
const opt = (b, id) => b.opt?.[id] || 0;

/** A name for the look of a building, used as the key of its sprite. */
LOOKS.key = (b) => (b.dress || '0') + (b.tint || '');

/* ------------------------------------------------------------- small parts */

function planks(c, x, y, w, h, a, b, step = 13) {
  box(c, a, x, y, w, h, 5);
  for (let i = 0; i * step < h - 4; i++) box(c, b, x + 1, y + 1 + i * step, w - 2, step - 3, 2);
}
function bricks(c, x, y, w, h) {
  box(c, '#a9583f', x, y, w, h, 7);
  c.save(); rr(c, x, y, w, h, 7); c.clip();
  for (let j = 0; j * 11 < h; j++) for (let i = -1; i * 23 < w; i++) box(c, (i * 3 + j * 5) % 4 ? '#cf7a58' : '#dd9070', x + i * 23 + (j % 2) * 11.5 + 1, y + j * 11 + 1, 21, 9, 2);
  c.restore();
}
function pane(c, x, y, w, h, frame = '#fff') {
  box(c, frame, x - 3, y - 3, w + 6, h + 6, 6); box(c, '#8fd0ea', x, y, w, h, 4); poly(c, 'rgba(255,255,255,.5)', [[x + 3, y + h - 3], [x + w * 0.5, y + 3], [x + w * 0.75, y + 3], [x + w * 0.28, y + h - 3]]);
  c.fillStyle = frame; c.fillRect(x + w / 2 - 1.5, y, 3, h); c.fillRect(x, y + h / 2 - 1.5, w, 3);
}
function blooms(c, x, y, n, step = 9, cols = ['#ff7f9f', '#ffd34d', '#fff', '#c58cf0']) {
  for (let i = 0; i < n; i++) disc(c, '#4fa556', x + i * step, y + 1, 6.5, 5.5);
  for (let i = 0; i < n; i++) { const a = x + i * step + (i % 2 ? 1 : -1), b = y - 2 - (i % 3) * 1.6; disc(c, cols[i % cols.length], a, b, 3.7); disc(c, '#f5a623', a, b, 1.3); }
}
function flowerbox(c, x, y, w) { blooms(c, x + 7, y - 2, Math.round((w - 6) / 9)); box(c, '#a05a3a', x, y, w, 9, 3); box(c, '#c9704a', x, y, w, 4, 2); }
function pot(c, x, y, s = 1) { c.save(); c.translate(x, y); c.scale(s, s); shadow(c, 0, 0, 12, 4); blooms(c, -9, -17, 3); poly(c, '#c9704a', [[-10, -13], [10, -13], [7, 1], [-7, 1]]); box(c, '#dd8459', -12, -16, 24, 6, 3); c.restore(); }
function sack(c, x, y, icon) {
  disc(c, '#c9b28a', x, y - 11, 13, 13); disc(c, '#e9d8b4', x - 1.5, y - 12, 11, 11.5); box(c, '#c9b28a', x - 6, y - 28, 12, 7, 3); box(c, '#b5563c', x - 6.5, y - 23, 13, 3, 1.5);
  if (icon) drawIcon(c, icon, x - 1, y - 11, 0.5);
}
/** A string of light bulbs that sags in the middle. */
function bulbs(c, x0, x1, y, sag = 9, n = Math.round((x1 - x0) / 15)) {
  const at = (k) => [x0 + (x1 - x0) * k, y + Math.sin(k * Math.PI) * sag];
  c.strokeStyle = '#6b4a30'; c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i <= 12; i++) c.lineTo(...at(i / 12)); c.stroke();
  for (let i = 0; i <= n; i++) { const [x, y1] = at(i / n); disc(c, 'rgba(255,214,90,.38)', x, y1 + 4, 7.5); disc(c, ['#fff2b0', '#ffd34d'][i % 2], x, y1 + 4, 3.7); }
}
function awning(c, x, y, w, a, b = '#fff6e6', gold = false) {
  const n = Math.max(3, Math.round(w / 20) | 1), s = w / n;
  if (gold) box(c, GOLD, x - 3, y - 5, w + 6, 8, 4);
  for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? b : a; c.fillRect(x + i * s, y, s + 0.4, 13); c.beginPath(); c.arc(x + (i + 0.5) * s, y + 13, s / 2, 0, Math.PI); c.fill(); }
}
export function star(c, x, y, r, col = GOLD) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fill();
}
const leaf = (c, x, y, s = 1) => { c.fillStyle = '#5fb556'; c.beginPath(); c.moveTo(x - 8 * s, y + 7 * s); c.quadraticCurveTo(x - 8 * s, y - 8 * s, x + 8 * s, y - 8 * s); c.quadraticCurveTo(x + 8 * s, y + 7 * s, x - 8 * s, y + 7 * s); c.fill(); };
/** A sheaf-stuffed scarecrow with a hat. */
export function scarecrow(c, x, y) {
  shadow(c, x, y, 15, 5); box(c, DARK, x - 2.5, y - 48, 5, 49, 2); box(c, DARK, x - 23, y - 42, 46, 5, 2);
  box(c, '#d9594a', x - 12, y - 45, 24, 25, 6); box(c, '#d9594a', x - 23, y - 45, 46, 9, 4); box(c, '#f2c14e', x - 5, y - 32, 9, 8, 2);
  for (const o of [-24, 20]) for (let i = 0; i < 3; i++) box(c, '#f0cf6a', x + o + i * 1.8 - 1, y - 40 + i, 3, 9, 1);
  disc(c, '#f3dca0', x, y - 54, 10.5); disc(c, '#3d2b20', x - 4, y - 55, 1.7); disc(c, '#3d2b20', x + 4, y - 55, 1.7);
  c.strokeStyle = '#3d2b20'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y - 52, 3.6, 0.3, Math.PI - 0.3); c.stroke();
  disc(c, '#b5832e', x, y - 61, 16, 4.6); poly(c, '#d3a043', [[x - 9, y - 62], [x + 9, y - 62], [x + 4, y - 76], [x - 5, y - 74]]);
}
/** A fence in four qualities: rough sticks, wood, white, and white with golden tips. */
export function fence(c, x0, x1, y, lv) {
  const n = Math.max(1, Math.round((x1 - x0) / (lv ? 34 : 60)));
  c.fillStyle = 'rgba(58,48,16,.16)'; c.fillRect(x0, y - 1, x1 - x0, 4);
  if (!lv) { box(c, '#9a7044', x0, y - 17, x1 - x0, 4, 2); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; box(c, '#7d5733', x - 3, y - 22 - (i % 2) * 5, 6, 25 + (i % 2) * 5, 2); } return; }
  const [rail, post, face] = lv === 1 ? ['#c48b51', '#b0763f', '#e0ab6d'] : ['#e9e2d2', '#d3c8b2', '#fffaf0'];
  box(c, rail, x0, y - 21, x1 - x0, 6, 3); box(c, rail, x0, y - 10, x1 - x0, 6, 3);
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; box(c, post, x - 4.5, y - 28, 9, 31, 4); box(c, face, x - 4.5, y - 28, 9, 28, 4); if (lv === 3) disc(c, GOLD, x, y - 30, 4.6); }
}
function fenceV(c, x, y0, y1, lv) {
  const n = Math.max(1, Math.round((y1 - y0) / 38)), [post, face] = [['#7d5733', '#9a7044'], ['#b0763f', '#e0ab6d'], ['#d3c8b2', '#fffaf0'], ['#d3c8b2', '#fffaf0']][lv];
  box(c, face, x - 2.5, y0 - 18, 5, y1 - y0, 2);
  for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * i / n; box(c, post, x - 4.5, y - 28, 9, 31, 4); box(c, face, x - 4.5, y - 28, 9, 28, 4); if (lv === 3) disc(c, GOLD, x, y - 30, 4.6); }
}

/* ----------------------------------------------------------------- kitchens */

/** Where the ovens stand, so that the fire can glow in every one of them. */
LOOKS.ovens = (b) => [[[0, 60]], [[-21, 38], [21, 38]], [[-37, 33], [0, 33], [37, 33]]][Math.min(2, opt(b, 'more'))];
/** Where the steam comes out. */
LOOKS.chimney = (b) => [[34, -128], [46, -146], [46, -178], [46, -178]][b.lv || 0];
LOOKS.houseSize = [-122, -198, 244, 208];
LOOKS.house = (c, b) => {
  const lv = b.lv || 0, [wall, roof, stripe] = b.look, tall = lv > 1 ? 30 : 0, ovens = LOOKS.ovens(b);
  const chimney = (x, y, w, h, brick) => { box(c, brick ? '#a9563f' : '#8a8177', x, y, w, h, 3); if (brick) for (let i = 0; i < 4; i++) box(c, '#c9704f', x + 2 + (i % 2) * 9, y + 8 + i * 9, 10, 6, 2); box(c, brick ? '#c46a50' : '#a79c90', x - 3, y - 4, w + 6, 9, 3); };
  if (!lv) {
    // A small wooden hut with a straw roof.
    chimney(26, -122, 16, 36, false);
    const [wood, wood2, straw, straw2] = b.hut || ['#94683c', '#bb8a55', '#c1932f', '#e3b94f'], tuft = b.hut ? straw : '#c99a35';
    planks(c, -60, -74, 120, 76, wood, wood2); box(c, '#7d5733', -62, -76, 8, 78, 3); box(c, '#7d5733', 54, -76, 8, 78, 3);
    poly(c, straw, [[-76, -62], [-46, -108], [46, -108], [76, -62]]); poly(c, straw2, [[-70, -66], [-44, -104], [44, -104], [70, -66]]);
    c.strokeStyle = tuft; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); for (let i = -5; i <= 5; i++) { c.moveTo(i * 8.4, -101); c.lineTo(i * 12, -70); } c.stroke();
    for (let i = -6; i <= 6; i++) box(c, i % 2 ? tuft : straw2, i * 11 - 4, -68, 8, 9 + (i & 1) * 3, 3);
    box(c, '#7d5733', -21, -104, 42, 30, 6); box(c, '#d9b483', -18, -101, 36, 24, 4); drawIcon(c, b.makes, 0, -89, 0.82);
  } else {
    if (lv > 1) { box(c, 'rgba(58,48,16,.12)', -80, -4, 160, 8, 4); }
    chimney(34, -146 - tall, 24, 50 + tall, true); chimney(-60, -138 - tall, 20, 44 + tall, true);
    if (lv > 1) { bricks(c, -78, -118, 156, 120); box(c, '#efe0c4', -80, -6, 160, 8, 3); } else { box(c, '#e8c491', -76, -84, 152, 86, 10); box(c, wall, -76, -86, 152, 80, 10); }
    poly(c, roof, [[-92, -74 - tall], [-63, -120 - tall], [63, -120 - tall], [92, -74 - tall]]);
    if (lv > 1) { c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2.5; c.beginPath(); for (let j = 0; j < 3; j++) { const q = -84 - tall - j * 12; c.moveTo(-82 + j * 8, q); c.lineTo(82 - j * 8, q); } c.stroke(); }
    if (lv === 3) { box(c, GOLD, -65, -124 - tall, 130, 7, 3); for (const x of [-64, 64]) disc(c, GOLD2, x, -122 - tall, 6); }
    awning(c, -90, -80 - tall, 180, stripe, '#fff6e6', lv === 3);
    if (lv > 1) { pane(c, -69, -83, 26, 26); pane(c, 43, -83, 26, 26); if (ovens.length < 3) { pane(c, -71, -47, 24, 30); pane(c, 47, -47, 24, 30); } if (ovens.length === 1) pane(c, -14, -83, 28, 22); } else if (ovens.length < 3) { const w = ovens.length > 1 ? 20 : 24; pane(c, -66, -47, w, 24); pane(c, 66 - w, -47, w, 24); }
    if (lv === 3) { flowerbox(c, -74, -54, 36); flowerbox(c, 38, -54, 36); }
  }
  for (const [x, w] of ovens) {
    if (!lv) { box(c, '#6d655e', x - w / 2, -46, w, 47, 12); box(c, '#8d8078', x - w / 2 + 3, -43, w - 6, 44, 10); } else box(c, '#8d8078', x - w / 2, -52, w, 52, Math.min(14, w / 3));
    if (lv > 1) { c.lineWidth = 3; c.strokeStyle = lv === 3 ? GOLD : '#efe0c4'; rr(c, x - w / 2, -52, w, 52, Math.min(14, w / 3)); c.stroke(); }
    box(c, '#4a302a', x - w / 2 + 8 * w / 60, lv ? -43 : -37, w * 0.734, lv ? 36 : 31, 9);
  }
  // The sign above the door grows from a board to a plate with lights.
  if (lv) {
    const y = -105 - tall, r = lv === 3 ? 27 : 23;
    if (lv === 3) { disc(c, 'rgba(255,220,110,.45)', 0, y, r + 9); disc(c, GOLD, 0, y, r + 3); }
    disc(c, '#8c5a2d', 0, y + 1, r); disc(c, '#fff6e0', 0, y, r - 3); drawIcon(c, b.makes, 0, y, lv === 3 ? 1.35 : 1.15);
    if (lv === 3) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; disc(c, i % 2 ? '#fff' : '#ffd34d', Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3), 3.2); }
    if (opt(b, 'quality')) { star(c, 0, y - r - 7, 13, '#c98a12'); star(c, 0, y - r - 8, 11, GOLD2); }
  }
  if (lv) { sack(c, 88, 2, b.id === 'bakery' ? 'wheat' : ''); sack(c, 103, 5); if (lv > 1) sack(c, 95, 8); }
  if (lv === 3) {
    // A little table with today's goods.
    shadow(c, -96, 6, 25, 5); box(c, '#a05a3a', -119, -14, 46, 21, 4); awning(c, -120, -16, 48, stripe); for (let i = 0; i < 5; i++) drawIcon(c, b.makes, -112 + i * 8, -20 - (i % 2) * 8, 0.62);
  } else if (lv === 2) pot(c, -90, 5);
  if (opt(b, 'thrift')) { const x = -70; box(c, '#4d8f57', x - 11, -24, 24, 28, 5); box(c, '#7cc283', x - 9, -22, 20, 24, 4); leaf(c, x + 1, -10, 0.8); }
};

/* ------------------------------------------------------------------- fields */

const isTree = (t) => TREES.has(t);
/** The bed itself, flat on the ground. */
LOOKS.soil = (c, b) => {
  if (WET.has(b.type)) return LOOKS.wetSoil(c, b);
  const { w, h } = b, L = -w / 2, T = -h / 2, lv = b.lv || 0, rich = opt(b, 'fast'), tree = isTree(b.type);
  const edge = ['', '#c08a50', '#fff6e6', GOLD][lv];
  box(c, 'rgba(58,48,16,.18)', L - 4, T + 2, w + 8, h + 8, tree ? 28 : 20);
  if (lv) { const q = lv === 1 ? 6 : 8; box(c, lv === 3 ? '#c98a12' : lv === 2 ? '#cbbda2' : '#8f6234', L - q, T - q + 3, w + q * 2, h + q * 2, tree ? 32 : 21); box(c, edge, L - q, T - q, w + q * 2, h + q * 2, tree ? 32 : 21); if (lv === 3) box(c, GOLD2, L - 5, T - 5, w + 10, h + 10, tree ? 30 : 18); }
  if (tree) {
    box(c, '#7cbf58', L, T, w, h, 26); box(c, rich ? '#8fd968' : '#a0db78', L + 5, T + 5, w - 10, h - 10, 22);
    for (const p of b.crops) { disc(c, lv > 1 ? '#fff6e6' : '#8f6640', p.x - b.x, p.y - b.y + 1, lv ? 28 : 25, lv ? 13 : 11); disc(c, rich ? '#7d4c2a' : '#b98556', p.x - b.x, p.y - b.y + 1, 24, 10); }
  } else {
    box(c, rich ? '#70432a' : lv ? '#94613a' : '#a5784d', L, T, w, h, lv ? 15 : 24);
    for (let i = 0; i < 5; i++) {
      const y = T + 12 + i * (h - 24) / 5, k = (h - 24) / 5 - 9;
      if (!lv) { for (let j = 0; j < 7; j++) disc(c, '#b78a5c', L + 26 + j * (w - 52) / 6, y + k / 2 + (j % 2) * 3, 17, k * 0.42); } // rough clods, not yet rows
      else { box(c, rich ? '#85553a' : '#a77246', L + 12, y, w - 24, k, 8); if (rich) for (let j = 0; j < 9; j++) disc(c, '#5d3722', L + 24 + j * (w - 48) / 8, y + k / 2 + (j % 2 ? 4 : -4), 2.6); }
    }
  }
  if (lv === 3) for (const [x, y] of [[L - 3, T - 3], [-L + 3, T - 3], [L - 3, -T + 3], [-L + 3, -T + 3]]) { disc(c, '#c98a12', x, y + 1, 11); disc(c, GOLD, x, y, 10); star(c, x, y, 7, '#fff'); }
};
/** What stands around the bed: [y of its feet, painter]. */
LOOKS.fieldTop = (b) => {
  if (WET.has(b.type)) return LOOKS.wetTop(b);
  const { w, h } = b, L = -w / 2 - 6, R = -L, T = -h / 2 - 5, B = -T + 4, lv = b.lv || 0, out = [];
  if (lv > 1) { out.push([T, (c) => fence(c, L, R, T, lv)]); out.push([B, (c) => { fence(c, L, L + w * 0.27, B, lv); fence(c, R - w * 0.27, R, B, lv); }]); out.push([T + 26, (c) => scarecrow(c, L - 10, T + 26)]); }
  if (lv === 3) out.push([B + 3, (c) => { blooms(c, L + 8, B + 1, 6, 10); blooms(c, R - 58, B + 1, 6, 10); }]);
  if (opt(b, 'fast')) out.push([B - 14, (c) => { for (const x of [R + 9]) { disc(c, '#5d3722', x, B - 18, 15, 10); disc(c, '#7d4c2a', x - 1, B - 21, 11, 7); leaf(c, x, B - 31, 0.7); } }]);
  if (opt(b, 'quality')) out.push([B + 4, (c) => { const x = 0, y = B + 4; box(c, DARK, x - 2.5, y - 20, 5, 22, 2); box(c, DARK, x - 19, y - 42, 38, 26, 6); box(c, '#fff6e0', x - 17, y - 40, 34, 22, 5); drawIcon(c, b.type, x - 5, y - 29, 0.62); star(c, x + 10, y - 30, 6.5); }]);
  return out;
};

/* ------------------------------------------------------------------ shelves */

LOOKS.shelfSize = [-80, -126, 160, 172];
LOOKS.shelf = (c, b) => {
  const lv = b.lv || 0, tint = SHELF_TINT[b.type], big = opt(b, 'sign');
  shadow(c, 0, 26, 66, 10);
  if (!lv) {
    // Two boards on boxes.
    box(c, '#8a6238', -4, -56, 6, 30, 2); box(c, '#8a6238', -18, -74, 36, 27, 4); box(c, '#d3ab77', -15, -71, 30, 21, 3); drawIcon(c, b.type, 0, -60, 0.72);
    box(c, '#7d5733', -52, -10, 16, 34, 2); box(c, '#7d5733', 36, -10, 16, 34, 2);
    planks(c, -60, -34, 120, 40, '#94683c', '#bb8a55', 13);
    return;
  }
  if (lv > 1) { for (const x of [-64, 59]) { box(c, lv === 3 ? '#c98a12' : '#7a5636', x, -100, 6, 124, 2); box(c, lv === 3 ? GOLD : '#a5753f', x, -100, 3.5, 124, 2); } } else box(c, '#a86f3b', -3, -66, 6, 40, 2);
  box(c, '#9a6330', -60, -36, 120, 60, 9); box(c, lv === 3 ? '#fff0cf' : '#d9a05f', -56, -33, 112, 40, 6); c.fillStyle = lv === 3 ? '#e9cf9a' : '#c58c4d'; c.fillRect(-56, -14, 112, 3);
  if (lv > 1) {
    poly(c, tint, [[-70, -88], [-60, -110], [60, -110], [70, -88]]); poly(c, 'rgba(255,255,255,.25)', [[-60, -110], [60, -110], [62, -104], [-62, -104]]);
    awning(c, -70, -90, 140, tint, '#fff6e6', lv === 3);
    if (lv === 3) { bulbs(c, -62, 62, -72, 10); for (const x of [-64, 64]) disc(c, GOLD2, x, -112, 5.5); }
  }
  const y = lv > 1 ? -104 : -71, s = 1 + big * 0.16 + (lv > 1 ? 0.1 : 0);
  c.save(); c.translate(0, y); c.scale(s, s);
  if (big) { disc(c, 'rgba(255,220,110,.5)', 0, 0, 27); for (const a of [-1, 1]) poly(c, '#e8503f', [[a * 21, -9], [a * 36, 0], [a * 21, 9]]); }
  box(c, '#8c5a2d', -23, -17, 46, 38, 11); box(c, lv === 3 ? GOLD : tint, -21, -17, 42, 34, 10); box(c, lv > 1 ? '#fff' : 'rgba(255,255,255,.82)', -17, -13, 34, 26, 8); drawIcon(c, b.type, 0, 0, 0.92);
  c.restore();
};
/** The front edge, painted over the goods. */
LOOKS.shelfFront = (c, b) => {
  const lv = b.lv || 0, tint = SHELF_TINT[b.type];
  if (!lv) { box(c, '#7d5733', -61, 5, 122, 9, 3); box(c, '#a57747', -61, 4, 122, 6, 3); return; }
  box(c, '#b67a42', -61, 4, 122, 21, 7); box(c, tint, -61, 4, 122, 7, 3.5);
  if (lv > 1) for (let i = 0; i < 6; i++) box(c, i % 2 ? '#fff6e6' : tint, -57 + i * 19.5, 12, 17, 11, 3);
  if (lv === 3) { box(c, GOLD, -62, 3, 124, 5, 2.5); box(c, GOLD, -61, 22, 122, 4, 2); }
  if (opt(b, 'space')) { box(c, '#8c5a2d', -50, 25, 100, 11, 3); box(c, '#e0ab6d', -48, 25, 96, 7, 2); for (let i = 0; i < 5; i++) drawIcon(c, b.type, -38 + i * 19, 24, 0.5); }
  if (opt(b, 'display')) for (const [x, col] of [[-66, '#ff8fb0'], [66, '#7cc7ef']]) { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(x, 13, 10, Math.PI, 0); c.stroke(); for (let i = 0; i < 3; i++) drawIcon(c, b.type, x - 7 + i * 7, 11, 0.5); box(c, col, x - 13, 13, 26, 15, 5); box(c, 'rgba(255,255,255,.45)', x - 13, 17, 26, 3, 1); }
};

/* ----------------------------------------------------------------- register */

LOOKS.counter = (c, b) => {
  const lv = b.lv || 0;
  shadow(c, 0, 27, 70, 10);
  if (!lv) { box(c, '#6e4a2a', -58, 0, 12, 27, 2); box(c, '#6e4a2a', 46, 0, 12, 27, 2); planks(c, -62, -28, 124, 40, '#94683c', '#bb8a55'); return; }
  if (lv === 3) for (const x of [-72, 72]) { box(c, '#c98a12', x - 3, -104, 6, 128, 2); box(c, GOLD, x - 3, -104, 3.5, 128, 2); disc(c, GOLD2, x, -107, 6); }
  const [side, front, top, tile] = [0, ['#9a4b3c', '#d9644f', '#ffe6bb', '#e88470'], ['#2f7f77', '#46a89d', '#fff6e6', '#8fdcd0'], ['#b57a10', '#f5b921', '#fffaf0', '#ffe07a']][lv];
  box(c, side, -63, -28, 126, 55, 10); box(c, front, -63, -10, 126, 36, 9); box(c, top, -66, -34, 132, 28, 9);
  for (let i = 0; i < 5; i++) { box(c, tile, -52 + i * 22, 1, 15, 18, 5); if (lv > 1) { if (lv === 3) star(c, -44.5 + i * 22, 10, 6, '#fff'); else disc(c, '#fff', -44.5 + i * 22, 10, 4); } }
  box(c, '#5d6573', 12, -29, 48, 17, 5);
  if (lv === 3) bulbs(c, -72, 72, -102, 12);
  if (lv > 1) { pot(c, -76, 27, 0.9); pot(c, 78, 27, 0.9); }
};
/** The till and the small things on the counter, painted around the middle of the counter. */
LOOKS.till = (c, b) => {
  const lv = b.lv || 0;
  if (!lv) { box(c, '#8a8177', -46, -44, 38, 26, 4); box(c, '#b5aa9c', -46, -46, 38, 11, 4); disc(c, GOLD, -27, -31, 5); return; }
  const [a, d] = [0, ['#4b5566', '#66738a'], ['#3d6f9c', '#5fa0d3'], ['#b57a10', GOLD]][lv];
  box(c, a, -48, -40, 44, 28, 6); box(c, d, -48, -42, 44, 23, 6);
  const w = lv > 1 ? 40 : 32; box(c, '#37404f', -26 - w / 2, -64 - (lv - 1) * 3, w, 21 + (lv - 1) * 3, 5); box(c, '#8df0a8', -26 - w / 2 + 3, -61 - (lv - 1) * 3, w - 6, 13 + (lv - 1) * 3, 3); label(c, '$', -26, -54 - (lv - 1) * 2, 12, '#1f6b3a');
  for (let i = 0; i < 6; i++) box(c, '#fff', -43 + (i % 3) * 12, -38 + Math.floor(i / 3) * 8, 9, 5, 2);
};
LOOKS.tillExtras = (c, b) => {
  if (opt(b, 'scan')) { box(c, '#37404f', 27, -47, 18, 22, 4); box(c, '#5fa0d3', 29, -45, 14, 10, 3); poly(c, 'rgba(255,60,60,.4)', [[30, -26], [42, -26], [52, -15], [20, -15]]); box(c, '#ff4d4d', 28, -28, 16, 3, 1); }
  if (opt(b, 'twin')) { box(c, '#4b5566', 18, -36, 40, 24, 6); box(c, '#66738a', 18, -38, 40, 19, 6); box(c, '#37404f', 23, -58, 30, 20, 5); box(c, '#8df0a8', 26, -55, 24, 12, 3); label(c, '$', 38, -49, 11, '#1f6b3a'); }
  if (opt(b, 'tips')) { box(c, 'rgba(210,240,250,.92)', -2, -46, 17, 20, 5); for (let i = 0; i < 4; i++) disc(c, i % 2 ? GOLD : GOLD2, 3 + (i % 2) * 7, -30 - Math.floor(i / 2) * 5, 4); box(c, '#8fb7c6', -3, -48, 19, 4, 2); }
  if (opt(b, 'sweets')) { for (const [x, y, k] of [[-58, -48, '#ff6b8f'], [-51, -53, '#7cc7ef'], [-64, -53, '#ffd34d']]) { box(c, '#fff', x - 1, y, 2, 16, 1); disc(c, k, x, y, 5.6); disc(c, 'rgba(255,255,255,.6)', x - 1.4, y - 1.4, 1.8); } box(c, '#fff', -67, -41, 18, 10, 4); }
};

/* --------------------------------------------------------------------- pens */

LOOKS.penSize = [-134, -118, 268, 220];
LOOKS.penFloor = (c, b) => {
  const lv = b.lv || 0;
  box(c, lv ? '#d8bd80' : '#b99a6a', -122, -86, 244, 172, 18); box(c, ['#c9ab7c', '#e8d296', '#cfe39a', '#bfe58e'][lv], -114, -78, 228, 156, 14);
  for (let i = 0; i < 9; i++) disc(c, ['#b3936260', '#dcc284', '#b7d680', '#a6d676'][lv], -92 + (i * 67) % 190, -50 + (i * 43) % 118, 11, 5);
  if (opt(b, 'quality')) for (let i = 0; i < 12; i++) { const x = -98 + (i * 53) % 196, y = -40 + (i * 37) % 108; disc(c, '#5fb556', x - 4, y, 4); disc(c, '#5fb556', x + 4, y, 4); disc(c, '#6cc863', x, y - 4, 4); disc(c, i % 2 ? '#ff9fc0' : '#fff', x, y - 8, 3); }
};
/** The shelter and the fence at the back. */
LOOKS.penBack = (c, b) => {
  const lv = b.lv || 0, barn = opt(b, 'thrift');
  fence(c, -120, 120, -80, lv);
  if (lv > 1) {
    const x = -62, w = 88;
    box(c, lv === 3 ? '#c0402f' : '#a86f3b', x - w / 2, -86, w, 50, 4); box(c, '#5b3a2a', x - w / 2 + 9, -74, w - 18, 39, 6); box(c, '#f0cf6a', x - w / 2 + 11, -46, w - 22, 11, 5);
    poly(c, lv === 3 ? '#8f2c20' : '#7a5636', [[x - w / 2 - 9, -80], [x - 26, -112], [x + 26, -112], [x + w / 2 + 9, -80]]); poly(c, lv === 3 ? '#fff6e6' : '#c98a4c', [[x - w / 2, -83], [x - 23, -108], [x + 23, -108], [x + w / 2, -83]]);
    if (lv === 3) { disc(c, GOLD, x, -96, 11); disc(c, '#fff6e0', x, -96, 9); drawIcon(c, b.makes || 'milk', x, -96, 0.5); }
  }
  if (lv) { box(c, '#7a5636', 30, -64, 66, 14, 5); box(c, '#f0cf6a', 33, -69, 60, 10, 5); }
  if (barn) for (let i = 0; i < 2; i++) { const x = 92 + i * 17; box(c, '#9aa7b5', x - 7, -60, 14, 20, 4); box(c, '#d5dee6', x - 5, -59, 6, 18, 3); box(c, '#9aa7b5', x - 4, -65, 8, 6, 2); }
};
LOOKS.penFront = (c, b) => {
  const lv = b.lv || 0;
  fenceV(c, -120, -80, 85, lv); fenceV(c, 120, -80, 85, lv); fence(c, -120, 120, 85, lv);
  if (lv === 3) for (let i = 0; i < 4; i++) blooms(c, -102 + i * 58, 84, 3, 9);
};

/* -------------------------------------------------------- the boat and the pier */

LOOKS.boatSize = [-86, -112, 176, 140];
LOOKS.boat = (c, b) => {
  const lv = b.lv || 0, W = [44, 60, 68, 74][lv];
  disc(c, 'rgba(20,70,110,.25)', 0, 14, W + 3, 10);
  const hull = ['#9a6a3c', '#c8452f', '#2f6fae', '#fffaf0'][lv], rim = ['#c98f57', '#fff6e6', '#ffd34d', GOLD][lv], H = lv > 1 ? 20 : 15;
  c.fillStyle = hull; c.beginPath(); c.moveTo(-W + 2, -H); c.lineTo(W + 2, -H - 4); c.quadraticCurveTo(W - 7, 16, W - 25, 16); c.lineTo(-W + 20, 16); c.quadraticCurveTo(-W + 4, 8, -W + 2, -H); c.fill();
  poly(c, rim, [[-W + 1, -H - 6], [W + 4, -H - 10], [W + 1, -H + 1], [-W + 3, -H + 5]]);
  if (!lv) { box(c, '#7a5636', -18, -21, 9, 17, 2); box(c, '#7a5636', 12, -22, 9, 17, 2); box(c, '#7a5636', -3, -66, 5, 52, 2); poly(c, '#fff6e6', [[3, -64], [34, -24], [3, -22]]); poly(c, '#eadcc0', [[-5, -56], [-24, -24], [-5, -23]]); return; }
  if (lv === 1) { box(c, '#fffaf0', -28, -52, 42, 34, 6); box(c, '#3f8fb0', -32, -58, 50, 10, 5); box(c, '#9ed8ee', -20, -44, 14, 13, 3); box(c, '#9ed8ee', -2, -44, 12, 13, 3); box(c, '#7a5636', 28, -74, 5, 54, 2); poly(c, '#ffc93d', [[33, -73], [54, -66], [33, -59]]); }
  else {
    // A wide cabin with a bridge on top, a mast and a winch.
    box(c, '#fffaf0', -44, -58, 62, 36, 6); box(c, lv === 3 ? GOLD : '#d9594a', -48, -64, 70, 9, 4); box(c, '#fffaf0', -34, -84, 38, 22, 5); box(c, lv === 3 ? GOLD : '#d9594a', -38, -90, 46, 8, 4);
    for (const x of [-37, -19, -1]) box(c, '#9ed8ee', x, -49, 13, 13, 4); box(c, '#9ed8ee', -28, -79, 26, 11, 3);
    box(c, '#7a5636', 34, -96, 6, 74, 2); c.strokeStyle = '#7a5636'; c.lineWidth = 4; c.beginPath(); c.moveTo(37, -88); c.lineTo(66, -62); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = '#5b463c'; c.beginPath(); c.moveTo(66, -62); c.lineTo(66, -36); c.stroke();
    c.strokeStyle = lv === 3 ? '#d9594a' : '#fff6e6'; c.lineWidth = 4; c.beginPath(); c.moveTo(-W + 8, -4); c.lineTo(W - 8, -8); c.stroke();
    if (lv === 3) { for (let i = 0; i < 5; i++) { disc(c, 'rgba(255,214,90,.4)', -46 + i * 16, -66, 6); disc(c, '#fff2b0', -46 + i * 16, -67, 3); } for (let i = 0; i < 4; i++) poly(c, ['#e8503f', '#ffc93d', '#4fa3e0', '#5fc873'][i], [[-14 + i * 13, -95 - i], [-4 + i * 13, -95 - i], [-9 + i * 13, -84 - i]]); star(c, W - 22, 1, 8, GOLD); }
    else poly(c, '#ffc93d', [[40, -95], [60, -88], [40, -81]]);
  }
  if (opt(b, 'bait')) for (let i = 0; i < 2 + opt(b, 'bait'); i++) { disc(c, '#3b3f4a', -26 + i * 18, 4, 7); disc(c, ['#ffc93d', '#e8503f', '#fff', '#5fc873'][i], -26 + i * 18, 4, 4); }
  if (opt(b, 'quality')) { box(c, '#5fb556', -W + 12, -H - 16, 16, 14, 3); drawIcon(c, 'fish', -W + 20, -H - 13, 0.5); }
  if (opt(b, 'engine')) { box(c, '#4b5566', -W - 3, -H - 6, 13, 26, 4); box(c, '#e8503f', -W - 3, -H - 6, 13, 7, 3); }
};
/** The sign and the extras along the pier. */
LOOKS.pier = (c, b) => {
  const lv = b.lv || 0;
  box(c, '#7a5636', -27, -74, 8, 56, 3); box(c, '#8c5a2d', -52, -92, 58, 40, 10); box(c, lv === 3 ? GOLD : lv ? '#e6f6fb' : '#d3ab77', -48, -89, 50, 33, 8); drawIcon(c, 'fish', -23, -72, 1.15);
  if (lv === 3) bulbs(c, -52, 6, -94, 5, 5);
};
LOOKS.pierLamp = (c, b) => {
  const lv = b.lv || 0;
  if (lv === 1) { box(c, '#8f5a27', -13, -22, 26, 24, 3); box(c, '#c98a43', -11, -20, 22, 20, 2); drawIcon(c, 'fish', 0, -20, 0.6); return; }
  lamp(c, lv === 3);
};
/** A lamp post, feet at 0, 0. */
export function lamp(c, gold) {
  shadow(c, 0, 0, 11, 4); box(c, gold ? '#c98a12' : '#3f4757', -3, -58, 6, 58, 2); box(c, gold ? GOLD : '#5d6573', -6, -5, 12, 6, 2);
  disc(c, 'rgba(255,220,110,.35)', 0, -64, 17); box(c, gold ? GOLD : '#3f4757', -8, -76, 16, 5, 2); box(c, '#fff2b0', -6, -72, 12, 15, 4); box(c, gold ? GOLD : '#3f4757', -8, -58, 16, 4, 2);
}

/* ------------------------------------------------------------- the farm around */

/** From how many upgrades the farm itself reaches its next look. */
export const GROWN = [2, 5, 9, 14];
const WAY = [[880, 555], [515, 555], [515, 818], [880, 818]], WAY2 = [[515, 555], [515, 300], [890, 300]];
/** Stone on the paths and flowers along them. `n` is the farm's stage. */
LOOKS.paths = (c, n) => {
  const line = (w, col) => { c.beginPath(); for (const l of [WAY, WAY2]) l.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (!n) { line(54, '#e3cf94'); line(40, '#ecdba8'); return; }
  line(58, '#a89f8d'); line(50, '#c9c1ae');
  for (const l of [WAY, WAY2]) for (let s = 1; s < l.length; s++) {
    const [ax, ay] = l[s - 1], [bx, by] = l[s], d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / d, uy = (by - ay) / d;
    for (let k = 0; k <= d; k += 19) for (const o of [-15, 0, 15]) { const q = k + (o ? 0 : 9), x = ax + ux * q - uy * o, y = ay + uy * q + ux * o, v = Math.abs(Math.round(x * 7 + y * 13)) % 3; box(c, ['#e9e3d4', '#ded6c4', '#f3eee2'][v], x - 7.5, y - 6, 15, 12, 5); }
  }
  if (n < 2) return;
  for (const [x, y, k] of [[560, 522, 6], [690, 522, 6], [560, 586, 6], [690, 586, 6], [560, 786, 6], [690, 786, 6], [560, 852, 8], [700, 852, 8], [548, 268, 7], [660, 268, 6], [900, 1052, 9], [1010, 1052, 6], [1240, 1052, 8], [1400, 1052, 8], [1660, 1052, 7]]) blooms(c, x, y, k, 11);
};
const LAMPS = [[545, 524], [845, 524], [545, 850], [845, 850], [1070, 1064], [1232, 1064], [1500, 1064], [1662, 1064]];
const GREENS = [[1806, 400], [1806, 520], [1806, 640], [1806, 760], [1806, 880], [1806, 1000], [470, 540], [700, 868], [612, 868]];
/** Lamps and round trees that appear on a farm that has grown. */
LOOKS.greens = (n) => [...(n > 2 ? LAMPS.map(([x, y]) => ({ x, y, k: 'lamp', gold: n > 3 })) : []), ...(n > 3 ? GREENS.map(([x, y], i) => ({ x, y, k: 'tree', v: i % 2 })) : [])];
LOOKS.green = (c, g) => {
  if (g.k === 'lamp') { lamp(c, g.gold); return; }
  shadow(c, 2, 0, 19, 6); box(c, '#8d5f3b', -3.5, -18, 7, 19, 2); disc(c, '#3f9152', 0, -30, 19, 17); disc(c, '#58ad62', -1, -33, 16, 14); disc(c, '#3f9152', 0, -54, 13, 12); disc(c, '#6cc07a', -1, -56, 11, 9);
  for (const [x, y] of [[-9, -28], [7, -36], [-3, -58], [5, -50], [2, -24]]) disc(c, g.v ? '#ffd9e6' : '#ffe27a', x, y, 3);
};

/* ---------------------------------------------------------- building works */

export const CREW = [{ skin: '#f3c398', hair: '#6b4226', shirt: '#f2b33d', shoes: '#4e3527', hat: 'cap', band: '#e8812f', apron: '#7a5638' }, { skin: '#a86f48', hair: '#3a2a20', shirt: '#5aa7e8', shoes: '#4e3527', hat: 'cap', band: '#e8812f', apron: '#7a5638' }];
/** Two builders with hammers and a frame around a building, feet around (x, y). `t` counts up in seconds. */
export function drawWorks(c, x, y, w, t) {
  const k = Math.min(1, t * 6);
  c.save(); c.globalAlpha = k;
  for (const s of [-1, 1]) { box(c, '#c98a4c', x + s * w * 0.42 - 3, y - 78, 6, 82, 2); } box(c, '#dba767', x - w * 0.46, y - 72, w * 0.92, 7, 3); box(c, '#dba767', x - w * 0.46, y - 38, w * 0.92, 7, 3);
  c.restore();
  CREW.forEach((look, i) => {
    const s = i ? 1 : -1, a = Math.sin(t * 17 + i * 2), px = x + s * w * 0.33;
    drawPerson(c, { x: px, y: y + 9, vx: 0, vy: 0, fx: -s, fy: 0.4, walk: t * 17, moveAmt: 0.15, squash: Math.max(0, a) * 0.3, age: t + 0.5, phase: i }, look, false);
    c.save(); c.translate(px - s * 15, y - 21); c.rotate(-s * (0.5 + a * 0.75)); box(c, '#8c5a2d', -2, -22, 4, 24, 2); box(c, '#5d6573', -8, -29, 16, 9, 3); c.restore();
  });
}

/** Paints one building with the upgrades in `list`, to fit a picture of w x h. */
LOOKS.preview = (c, b, kind, list, w, h) => {
  const o = { id: b.id, type: b.type, makes: b.makes, look: b.look, hut: b.hut, x: 0, y: 0, w: b.w, h: b.h };
  dress(o, list);
  const [L, T, W, H] = { house: [-124, -190, 248, 204], field: [-b.w / 2 - 40, -b.h / 2 - 72, b.w + 80, b.h + 98], cow: [-134, -124, 268, 226], coop: [-134, -124, 268, 226], dock: [-86, -106, 176, 130], ice: [-130, -190, 260, 210], store: [-130, -182, 260, 200], kitchen: [-104, -156, 208, 172], shelf: [-84, -128, 168, 172], drinks: [-62, -104, 124, 116], platter: [-66, -122, 132, 134], pass: [-130, -114, 260, 130], table: [-86, b.opt?.shade || list.includes('shade') ? -148 : -92, 172, list.includes('shade') ? 168 : 112], till: [-98, -122, 196, 160] }[kind], s = Math.min(w / W, h / H);
  c.save(); c.translate(w / 2 - (L + W / 2) * s, h / 2 - (T + H / 2) * s); c.scale(s, s);
  if (kind === 'house') { shadow(c, 6, 1, 92, 15); LOOKS.house(c, o); for (const [x, q] of LOOKS.ovens(o)) { box(c, 'rgba(255,140,40,.9)', x - q * 0.3, -32, q * 0.6, 23, 8); box(c, 'rgba(255,222,110,.9)', x - q * 0.18, -23, q * 0.36, 13, 5); } }
  else if (kind === 'field') {
    const f = new CropPlot(b.type, 0, 0, b.w, b.h, 1, 1, opt(o, 'more'));
    Object.assign(f, { lv: o.lv, opt: o.opt });
    LOOKS.soil(c, f);
    [...LOOKS.fieldTop(f), ...f.crops.map((p) => [p.y, () => { c.save(); c.translate(p.x, p.y); p.paint(c, 2); c.restore(); }])].sort((p, q) => p[0] - q[0]).forEach(([, fn]) => fn(c));
  } else if (kind === 'cow' || kind === 'coop') {
    LOOKS.penFloor(c, o); LOOKS.penBack(c, o);
    for (let i = 0; i < (kind === 'coop' ? Math.min(4, 3 + opt(o, 'more')) : 2 + opt(o, 'more')); i++) Pen.prototype[kind === 'coop' ? 'hen' : 'cow'].call({ hop: 0 }, c, { x: [-55, 45, -5, 78][i], y: [-4, 18, 62, 66][i], d: i % 2 ? -1 : 1, p: i, s: 0 }, { time: i });
    LOOKS.penFront(c, o);
  } else if (kind === 'dock') { disc(c, '#6fcbe6', 0, 14, 84, 13); LOOKS.boat(c, o); }
  else if (kind === 'ice') LOOKS.ice(c, o);
  else if (kind === 'store' || kind === 'kitchen') LOOKS[kind](c, o);
  else if (['drinks', 'platter', 'pass', 'table'].includes(kind)) LOOKS[kind](c, o);
  else if (kind === 'shelf') { LOOKS.shelf(c, o); for (let i = 0; i < 10 + opt(o, 'space') * 5; i++) { const z = Math.floor(i / 10), k = i % 10; drawIcon(c, b.type, -42 + (k % 5) * 21 + z * 3, -20 + Math.floor(k / 5) * 18 - z * 9, 0.92); } LOOKS.shelfFront(c, o); }
  else { LOOKS.counter(c, o); LOOKS.till(c, o); LOOKS.tillExtras(c, o); }
  c.restore();
};
/** Gives a building the look that belongs to its upgrades. */
export function dress(b, list = []) {
  b.lv = Math.min(3, list.length); b.opt = {};
  for (const id of list) b.opt[id] = (b.opt[id] || 0) + 1;
  b.dress = `${b.lv}${Object.entries(b.opt).map(([k, n]) => k[0] + k[1] + n).join('')}`;
}
