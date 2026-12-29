// Vector icons for the goods and signs that version 1 did not have.
// Each paints around (0, 0) and is about 24 units across, like those in entities.js.

import { ICONS, TAU, rr } from './entities.js';

const E = (c, col, x, y, a, b = a, r = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };
const R = (c, col, x, y, w, h, r) => { c.fillStyle = col; rr(c, x, y, w, h, r); c.fill(); };
const L = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const P = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };

Object.assign(ICONS, {
  egg(c) { E(c, '#d9c3a3', 0, 1, 8.6, 10.6); E(c, '#fff3df', -0.6, 0.3, 7.6, 9.6); E(c, '#fff', -3, -3.5, 2, 3, 0.4); },
  cake(c) {
    R(c, '#c98a55', -11, -1, 22, 12, 3); R(c, '#ffe9c9', -11, 2.5, 22, 3, 0); R(c, '#ff9dbd', -11, -5, 22, 7, 3);
    c.fillStyle = '#ff9dbd'; for (const x of [-7.5, 0, 7.5]) { c.beginPath(); c.arc(x, 2, 2.8, 0, TAU); c.fill(); }
    R(c, '#ffc7da', -9, -4.4, 18, 2.4, 1.2); E(c, '#d6284a', 0, -7.6, 3.4); E(c, '#ff7d92', -0.9, -8.5, 1.1);
  },
  pie(c) { P(c, '#b9c4cc', [[-12, 2], [12, 2], [8.5, 10.5], [-8.5, 10.5]]); E(c, '#b86d24', 0, 1.5, 12.6, 5.6); E(c, '#e9a24a', 0, 0, 12, 6.2); E(c, '#d97f22', 0, -0.4, 8.6, 3.9); L(c, '#f7c884', 2.2, [[-6, -2.4], [5, 2.4]]); L(c, '#f7c884', 2.2, [[6, -2.4], [-5, 2.4]]); L(c, '#fff', 1.6, [[-3, -8], [-4, -11]]); L(c, '#fff', 1.6, [[3, -8], [4, -11]]); },
  pizza(c) { P(c, '#a8561f', [[-12, -6], [12, -6], [0, 13]]); P(c, '#ffd25e', [[-10, -5], [10, -5], [0, 11]]); R(c, '#d98b3c', -13, -10, 26, 6.5, 3.2); R(c, '#efb365', -11, -9.4, 22, 2.6, 1.3); for (const [x, y, r] of [[-4, -1, 2.7], [4, 0, 2.5], [0, 5.4, 2.1]]) { E(c, '#c9301f', x, y, r); E(c, '#ee5a45', x - 0.4, y - 0.4, r * 0.6); } E(c, '#4fa556', 0.4, -2.4, 1.5, 0.9, 0.5); E(c, '#4fa556', -2, 3, 1.4, 0.8, -0.6); },
  plank(c) { c.save(); c.rotate(-0.35); R(c, '#a86f3b', -13, -3, 26, 8, 2); R(c, '#dba767', -13, -4, 26, 6, 2); L(c, '#b67837', 1.2, [[-8, -1.4], [6, -1.4]]); c.restore(); },
  brick(c) { R(c, '#a93a2b', -9, -4, 18, 11, 2); R(c, '#d9674e', -9, -6, 18, 9, 2); R(c, '#ee8a70', -7, -5, 14, 2.4, 1); },
  corn(c) {
    E(c, '#e0a01c', 0, -1.5, 6, 11); E(c, '#ffd443', -0.6, -2, 5, 10);
    c.fillStyle = '#eab52c'; for (let j = 0; j < 5; j++) for (let i = -1; i < 2; i++) { c.beginPath(); c.arc(i * 3, -9 + j * 3.4, 1, 0, TAU); c.fill(); }
    c.fillStyle = '#4fa556'; c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(-12, 8, -8, -5); c.quadraticCurveTo(-4, 3, 0, 12); c.fill();
    c.fillStyle = '#74c96a'; c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(12, 8, 8, -5); c.quadraticCurveTo(4, 3, 0, 12); c.fill();
  },
  orange(c) { E(c, '#dd7413', 0, 1, 10.2); E(c, '#fb9a2c', -0.7, 0.2, 9); E(c, 'rgba(255,255,255,.55)', -4, -3, 2.4, 3, 0.6); c.fillStyle = '#4fa556'; c.beginPath(); c.moveTo(0, -8); c.quadraticCurveTo(3, -14.5, 10, -12); c.quadraticCurveTo(7, -6.5, 0, -8); c.fill(); },
  juice(c) { L(c, '#e8503f', 2.4, [[2, -4], [6, -13]]); P(c, '#d5e9f2', [[-8.5, -8], [8.5, -8], [6.5, 12], [-6.5, 12]]); P(c, '#fb9a2c', [[-7, -4], [7, -4], [5.4, 10.5], [-5.4, 10.5]]); P(c, '#ffc06a', [[-7, -4], [7, -4], [6.7, -1.4], [-6.7, -1.4]]); E(c, '#fb9a2c', -7.5, -8, 4.4); E(c, '#ffd79c', -7.5, -8, 2.8); },
  deed(c) { R(c, '#d9bd84', -9, -11, 18, 22, 2.5); R(c, '#fff4d8', -8, -11.5, 16, 21, 2); for (const y of [-7, -3.5, 0]) L(c, '#c9ab77', 1.6, [[-5, y], [5, y]]); E(c, '#d8503f', 3.6, 5.5, 3.8); E(c, '#f07a68', 3, 5, 1.8); },
  boat(c) { P(c, '#c8452f', [[-13, 2], [13, 1], [8, 10], [-9, 10]]); P(c, '#fff6e6', [[-13, 0], [13, -1], [12.4, 3], [-12.4, 4]]); R(c, '#3f8fb0', -7, -8, 10, 9, 2); R(c, '#d9f3ff', -5, -6, 6, 4, 1); R(c, '#7a5636', 5, -13, 2, 13, 1); P(c, '#ffc93d', [[7, -13], [13, -10], [7, -7]]); L(c, '#8fd0ea', 2, [[-13, 12.6], [13, 12.6]]); },
  truck(c) { R(c, '#a93a2b', -13, -3, 15, 9, 2); R(c, '#e8503f', 1, -8, 11, 14, 3); R(c, '#bfe6f5', 4.5, -5.5, 5.5, 5, 1.2); E(c, '#3b3f4a', -7, 7, 3.6); E(c, '#3b3f4a', 6.5, 7, 3.6); E(c, '#dfe3e8', -7, 7, 1.5); E(c, '#dfe3e8', 6.5, 7, 1.5); },
  bus(c) { R(c, '#cf8f0d', -13, -7, 26, 14, 3.5); R(c, '#ffc93d', -13, -8, 26, 12, 3.5); for (const x of [-10.5, -4, 2.5]) R(c, '#bfe6f5', x, -5.5, 5, 5, 1); R(c, '#bfe6f5', 9, -5.5, 3, 6, 1); R(c, '#e8503f', -13, 1.5, 26, 1.8, 0); E(c, '#3b3f4a', -7, 7, 3.2); E(c, '#3b3f4a', 7, 7, 3.2); E(c, '#dfe3e8', -7, 7, 1.4); E(c, '#dfe3e8', 7, 7, 1.4); },
  goldfish(c) { c.save(); c.scale(-1, 1); E(c, '#d99a22', 1, 1, 10.5, 6.8); E(c, '#ffc93d', 1, 0, 10.5, 6.4); P(c, '#ffb02e', [[-8, 0], [-15, -7], [-15, 7]]); E(c, '#fff0b0', 3, -2.6, 5, 2); E(c, '#5b3a2a', 7, -1, 1.5); c.restore(); P(c, '#fff', [[8, -12], [9.4, -8.6], [13, -8], [9.4, -7], [8, -3.6], [6.8, -7], [3, -8], [6.8, -8.6]]); },
  bottle(c) { c.save(); c.rotate(0.5); R(c, '#7cc7b0', -6, -5, 12, 18, 5); R(c, '#a9e0cf', -4, -3, 3, 13, 1.5); R(c, '#7cc7b0', -2.6, -12, 5.2, 9, 2); R(c, '#a5753f', -2.6, -15, 5.2, 5, 1.6); R(c, '#fff6e0', -2, -1, 6, 11, 1.5); L(c, '#c98a4c', 1, [[-0.4, 2], [2.6, 2]]); L(c, '#c98a4c', 1, [[-0.4, 5], [2.6, 5]]); c.restore(); },
  boot(c) { R(c, '#5d4632', -7, -13, 11, 20, 3); R(c, '#5d4632', -7, 1, 19, 9, 4.5); R(c, '#7d6046', -7, -13, 11, 5, 2); R(c, '#3f2f22', -8, 8, 21, 4, 1.6); L(c, '#d9c4a0', 1.3, [[-1, -5], [4, -4]]); L(c, '#d9c4a0', 1.3, [[-1, -1], [4, 0]]); },
  starfish(c) { c.fillStyle = '#ff8a5c'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5.6 : 13.5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r + 1); } c.closePath(); c.fill(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; E(c, '#ffd0b5', Math.cos(a) * 6.5, Math.sin(a) * 6.5 + 1, 1.5); } E(c, '#ffd0b5', 0, 1, 1.7); },
  pearl(c) { E(c, '#d98ba0', 0, 7, 13, 6.5); E(c, '#f3b6c4', 0, 5, 12, 5.4); E(c, '#d9dfe8', 0, -1, 7.4); E(c, '#fff', -0.6, -2, 6.4); E(c, '#eef4ff', -2.6, -4, 2.2); },
  key(c) { c.strokeStyle = '#a5753f'; c.lineWidth = 3.6; c.beginPath(); c.arc(-6, -5, 5, 0, TAU); c.stroke(); L(c, '#a5753f', 3.6, [[-2.5, -1.5], [10, 11]]); L(c, '#a5753f', 3, [[7, 8], [10.5, 4.5]]); L(c, '#a5753f', 3, [[3.6, 4.6], [6.6, 1.6]]); },
  tractor(c) { R(c, '#e8503f', -9, -4, 20, 8, 2.5); R(c, '#a93a2b', -9, 1, 20, 3, 1); R(c, '#e8503f', -9, -9, 9, 8, 2); L(c, '#3b3f4a', 1.8, [[-9, -13], [-9, -6]]); L(c, '#3b3f4a', 1.8, [[0, -13], [0, -6]]); R(c, '#a93a2b', -12, -14, 15, 3, 1.5); L(c, '#6d7583', 2.2, [[7, -10], [7, -4]]); E(c, '#3b3f4a', -5, 5, 7); E(c, '#ffd34d', -5, 5, 3.4); E(c, '#3b3f4a', 8, 7.5, 4.4); E(c, '#ffd34d', 8, 7.5, 2); },
  net(c) { c.strokeStyle = '#8c5a2d'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(0, -5, 10, 4, 0, 0, TAU); c.stroke(); c.strokeStyle = '#4b7f96'; c.lineWidth = 1.5; c.beginPath(); for (const x of [-9, -4.5, 0, 4.5, 9]) { c.moveTo(x, -3); c.quadraticCurveTo(x * 0.9, 8, 0, 12); } for (const y of [1, 5, 9]) { c.moveTo(-10 + y * 0.6, y - 1); c.quadraticCurveTo(0, y + 3, 10 - y * 0.6, y - 1); } c.stroke(); E(c, '#5fb7cd', 0, 4, 4.6, 2.8); E(c, '#d9f1f5', -1, 4.6, 2.6, 1.3); },
  trophy(c) { c.strokeStyle = '#d6930f'; c.lineWidth = 2.6; c.beginPath(); c.arc(-7, -5, 4, 1.2, 5); c.stroke(); c.beginPath(); c.arc(7, -5, 4, -1.9, 1.9); c.stroke(); P(c, '#d6930f', [[-8, -11], [8, -11], [5, 1], [1.8, 4], [1.8, 8], [-1.8, 8], [-1.8, 4], [-5, 1]]); P(c, '#ffd042', [[-7, -10.5], [4, -10.5], [2, 0], [0, 2], [-4, 0]]); R(c, '#8f5a27', -6, 7.5, 12, 4, 1.5); },

  tortilla(c) { E(c, '#b97a35', 0, 4, 12, 6.4); E(c, '#f0cf8a', 0, 2.6, 12, 6.4); E(c, '#d9a550', 0, 0.8, 11.6, 6.2); E(c, '#ffe6ab', 0, -0.8, 11.6, 6.2); for (const [x, y] of [[-5, -2], [3, -3.4], [6, 0], [-1, 1.6], [-7, 1]]) E(c, '#d99a48', x, y, 1.7, 1); },
  cheese(c) { P(c, '#d99318', [[-11, 0], [11, -7], [11, 8], [-11, 10]]); P(c, '#ffc93d', [[-11, 0], [11, -3], [11, 7], [-11, 9]]); P(c, '#ffe07a', [[-11, 0], [5, -10], [11, -6], [11, -3]]); E(c, '#e6a416', -4, 4.4, 2.6); E(c, '#e6a416', 5, 1.4, 2); E(c, '#e6a416', 3, 6, 1.4); },
  chili(c) { c.fillStyle = '#b3201d'; c.beginPath(); c.moveTo(-8, -7); c.quadraticCurveTo(1, -11, 3, -2); c.quadraticCurveTo(5, 7, 11, 10); c.quadraticCurveTo(-3, 13, -7, 2); c.closePath(); c.fill(); c.fillStyle = '#ee3f30'; c.beginPath(); c.moveTo(-7, -6.4); c.quadraticCurveTo(0, -9.6, 1.8, -2); c.quadraticCurveTo(3.4, 6, 8, 9); c.quadraticCurveTo(-3, 10.4, -6, 1.4); c.closePath(); c.fill(); E(c, 'rgba(255,255,255,.55)', -3.6, -3, 1.2, 3, -0.3); c.lineCap = 'round'; c.strokeStyle = '#4fa556'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-6, -7); c.quadraticCurveTo(-6, -11, -10, -12); c.stroke(); },
  lime(c) { E(c, '#4c9a2a', 0, 1, 10.6, 9.4); E(c, '#8fd14a', -0.7, 0.2, 9.4, 8.2); E(c, '#d9f59a', 0.6, 1, 6.4, 5.6); c.strokeStyle = '#8fd14a'; c.lineWidth = 1.3; c.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.moveTo(0.6 - Math.cos(a) * 6, 1 - Math.sin(a) * 5.2); c.lineTo(0.6 + Math.cos(a) * 6, 1 + Math.sin(a) * 5.2); } c.stroke(); },
  fish(c) { P(c, '#2f7f96', [[5, 0], [13, -7], [11, 0], [13, 7]]); E(c, '#2f7f96', -1.5, 0.6, 10, 6.8); E(c, '#5fb7cd', -1.8, -0.2, 9, 5.6); E(c, '#d9f1f5', -2, 2.4, 7.4, 2.6); P(c, '#2f7f96', [[-3, -5.4], [4, -4.6], [2, -9.4]]); E(c, '#fff', -7, -1.4, 2); E(c, '#2e221c', -7.3, -1.4, 1.1); },
  grill(c) { E(c, '#b9c4cc', 0, 5, 12.6, 5.6); E(c, '#fff', 0, 4, 12, 5.2); E(c, '#a8561f', -1, 1, 8.6, 4.8); E(c, '#e08a3c', -1.2, 0.2, 8, 4.2); P(c, '#c9702a', [[5, 0], [11, -4], [11, 4]]); for (const x of [-5, -1.4, 2.2]) L(c, '#7a3a14', 1.6, [[x + 1, -2.6], [x - 1, 3]]); E(c, '#d9f59a', 7, 6.4, 3, 2); L(c, '#fff', 1.7, [[-4, -7], [-3, -11]]); L(c, '#fff', 1.7, [[3, -7], [4, -11]]); },
  mill(c) { P(c, '#a86f3b', [[-3, -2], [3, -2], [6, 12], [-6, 12]]); c.save(); c.translate(0, -3); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); R(c, '#fff6e0', -2, -10, 5, 9, 1.5); L(c, '#d9a05f', 1.4, [[-2, 0], [-2, -10]]); } c.restore(); E(c, '#e8503f', 0, -3, 2.4); },
  pony(c) { P(c, '#7a4a22', [[-9, 11], [-7, -3], [0, -11], [3, -11], [2, -7], [10, 0], [8, 5], [1, 3], [3, 11]]); P(c, '#b97a3a', [[-6, 11], [-4.6, -2], [1, -8], [8.6, 0.6], [7, 3.6], [0, 1], [1, 11]]); L(c, '#4a2f1a', 3, [[-1, -10], [-7, -3], [-8, 5]]); E(c, '#2e221c', 2.6, -3.4, 1.2); },
  plot(c) { R(c, '#8c5a2d', -12, -7, 24, 16, 4); R(c, '#c9955a', -10, -5, 20, 12, 3); L(c, '#fff', 3.4, [[0, -3], [0, 5]]); L(c, '#fff', 3.4, [[-4, 1], [4, 1]]); },
  sun(c) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; L(c, '#f5a623', 2.6, [[Math.cos(a) * 9, Math.sin(a) * 9], [Math.cos(a) * 12, Math.sin(a) * 12]]); } E(c, '#ffc93d', 0, 0, 7); E(c, '#ffe58a', -1.6, -1.6, 3.4); },
  wind(c) { c.lineCap = 'round'; c.lineWidth = 2.8; c.strokeStyle = '#5b9fc0'; c.beginPath(); c.moveTo(-11, -4); c.lineTo(4, -4); c.arc(4, -7.5, 3.5, Math.PI / 2, -Math.PI * 0.8, true); c.moveTo(-11, 1.5); c.lineTo(9, 1.5); c.moveTo(-8, 7); c.lineTo(3, 7); c.arc(3, 10, 3, -Math.PI / 2, Math.PI * 0.7); c.stroke(); },
  camera(c) { c.fillStyle = '#5b6b7d'; rr(c, -12, -7, 24, 17, 4); c.fill(); rr(c, -5, -11, 10, 6, 2); c.fill(); c.fillStyle = '#e9f3fa'; c.beginPath(); c.arc(0, 1.5, 6, 0, 7); c.fill(); c.fillStyle = '#3f8fe0'; c.beginPath(); c.arc(0, 1.5, 3.8, 0, 7); c.fill(); c.fillStyle = '#ffc93d'; c.beginPath(); c.arc(8.5, -3.5, 1.7, 0, 7); c.fill(); },
  register(c) { c.fillStyle = '#e8872e'; rr(c, -11, -1, 22, 12, 3); c.fill(); c.fillStyle = '#ffc93d'; rr(c, -8, -4, 16, 10, 2); c.fill(); c.fillStyle = '#2f9e55'; rr(c, -7, -12, 14, 7, 2); c.fill(); c.fillStyle = '#fff'; for (const x of [-5, 0, 5]) { c.beginPath(); c.arc(x, 1.5, 1.5, 0, 7); c.fill(); } c.fillRect(-3, 7.5, 6, 1.6); },
  rain(c) { cloud(c, '#8aa3b8', '#b6c9d9'); for (const x of [-6, 0, 6]) L(c, '#3f8fe0', 2.4, [[x + 1, 6], [x - 1, 11]]); },
  storm(c) { cloud(c, '#4d5c74', '#74849d'); P(c, '#ffc93d', [[1, 2], [-5, 9], [-1, 9], [-3, 14], [5, 6.4], [1, 6.4], [4, 2]]); },
  rod(c) { L(c, '#7a5636', 2.8, [[-10, 11], [6, -10]]); L(c, '#6d7583', 1.2, [[6, -10], [9, 2]]); E(c, '#e8412f', 9, 4, 3.4); E(c, '#fff', 9, 5.4, 3, 1.6); },
  ice(c) { P(c, '#6fb9d9', [[-10, -5], [0, -10], [10, -5], [10, 7], [0, 12], [-10, 7]]); P(c, '#d9f3ff', [[-10, -5], [0, -10], [10, -5], [0, 0]]); P(c, '#a5dcf2', [[-10, -5], [0, 0], [0, 12], [-10, 7]]); L(c, '#fff', 1.8, [[-7, -1], [-7, 4]]); },
  card(c) { R(c, '#c9ab77', -12, -8, 24, 17, 2.5); R(c, '#fffaf0', -12, -9, 24, 17, 2.5); R(c, '#8fd0ea', -10, -7, 11, 8, 1); P(c, '#6cc04a', [[-10, 1], [-6, -3], [-2, 0], [1, -2], [1, 1]]); R(c, '#e8503f', 5, -7, 5, 6, 0.8); L(c, '#c9ab77', 1.4, [[-9, 5], [0, 5]]); L(c, '#c9ab77', 1.4, [[4, 3], [10, 3]]); },
  gift(c) { R(c, '#a93a2b', -10, -3, 20, 14, 2.5); R(c, '#e8503f', -11, -6, 22, 7, 2); R(c, '#ffc93d', -2, -6, 4, 17, 0); E(c, '#ffc93d', -4.4, -8.6, 4.4, 2.8, 0.5); E(c, '#ffc93d', 4.4, -8.6, 4.4, 2.8, -0.5); },

  /* Signs used by the business cards. */
  pan(c) { R(c, '#6d7583', 6, -2, 9, 3.6, 1.8); E(c, '#4d5563', -2, 1, 10, 8.5); E(c, '#788291', -2, 0, 8, 6.5); E(c, '#fff', -3, 0, 5, 4); E(c, '#ffc93d', -3, -0.4, 2.2); },
  basket(c) { c.strokeStyle = '#a5672c'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, -2, 8, Math.PI, 0); c.stroke(); P(c, '#c58446', [[-12, -2], [12, -2], [9, 11], [-9, 11]]); R(c, '#e0a565', -12.5, -4, 25, 5, 2.5); L(c, '#a5672c', 1.6, [[-4, 3], [-3, 9]]); L(c, '#a5672c', 1.6, [[4, 3], [3, 9]]); },
  star(c) { c.fillStyle = '#e39a14'; star(c, 0, 0.8, 11.5); c.fillStyle = '#ffc93d'; star(c, 0, -0.2, 10); },
  starOff(c) { c.fillStyle = '#ddcfb3'; star(c, 0, 0, 10.5); },
  tag(c) { P(c, '#c94a38', [[-11, 0], [-3, -9], [10, -9], [10, 9], [-3, 9]]); P(c, '#ee6a55', [[-10, 0], [-2.6, -8], [9, -8], [9, 7], [-2.6, 7]]); E(c, '#fff', -4.6, 0, 2.2); L(c, '#fff', 2, [[2, -3.5], [6, -3.5]]); L(c, '#fff', 2, [[2, 2.5], [6, 2.5]]); },
  clock(c) { E(c, '#d0752a', 0, 0, 11); E(c, '#fff', 0, 0, 8.6); L(c, '#4a3526', 2.2, [[0, 0], [0, -5.4]]); L(c, '#4a3526', 2.2, [[0, 0], [4, 2]]); },
  noshelf(c) { R(c, '#a86f3b', -11, -6, 22, 15, 3); R(c, '#e9cfa4', -9, -4, 18, 7, 2); L(c, '#e8412f', 3.6, [[-9, -9], [9, 9]]); },
  zzz(c) { c.strokeStyle = '#5b7fc4'; c.lineWidth = 2.6; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-9, -1); c.lineTo(0, -1); c.lineTo(-9, 9); c.lineTo(0, 9); c.moveTo(3, -10); c.lineTo(9, -10); c.lineTo(3, -3); c.lineTo(9, -3); c.stroke(); },
  smile(c) { face(c, '#5fc873', 1); },
  meh(c) { face(c, '#ffc93d', 0); },
  frown(c) { face(c, '#f08a5d', -1); },
  auto(c) { for (const x of [-7, 0, 7]) E(c, '#7d6450', x, 0, 2.6); },
  news(c) { R(c, '#b9ab90', -10, -9, 21, 19, 3); R(c, '#fffaf0', -11, -10, 21, 19, 3); R(c, '#4a3526', -8, -7, 15, 3.4, 1); R(c, '#8fb7d6', -8, -1.5, 6.5, 7, 1); for (const y of [-0.5, 2.5, 5.5]) L(c, '#8a7a66', 1.5, [[1, y], [6.5, y]]); },
  bank(c) { P(c, '#6f7bb0', [[-12, -4], [0, -12], [12, -4]]); R(c, '#6f7bb0', -12, 8, 24, 3.6, 1); for (const x of [-9, -2, 5]) R(c, '#a9b3dd', x, -2.6, 4, 10, 1); E(c, '#ffd042', 0, -6.8, 1.9); },
  board(c) { R(c, '#8c5a2d', -11, -10, 22, 19, 3); R(c, '#fff6e0', -9, -8, 18, 15, 2); R(c, '#35b35c', -6.5, -1, 3.4, 6, 1); R(c, '#ffc93d', -1.6, -5, 3.4, 10, 1); R(c, '#e8503f', 3.3, 1, 3.4, 4, 1); },
  flower(c) { R(c, '#4f9a48', -1.4, 0, 2.8, 12, 1.4); E(c, '#6abf58', 4, 7, 4.4, 2.4); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; E(c, i % 2 ? '#f0607f' : '#ff8fa8', Math.cos(a) * 5.4, -4 + Math.sin(a) * 5.4, 4); } E(c, '#ffc93d', 0, -4, 3.6); },
  book(c) { R(c, '#8f3a3a', -11, -9, 22, 19, 3); R(c, '#fff6e0', -9, -8, 8.4, 16, 1.5); R(c, '#fff6e0', 0.6, -8, 8.4, 16, 1.5); star(c, 4.8, -1, 4); c.fillStyle = '#ffb01f'; c.fill(); for (const y of [-5, -1, 3]) R(c, '#c9b48a', -7, y, 5, 1.6, 0.8); },
  house(c) { R(c, '#fff1d6', -8, -3, 16, 12, 2); c.fillStyle = '#d95a45'; c.beginPath(); c.moveTo(-12, -1); c.lineTo(0, -11.5); c.lineTo(12, -1); c.closePath(); c.fill(); R(c, '#8c5a2d', -2.6, 2, 5.2, 7, 1); R(c, '#ffd75e', 3.8, 0, 3, 3, 0.6); R(c, '#ffd75e', -6.8, 0, 3, 3, 0.6); },
  flag(c) { R(c, '#8c5a2d', -9, -12, 3, 23, 1.5); c.fillStyle = '#4fa3e0'; c.beginPath(); c.moveTo(-6, -11); c.lineTo(11, -6); c.lineTo(-6, 0); c.closePath(); c.fill(); E(c, '#fff', -1, -6, 2.2, 2.2); },
  moon(c) { E(c, '#ffd75e', 0, 0, 10); c.globalCompositeOperation = 'destination-out'; E(c, '#000', 5, -3, 8.6); c.globalCompositeOperation = 'source-over'; },
  receipt(c) { c.fillStyle = '#fffdf2'; c.strokeStyle = '#b99a63'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-8, -11); c.lineTo(8, -11); c.lineTo(8, 10); for (let i = 0; i < 4; i++) { c.lineTo(6 - i * 4, 7); c.lineTo(4 - i * 4, 10); } c.closePath(); c.fill(); c.stroke(); for (const y of [-7, -3, 1]) R(c, y > 0 ? '#2f9e55' : '#a89268', -5, y, y > 0 ? 6 : 10, 2, 1); },
  ribbon(c) { c.fillStyle = '#2f6fae'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 1, 2); c.lineTo(d * 8, 12); c.lineTo(d * 4, 11.4); c.lineTo(d * 2, 14); c.closePath(); c.fill(); } for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; E(c, i % 2 ? '#5aa7e8' : '#3f86cc', Math.cos(a) * 6.4, -3 + Math.sin(a) * 6.4, 3.4); } E(c, '#fff6e0', 0, -3, 6); star(c, 0, -3, 4.4); c.fillStyle = '#ffb01f'; c.fill(); },
  boots(c) { R(c, '#8f5a27', -8, -10, 9, 15, 3); R(c, '#8f5a27', -8, 1, 17, 8, 4); R(c, '#5e3a18', -8, 7, 17, 3, 1.5); },
  hand(c) { E(c, '#f3c398', 0, 3, 7.5, 7); for (const [x, y] of [[-6, -4], [-2, -8], [2.4, -8], [6.4, -5]]) R(c, '#f3c398', x - 1.8, y, 3.6, 10, 1.8); },
});

function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.5 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.lineJoin = 'round'; c.fill(); }
function face(c, col, k) {
  E(c, 'rgba(74,53,38,.25)', 0, 1, 11); E(c, col, 0, 0, 10.6); E(c, '#4a3526', -3.8, -2.4, 1.6, 2.1); E(c, '#4a3526', 3.8, -2.4, 1.6, 2.1);
  c.strokeStyle = '#4a3526'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
  if (k > 0) c.arc(0, 1, 5, 0.25, Math.PI - 0.25); else if (k < 0) c.arc(0, 8, 4.6, Math.PI * 1.2, Math.PI * 1.8); else { c.moveTo(-4, 4.4); c.lineTo(4, 4.4); } c.stroke();
}
function cloud(c, a, b) { E(c, a, -6, -1, 6.4, 5); E(c, a, 6, -1, 6.4, 5); E(c, a, 0, -4, 7.4, 6); E(c, b, -1, -5, 5.6, 4); E(c, b, -6, -2, 4, 3); }
