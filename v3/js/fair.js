// The pictures of the bigger catalog: rides, a stage, a pond, garden things and animals.
// Everything stands with its feet at (0, 0). `t` is the time, `o` tells what it is doing.

import { TAU, box, disc, drawIcon, drawPerson, shadow, sprite } from './entities.js';
import { pony } from './places.js';

export const line = (c, color, w, ...p) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
export const tri = (c, color, ...p) => { c.fillStyle = color; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
export const BRIGHT = ['#e8503f', '#ffc93d', '#4fa3e0', '#5fc873', '#e86f9a', '#9d7be0'];
const SKIN = ['#ffd9b8', '#a86f48', '#f3c398', '#7d4f33', '#d9a071'], HAIR = ['#6b4226', '#3a2a20', '#e0b04a', '#a4632c', '#c4553a'];
/** Somebody who sits, plays or jumps. */
export function person(c, x, y, i, o = {}) {
  c.save(); c.translate(x, y); const s = o.s || 0.7; c.scale(s, s);
  if (o.sit) { c.beginPath(); c.rect(-40, -90, 80, 78); c.clip(); }
  drawPerson(c, { x: 0, y: 0, vx: 0, vy: 0, fx: o.fx || 0, fy: 0.4, walk: o.walk || 0, moveAmt: o.walk ? 1 : 0, squash: 0, age: 9 + (o.t || 0), phase: i }, { skin: SKIN[i % 5], hair: HAIR[(i * 2) % 5], shirt: BRIGHT[i % 6], shoes: '#5a4636', bun: i % 3 === 0, long: i % 3 === 1, hat: '', ...o.look }, !!o.up);
  c.restore();
}
const head = (c, x, y, i, r = 6) => { disc(c, SKIN[i % 5], x, y, r, r * 0.95); c.fillStyle = HAIR[i % 5]; c.beginPath(); c.ellipse(x, y - r * 0.2, r * 1.08, r * 0.9, 0, Math.PI, TAU); c.fill(); };
export function duck(c, x, y, dir, body, bill, s = 1) {
  c.save(); c.translate(x, y); c.scale(dir * s, s); disc(c, 'rgba(255,255,255,.5)', 0, 2, 16, 4);
  disc(c, body, 0, -4, 13, 8); tri(c, body, [-10, -6], [-19, -13], [-9, -1]); disc(c, 'rgba(0,0,0,.1)', -2, -4, 7, 4); disc(c, body, 9, -15, 6.5); tri(c, bill, [14, -17], [22, -14], [14, -12]); disc(c, '#2e221c', 10.5, -16.5, 1.3); c.restore();
}

export const FAIR = {
  ferris(c, t, o = {}) {
    shadow(c, 0, 2, 92, 15); tri(c, '#8a5fc0', [-66, 2], [-52, 2], [5, -128], [-5, -128]); tri(c, '#8a5fc0', [66, 2], [52, 2], [-5, -128], [5, -128]); box(c, '#6a4bb0', -80, -8, 160, 13, 5); box(c, '#ffd34d', -80, -8, 160, 4, 2);
    c.save(); c.translate(0, -128); const a0 = t * 0.35;
    for (const [r, w, col] of [[92, 6, '#fff6e0'], [74, 3, '#ff9fc4']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); }
    c.strokeStyle = '#fff6e0'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 10; i++) { const a = a0 + i * TAU / 10; c.moveTo(0, 0); c.lineTo(Math.cos(a) * 92, Math.sin(a) * 92); } c.stroke();
    for (let i = 0; i < 20; i++) { const a = a0 + (i + 0.5) * TAU / 20; disc(c, (i + Math.floor(t * 4)) % 2 ? '#fff3b0' : BRIGHT[i % 6], Math.cos(a) * 92, Math.sin(a) * 92, 3.6); }
    for (let i = 0; i < 10; i++) { const a = a0 + i * TAU / 10, x = Math.cos(a) * 92, y = Math.sin(a) * 92 + 4, q = Math.sin(t * 1.8 + i) * 0.09; c.save(); c.translate(x, y); c.rotate(q); if (i % 3) { head(c, -6, 7, i); head(c, 6, 7, i + 2); } box(c, BRIGHT[i % 6], -15, 12, 30, 15, 6); box(c, 'rgba(255,255,255,.35)', -15, 12, 30, 4, 2); line(c, '#fff6e0', 2.5, [-13, 13], [0, -2], [13, 13]); c.restore(); }
    disc(c, '#e8503f', 0, 0, 17); disc(c, '#ffd34d', 0, 0, 11); c.restore();
  },
  carousel(c, t) {
    shadow(c, 0, 4, 98, 26); disc(c, '#b0763f', 0, -4, 92, 28); disc(c, '#f2d9a4', 0, -10, 92, 27); disc(c, '#e86f9a', 0, -10, 60, 16);
    const list = Array.from({ length: 6 }, (_, i) => { const a = t * 0.6 + i * TAU / 6; return { i, x: Math.cos(a) * 68, y: Math.sin(a) * 18 - 10, back: Math.sin(a) < 0 }; }).sort((p, q) => p.y - q.y);
    const horse = (p) => { const hop = Math.sin(t * 3 + p.i * 2) * 7; line(c, '#ffd34d', 4, [p.x, -112], [p.x, p.y]); c.save(); c.translate(p.x, p.y - 12 + hop); c.scale(p.back ? -0.85 : 0.85, 0.85); pony(c); if (p.i % 2) { head(c, -4, -56, p.i, 8); box(c, BRIGHT[p.i % 6], -11, -49, 14, 16, 5); } c.restore(); };
    list.filter((p) => p.back).forEach(horse); box(c, '#fff6e6', -13, -118, 26, 106, 8); for (let i = 0; i < 4; i++) disc(c, BRIGHT[i], 0, -100 + i * 24, 6); list.filter((p) => !p.back).forEach(horse);
    for (let i = 0; i < 8; i++) tri(c, i % 2 ? '#fff6e6' : '#e8503f', [-100 + i * 25, -112], [-75 + i * 25, -112], [i > 3 ? (i - 3) * 2 : (i - 4) * 2, -164]);
    for (let i = 0; i < 9; i++) { disc(c, i % 2 ? '#4fa3e0' : '#ffc93d', -96 + i * 24, -110, 12, 10); disc(c, (i + Math.floor(t * 3)) % 2 ? '#fff8d0' : '#ffe07a', -96 + i * 24, -106, 3.4); }
    disc(c, '#ffd34d', 0, -168, 8); tri(c, '#e8503f', [1, -194], [22 + Math.sin(t * 4) * 3, -187], [1, -180]); line(c, '#8c5a2d', 2.5, [0, -172], [0, -194]);
  },
  train(c, t) {
    c.lineWidth = 14; c.strokeStyle = '#c9b48c'; c.beginPath(); c.ellipse(0, -34, 92, 40, 0, 0, TAU); c.stroke(); c.lineWidth = 2.5; c.strokeStyle = '#7d7468'; for (const r of [4, -4]) { c.beginPath(); c.ellipse(0, -34, 92 + r, 40 + r, 0, 0, TAU); c.stroke(); }
    box(c, '#5fb35c', -34, -48, 68, 26, 13); FAIR.tree(c, t, { s: 0.7, at: [-8, -30] }); FAIR.bench(c, t, { s: 0.6, at: [24, -26] });
    Array.from({ length: 4 }, (_, i) => { const a = t * 0.7 - i * 0.46; return { i, a, x: Math.cos(a) * 92, y: -34 + Math.sin(a) * 40 }; }).sort((p, q) => p.y - q.y).forEach(({ i, a, x, y }) => {
      const dir = Math.sin(a) > 0 ? -1 : 1; shadow(c, x, y + 2, 20, 5, 0.2); c.save(); c.translate(x, y); c.scale(dir, 1);
      if (!i) { box(c, '#2f6fae', -20, -34, 18, 30, 5); box(c, '#cdeaf7', -17, -30, 12, 11, 3); box(c, '#4fa3e0', -6, -25, 28, 20, 8); box(c, '#e8503f', 11, -38, 8, 15, 3); box(c, '#ffc93d', 20, -12, 6, 7, 2); for (let k = 0; k < 3; k++) { const q = (t * 0.8 + k / 3) % 1; c.globalAlpha = (1 - q) * 0.8; disc(c, '#fff', 15 - q * 26, -44 - q * 30, 5 + q * 9); } c.globalAlpha = 1; }
      else { head(c, -7, -27, i); head(c, 7, -27, i + 2); box(c, BRIGHT[i - 1], -19, -23, 38, 18, 6); box(c, 'rgba(255,255,255,.35)', -19, -23, 38, 4, 2); }
      for (const w of [-11, 11]) { disc(c, '#3b3f4a', w, -4, 6); disc(c, '#ffd34d', w, -4, 2.6); } c.restore();
    });
  },
  stage(c, t) {
    shadow(c, 0, 4, 104, 16); box(c, '#5b3f8c', -98, -128, 196, 110, 10); for (let i = 0; i < 7; i++) box(c, i % 2 ? '#6a4bb0' : '#7d5cc4', -92 + i * 26.5, -126, 26, 104, 0);
    for (const s of [-1, 1]) { tri(c, `rgba(255,240,170,${0.2 + 0.12 * Math.sin(t * 3 + s)})`, [s * 80, -128], [Math.sin(t * 1.3 + s) * 50 - 26, -24], [Math.sin(t * 1.3 + s) * 50 + 26, -24]); }
    box(c, '#8c5a2d', -106, -26, 212, 30, 6); box(c, '#d9a05f', -106, -32, 212, 14, 5);
    const beat = Math.abs(Math.sin(t * 5));
    person(c, -58, -26 - beat * 3, 1, { t, s: 0.78, fx: Math.sin(t * 2.5) * 0.5, look: { hat: 'cowboy', band: '#d8503f' } }); c.save(); c.translate(-54, -46 - beat * 3); c.rotate(-0.35 + Math.sin(t * 10) * 0.05); disc(c, '#c9702a', 0, 2, 11, 9); disc(c, '#e59a4a', 9, 0, 8, 7); disc(c, '#3d2b20', 3, 1, 3); box(c, '#5b3a2a', -36, -2, 30, 5, 2); c.restore();
    person(c, 0, -30 + Math.abs(Math.sin(t * 5 + 1)) * -4, 3, { t, s: 0.82, look: { hat: 'flower' } }); line(c, '#3b3f4a', 3, [0, -28], [0, -56]); disc(c, '#3b3f4a', 0, -59, 5); disc(c, '#98a1ad', -1, -60, 2);
    person(c, 58, -32, 2, { t, s: 0.75, up: Math.sin(t * 10) > 0, look: { hat: 'cap', band: '#4fa3e0' } }); disc(c, '#e8503f', 58, -36, 17, 13); disc(c, '#fff6e6', 58, -38, 14, 10); disc(c, '#ffd34d', 36, -56 + Math.sin(t * 10) * 1.5, 9, 3); disc(c, '#ffd34d', 82, -56 - Math.sin(t * 10) * 1.5, 9, 3); line(c, '#8b95a3', 2, [36, -56], [36, -28]); line(c, '#8b95a3', 2, [82, -56], [82, -28]);
    for (const x of [-100, 92]) { box(c, '#a86f3b', x, -140, 9, 142, 3); } box(c, '#e8503f', -108, -148, 216, 24, 9); for (let i = 0; i < 9; i++) disc(c, (i + Math.floor(t * 5)) % 2 ? '#fff3b0' : '#ffb01f', -96 + i * 24, -136, 4.5);
    for (let i = 0; i < 3; i++) { const q = (t * 0.45 + i / 3) % 1; c.globalAlpha = Math.sin(q * Math.PI); c.fillStyle = BRIGHT[i * 2]; c.font = '800 24px sans-serif'; c.fillText(i % 2 ? '♫' : '♪', -40 + i * 38 + Math.sin(q * 7 + i) * 9, -132 - q * 54); } c.globalAlpha = 1;
  },
  pond(c, t) {
    disc(c, '#d9c78c', 0, -30, 104, 45); disc(c, '#63c1e8', 0, -30, 95, 38); disc(c, '#7fd0f0', 0, -26, 82, 29);
    for (let i = 0; i < 4; i++) { c.globalAlpha = 0.6; line(c, '#fff', 2.5, [-62 + i * 34 + Math.sin(t + i) * 5, -42 + (i % 2) * 24], [-44 + i * 34 + Math.sin(t + i) * 5, -42 + (i % 2) * 24]); } c.globalAlpha = 1;
    disc(c, '#58b368', 60, -20, 13, 7); disc(c, '#58b368', -66, -28, 11, 6); disc(c, '#ff9fc4', 60, -24, 5, 4);
    const a = t * 0.32, at = (k) => [Math.cos(a - k) * 58, -30 + Math.sin(a - k) * 19, Math.sin(a - k) > 0 ? -1 : 1], dive = (t % 9) < 1.4;
    const all = [0, 1, 2, 3].map((i) => [...at(i * 0.36 + (i ? 0.12 : 0)), i]); const b = -a * 1.2 + 2; all.push([Math.cos(b) * 34, -30 + Math.sin(b) * 11, Math.sin(b) > 0 ? 1 : -1, 9]);
    all.sort((p, q) => p[1] - q[1]).forEach(([x, y, d, i]) => { if (i === 9) { if (dive) { disc(c, '#fff', x, y, 11, 4); tri(c, '#3f8a4d', [x - 7, y], [x + 7, y], [x, y - 17 - Math.sin(t * 9) * 2]); } else duck(c, x, y, d, '#4f9a5c', '#ffb01f', 1.1); } else duck(c, x, y + Math.sin(t * 3 + i), d, i ? '#ffe07a' : '#fffaf0', '#f08a3d', i ? 0.62 : 1.1); });
    for (const [x, h] of [[-90, 34], [-82, 44], [-98, 26], [92, 30]]) { line(c, '#5d9a48', 3, [x, -16], [x + Math.sin(t * 1.4 + x) * 3, -16 - h]); box(c, '#8c5a2d', x - 3 + Math.sin(t * 1.4 + x) * 3, -22 - h, 6, 14, 3); }
  },
  bench(c, t, o = {}) {
    c.save(); if (o.at) c.translate(...o.at); if (o.s) c.scale(o.s, o.s);
    shadow(c, 0, 1, 38, 7); for (const y of [-34, -26]) box(c, '#b67a42', -34, y, 68, 6, 3); for (const x of [-29, 24]) box(c, '#6d7583', x, -34, 5, 35, 2);
    if (!o.at) { const who = Math.floor(t / 14); person(c, -14, -2, who % 5, { t, sit: true, fx: Math.sin(t * 0.7) * 0.5 }); if (who % 2) person(c, 14, -2, (who + 3) % 5, { t, sit: true, fx: -0.4 }); }
    box(c, '#8c5a2d', -36, -14, 72, 9, 4); box(c, '#d9a05f', -36, -16, 72, 7, 4); c.restore();
  },
  picnic(c, t) {
    shadow(c, 0, 1, 46, 9); person(c, -34, -4, 2, { t, sit: true, fx: 0.6, s: 0.68 }); person(c, 34, -4, 1, { t, sit: true, fx: -0.6, s: 0.68, up: Math.sin(t * 0.9) > 0.8 });
    for (const x of [-26, 20]) line(c, '#8c5a2d', 6, [x, -26], [x + (x < 0 ? -8 : 14), 0]); box(c, '#c58446', -40, -32, 80, 10, 4); box(c, '#fff6e6', -30, -34, 60, 11, 3); for (let i = 0; i < 6; i++) box(c, '#e8503f', -30 + i * 10, -34, 5, 11, 0);
    drawIcon(c, 'bread', -14, -40, 0.9); drawIcon(c, 'apple', 4, -40, 0.8); drawIcon(c, 'milk', 19, -43, 0.8);
  },
  tree(c, t, o = {}) {
    c.save(); if (o.at) c.translate(...o.at); if (o.s) c.scale(o.s, o.s); shadow(c, 0, 0, 36, 9); const w = Math.sin(t * 1.1) * 2;
    line(c, '#8c5a3d', 11, [0, 0], [0, -40]); line(c, '#8c5a3d', 6, [0, -30], [-16, -52]); line(c, '#8c5a3d', 6, [0, -34], [17, -56]);
    for (const [x, y, r] of [[-24, -62, 21], [24, -64, 21], [0, -86, 25], [0, -60, 25]]) disc(c, '#f08fb4', x + w, y, r); for (const [x, y, r] of [[-26, -68, 14], [21, -71, 14], [-3, -93, 17], [2, -66, 14]]) disc(c, '#ffb7d0', x + w, y, r); for (const [x, y] of [[-30, -58], [12, -52], [30, -70], [-8, -80], [8, -98], [-14, -100]]) disc(c, '#fff0f6', x + w, y, 3);
    if (!o.at) for (let i = 0; i < 6; i++) { const q = (t * 0.16 + i / 6) % 1; c.globalAlpha = 1 - q * q; disc(c, '#ffb7d0', -34 + i * 14 + Math.sin(t * 1.5 + i * 2) * 10 + q * 24, -70 + q * 76, 3.5, 2.5); } c.globalAlpha = 1; c.restore();
  },
  sunflower(c, t, o = {}) {
    shadow(c, 0, 1, 42, 7); const look = o.look || Math.sin(t * 0.4) * 5;
    [[-28, -50], [0, -72], [27, -56], [-13, -34], [14, -36]].forEach(([x, y], i) => { const s = Math.sin(t * 1.3 + i) * 2, X = x + s; line(c, '#4f9a48', 4, [x, 0], [X, y]); disc(c, '#6abf58', x + 7, y / 2, 8, 4); c.fillStyle = '#ffc21f'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; c.ellipse(X + Math.cos(a) * 10, y + Math.sin(a) * 10, 6.5, 4, a, 0, TAU); } c.fill(); disc(c, '#7a4a22', X + look * 0.4, y, 8); disc(c, '#3d2b20', X - 2.6 + look * 0.6, y - 1, 1.3); disc(c, '#3d2b20', X + 2.6 + look * 0.6, y - 1, 1.3); line(c, '#3d2b20', 1.3, [X - 2 + look * 0.6, y + 3], [X + look * 0.6, y + 4], [X + 2 + look * 0.6, y + 3]); });
  },
  beehive(c, t) {
    shadow(c, 0, 1, 32, 7); for (const x of [-18, 13]) box(c, '#8c5a2d', x, -14, 5, 15, 2); box(c, '#a86f3b', -26, -18, 52, 6, 3); [[24, -26], [25, -36], [21, -46], [14, -55]].forEach(([r, y], i) => { box(c, i % 2 ? '#f0b93a' : '#e2a42a', -r, y, r * 2, 11, 5.5); }); disc(c, '#5b3a2a', 0, -24, 6, 6);
    for (let i = 0; i < 6; i++) { const a = t * (1.1 + i * 0.17) + i * 2, r = 24 + (i % 3) * 13, x = Math.cos(a) * r * 1.3, y = -38 + Math.sin(a * 1.7) * r * 0.7; disc(c, 'rgba(255,255,255,.8)', x, y - 4, 4, 2.5 + Math.sin(t * 50 + i) * 1.2); disc(c, '#ffc93d', x, y, 4.5, 3.3); box(c, '#3d2b20', x - 1, y - 3, 2, 6, 0); }
  },
  butterfly(c, t) {
    shadow(c, 0, 2, 44, 9); box(c, '#a86f3b', -42, -12, 84, 15, 6); disc(c, '#5fb35c', 0, -14, 40, 12); for (let i = 0; i < 11; i++) { const x = -34 + i * 6.8, y = -20 - (i * 7) % 17; line(c, '#4f9a48', 2, [x, -10], [x, y]); disc(c, BRIGHT[i % 6], x, y, 5); disc(c, '#fff6e0', x, y, 2); }
    for (let i = 0; i < 7; i++) { const a = t * (0.6 + i * 0.08) + i * 1.9, x = Math.sin(a) * (28 + i * 4), y = -50 - Math.abs(Math.cos(a * 1.4)) * 34, f = Math.abs(Math.sin(t * 12 + i)); c.fillStyle = ['#ff9f5a', '#8fc7f5', '#f59ac0', '#b79bf0'][i % 4]; c.beginPath(); c.ellipse(x - 4 * f, y, 4.5 * f + 1, 6, -0.4, 0, TAU); c.ellipse(x + 4 * f, y, 4.5 * f + 1, 6, 0.4, 0, TAU); c.fill(); box(c, '#4a3526', x - 1, y - 4, 2, 8, 1); }
  },
  bubbles(c, t) {
    shadow(c, 0, 1, 24, 6); box(c, '#4fa3e0', -20, -28, 40, 29, 7); box(c, '#7cc7ef', -20, -28, 40, 9, 5); c.save(); c.translate(0, -36); c.rotate(t * 2); for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.strokeStyle = '#e86f9a'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -11, 4.5, 0, TAU); c.stroke(); } disc(c, '#ffd34d', 0, 0, 5); c.restore();
    for (let i = 0; i < 12; i++) { const q = (t * 0.17 + i / 12) % 1, x = Math.sin(q * 6 + i * 2) * 20 + q * (i % 2 ? 90 : -60), y = -46 - q * 150, r = 4 + (i % 4) * 2.4; c.globalAlpha = Math.min(1, (1 - q) * 2.4); c.strokeStyle = ['#bfe9ff', '#ffd6ea', '#dcffd9'][i % 3]; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); disc(c, 'rgba(255,255,255,.35)', x, y, r); disc(c, '#fff', x - r * 0.35, y - r * 0.35, r * 0.24); } c.globalAlpha = 1;
  },
  popcorn(c, t) {
    shadow(c, 0, 1, 34, 7); box(c, '#e8503f', -26, -36, 52, 27, 5); for (let i = 0; i < 3; i++) box(c, '#fff6e6', -18 + i * 15, -36, 7, 27, 0); box(c, 'rgba(205,234,247,.9)', -24, -72, 48, 38, 3); for (let i = 0; i < 16; i++) disc(c, i % 3 ? '#fff6dc' : '#ffe58a', -18 + (i * 11) % 37, -39 - (i % 4) * 4, 5);
    for (let i = 0; i < 6; i++) { const q = (t * 1.3 + i / 6) % 1; disc(c, '#fffaf0', -14 + i * 5 + Math.sin(i * 9) * q * 9, -48 - Math.sin(q * Math.PI) * 20, 3.6); }
    for (const x of [-26, 22]) box(c, '#ffc93d', x, -74, 4, 40, 1); for (let i = 0; i < 6; i++) tri(c, i % 2 ? '#fff6e6' : '#e8503f', [-33 + i * 11, -72], [-22 + i * 11, -72], [-14 + i * 5.6, -90]); for (const x of [-15, 15]) { disc(c, '#3b3f4a', x, -7, 9); disc(c, '#ffd34d', x, -7, 4); }
  },
  kite(c, t) {
    const x = Math.sin(t * 0.8) * 30 + 26, y = -150 + Math.sin(t * 1.3) * 15; shadow(c, 0, 0, 16, 5); person(c, 0, 0, 4, { t, up: true, s: 0.68, fx: 0.4 }); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(10, -34); c.quadraticCurveTo(x * 0.7, -70, x, y); c.stroke();
    c.save(); c.translate(x, y); c.rotate(0.35 + Math.sin(t * 1.5) * 0.16); tri(c, '#e8503f', [0, -28], [20, -4], [0, 26]); tri(c, '#ffc93d', [0, -28], [-20, -4], [0, 26]); tri(c, '#4fa3e0', [0, -4], [20, -4], [0, 26]); for (let i = 0; i < 4; i++) { const q = Math.sin(t * 5 - i) * 6; tri(c, BRIGHT[i], [q, 32 + i * 11], [q - 7, 28 + i * 11], [q - 7, 37 + i * 11]); tri(c, BRIGHT[i], [q, 32 + i * 11], [q + 7, 28 + i * 11], [q + 7, 37 + i * 11]); } c.restore();
  },
  trampoline(c, t) {
    shadow(c, 0, 2, 56, 11); for (const x of [-44, -16, 14, 40]) box(c, '#6d7583', x, -22, 5, 24, 2); const a = Math.abs(Math.sin(t * 2.6)), b = Math.abs(Math.sin(t * 2.6 + 1.5)); disc(c, '#2f6fae', 0, -24, 56, 14); disc(c, '#3b3f4a', 0, -25, 46, 10);
    person(c, -19, -22 - a * 58, 0, { t, up: a > 0.45, s: 0.6 }); person(c, 20, -22 - b * 46, 3, { t, up: b > 0.45, s: 0.6 });
  },
  scarecrow(c, t) {
    const on = Math.sin(t * 0.7) > -0.2, k = on ? Math.sin(t * 7) : 0; shadow(c, 0, 1, 24, 6); box(c, '#8c5a2d', -3, -34, 6, 35, 2); c.save(); c.translate(0, -30 - Math.abs(k) * 5); c.rotate(k * 0.13);
    line(c, '#8c5a2d', 5, [-34, -28 + k * 14], [0, -26], [34, -28 - k * 14]); box(c, '#4fa3e0', -15, -36, 30, 36, 7); line(c, '#4fa3e0', 11, [-24, -28 + k * 10], [-8, -27]); line(c, '#4fa3e0', 11, [24, -28 - k * 10], [8, -27]); box(c, '#ffc93d', 2, -16, 9, 9, 1); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(c, '#ffd75a', 2, [s * 34, -28 - s * k * 14], [s * 41, -34 + i * 6 - s * k * 14]);
    disc(c, '#f3d9a0', 0, -49, 14, 13); disc(c, '#3d2b20', -5, -50, 2); disc(c, '#3d2b20', 5, -50, 2); line(c, '#3d2b20', 2, [-5, -44], [0, -41.5], [5, -44]); disc(c, '#c98a2e', 0, -58, 21, 5.5); box(c, '#d9a03a', -11, -73, 22, 16, 6); c.restore();
  },
  parrot(c, t, o = {}) {
    const f = o.fly ? Math.sin(t * 22) : 0, nod = o.talk ? Math.sin(t * 16) * 2.5 : Math.sin(t * 1.5); if (!o.fly && !o.high) { shadow(c, 0, 1, 16, 4); box(c, '#8c5a2d', -2.5, -34, 5, 35, 2); box(c, '#a86f3b', -16, -36, 32, 5, 2); }
    c.save(); c.translate(0, o.high || o.fly ? 0 : -34); c.scale(o.dir || 1, 1); box(c, '#2f6fae', -11, -6, 7, 24, 3); box(c, '#e8503f', -9, -31, 19, 29, 9); c.save(); c.translate(-5, -22); c.rotate(f * 0.9 + (o.fly ? 0.9 : 0)); box(c, '#ffc93d', -6, -3, 10, 9, 4); box(c, '#4fa3e0', -7, 3, 11, 17, 5); c.restore();
    disc(c, '#e8503f', 5, -34 + nod, 9.5); disc(c, '#fff', 8, -35 + nod, 4.6); disc(c, '#2e221c', 9, -35 + nod, 1.8); c.fillStyle = '#3b3f4a'; c.beginPath(); c.moveTo(12, -39 + nod); c.quadraticCurveTo(22, -36 + nod, 16, -27 + nod); c.lineTo(11, -31 + nod); c.fill(); c.restore();
  },
  pony(c, t, o = {}) {
    const hop = o.run ? Math.abs(Math.sin(t * 9)) * 6 : 0; c.save(); c.scale((o.dir || 1) * 1.45, 1.45); c.translate(0, -hop); pony(c); c.restore();
    if (o.rider !== undefined) { head(c, (o.dir || 1) * -4, -72 - hop * 1.45, o.rider, 9); box(c, BRIGHT[o.rider % 6], (o.dir || 1) * -4 - 8, -64 - hop * 1.45, 16, 18, 6); }
  },
};
