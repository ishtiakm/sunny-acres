// Rose's old photo. It shows this very farm from one place, painted with the drawing code of the farm itself.
// Everything that is still broken is there as it once was, in faded brown. What was repaired has its colors back.

import { setPixelScale } from './entities.js';

/** What the photo shows, in farm units. */
export const ROSE_VIEW = { x: 60, y: 70, w: 2420, h: 1600 };
/** Where the colors come back: ellipses [x, y, rx, ry]. */
const SPOTS = {
  bakery: [[840, 170, 175, 165]], tomato: [[660, 690, 185, 140]], coop: [[316, 420, 185, 145]], cow: [[330, 185, 160, 135], [316, 700, 190, 150]], pizza: [[1300, 170, 185, 165]], windmill: [[590, 165, 105, 130]],
  field: [[2180, 440, 400, 230]], apple: [[2250, 960, 210, 140]], pie: [[2310, 680, 190, 160]], cake: [[700, 890, 185, 160]], house: [[240, 1480, 190, 180]], meadow: [[1150, 1310, 205, 165]], fair: [[790, 1480, 170, 190]],
};
/** Where a finger taps each thing. */
export const TAPS = { bakery: [840, 170], tomato: [660, 660], coop: [316, 420], cow: [316, 690], pizza: [1300, 180], windmill: [590, 160], field: [2080, 420], apple: [2250, 980], pie: [2310, 700], cake: [700, 920], house: [240, 1480], meadow: [1150, 1310], fair: [790, 1470] };
/** How much of its color a thing has: 0 to 1. */
export function colorOf(w, id) {
  if (id === 'fair') return w.fairs > 0 ? 1 : 0;
  if (w.whole(id)) return 1;
  const p = w.farm.pads.find((x) => x.id === id);
  return p ? 0.5 * p.paid / p.def.cost : 0;
}
export function paintRose(canvas, world) {
  const W = canvas.width, H = canvas.height, s = Math.max(W / ROSE_VIEW.w, H / ROSE_VIEW.h), c = canvas.getContext('2d');
  const v = { w: W / s, h: H / s, px: s }; v.x = ROSE_VIEW.x + (ROSE_VIEW.w - v.w) / 2; v.y = ROSE_VIEW.y + (ROSE_VIEW.h - v.h) / 2;
  const sheet = () => { const e = document.createElement('canvas'); e.width = W; e.height = H; return e; };
  // The farm as it could be, in full color.
  const all = sheet(), a = all.getContext('2d', { willReadFrequently: false });
  setPixelScale(s * 1.5);
  world.photoAll = true;
  try { a.setTransform(s, 0, 0, s, -v.x * s, -v.y * s); world.farm.paintGround(a, v); world.farm.draw(a, v); } finally { world.photoAll = false; }
  // The old print: brown and pale.
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(all, 0, 0);
  c.globalCompositeOperation = 'color'; c.fillStyle = '#a07a48'; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(243,225,190,.42)'; c.fillRect(0, 0, W, H);
  // The colors that are back.
  const mask = sheet(), m = mask.getContext('2d');
  const spot = (x, y, rx, ry, k) => { m.save(); m.setTransform(s, 0, 0, s, (x - v.x) * s, (y - v.y) * s); m.scale(rx, ry); const g = m.createRadialGradient(0, 0, 0.72, 0, 0, 1); g.addColorStop(0, `rgba(0,0,0,${k})`); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; m.beginPath(); m.arc(0, 0, 1, 0, 7); m.fill(); m.restore(); };
  for (const id in SPOTS) { const k = (id === 'fair' || world.thing(id)) ? colorOf(world, id) : 0; if (k) for (const q of SPOTS[id]) spot(...q, k); }
  for (const p of world.farm.toys.places) spot(p.x, p.y - 34, 105, 110, 1);
  for (const p of world.farm.meadow.gifted) spot(p.x, p.y - 60, 150, 140, 1);
  m.globalCompositeOperation = 'source-in'; m.drawImage(all, 0, 0);
  c.drawImage(mask, 0, 0);
  // Soft dark corners, as on every old photo.
  const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.hypot(W, H) * 0.56);
  g.addColorStop(0, 'rgba(70,42,14,0)'); g.addColorStop(1, 'rgba(70,42,14,.42)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
}
/** The small picture on the button. */
export function paintMini(canvas, world) { paintRose(canvas, world); }
