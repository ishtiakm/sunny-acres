// Florida: weather, news, the fishing boat, fishing by hand, and orders from hotels.
// Sea is the boat of one farm. Plans adds weather, news and orders to the World.

import { Machine, TAU, box, clamp, disc, dist, drawIcon, label, rand, sprite } from './entities.js';
import { CATCH_SKILL, CONTRACT, EFFECT, HAND_FISH, LANDING, TRIPS, WEATHER, WEATHER_BAG } from './rules.js';
import { CLIENTS, NEWS } from './texts.js';
import { Days } from './days.js';

/** Where things are, measured on the farm. The sea fills the lower left corner. */
export const BAY = { x: 0, y: 628, w: 420, h: 450, pier: 800, end: 178 };
export const SPOT = { x: 222, y: 802 };
const HOME = { x: 262, y: 902 }, FLOAT = { x: 118, y: 792 };

export class Dock extends Machine {
  constructor(id, def, x, y, instant) {
    super({ id, kind: 'dock', name: def.name, x, y, makes: 'fish', rate: 2, outX: x + 45, outY: y - 6, outCap: 200 }, instant);
    this.solid = { x: x - 44, y: y - 46, w: 40, h: 26 };
    this.out = 0;                    // seconds left of today's trip
    this.long = 1;
    this.load = 0;
  }
  get busy() { return false; }
  update(dt, w) {
    super.update(dt, w);
    const W = w.world, cap = this.captain(w);
    if (this.out > 0) {
      const was = this.out;
      this.out -= dt;
      if (was > 4 && this.out <= 4) W.events.push({ type: 'boat', way: 'home', trip: W.sailed });
      if (this.out > 0) return;
      this.out = 0;
      const crew = w.shelves.fish ? Math.round(this.load * (w.shelves.grill ? LANDING.grill : LANDING.crew)) : 0;
      if (crew) w.shelves.fish.back += crew;
      this.output += this.load - crew; W.lv.fish = (W.lv.fish || 0) + this.load;
      for (let i = 0; i < this.load; i++) w.made('fish');
      w.today.landed = (w.today.landed || 0) + this.load;
      const c = w.workers.find((x) => x.away);
      if (c) { Object.assign(c, { away: false, x: w.ox + 300, y: BAY.pier }); c.happyT = 2; c.xp.field += this.long; }
      this.hop = 1;
      W.events.push({ type: 'catch', n: this.load, storm: this.storm, name: c?.name || 'The boat' });
      this.load = 0;
      return;
    }
    if (W.sailed !== W.day && cap && !cap.load && !cap.dayOff && W.trip && (W.tripDay === W.day || W.t > 9)) this.sail(w, cap);
  }
  captain(w) { return w.workers.find((x) => x.job?.k === 'machine' && x.job.id === 'dock'); }
  /** What a trip brings home, without luck. */
  guess(w, id, cap = this.captain(w)) {
    const t = TRIPS[id], n = w.count('dock', 'nets'), k = (CATCH_SKILL[0] + CATCH_SKILL[1] * (cap ? cap.skill.field : 2)) * (1 + n * EFFECT.nets);
    const bad = 1 - (1 - t.storm) * EFFECT.hull ** w.count('dock', 'hull');
    return { calm: Math.round(t.fish * t.calm * k), wind: Math.round(t.fish * t.wind * k), storm: Math.round(t.fish * bad * k) };
  }
  sail(w, cap) {
    const W = w.world, t = TRIPS[W.trip], sky = W.sky, g = this.guess(w, W.trip, cap);
    if (t.fuel > W.money) { W.trip = 'near'; return; }
    if (t.fuel) W.spend(t.fuel);
    W.sailed = W.day;
    this.storm = Math.random() < sky.chance;
    this.load = Math.max(1, Math.round(g[this.storm ? 'storm' : sky.sea === 'wind' ? 'wind' : 'calm'] * rand(0.92, 1.08)));
    this.out = this.long = t.time;
    cap.release(); cap.task = null; cap.away = true;
    W.events.push({ type: 'boat', way: 'out', trip: W.sailed });
  }

  /* --------------------------------------------------------------- drawing */

  /** 0 at the pier, 1 far out. */
  get far() { return this.out ? clamp(Math.min(this.long - this.out, this.out) / 4.5, 0, 1) : 0; }
  drawFloor(ctx) { this.zone(ctx, this.outX, this.outY, 'FISH'); }
  collect(add, ctx, w) {
    add(this.y - 20, () => { box(ctx, '#7a5636', this.x - 27, this.y - 74, 8, 56, 3); box(ctx, '#8c5a2d', this.x - 52, this.y - 92, 58, 40, 10); box(ctx, '#e6f6fb', this.x - 48, this.y - 89, 50, 33, 8); drawIcon(ctx, 'fish', this.x - 23, this.y - 72, 1.15); });
    add(this.outY, () => this.crate(ctx, this.outX, this.outY, 'fish', this.output, '#5b9fc0', 0));
    const k = this.far, e = k * k * (3 - 2 * k), x = w.ox + HOME.x - e * 420, y = HOME.y + e * 60 + Math.sin(w.time * 1.8) * 2.5;
    if (k < 1) add(y, () => drawBoat(ctx, x, y, w.time, this.out > this.long / 2 ? -1 : 1));
  }
}

export function drawBoat(ctx, x, y, t, dir = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.5) * 0.03); ctx.scale(dir, 1);
  sprite(ctx, 'boat', 0, 0, -66, -78, 134, 104, (c) => {
    disc(c, 'rgba(20,70,110,.25)', 0, 14, 62, 10);
    c.fillStyle = '#c8452f'; c.beginPath(); c.moveTo(-58, -14); c.lineTo(62, -18); c.quadraticCurveTo(54, 16, 36, 16); c.lineTo(-40, 16); c.quadraticCurveTo(-56, 8, -58, -14); c.fill();
    c.fillStyle = '#fff6e6'; c.beginPath(); c.moveTo(-59, -20); c.lineTo(64, -24); c.lineTo(61, -13); c.lineTo(-57, -9); c.closePath(); c.fill();
    box(c, '#fffaf0', -28, -52, 42, 34, 6); box(c, '#3f8fb0', -32, -58, 50, 10, 5); box(c, '#9ed8ee', -20, -44, 14, 13, 3); box(c, '#9ed8ee', -2, -44, 12, 13, 3);
    box(c, '#7a5636', 28, -74, 5, 54, 2); c.fillStyle = '#ffc93d'; c.beginPath(); c.moveTo(33, -73); c.lineTo(54, -66); c.lineTo(33, -59); c.fill();
  }, false);
  ctx.restore();
}

/* ---------------------------------------------------------- fishing by hand */

export class Rod {
  constructor() { this.t = 0; this.next = 1.5; this.dip = 0; this.on = false; this.msg = 0; }
  update(dt, w) {
    const p = w.player, x = w.ox + SPOT.x, on = dist(p.x, p.y, x, SPOT.y) < 46 && Math.hypot(p.vx, p.vy) < 30 && !p.full;
    if (on !== this.on) { this.on = on; this.t = 0; this.dip = 0; this.next = rand(...HAND_FISH.wait); }
    if (!on) return;
    p.fx = -1; p.fy = 0.2;
    if (this.dip > 0) { this.dip -= dt; if (this.dip <= 0) { this.t = 0; this.next = rand(...HAND_FISH.wait); } return; }
    this.t += dt;
    if (this.t > this.next) { this.dip = HAND_FISH.dip; w.sfx('pop', 0); }
  }
  /** A tap. Returns true when it was meant for the rod. */
  pull(w) {
    if (!this.on) return false;
    const x = w.ox + FLOAT.x;
    if (this.dip > 0) {
      for (let i = 0; i < HAND_FISH.n && !w.player.full; i++) { w.player.receive(w, 'fish', x, FLOAT.y, false); w.made('fish'); }
      w.puff(x, FLOAT.y, 9, '#d9f3ff');
      w.world.mark('fished');
    } else w.float('Too early!', w.player.x, w.player.y - 86, '#c94a38', 18);
    this.dip = 0; this.t = 0; this.next = rand(...HAND_FISH.wait);
    return true;
  }
  draw(ctx, w) {
    const X = w.ox + SPOT.x, t = w.time;
    ctx.setLineDash([9, 7]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(X, SPOT.y + 4, 34, 18, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    if (!this.on) { drawIcon(ctx, 'rod', X, SPOT.y - 6 + Math.sin(t * 3) * 3, 1.1); return; }
    const p = w.player, fx = w.ox + FLOAT.x, down = this.dip > 0, fy = FLOAT.y + (down ? 7 + Math.sin(t * 30) * 2 : Math.sin(t * 2.4) * 2);
    ctx.lineCap = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#7a5636'; ctx.beginPath(); ctx.moveTo(p.x - 8, p.y - 26); ctx.lineTo(p.x - 52, p.y - 66); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.moveTo(p.x - 52, p.y - 66); ctx.quadraticCurveTo(p.x - 80, p.y - 30, fx, fy - 6); ctx.stroke();
    if (down) { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; for (const r of [14, 24]) { ctx.beginPath(); ctx.ellipse(fx, FLOAT.y + 6, r + Math.sin(t * 20) * 2, r * 0.45, 0, 0, TAU); ctx.stroke(); } }
    disc(ctx, '#fff', fx, fy, 7); ctx.fillStyle = '#e8412f'; ctx.beginPath(); ctx.arc(fx, fy, 7, Math.PI, 0); ctx.fill();
    if (down) { box(ctx, '#fff', fx - 38, fy - 58, 76, 32, 16); box(ctx, '#e8412f', fx - 35, fy - 55, 70, 26, 13); label(ctx, 'TAP!', fx, fy - 41, 17, '#fff'); }
  }
}

/* ------------------------------------------------- weather, news and orders */

const FAIR = { name: 'Sunny', icon: 'sun', sea: 'calm', chance: 0, crowd: 1, types: [] };

export class Plans extends Days {
  setupPlans() {
    this.skies = {};                 // weather by day
    this.news = {};                  // news by day
    this.trip = 'near';
    this.tripDay = 0;                // the day the player chose a trip
    this.sailed = 0;                 // the day the boat last went out
    this.offers = [];
    this.contract = null;
  }
  get sea() { return this.farm?.machines.find((m) => m.kind === 'dock') ? SEA : null; }
  weather(day = this.day) { return this.skies[day] || null; }
  get sky() { return this.has('weather') ? WEATHER[this.weather()] || FAIR : FAIR; }
  /** The goods that people want more than usual on a day, only those on the shelves. */
  wanted(day) {
    if (!this.has('news')) return [];
    const w = WEATHER[this.weather(day)]?.types || [], n = NEWS.find((x) => x.id === this.news[day])?.types || [];
    return [...new Set([...w, ...n])].filter((t) => this.farm.shelves[t]);
  }
  /** One line about a day, or null when there is nothing to prepare for. */
  notice(day) {
    if (!this.has('weather') || !this.weather(day)) return null;
    const n = NEWS.find((x) => x.id === this.news[day]), sky = WEATHER[this.weather(day)];
    return { sky, icon: n ? 'news' : sky.icon, text: n ? n.text : sky.name, types: this.wanted(day) };
  }
  newSky() {
    if (!this.has('weather')) return;
    for (let d = this.day; d <= this.day + 1; d++) {
      if (!this.skies[d]) this.skies[d] = this.level.weather?.[d - 1] || WEATHER_BAG[Math.floor(rand(0, WEATHER_BAG.length))];
      if (d < 2 || this.news[d] !== undefined || !this.has('news')) continue;
      const goods = Object.keys(this.farm.shelves), list = NEWS.filter((n) => n.id !== this.news[d - 1] && n.types.every((t) => goods.includes(t)));
      this.news[d] = !WEATHER[this.skies[d]].types.length && list.length && Math.random() < 0.6 ? list[Math.floor(rand(0, list.length))].id : '';
    }
  }
  chooseTrip(id) { if (!TRIPS[id]) return; this.trip = id; this.tripDay = this.day; }

  /* ---------------------------------------------------------------- orders */

  newOffers() {
    this.offers = [];
    if (!this.has('contracts') || this.contract) return;
    const f = this.farm, types = Object.keys(f.shelves), last = f.yesterday || f.today, used = new Set();
    for (let i = 0; i < CONTRACT.offers && used.size < types.length; i++) {
      const list = types.filter((t) => !used.has(t)), type = list[Math.floor(rand(0, list.length))], days = Math.round(rand(CONTRACT.days[0], CONTRACT.days[1]));
      used.add(type);
      const ease = Math.max(0.35, 1 - (this.lv.failed || 0) * 0.2 - Math.max(0, this.day - 4) * 0.1);      // nobody gets stuck
      const daily = Math.max(12, last.sold[type] || 0), n = Math.max(6, Math.round(daily * ease * CONTRACT.size * (0.55 + days * 0.45))), k = rand(...CONTRACT.pay) + (days === 1 ? 0.15 : 0);
      const pay = Math.round(n * f.price(type, 1) * k / 5) * 5;
      this.offers.push({ who: CLIENTS[(this.day * 3 + i + this.level.n) % CLIENTS.length], type, n, days, pay, fine: Math.round(pay * CONTRACT.fine / 5) * 5, times: Math.round(k * 10) / 10 });
    }
  }
  sign(i) {
    const o = this.offers[i];
    if (!o || this.contract) return false;
    this.contract = { ...o, got: 0, until: this.day + o.days - 1, first: true };
    this.offers = [];
    this.mark('signed');
    return true;
  }
  /** Goods on their way to a shelf may go into the order instead. */
  packs(type, shelf) {
    const c = this.contract;
    if (!c || c.type !== type || c.got >= c.n || (!c.first && shelf.count < shelf.cap * 0.5)) return false;
    if (++c.got >= c.n) this.fulfil();
    return true;
  }
  /** Takes what is on the shelf right now. */
  packShelf() {
    const c = this.contract, s = c && this.farm.shelves[c.type];
    if (!s) return;
    while (s.count > 0 && c.got < c.n) { s.count--; c.got++; }
    if (c.got >= c.n) this.fulfil();
  }
  fulfil() {
    const c = this.contract;
    this.contract = null;
    this.money += c.pay; this.farm.today.earned += c.pay; this.lv.earned += c.pay; this.lv.contracts++;
    this.events.push({ type: 'contract', ok: true, pay: c.pay, who: c.who });
  }
  contractNight() {
    const c = this.contract;
    if (!c || this.day < c.until) return;
    this.contract = null; this.lv.failed++;
    const fine = Math.min(this.money, c.fine);
    this.money -= fine;
    this.events.push({ type: 'contract', ok: false, pay: fine, who: c.who });
  }
}
/** Fish does not keep, unless there is ice. */
const SEA = {
  night(w, today) {
    const f = w.farm, d = f.machines.find((m) => m.kind === 'dock');
    if (d.out) { d.output += d.load; d.load = 0; d.out = 0; for (const x of f.workers) x.away = false; }
    if (f.perk('ice')) return;
    const s = f.shelves.fish;
    today.spoiled = d.output + s.count;
    d.output = 0; s.count = 0;
  },
};
