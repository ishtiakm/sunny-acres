// Vector icons for the goods and signs introduced after the first farm.
// Each paints around (0, 0) and is about 24 units across, like those in entities.js.

import { ICONS, TAU, rr } from './entities.js';

const E = (c, col, x, y, a, b = a, r = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };
const R = (c, col, x, y, w, h, r) => { c.fillStyle = col; rr(c, x, y, w, h, r); c.fill(); };
const L = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const P = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };

Object.assign(ICONS, {
  corn(c) {
    E(c, '#e0a01c', 0, -1.5, 6, 11); E(c, '#ffd443', -0.6, -2, 5, 10);
    c.fillStyle = '#eab52c'; for (let j = 0; j < 5; j++) for (let i = -1; i < 2; i++) { c.beginPath(); c.arc(i * 3, -9 + j * 3.4, 1, 0, TAU); c.fill(); }
    c.fillStyle = '#4fa556'; c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(-12, 8, -8, -5); c.quadraticCurveTo(-4, 3, 0, 12); c.fill();
    c.fillStyle = '#74c96a'; c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(12, 8, 8, -5); c.quadraticCurveTo(4, 3, 0, 12); c.fill();
  },
  egg(c) { E(c, '#d9c3a3', 0, 1, 8.6, 10.6); E(c, '#fff3df', -0.6, 0.3, 7.6, 9.6); E(c, '#fff', -3, -3.5, 2, 3, 0.4); },
  popcorn(c) {
    for (const [x, y] of [[-6, -6], [0, -8.5], [6, -6], [-3, -4], [3, -4]]) { E(c, '#f0cf73', x, y + 0.8, 4.4); E(c, '#fff8df', x, y, 4); }
    P(c, '#fff', [[-9.5, -3], [9.5, -3], [7, 11.5], [-7, 11.5]]);
    P(c, '#e8503f', [[-9.5, -3], [-5.4, -3], [-4, 11.5], [-7, 11.5]]); P(c, '#e8503f', [[-2, -3], [2, -3], [1.4, 11.5], [-1.4, 11.5]]); P(c, '#e8503f', [[5.4, -3], [9.5, -3], [7, 11.5], [4, 11.5]]);
  },
  carrot(c) {
    L(c, '#4fa556', 3, [[0, -5], [-5, -12]]); L(c, '#74c96a', 3, [[0, -5], [0, -13]]); L(c, '#4fa556', 3, [[0, -5], [5, -12]]);
    c.fillStyle = '#d96a18'; c.beginPath(); c.moveTo(-6.5, -5); c.quadraticCurveTo(0, -8.5, 6.5, -5); c.quadraticCurveTo(5, 6, 0, 13); c.quadraticCurveTo(-5, 6, -6.5, -5); c.fill();
    c.fillStyle = '#f78a2e'; c.beginPath(); c.moveTo(-5.5, -5); c.quadraticCurveTo(-1, -7.5, 4, -5); c.quadraticCurveTo(2.5, 5, -0.5, 11); c.quadraticCurveTo(-4.5, 5, -5.5, -5); c.fill();
    L(c, '#d96a18', 1.4, [[-4, 0], [-0.5, 0.6]]); L(c, '#d96a18', 1.4, [[1, 4], [3, 3.6]]);
  },
  cake(c) {
    R(c, '#c98a55', -11, -1, 22, 12, 3); R(c, '#ffe9c9', -11, 2.5, 22, 3, 0); R(c, '#ff9dbd', -11, -5, 22, 7, 3);
    c.fillStyle = '#ff9dbd'; for (const x of [-7.5, 0, 7.5]) { c.beginPath(); c.arc(x, 2, 2.8, 0, TAU); c.fill(); }
    R(c, '#ffc7da', -9, -4.4, 18, 2.4, 1.2); E(c, '#d6284a', 0, -7.6, 3.4); E(c, '#ff7d92', -0.9, -8.5, 1.1);
  },
  strawberry(c) {
    c.fillStyle = '#c4203b'; c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(-13, 3, -11, -7, 0, -5); c.bezierCurveTo(11, -7, 13, 3, 0, 12); c.fill();
    c.fillStyle = '#f0435a'; c.beginPath(); c.moveTo(-0.6, 10); c.bezierCurveTo(-11, 2, -9.5, -6, -0.5, -4); c.bezierCurveTo(8.5, -6, 10, 2, -0.6, 10); c.fill();
    c.fillStyle = '#ffe08a'; for (const [x, y] of [[-5, -1], [0, -0.5], [5, -1], [-3, 3.5], [3, 3.5], [0, 7]]) { c.beginPath(); c.ellipse(x, y, 0.8, 1.2, 0, 0, TAU); c.fill(); }
    P(c, '#4fa556', [[-8, -7], [-3, -7.5], [0, -11.5], [3, -7.5], [8, -7], [3.5, -3], [0, -4.5], [-3.5, -3]]);
  },
  jam(c) { R(c, '#a9182f', -8.5, -4, 17, 16, 4.5); R(c, '#e0334f', -7.2, -2.6, 14.4, 13, 3.5); R(c, '#fff6e6', -5.5, 0.5, 11, 7, 1.5); E(c, '#e0334f', 0, 4, 2.4); R(c, '#f2e2c4', -9, -10, 18, 6.5, 2.2); R(c, '#e8503f', -9, -7, 18, 2.2, 0); },
  orange(c) { E(c, '#dd7413', 0, 1, 10.2); E(c, '#fb9a2c', -0.7, 0.2, 9); E(c, 'rgba(255,255,255,.55)', -4, -3, 2.4, 3, 0.6); c.fillStyle = '#4fa556'; c.beginPath(); c.moveTo(0, -8); c.quadraticCurveTo(3, -14.5, 10, -12); c.quadraticCurveTo(7, -6.5, 0, -8); c.fill(); },
  juice(c) { L(c, '#e8503f', 2.4, [[2, -4], [6, -13]]); P(c, '#d5e9f2', [[-8.5, -8], [8.5, -8], [6.5, 12], [-6.5, 12]]); P(c, '#fb9a2c', [[-7, -4], [7, -4], [5.4, 10.5], [-5.4, 10.5]]); P(c, '#ffc06a', [[-7, -4], [7, -4], [6.7, -1.4], [-6.7, -1.4]]); E(c, '#fb9a2c', -7.5, -8, 4.4); E(c, '#ffd79c', -7.5, -8, 2.8); },
  grape(c) {
    L(c, '#7a5230', 2.2, [[0, -8], [1, -13]]);
    for (const [x, y] of [[-6, -5], [0, -6], [6, -5], [-3.4, 0], [3.4, 0], [-1, 5], [4, 4.6], [0.5, 9.5]]) { E(c, '#5c2f91', x, y, 4.2); E(c, '#8b55cc', x - 0.7, y - 0.7, 3.2); E(c, '#c9a6ee', x - 1.5, y - 1.6, 1); }
    c.fillStyle = '#6cc04a'; c.beginPath(); c.moveTo(1, -9); c.quadraticCurveTo(5, -15, 11, -11); c.quadraticCurveTo(8, -6, 1, -9); c.fill();
  },
  pumpkin(c) { R(c, '#5d8a3a', -1.8, -12, 3.8, 6, 1.5); E(c, '#d3680f', 0, 2, 12, 9); E(c, '#f08522', -5.5, 2, 5.6, 8.4); E(c, '#f08522', 5.5, 2, 5.6, 8.4); E(c, '#ff9e3d', 0, 2, 4.6, 8.8); E(c, 'rgba(255,255,255,.4)', -6.5, -1.5, 1.6, 2.8, 0.4); },
  honey(c) { R(c, '#c98208', -8.5, -5, 17, 17, 5.5); R(c, '#ffbe2e', -7.2, -3.6, 14.4, 14, 4.5); E(c, 'rgba(255,255,255,.5)', -4.4, 0, 1.4, 3.6); R(c, '#fff6e6', -4, 2, 8, 5.5, 1.5); E(c, '#e8a10e', 0, 4.8, 1.8); R(c, '#8f5a27', -9, -10, 18, 5.5, 2.2); },
  pie(c) { P(c, '#b9c4cc', [[-12, 2], [12, 2], [8.5, 10.5], [-8.5, 10.5]]); E(c, '#b86d24', 0, 1.5, 12.6, 5.6); E(c, '#e9a24a', 0, 0, 12, 6.2); E(c, '#d97f22', 0, -0.4, 8.6, 3.9); L(c, '#f7c884', 2.2, [[-6, -2.4], [5, 2.4]]); L(c, '#f7c884', 2.2, [[6, -2.4], [-5, 2.4]]); L(c, '#fff', 1.6, [[-3, -8], [-4, -11]]); L(c, '#fff', 1.6, [[3, -8], [4, -11]]); },
  coffee(c) { for (const [x, y, r] of [[-4.5, 3, -0.5], [4.5, -3, -0.5]]) { E(c, '#4c2c1a', x, y, 5.4, 7.6, r); E(c, '#7d4c2e', x - 0.6, y - 0.6, 4.4, 6.5, r); L(c, '#4c2c1a', 1.8, [[x + 2.4, y - 4.6], [x, y], [x - 2.4, y + 4.6]]); } },
  latte(c) { c.strokeStyle = '#e4d6c4'; c.lineWidth = 3; c.beginPath(); c.arc(9, 2, 4.2, -1.4, 1.6); c.stroke(); P(c, '#d9c8b2', [[-10, -5], [9, -5], [6.5, 11], [-7.5, 11]]); P(c, '#fffaf0', [[-10, -5], [8, -5], [5.5, 10], [-6.5, 10]]); E(c, '#d9c8b2', -0.5, -5, 9.6, 3.6); E(c, '#b98250', -0.5, -5, 8, 2.7); E(c, '#fff0dc', -0.5, -5, 3.4, 1.3); L(c, '#fff', 1.7, [[-4, -10], [-3, -13]]); L(c, '#fff', 1.7, [[3, -10], [4, -13]]); },
  water(c) { c.strokeStyle = '#8c97a3'; c.lineWidth = 2; c.beginPath(); c.arc(0, -3, 8.5, Math.PI, 0); c.stroke(); P(c, '#8c97a3', [[-10, -3], [10, -3], [7.5, 11.5], [-7.5, 11.5]]); P(c, '#b9c4ce', [[-8.6, -2], [5, -2], [3.6, 10.4], [-6.6, 10.4]]); E(c, '#8c97a3', 0, -3, 10, 3.6); E(c, '#4fb7ea', 0, -3, 8.4, 2.7); E(c, '#b8e6fb', -2.5, -3.5, 3, 0.8); },
  manager(c) { E(c, '#f3c398', 0, 2, 8); E(c, '#4a3526', -3, 3, 1.2); E(c, '#4a3526', 3, 3, 1.2); R(c, '#3a4a68', -10, -5.5, 20, 3.4, 1.7); R(c, '#4c6190', -6.5, -12, 13, 8, 2.5); R(c, '#ffc93d', -6.5, -7, 13, 2.2, 0); },
  deed(c) { R(c, '#d9bd84', -9, -11, 18, 22, 2.5); R(c, '#fff4d8', -8, -11.5, 16, 21, 2); for (const y of [-7, -3.5, 0]) L(c, '#c9ab77', 1.6, [[-5, y], [5, y]]); E(c, '#d8503f', 3.6, 5.5, 3.8); E(c, '#f07a68', 3, 5, 1.8); },
  truck(c) { R(c, '#a93a2b', -13, -3, 15, 9, 2); R(c, '#e8503f', 1, -8, 11, 14, 3); R(c, '#bfe6f5', 4.5, -5.5, 5.5, 5, 1.2); E(c, '#3b3f4a', -7, 7, 3.6); E(c, '#3b3f4a', 6.5, 7, 3.6); E(c, '#dfe3e8', -7, 7, 1.5); E(c, '#dfe3e8', 6.5, 7, 1.5); },
  bus(c) { R(c, '#e6a416', -13, -8, 26, 14, 3.5); R(c, '#ffc93d', -13, -9, 26, 12, 3.5); for (const x of [-10, -3.5, 3]) R(c, '#bfe6f5', x, -6.5, 5, 5, 1); E(c, '#3b3f4a', -7, 7, 3.4); E(c, '#3b3f4a', 7, 7, 3.4); },
  trophy(c) { c.strokeStyle = '#d6930f'; c.lineWidth = 2.6; c.beginPath(); c.arc(-7, -5, 4, 1.2, 5); c.stroke(); c.beginPath(); c.arc(7, -5, 4, -1.9, 1.9); c.stroke(); P(c, '#d6930f', [[-8, -11], [8, -11], [5, 1], [1.8, 4], [1.8, 8], [-1.8, 8], [-1.8, 4], [-5, 1]]); P(c, '#ffd042', [[-7, -10.5], [4, -10.5], [2, 0], [0, 2], [-4, 0]]); R(c, '#8f5a27', -6, 7.5, 12, 4, 1.5); },
});
