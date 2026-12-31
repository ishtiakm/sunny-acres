// A hand now and then: about once a minute somebody close by waves and can use the owner of the place. It takes a few seconds,
// it brings a tip and a high five, and nothing is lost when nobody comes: after a while the team does it alone.

import { TAU, box, clamp, disc, dist, drawIcon, elastic, pick, rand, shadow } from './entities.js';
import { HAND } from './rules.js';
import { BAY } from './sea.js';
import { HALL } from './restaurant.js';

const DOOR = { x: 1150, y: 1050 };        // the way out of the market
/** Where the cake waits: at the end of the counter. */
const CAKE = { x: 3972, y: 418 };
const line = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
/** Moves something that is not a person. */
const glide = (o, to, v) => { const d = dist(o.x, o.y, to.x, to.y); o.s = d > 2 ? 1 : 0; if (d < 0.5) return true; const k = Math.min(1, v / d); if (Math.abs(to.x - o.x) > 1) o.d = to.x > o.x ? 1 : -1; o.x += (to.x - o.x) * k; o.y += (to.y - o.y) * k; return k === 1; };
const front = (s) => ({ x: s.x, y: s.y + 62 });

/* Every kind: `find` looks for a place close to the player, or says null. `at` is where the player walks to begin, `goal` where
   it ends. `step` runs while they help and returns true when it is done. `alone` is what the team does without them. */
const KINDS = {
  /** Too heavy for one: the player takes the other end, and both walk to the shelf. */
  crate: {
    find(h, f) {
      const who = h.idle(f).find((x) => h.close(x) && x.y < 980 && h.free(x.x + (x.x > 1000 ? -66 : 66), x.y + 2)); if (!who) return null;
      const s = Object.values(f.shelves).filter((q) => q.space >= 5 && (f.plots[q.type] || f.machines.some((m) => m.makes === q.type)) && dist(who.x, who.y, q.x, q.y + 60) > 200 && dist(who.x, who.y, q.x, q.y + 60) < 760).sort((a, b) => a.count / a.cap - b.count / b.cap)[0];
      return s && { who, s, side: who.x > 1000 ? -1 : 1, icon: s.type };
    },
    begin: (o) => { o.who.release(); o.who.task = null; },
    at: (o) => ({ x: o.who.x + o.side * 66, y: o.who.y + 2 }), goal: (o) => front(o.s), slow: 0.46,
    step(o, h, dt, p, f) { o.who.walkTo(dt, p.x - o.side * 62, p.y - 2, 122); o.who.fx = o.side; o.who.fy = 0.2; return o.s.near(p) || dist(p.x, p.y, o.s.x, o.s.y + 62) < 70; },
    done(o, h, f, p) { h.fill(f, o.s, 10, (p.x + o.who.x) / 2, p.y - 10); },
    alone(o, h, f) { h.fill(f, o.s, 5, o.who.x, o.who.y - 10); },
    bubble: (o) => ({ x: o.who.x, y: o.who.y - 98 }),
    draw(o, add, c, p) { const x = o.on ? (o.who.x + p.x) / 2 : o.who.x + o.side * 34, y = o.on ? (o.who.y + p.y) / 2 : o.who.y + 4, up = o.on ? 15 : 0; add(y + 3, () => { shadow(c, x, y, 28, 7); for (let i = 0; i < 6; i++) drawIcon(c, o.s.type, x - 16 + (i % 3) * 16, y - 32 - up - Math.floor(i / 3) * 10, 0.95); box(c, '#8f5a27', x - 29, y - 29 - up, 58, 27, 5); box(c, '#d99a4e', x - 29, y - 29 - up, 58, 9, 3); box(c, '#c98a43', x - 25, y - 17 - up, 50, 11, 2); }); },
  },
  /** An older shopper bought too much. The player carries the basket to the gate. */
  basket: {
    find(h, f) { const l = f.customers.filter((c) => c.state === 'leave' && !c.kid && !c.held && c.stack.length && c.mood !== 'sad' && h.close(c) && dist(c.x, c.y, DOOR.x, DOOR.y) > 210 && c.y < 900); const who = l.find((c) => c.look.hair === '#8d8d96') || l[0]; return who && { who, bag: who.stack[0], icon: 'basket' }; },
    at: (o) => ({ x: o.who.x + 46, y: o.who.y + 4 }), goal: () => DOOR, slow: 0.42,
    step(o, h, dt, p, f) { if (dist(o.who.x, o.who.y, p.x, p.y) > 50) o.who.walkTo(dt, p.x - 34, p.y - 14, 118); if (dist(p.x, p.y, DOOR.x, DOOR.y) >= 72) return false; o.who.waveT = 0.3; if (!o.bye) { o.bye = 0.001; f.float('Thank you, dear!', o.who.x, o.who.y - 92, '#8a5a2d', 18); } return (o.bye += dt) > 1.2; },
    bubble: (o) => ({ x: o.who.x, y: o.who.y - 96 }),
    draw(o, add, c, p) { const x = o.on ? p.x + (p.fx < 0 ? -16 : 16) : o.who.x + 32, y = o.on ? p.y + 2 : o.who.y + 5, up = o.on ? 14 : 0; add(y + 2, () => { if (!o.on) shadow(c, x, y, 20, 5); c.strokeStyle = '#9a6330'; c.lineWidth = 3.4; c.beginPath(); c.arc(x, y - 18 - up, 15, Math.PI, 0); c.stroke(); for (let i = 0; i < 6; i++) drawIcon(c, o.who.stack[i % o.who.stack.length] || o.bag, x - 12 + (i % 3) * 12, y - 22 - up - Math.floor(i / 3) * 9, 0.82); box(c, '#c58446', x - 20, y - 19 - up, 40, 19, 5); box(c, '#dea263', x - 20, y - 19 - up, 40, 6, 3); }); },
  },
  /** The line is long: a second till, and two people pay at once. */
  till: {
    find(h, f) { const r = f.register; return f.queue.length >= HAND.line && f.cashier && h.close(r) ? { who: null, r, icon: 'register' } : null; },
    at: (o) => ({ x: o.r.x - 42, y: o.r.y - 50 }), goal: (o) => ({ x: o.r.x - 42, y: o.r.y - 50 }), stay: true,
    step(o, h, dt, p, f) { const here = dist(p.x, p.y, o.r.x, o.r.y - 50) < 88; o.r.second = here; o.away = here ? 0 : (o.away || 0) + dt; o.part = Math.min(1, o.onT / 11); return (f.queue.length <= 2 && o.onT > 5) || o.onT > 11 || o.away > 3; },
    bubble: (o) => ({ x: o.r.x - 42, y: o.r.y - 158 }),
    draw(o, add, c) { const x = o.r.x - 44, y = o.r.y - 24; if (o.on) add(y + 40, () => { box(c, '#33506b', x - 16, y - 32, 32, 20, 4); box(c, '#9fe0ff', x - 12, y - 29, 24, 8, 2); box(c, '#46627d', x - 19, y - 14, 38, 11, 3); }); },
  },
  /** A bell rings at a kitchen: a golden batch. The player takes the tray out, and these six sell for double. */
  gold: {
    find(h, f) { const l = f.machines.filter((m) => !m.station && ['house', 'kitchen'].includes(m.kind) && f.shelves[m.makes] && (m.busy || m.output) && h.close({ x: m.outX, y: m.outY }) && dist(m.outX, m.outY, f.shelves[m.makes].x, f.shelves[m.makes].y) > 160), m = l.length && pick(l); return m ? { m, s: f.shelves[m.makes], icon: m.makes } : null; },
    begin: (o, h, f) => { f.sfx('ding'); },
    at: (o) => ({ x: o.m.outX, y: o.m.outY + 22 }), goal: (o) => front(o.s), slow: 0.7,
    step(o, h, dt, p) { return o.s.near(p) || dist(p.x, p.y, o.s.x, o.s.y + 62) < 70; },
    done(o, h, f, p) { o.s.gold = (o.s.gold || 0) + HAND.gold; h.fill(f, o.s, HAND.gold, p.x, p.y - 40); },
    alone(o, h, f) { h.fill(f, o.s, 3, o.m.outX, o.m.outY - 20); },
    bubble: (o) => ({ x: o.m.outX, y: o.m.outY - 92 }),
    draw(o, add, c, p, t) { const x = o.on ? p.x + p.fx * 10 : o.m.outX, y = o.on ? p.y + 4 : o.m.outY + 4, up = o.on ? 24 : 14; add(y + 2, () => { goldGlow(c, x, y - up - 8, t); box(c, '#8b95a3', x - 25, y - up, 50, 7, 3); box(c, '#dfe6ec', x - 25, y - up - 2, 50, 5, 2); for (let i = 0; i < 6; i++) drawIcon(c, o.s.type, x - 15 + (i % 3) * 15, y - up - 9 - Math.floor(i / 3) * 10, 0.86); }); },
  },
  /** Iowa: a hen got out. She follows whoever walks up to her, and brings three eggs. */
  hen: {
    find(h, f) { const m = f.machines.find((k) => k.kind === 'coop'); if (!m || !f.shelves.egg) return null; const a = pick([[m.outX + 250, m.outY + 60], [m.outX + 330, m.outY - 40], [m.outX + 280, m.outY + 190], [1190, 880]]), hen = { x: a[0], y: a[1], d: -1, p: 0, s: 0 }; return h.close(hen) ? { m, hen, home: { x: m.outX, y: m.outY + 26 }, icon: 'egg' } : null; },
    at: (o) => ({ x: o.hen.x, y: o.hen.y + 4 }), goal: (o) => o.home, reach: 74, slow: 0.55,
    wait(o, h, dt, p, f) { o.hen.p += dt * 6 * o.hen.s; if (!o.to || glide(o.hen, o.to, 26 * dt)) { if ((o.tt = (o.tt ?? 1) - dt) < 0) { o.tt = rand(1, 3); o.to = { x: o.hen.x + rand(-44, 44), y: clamp(o.hen.y + rand(-26, 26), 330, 1000) }; } } },
    step(o, h, dt, p) { o.hen.p += dt * 14; if (dist(o.hen.x, o.hen.y, p.x, p.y) > 40) glide(o.hen, { x: p.x, y: p.y + 6 }, 230 * dt); else o.hen.s = 0; return dist(p.x, p.y, o.home.x, o.home.y) < 80; },
    done(o, h, f) { h.fill(f, f.shelves.egg, 3, o.hen.x, o.hen.y - 10); },
    bubble: (o) => ({ x: o.hen.x, y: o.hen.y - 66 }),
    draw(o, add, c, p, t, f) { add(o.hen.y + 1, () => o.m.hen.call({ hop: 0 }, c, o.hen, f)); },
  },
  /** Florida: the boat comes in heavy. The player pulls with the captain. */
  net: {
    find(h, f) { const d = f.machines.find((m) => m.kind === 'dock'), who = d && !d.out && d.captain(f); return who && !who.away && !who.dayOff && !who.held && d.rest > 0 && f.shelves.fish && h.close(who) ? { d, who, icon: 'fish' } : null; },
    begin: (o) => { o.who.release(); o.who.task = null; },
    at: () => ({ x: 248, y: BAY.pier + 2 }), goal: () => ({ x: 248, y: BAY.pier + 2 }), stay: true,
    wait(o, h, dt) { o.d.rest = Math.max(o.d.rest, 1); o.who.walkTo(dt, 300, BAY.pier, 100); },
    step(o, h, dt, p, f) {
      o.d.rest = Math.max(o.d.rest, 1); if (dist(p.x, p.y, 248, BAY.pier) > 90) return false;
      o.pull = (o.pull || 0) + dt; o.part = Math.min(1, o.pull / 5); p.fx = -0.5; p.fy = -0.7; o.who.fx = -0.5; o.who.fy = -0.7;
      if (o.pull > (o.n || 0) * 0.8 + 0.8 && (o.n || 0) < 6) { o.n = (o.n || 0) + 1; f.made('fish'); f.world.fling('fish', o.who.x - 30 + rand(-20, 20), BAY.pier - 60); f.puff(o.who.x - 26, BAY.pier - 46, 6, '#e4fbff'); f.sfx('pop', o.n + 2); }
      return o.part >= 1;
    },
    bubble: (o) => ({ x: o.who.x, y: o.who.y - 98 }),
    draw(o, add, c, p, t) { const x = o.who.x - 26, y = BAY.pier - 22, s = o.on ? Math.sin(t * 7) * 5 : 0; add(BAY.pier - 8, () => { if (o.on) for (const a of [p, o.who]) line(c, '#d9c08a', 3, [[a.x, a.y - 22], [x, y - 24 + s]]); c.fillStyle = 'rgba(214,190,140,.9)'; c.beginPath(); c.ellipse(x, y - 14 + s, 25, 20, 0, 0, TAU); c.fill(); for (let i = 0; i < 6; i++) drawIcon(c, 'fish', x - 12 + (i % 3) * 12, y - 20 + s + Math.floor(i / 3) * 11, 0.72); c.strokeStyle = 'rgba(120,90,50,.7)'; c.lineWidth = 1.6; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 10 - 8, y - 32 + s); c.lineTo(x + i * 10 + 8, y + 4 + s); c.moveTo(x + i * 10 + 8, y - 32 + s); c.lineTo(x + i * 10 - 8, y + 4 + s); c.stroke(); } }); },
  },
  /** Florida: a cheeky pelican sits on the lime crate. */
  pelican: {
    find(h, f) { const q = f.plots.lime, at = q && { x: q.x + q.w / 2 + 26, y: q.y + q.h / 2 + 34 }; return at && f.shelves.fish && h.close(at) ? { spot: at, icon: 'lime' } : null; },
    at: (o) => o.spot, goal: (o) => o.spot, reach: 88, stay: true,
    step(o, h, dt, p, f) { if (!o.off) { o.off = true; f.sfx('pop', 1); f.puff(o.spot.x, o.spot.y - 40, 8, '#fff'); for (let i = 0; i < 2; i++) { f.made('fish'); f.world.fling('fish', o.spot.x + 30 + i * 20, o.spot.y - 120, 0.5 + i * 0.3); } } return o.onT > 1.7; },
    alone() { /* it gets bored and flies away */ },
    bubble: (o) => ({ x: o.spot.x, y: o.spot.y - 112 }),
    draw(o, add, c, p, t) {
      const { x, y } = o.spot; add(y, () => { shadow(c, x, y + 1, 27, 7); for (let i = 0; i < 5; i++) drawIcon(c, 'lime', x - 16 + i * 8, y - 27, 0.72); box(c, '#8f5a27', x - 26, y - 25, 52, 25, 5); box(c, '#d99a4e', x - 26, y - 25, 52, 8, 3); if (!o.on) pelican(c, x, y - 28, t, 0); });
      if (o.on) add(2000, () => pelican(c, x + o.onT * 150, y - 34 - o.onT * 150, t, 1));
    },
  },
  /** A table wants to meet the chef: he brings the pan, and it goes up in a big flame. */
  chef: {
    find(h, f) { const r = f.rest; if (!r?.open || h.w.tale.lead !== 'irrfan') return null; const q = r.tables.find((t) => t.visit?.s === 'eating' && !t.visit.paid && t.visit.t < 12 && h.close(t)); return q ? { q, v: q.visit, icon: 'pan' } : null; },
    at: (o) => ({ x: o.q.x, y: o.q.y + 56 }), goal: (o) => ({ x: o.q.x, y: o.q.y + 56 }), stay: true,
    wait(o) { o.v.t = Math.min(o.v.t, 14); },
    step(o, h, dt, p, f) { o.v.t = Math.min(o.v.t, 14); if (o.q.visit !== o.v) return true; if (o.onT > 1.3 && !o.up) { o.up = true; f.sfx('upgrade'); f.rest.applaud(o.q, 2.4); } return o.onT > 3.6; },
    done(o, h, f) { const n = Math.max(4, Math.round(o.v.pay * 0.25)); if (o.q.visit === o.v) { o.v.tip += n; f.float(`Bravo! +$${n}`, o.q.x, o.q.y - 96, '#e08a1e', 20); } },
    bubble: (o) => ({ x: o.q.x, y: o.q.y - 128 }),
    draw(o, add, c, p, t) { if (!o.on) return; const x = p.x + 24, y = p.y - 26; add(p.y + 1, () => { box(c, '#3b3f4a', p.x + 6, y - 2, 16, 5, 2); disc(c, '#3b3f4a', x + 10, y, 18, 6); disc(c, '#5a606e', x + 10, y - 2, 15, 4.4); if (o.onT > 1.3) { const k = Math.sin(clamp((o.onT - 1.3) / 1.7, 0, 1) * Math.PI), H = 24 + k * 64; for (const [col, s] of [['#ff7a2e', 1], ['#ffb02e', 0.72], ['#ffe27a', 0.4]]) { c.fillStyle = col; c.beginPath(); c.moveTo(x + 10 - 15 * s, y - 4); c.quadraticCurveTo(x - 8 * s + Math.sin(t * 17) * 4, y - H * s * 0.6, x + 10 + Math.sin(t * 13) * 5, y - H * s); c.quadraticCurveTo(x + 10 + 18 * s, y - H * s * 0.5, x + 10 + 15 * s, y - 4); c.fill(); } } else for (const [i, k] of ['fish', 'shrimp'].entries()) drawIcon(c, k, x + 4 + i * 12, y - 7 - Math.abs(Math.sin(t * 6 + i)) * 7, 0.6); }); },
  },
  /** A birthday: the player carries the cake with the candle, and the whole terrace claps. */
  cake: {
    find(h, f) { const r = f.rest; if (!r?.open || !h.close(CAKE)) return null; const q = r.tables.filter((t) => t.visit?.s === 'eating' && !t.visit.paid && t.visit.t < 11).sort((a, b) => dist(b.x, b.y, CAKE.x, CAKE.y) - dist(a.x, a.y, CAKE.x, CAKE.y))[0]; return q ? { q, v: q.visit, icon: 'cake' } : null; },
    at: () => CAKE, goal: (o) => ({ x: o.q.x, y: o.q.y + 54 }), slow: 0.5,
    wait(o) { o.v.t = Math.min(o.v.t, 14); },
    step(o, h, dt, p) { o.v.t = Math.min(o.v.t, 14); return o.q.visit !== o.v || dist(p.x, p.y, o.q.x, o.q.y + 54) < 62; },
    done(o, h, f) { if (o.q.visit !== o.v) return; const n = Math.max(5, Math.round(o.v.pay * 0.35)); o.v.pay += n; f.float(`Another round! +$${n}`, o.q.x, o.q.y - 96, '#e08a1e', 20); f.rest.applaud(null, 3); f.world.confetti(o.q.x, o.q.y - 60, 30); f.sfx('fanfare'); o.there = true; },
    bubble: () => ({ x: CAKE.x, y: CAKE.y - 104 }),
    draw(o, add, c, p, t) { const x = o.on ? p.x + p.fx * 10 : CAKE.x, y = o.on ? p.y + 3 : CAKE.y - 44, up = o.on ? 26 : 6; add(o.on ? y : CAKE.y, () => { disc(c, '#fff', x, y - up + 6, 21, 6); drawIcon(c, 'cake', x, y - up - 8, 1.5); box(c, '#fff6e0', x - 2, y - up - 36, 4, 12, 1); disc(c, '#ffb02e', x, y - up - 40 + Math.sin(t * 12), 4, 6); }); },
  },
};
function goldGlow(c, x, y, t) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 4, x, y, 50 + Math.sin(t * 5) * 5); g.addColorStop(0, 'rgba(255,205,60,.7)'); g.addColorStop(1, 'rgba(255,190,40,0)'); c.fillStyle = g; c.fillRect(x - 60, y - 60, 120, 120); c.restore(); }
function pelican(c, x, y, t, fly) {
  const f = fly ? Math.sin(t * 13) * 20 : 0;
  c.save(); c.translate(x, y); if (fly) c.rotate(-0.35);
  if (!fly) { line(c, '#e59a2c', 3, [[-3, -6], [-3, 1]]); line(c, '#e59a2c', 3, [[5, -6], [5, 1]]); }
  c.fillStyle = '#f7f1e6'; c.beginPath(); c.ellipse(0, -18, 20, 14, -0.15, 0, TAU); c.fill(); c.fillStyle = '#cfc6b8'; c.beginPath(); c.ellipse(-7, -19 - Math.abs(f) * 0.3, 15, fly ? 8 + Math.abs(f) * 0.7 : 9, fly ? -0.9 * Math.sign(f || 1) : 0.2, 0, TAU); c.fill();
  line(c, '#f7f1e6', 8, [[13, -24], [17, -42]]); disc(c, '#f7f1e6', 18, -47, 8);
  c.fillStyle = '#f0a22e'; c.beginPath(); c.moveTo(23, -50); c.lineTo(48, -43 + Math.sin(t * 3)); c.lineTo(23, -44); c.fill(); c.fillStyle = '#ffc06a'; c.beginPath(); c.moveTo(23, -45); c.quadraticCurveTo(34, -30, 46, -42); c.fill(); disc(c, '#2e221c', 20, -49, 1.8);
  c.restore();
}

export class Hand {
  constructor(w) { Object.assign(this, { w, now: null, last: '', next: HAND.first, helped: 0, five: null, carT: 0 }); }
  /** Whether something is as close to the player as one screen. */
  close(o) { const p = this.w.player; return Math.abs(o.x - p.x) < HAND.near[0] && Math.abs(o.y - p.y) < HAND.near[1]; }
  /** Whether the player can stand there. */
  free(x, y) { return !this.w.farm.solids.some((s) => x > s.x - 24 && x < s.x + s.w + 24 && y > s.y - 24 && y < s.y + s.h + 24); }
  /** People of the market with free hands. */
  idle(f) { return f.team.filter((x) => !x.task && !x.load && !x.held && !x.atTill && !x.away && !x.driving && !x.dayOff && !x.five && !x.sentTo && !['angler', 'till', 'tractor'].includes(x.job?.k) && !(x.job?.k === 'machine' && x.job.id === 'dock')); }
  /** Not during a ribbon, not at the end, not while the player loads a car, and not before there is a team. */
  get allowed() { const w = this.w, f = w.farm, s = f.site; return !w.guided && w.day >= HAND.from && f.team.length > 0 && !w.show && !s?.ready && w.surprise?.k !== 'merchant' && !(w.dayLen - w.t < w.quietLen + HAND.wait * 0.4) && this.carT <= 0 && !w.errand && !f.tractor.rider; }
  /** What the player carries right now: then nothing else jumps into their hands. */
  get busy() { return !!this.now?.on; }
  get slow() { return this.now?.on && KINDS[this.now.k].slow || 1; }
  /** Fills a shelf. What has no room goes where it is needed. */
  fill(f, s, n, x, y) {
    for (let i = 0; i < n; i++) {
      const a = x + rand(-14, 14), b = y - 14;
      if (s.space < 1) { f.world.fling(s.type, a, b, i * 0.07); continue; }
      s.incoming++; f.send(s.type, a, b, s.itemPos(Math.min(s.cap - 1, s.count + s.incoming - 1)), () => { s.incoming--; s.count = Math.min(s.cap, s.count + 1); s.bump = 1; }, { dur: 0.6, h: 90, delay: i * 0.07 });
    }
  }

  update(dt) {
    const w = this.w, f = w.farm, p = w.player, o = this.now;
    this.carT = Math.max(0, this.carT - dt);
    if (this.five && (this.five.t -= dt) <= 0) this.five = null;
    if (!o) { if (this.allowed && !w.hushed && (this.next -= dt) <= 0) this.call(); return; }
    const K = KINDS[o.k]; o.t += dt;
    if (o.who && !(f.workers.includes(o.who) || f.customers.includes(o.who))) { this.drop(); return; }
    if (!o.on) {
      K.wait?.(o, this, dt, p, f);
      if (o.who) o.who.waveT = 0.4;
      const a = K.at(o), d = dist(p.x, p.y, a.x, a.y), slow = Math.hypot(p.vx, p.vy) < 90;
      o.near = d < (K.reach || 56) && (slow || !!K.reach) ? (o.near || 0) + dt : 0;
      if (o.near > 0.25) { o.on = true; o.onT = 0; o.t = 0; f.sfx('pop', 5); }
      else if (o.t > HAND.wait) { K.alone?.(o, this, f); this.drop(); }
      return;
    }
    o.onT += dt;
    if (K.step(o, this, dt, p, f)) this.done();
    else if (o.t > HAND.wait) { K.alone?.(o, this, f); this.drop(); }
  }
  /** Somebody waves. Never the same thing twice in a row. */
  call() {
    const f = this.w.farm;
    for (const k of Object.keys(KINDS).filter((q) => q !== this.last).sort(() => Math.random() - 0.5)) {
      const o = KINDS[k].find(this, f);
      if (!o) continue;
      this.now = Object.assign(o, { k, t: 0, on: false, onT: 0 }); this.last = k;
      KINDS[k].begin?.(o, this, f);
      if (o.who) o.who.held = true;
      if (k !== 'gold') f.sfx('pop', 8, 0.7);
      this.w.mark('handCall');
      return;
    }
    this.next = 1.5;
  }
  drop() { const o = this.now; if (o?.who) o.who.held = false; if (o?.r) o.r.second = false; this.now = null; this.next = rand(...HAND.gap); }
  /** What a hand is worth: a small part of what this farm sells in a market. */
  get tip() { const f = this.w.farm, d = f.yesterday?.earned || 0, now = f.today.earned / Math.max(0.3, this.w.t / this.w.dayLen); return Math.max(HAND.least, Math.round(Math.min(d ? d * 1.3 : now, Math.max(d, now)) * HAND.tip)); }
  done() {
    const o = this.now, K = KINDS[o.k], w = this.w, f = w.farm, p = w.player, n = this.tip;
    K.done?.(o, this, f, p);
    this.drop();
    w.bonus(n); w.coins(p.x, p.y - 40, 6); w.float(`+$${n}`, p.x, p.y - 100, '#2f9e55', 24); f.sfx('cash', 4);
    f.today.hands = (f.today.hands || 0) + 1; this.helped++;
    // A high five with whoever stands next to them, and shoppers nearby are happy.
    const l = f.workers.filter((x) => !x.away && !x.load && !x.driving && dist(x.x, x.y, p.x, p.y) < 150).sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0];
    if (l && !o.there && p.x < HALL) { const side = l.x > p.x ? 1 : -1; l.x = p.x + side * 34; l.y = p.y; l.five = { x: p.x, y: p.y, side, hit: true, t: 0.8 }; this.five = { side, t: 0.8 }; f.sfx('pop', 9); f.float('★', p.x + side * 17, p.y - 74, '#f2a81d', 26); }
    else f.float('♥', p.x + 12, p.y - 78, '#f0607f', 26);
    for (const c of f.customers) if (c.state !== 'enter' && dist(c.x, c.y, p.x, p.y) < 240) c.clap(p, 1.4);
    w.mark('hand'); w.events.push({ type: 'helped', k: o.k, tip: n });
  }
  /** The player puts something into a car: that is a helping hand, too, and nobody waves meanwhile. */
  car(c) {
    this.carT = 14; if (this.now && !this.now.on) this.drop();
    if (c.byMe >= c.total / 2 && !c.thanked && c.got >= c.total) { c.thanked = true; this.helped++; this.w.farm.today.hands = (this.w.farm.today.hands || 0) + 1; this.next = rand(...HAND.gap); this.w.events.push({ type: 'helped', k: 'car' }); }
  }
  /** Closing time: everybody is free again. */
  stop() { if (this.now) this.drop(); this.five = null; this.next = HAND.first; }
  /** Where a test player walks to help. */
  bot() { const o = this.now; return o ? (o.on ? KINDS[o.k].goal(o) : KINDS[o.k].at(o)) : null; }

  collect(add, ctx, t) { const o = this.now; if (o) KINDS[o.k].draw(o, add, ctx, this.w.player, t, this.w.farm); }
  /** A soft ring where to stand, and the bubble with the hand. */
  drawFloor(ctx, t) {
    const o = this.now; if (!o) return;
    const K = KINDS[o.k], g = o.on ? K.goal(o) : K.at(o), k = (t * 0.8) % 1;
    ctx.lineWidth = 5 * (1 - k) + 1; ctx.strokeStyle = `rgba(63,181,101,${1 - k})`; ctx.beginPath(); ctx.ellipse(g.x, g.y, 30 + k * 26, 17 + k * 15, 0, 0, TAU); ctx.stroke();
    ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.ellipse(g.x, g.y, 31, 17, 0, 0, TAU); ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#3fb565'; ctx.stroke();
  }
  drawOver(ctx, t) {
    const o = this.now; if (!o) return;
    const K = KINDS[o.k];
    if (o.on) {
      const g = K.goal(o), p = this.w.player;
      if (K.stay) { if (o.k === 'net' || o.k === 'till') { ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(60,50,30,.25)'; ctx.beginPath(); ctx.arc(p.x, p.y - 92, 15, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#3fb565'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(p.x, p.y - 92, 15, -Math.PI / 2, -Math.PI / 2 + TAU * (o.part || 0)); ctx.stroke(); } return; }
      // An arrow over the place where it goes.
      const y = g.y - (o.s ? 150 : 74) - Math.abs(Math.sin(t * 4)) * 9; ctx.fillStyle = '#3fb565'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(g.x, y + 20); ctx.lineTo(g.x - 17, y); ctx.lineTo(g.x - 7, y); ctx.lineTo(g.x - 7, y - 16); ctx.lineTo(g.x + 7, y - 16); ctx.lineTo(g.x + 7, y); ctx.lineTo(g.x + 17, y); ctx.closePath(); ctx.stroke(); ctx.fill();
      return;
    }
    const b = K.bubble(o), s = elastic(o.t / 0.6), y = b.y + Math.sin(t * 3) * 2.5;
    ctx.save(); ctx.translate(b.x, y); ctx.scale(s, s);
    disc(ctx, 'rgba(58,48,16,.2)', 0, 4, 23); disc(ctx, '#fff', 0, 0, 23); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-6, 19); ctx.lineTo(6, 19); ctx.lineTo(0, 30); ctx.fill();
    ctx.rotate(Math.sin(t * 7) * 0.14); drawIcon(ctx, 'hand', 0, 0, 1.2); ctx.restore();
    if (o.icon) { disc(ctx, '#fff', b.x + 19, y - 17, 13); drawIcon(ctx, o.icon, b.x + 19, y - 17, 0.72); }
  }
}
