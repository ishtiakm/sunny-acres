// Workers: people with a face, three skills, a trait, a wage, a mood and a job.

import { Actor, SKINS, HAIR, SHIRTS, clamp, lerp, rand, pick, dist, drawPerson, drawIcon, disc, Shelf } from './entities.js';
import { UNIT, JOB_SKILL, MOOD, NAMES, RANK, RANKS, SKILLS, STAFF, TRAITS } from './rules.js';

const KINDS = Object.keys(SKILLS);
export const sameJob = (a, b) => (!a && !b) || (!!a && !!b && a.k === b.k && a.id === b.id);

/** 0 Beginner, 1 Trained, 2 Expert, 3 Master: how many whole days somebody has really worked. */
export function rankOf(w) { let r = 0; while (RANKS[r + 1] && (w.exp || 0) >= RANKS[r + 1].days * UNIT) r++; return r; }
/** How far it is to the next rank, 0 to 1. */
export function rankPart(w) { const r = rankOf(w), a = RANKS[r].days, b = RANKS[r + 1]?.days; return b ? clamp((w.exp / UNIT - a) / (b - a), 0, 1) : 1; }
/** Every rank has a hat and a badge of its own. */
const RANK_HAT = [null, 'cap', 'cowboy', 'master'];
export const rankLook = (w) => { const r = rankOf(w); return r ? { ...w.look, hat: RANK_HAT[r], badge: r } : w.look; };

/* ------------------------------------------------------------- candidates */

/** What someone with these skills usually earns per day. */
export function fairWage(skill, trait) {
  const v = KINDS.map((k) => Math.floor(skill[k])).sort((a, b) => b - a), w = STAFF.wage;
  return Math.round((w.base + v[0] * w.best + (v[1] + v[2]) * w.other) * (TRAITS[trait]?.wage ?? 1));
}
const newLook = () => { const c = pick(SHIRTS); return { skin: pick(SKINS), hair: pick(HAIR), shirt: c, band: c, bun: Math.random() < 0.3, long: Math.random() < 0.4, apron: '#7a5638', shoes: '#4e3527', hat: Math.random() < 0.6 ? 'straw' : '' }; };

/** `level` rises slowly over the game, so later applicants are better. First names are never shared:
    the caller adds each new face to `world.pool` before asking for the next one. */
export function candidate(world, level, want) {
  const skill = {}, best = want || pick(KINDS), used = new Set([...world.farm.workers, ...world.pool].map((w) => w.name));
  for (const k of KINDS) skill[k] = k === best ? clamp(Math.round(level + rand(-0.6, 1.1)), world.has('skills') ? 1 : 3, 5) : clamp(Math.round(rand(0.6, level * 0.75)), 1, 4);
  const trait = pick(world.has('skills') ? Object.keys(TRAITS) : ['learner', 'steady', 'strong']), free = NAMES.filter((n) => !used.has(n) && !['Rosa', 'Irrfan'].includes(n));
  const wage = Math.max(5, Math.round(fairWage(skill, trait) * rand(0.94, 1.06)));
  return { id: world.nextId++, name: pick(free.length ? free : NAMES.filter((n) => !['Rosa', 'Irrfan'].includes(n))), look: newLook(), skill, trait, wage, mood: 70, exp: 0 };
}

/** Cooks wear a tall white hat, waiters a white apron, so everybody sees who belongs to the restaurant. */
export const dressed = (x, look) => (x.job?.k === 'cook' ? { ...look, hat: 'chef', apron: '#fff' } : x.job?.k === 'waiter' ? { ...look, apron: '#fff' } : look);

/* ----------------------------------------------------------------- worker */

const SAVED = ['id', 'name', 'look', 'skill', 'trait', 'wage', 'mood', 'job', 'asks', 'denied', 'warned', 'dayOff', 'days', 'exp', 'cars', 'crew'];

/** A kitchen with two crates: what is missing most comes first, and a full crate waits for the other one. */
const missing = (m, p) => (m.ports.length < 2 ? 0 : clamp((Math.min(...m.ports.filter((q) => q !== p).map((q) => q.count)) - p.count) * 0.3, -1.6, 1.2));
export class Worker extends Actor {
  constructor(d, x, y) {
    super(x, y);
    Object.assign(this, { job: null, asks: 0, denied: 0, warned: false, dayOff: false, days: 0, mood: 70, exp: 0, cars: false, crew: false }, d);
    Object.assign(this, { task: null, wait: 0, think: rand(0, 0.4), route: null, idleT: 0, busyT: 0, workT: 0, xp: { field: 0, kitchen: 0, shop: 0 }, picked: 0, atTill: false, happyT: 0, away: false, waveT: 0, waved: 0, five: null });
    this.rank = rankOf(this);
  }
  pack() { const o = {}; for (const k of SAVED) o[k] = this[k]; return o; }

  /* ------------------------------------------------------------- abilities */

  stars(kind) { return Math.floor(this.skill[kind]); }
  /** How well a job suits this worker, 1 to 5. */
  fit(w, job) {
    if (!job) return 3;
    const m = job.k === 'machine' && w.machines.find((x) => x.id === job.id), s = this.skill[m?.kind === 'dock' ? 'field' : JOB_SKILL[job.k]];
    let bonus = 0;
    if (this.trait === 'animals') bonus = m?.kind === 'cow' || m?.kind === 'coop' ? 1 : -0.3;
    if (this.trait === 'chatty' && job.k === 'stock') bonus = 0.4;
    if (this.trait === 'strong' && job.k === 'field') bonus = 0.4;
    return clamp(s + bonus, 1, 5);
  }
  get moodFactor() { return this.mood > 66 ? 1.05 : this.mood > 33 ? 1 : 0.88; }
  get moodIcon() { return this.mood > 66 ? 'smile' : this.mood > 33 ? 'meh' : 'frown'; }

  pace(w, kind) {
    let k = (STAFF.pace[0] + STAFF.pace[1] * this.skill[kind]) * this.moodFactor * w.world.gift('boots') * (this.rank > 2 ? RANK.pace : 1);
    if (this.trait === 'owl') k *= w.world.t < 25 ? 0.75 : 1.14;
    if (this.trait === 'animals') { const m = this.task?.m; k *= m?.kind === 'cow' || m?.kind === 'coop' ? 1.28 : 0.96; }
    return k;
  }
  tillSpeed(w) { return this.pace(w, 'shop') * (sameJob(this.job, { k: 'till' }) ? STAFF.focus : 1) * (this.trait === 'chatty' ? 0.82 : 1); }

  /* ----------------------------------------------------------- finding work */

  /** All errands that belong to a job; `null` means anything useful. */
  errands(w, job, add) {
    const all = !job, k = job?.k;
    if (k === 'waiter') return;                               // always at the tables, see restaurant.js
    if (k === 'cook') { w.rest?.cook(this, add); return; }
    for (const type in w.plots) {
      if (!(all || (k === 'field' && job.id === type))) continue;
      this.offer(w, type, 'field', add, null);
    }
    for (const m of w.machines) {
      if (m.station || !(all || (k === 'machine' && job.id === m.id))) continue;
      for (const p of m.ports) if (p.space > 2) add(p.needs, p, 'kitchen', missing(m, p) + 1.5 + (1 - Math.min(1, (m.output + p.count) / 8)) * 1.6 + (w.short(m.makes) ? 1.8 : 0), m);
      for (const p of m.ports) this.fromIce(w, p.needs, 'kitchen', add, m);
      this.offer(w, m.makes, 'kitchen', add, m);
    }
    if (all || k === 'stock') { const c = w.world.cars.task(this, false); if (c) add(c.type, c.to, 'shop', 3.6, null); }
    if (all || k === 'stock') for (const type in w.shelves) { this.fromIce(w, type, 'shop', add, null); this.toStore(w, type, 'shop', add, null); this.toShelf(w, type, 'shop', add, null); this.toYard(w, type, 'shop', add, null); }
  }
  toShelf(w, type, kind, add, m) {
    const s = w.shelves[type];
    if (!s) return;
    const heading = w.workers.reduce((a, h) => a + (h !== this && h.task?.to === s ? h.load : 0), 0), space = s.space - heading;
    if (space >= 2) add(type, s, kind, 1 + (space / s.cap) * 1.7 + (w.short(type) ? 1.7 : 0), m);
  }
  /** The storehouse of the restaurant comes before the shelves, apart from a shelf that is nearly empty.
      The manager's cart fetches what grows far away. */
  toStore(w, type, kind, add, m) {
    const b = w.store?.bin(type), p = w.plots[type];
    if (!b || !p || (w.managed && dist(p.x, p.y, b.inX, b.inY) > 1000)) return;
    const heading = w.workers.reduce((a, h) => a + (h !== this && h.task?.to === b ? Math.max(h.load, h.cap || 0) : 0), 0), space = b.space - heading;
    if (space >= 2) add(type, b, kind, 3.3 + (space / b.m.cap) * 0.8, m);
  }
  /** A big order that waits in the loading bay. */
  toYard(w, type, kind, add, m) {
    const y = w.world.yard;
    if (y?.needs !== type) return;
    const heading = w.workers.reduce((a, h) => a + (h !== this && h.task?.to === y ? Math.max(h.load, h.cap || 0) : 0), 0);
    if (y.space - heading > 0) add(type, y, kind, 2.6 + (y.order.first ? 0.8 : 0) + (y.order.until === w.world.day ? 0.8 : 0), m);
  }
  /** Goods from one field or machine: to the shelf, or wherever else they are an ingredient. */
  offer(w, type, kind, add, m) {
    this.toStore(w, type, kind, add, m);
    this.toShelf(w, type, kind, add, m);
    this.toYard(w, type, kind, add, m);
    for (const o of w.machines) for (const p of o.ports) if (!o.station && p.needs === type && p.space > 2) add(type, p, kind, missing(o, p) + (o.ports.length > 1 ? 1.6 : 1.2) + (1 - Math.min(1, (o.output + p.count) / 8)) * 1.5 + (w.short(o.makes) ? 1.5 : 0), m);
    this.fromIce(w, type, kind, add, m);
    // A pond that is nearly full: the rest goes into the ice house, but only when nobody needs it.
    const b = w.ice?.bin(type), p = w.plots[type];
    if (b && p && b.space > 2 && p.ripeCount >= p.crops.length * 0.6) add(type, b, kind, 0.25, m);
  }

  /** What waits in the ice house goes to a kitchen or a shelf that is running low. */
  fromIce(w, type, kind, add, m) {
    const b = w.ice?.bin(type), s = w.shelves[type], low = (q) => q.count + q.incoming < 4 && !w.workers.some((h) => h !== this && h.task?.to === q);
    if (!b?.count) return;
    if (s && low(s)) add(type, s, kind, 1.9 + (w.short(type) ? 1.7 : 0), m, b);
    for (const o of w.machines) for (const p of o.ports) if (!o.station && p.needs === type && low(p)) add(type, p, kind, 2.1 + (w.short(o.makes) ? 1.2 : 0), m, b);
  }

  choose(w, job) {
    // Somebody sent them to a car: that comes first, until it is full or gone.
    if (this.sentTo) { if (!this.sentTo.open) this.sentTo = null; else { const t = w.world.cars.task(this, true, this.sentTo); if (t) return t; } }
    // Order cars are their second job: a waiting car comes before the usual work.
    if (this.cars) { const t = w.world.cars.task(this, true); if (t) return t; }
    let best = null, top = 0;
    const cap = this.capacity('field', w);
    this.errands(w, job, (type, to, kind, score, m, ice) => {
      const n = ice ? ice.count : to.car ? to.space : w.supply(type);
      if (!n) return;
      for (const h of w.workers) if (h !== this && h.task) { if (h.task.to === to) score -= 0.9; else if (h.task.type === type) score -= 0.45; }
      if (!job) score += (this.skill[kind] - 2.5) * 0.35;      // people drift to what they are good at
      score += Math.min(n, cap) * 0.09 - dist(this.x, this.y, to.x ?? to.inX, to.y ?? to.inY) * 0.0002;
      if (score > top) { top = score; best = { type, to, kind, m, ice, focused: !!job }; }
    });
    return best;
  }
  capacity(kind, w) { return Math.round(STAFF.load[0] + STAFF.load[1] * this.skill[kind]) + (this.trait === 'strong' ? 3 : 0) + (this.rank > 0 ? RANK.carry : 0) + (w.world.gift('basket') === 2 ? 2 : 0); }

  /* ---------------------------------------------------------------- moving */

  goto(w, dt, x, y) {
    const r = this.route;
    if (!r || Math.abs(r.x - x) > 3 || Math.abs(r.y - y) > 3) this.route = { x, y, via: w.waypoints(this.x, this.y, x, y) };
    const via = this.route.via[0];
    if (via) { if (this.walkTo(dt, via.x, via.y + (this.phase - 3) * 5, this.walkSpeed)) this.route.via.shift(); return false; }
    return this.walkTo(dt, x, y, this.walkSpeed);
  }

  /** Outside the market everybody walks to their place and has a rest. */
  idle(dt, w) {
    this.vx = this.vy = 0; this.away = false; this.atTill = false; this.five = null; this.task = null; this.serve = null;
    this.happyT = Math.max(0, this.happyT - dt); this.walkSpeed = 150;
    this.greet(w, dt);
    this.goto(w, dt, this.homeX(w), this.homeY(w));
    this.animate(dt);
  }
  update(dt, w) {
    this.vx = this.vy = 0;
    if (this.away || this.driving) return;  // out at sea, or on the tractor
    this.workT += dt;
    this.happyT = Math.max(0, this.happyT - dt);
    this.greet(w, dt);
    if (this.five) { this.highFive(w, dt); this.animate(dt); return; }
    const kind = this.task?.kind || JOB_SKILL[this.job?.k] || 'field', focus = this.task?.focused ? STAFF.focus : 1;
    this.rate = this.pace(w, kind) * focus;
    this.walkSpeed = 158 * w.homeWalk * (0.28 + 0.72 * this.rate) * (this.trait === 'strong' ? 0.9 : 1);
    this.cap = this.capacity(kind, w);
    const wasTill = this.atTill;
    this.atTill = false;
    if (this.dayOff) this.goto(w, dt, this.homeX(w), this.homeY(w));
    else if (this.job?.k === 'angler' && w.pier) { this.task = null; w.pier.work(this, w, dt); }
    else if (!this.load && w.tractor.calls(w, this) && !this.carFirst(w)) { this.release(); this.task = null; if (this.goto(w, dt, w.tractor.x, w.tractor.y + 12)) w.tractor.start(w, this); }
    else if (this.job?.k === 'waiter' && !this.task && !this.carFirst(w) && w.rest?.work(this, dt)) { /* at the tables, see restaurant.js */ }
    else if (!this.task && !this.load && this.wantsTill(w, wasTill)) this.runTill(w, dt);
    else if (!this.task && !this.load) {
      this.think -= dt;
      if (this.think <= 0) {
        // Whoever has nothing to do in their own job helps wherever they can.
        this.task = this.choose(w, this.job) || (this.job && !this.crew && this.job.k !== 'waiter' && this.idleT > 0.6 ? this.choose(w, null) : null);
        this.think = this.job ? 0.3 : 0.9;           // deciding for yourself takes a moment
        this.step = 'gather'; this.wait = 0;
      }
      if (!this.task) { this.idleT += dt; if (this.idleT > 0.8) this.goto(w, dt, this.homeX(w), this.homeY(w)); }
    } else if (!this.task) { this.task = this.redirect(w); this.step = 'deliver'; }
    else {
      this.idleT = 0; this.busyT += dt; this.xp[kind] += dt; this.practice(w, dt);
      if (this.step === 'gather') this.gather(w, dt); else this.deliver(w, dt);
    }
    this.animate(dt);
  }
  /** Everything they do makes them better. A new rank is a small party. */
  practice(w, dt) {
    this.exp += dt;
    const r = this.rank;
    if (r + 1 >= RANKS.length || this.exp < RANKS[r + 1].days * UNIT) return;
    this.rank = r + 1; this.happyT = 3;
    w.world.confetti(this.x, this.y - 50, 24); w.sfx('upgrade');
    w.float(`${RANKS[this.rank].name}!`, this.x, this.y - 96, '#e08a1e', 24);
    w.events.push({ type: 'rank', name: this.name, rank: this.rank });
  }
  /** Waves when the player walks by. It never stops the work. */
  greet(w, dt) {
    this.waveT = Math.max(0, this.waveT - dt); this.waved -= dt;
    if (this.waved > 0 || this.stack.length || this.dayOff || this.mood < 34) return;
    const p = w.player, d = dist(this.x, this.y, p.x, p.y);
    if (d < 120 && Math.hypot(p.vx, p.vy) > 40) { this.waveT = 1.1; this.waved = 14; this.fx = clamp((p.x - this.x) / d, -1, 1); }
  }
  /** Two people meet for a moment after a rush. */
  highFive(w, dt) {
    const f = this.five;
    f.t -= dt;
    if (!f.hit && this.goto(w, dt, f.x + f.side * 15, f.y)) { this.fx = -f.side * 0.8; this.fy = 0.2; f.there = true; if (f.with.five?.there && f.with.five.with === this) { f.hit = f.with.five.hit = true; f.t = f.with.five.t = 0.7; w.sfx('pop', 9); w.float('★', f.x, f.y - 74, '#f2a81d', 26); } }
    if (f.t <= 0) this.five = null;
  }
  homeX(w) { if (this.job?.k === 'cook' && w.rest?.open) return 2840 + (w.rest.cooks.indexOf(this) % 8) * 46; if (this.job?.k === 'waiter' && w.rest?.open) return 3430 + (w.rest.waiters.indexOf(this) % 7) * 40; return (w.bay ? 470 : 226) + (w.workers.indexOf(this) % 9) * 42; }
  homeY(w) { if (this.job?.k === 'cook' && w.rest?.open) return 470; if (this.job?.k === 'waiter' && w.rest?.open) return w.rest.bottom + 40; return (w.bay ? 822 : 1058) + Math.floor(w.workers.indexOf(this) / 9) * 25; }

  /** Somebody with the second job "order cars" sees a car they can bring something to. */
  carFirst(w) { return this.cars && !this.dayOff && !!w.world.cars.task(this, true); }
  /** Out on the water all day, there is no time for cars. */
  get canLoad() { return !this.crew && this.job?.k !== 'angler'; }
  /** The register is a place to stand, not an errand. */
  wantsTill(w, was) {
    if (this.sentTo?.open || this.carFirst(w)) return false;
    const clerk = w.workers.find((h) => h.job?.k === 'till' && !h.dayOff && (h === this || !h.cars || !h.task));
    if (clerk) return clerk === this;
    if (w.workers.some((h) => h !== this && h.atTill)) return false;
    return !this.job && w.queue.length >= (was ? 1 : 2) && !w.register.helping(w);
  }
  runTill(w, dt) {
    const r = w.register;
    this.atTill = true;
    this.ready = this.goto(w, dt, r.x + 26, r.y - 34);
    if (this.ready) { this.fx = lerp(this.fx, 0.75, dt * 8); this.fy = lerp(this.fy, 0.5, dt * 8); }
    if (w.queue.length) { this.busyT += dt; this.xp.shop += dt; this.practice(w, dt); this.idleT = 0; } else if (w.world.t > 12) this.idleT += dt * 0.2;
  }

  gather(w, dt) {
    const { type, to } = this.task, plot = w.plots[type];
    if (!w.exists(to)) { this.release(); this.task = null; return; }           // it was sold
    if (this.full || (this.load && this.load >= to.space)) { this.release(); if (!this.incoming) { this.step = 'deliver'; this.wait = 0; } return; }
    const b = this.task.ice;
    if (b) {
      if (!b.count) { if (!this.incoming) { if (this.stack.length) { this.step = 'deliver'; this.wait = 0; } else this.task = null; } return; }
      if (this.goto(w, dt, b.inX, b.inY + 14) && !this.xfer) { b.give(w, this); this.xfer = 0.2; }
      return;
    }
    // Goods for a car come from the crate, the shelf or the field.
    const from = to.car && !this.crop ? to.source(w, this.task.sent) : null;
    if (from === 's') {
      const s = w.shelves[type];
      this.wait = 0;
      if (this.goto(w, dt, s.x, s.y - 48) && !this.xfer) { s.count--; this.receive(w, type, s.x, s.y - 20, true); this.xfer = 0.15; }
      return;
    }
    if (plot && (!to.car || from || this.crop)) {
      let c = this.crop;
      if (!c) {
        let best = 1e9;
        for (const k of plot.crops) { const d = dist(this.x, this.y, k.x, k.y + 12); if (k.ripe && !k.by && !k.gold && d < best) { best = d; c = k; } }
      }
      if (c) {
        this.wait = 0;
        if (this.goto(w, dt, c.x, c.y + 12)) { const n = this.incoming; this.harvest(w, dt, 0.5 * this.rate, 30, type); if (this.incoming > n) this.picked++; }
        return;
      }
    } else {
      const m = w.machines.find((k) => k.makes === type);
      if (!m && !to.car) { this.task = null; return; }
      if (m && (!to.car || from) && this.goto(w, dt, m.outX, m.outY + 10) && m.output > 0) {
        this.wait = 0;
        if (!this.xfer) { m.give(w, this); this.xfer = 0.2; }
        return;
      }
      if (m?.output > 0 && (!to.car || from)) return;
    }
    // Nothing left to pick: leave with what we have, or look for something else.
    this.wait += dt;
    if (this.wait > 0.7 && !this.incoming) { this.wait = 0; if (this.stack.length) this.step = 'deliver'; else this.task = null; }
  }

  deliver(w, dt) {
    const { to } = this.task, shelf = to instanceof Shelf;
    if (!w.exists(to)) { this.task = this.redirect(w); return; }
    if (!this.stack.length) { if (!this.incoming) { this.task = null; this.think = this.job ? 0 : 0.35; } return; }
    const [x, y] = shelf ? [to.x, to.y - 48] : [to.inX, to.inY + 10];
    if (!this.goto(w, dt, x, y)) return;
    if (to.space > 0) {
      this.wait = 0;
      if (this.xfer) return;
      this.xfer = 0.15;
      if (this.trait === 'clumsy' && Math.random() < 0.09) { const p = this.take(); w.puff(p.x, p.y, 6, '#d9b98a'); w.today.dropped++; return; }
      to.accept(w, this, true);
      if (this.rank > 1 && to.space > 1 && to !== w.world.yard && !to.car && Math.random() < RANK.extra) { to.count++; w.float('+1', this.x, this.y - 86, '#2f9e55', 20); }
      return;
    }
    // It filled up meanwhile. Try elsewhere, and in the end give the load up rather than block forever.
    this.wait += dt;
    if (this.wait > 1.2) {
      const alt = this.redirect(w);
      if (alt && alt.to !== to) { this.task = alt; this.wait = 0; }
      else if (this.wait > 7) { const p = this.take(); w.puff(p.x, p.y, 5); this.wait = 6.6; }
    }
  }
  redirect(w) {
    const type = this.stack[this.stack.length - 1], old = this.task || {};
    if (!type) return null;
    const s = w.shelves[type], keep = { kind: old.kind || 'shop', m: old.m || null, focused: old.focused };
    // The people of the restaurant bring it to a kitchen, the counter or the storehouse, all others to the market.
    const yard = (t) => !!(t.plate || t.m?.station || t.m?.kind === 'store'), other = w.targets().find((t) => t.needs === type && t.space > 0 && (this.crew ? yard(t) : !t.plate && !t.m?.station));
    if (this.crew) { if (other) return { type, to: other, ...keep }; this.drop(w); return null; }
    return { type, to: s && s.space > 0 ? s : other || s || old.to || Object.values(w.shelves)[0], ...keep };
  }

  /** Puts down whatever is being carried, for the evening or on leaving. */
  drop(w) { this.release(); for (const t of this.stack.splice(0)) w.putBack(t); this.task = null; this.route = null; }

  /* --------------------------------------------------------------- the night */

  /** Skills grow with practice. Returns the skills that gained a star. */
  learn() {
    const won = [];
    for (const k of KINDS) {
      const before = this.stars(k), speed = this.trait === 'learner' ? 2 : this.trait === 'steady' ? 0.55 : 1;
      this.skill[k] = Math.min(5, this.skill[k] + STAFF.growth * speed * (this.xp[k] / UNIT) * (2 / Math.max(1, this.skill[k])));
      if (this.stars(k) > before) won.push(k);
      this.xp[k] = 0;
    }
    return won;
  }
  /** Mood drifts with pay, a fitting job and rest. */
  sleep(w, fair, cheer) {
    const busy = this.workT ? this.busyT / this.workT : 0, f = this.job ? this.fit(w, this.job) : 3;
    let d = (62 - this.mood) * 0.12;
    if (this.dayOff) d += MOOD.dayOff;
    else d += (busy > 0.88 && this.trait !== 'steady' ? MOOD.tired : 0) + (f >= 3.5 ? MOOD.goodJob : f < 2 ? MOOD.badJob : 0);
    d += this.wage < fair * 0.85 ? -4 : this.wage >= fair * 1.02 ? 3 : 0;
    this.mood = clamp(this.mood + d + (cheer ? 4 : 0), 0, 100);
    // A rest or a job they love makes up for an earlier "No".
    if (this.denied && this.mood > 66) this.denied = 0;
    this.busyT = this.workT = 0;
    this.dayOff = false;
    this.days++;
  }

  /* --------------------------------------------------------------- drawing */

  draw(ctx, w) {
    if (this.away || this.driving) return;
    const cheer = this.happyT > 0 && !this.stack.length, mine = dressed(this, w.teamLook(rankLook(this))), pose = this.five?.hit ? { five: -this.five.side } : this.waveT > 0 && !this.stack.length ? { wave: Math.sin(this.waveT * 18) } : null, own = pose ? { ...mine, ...pose } : mine, look = this.mood < 25 ? { ...own, sad: true } : own;
    ctx.save();
    if (cheer) ctx.translate(0, -Math.abs(Math.sin(this.happyT * 9)) * 13);       // jumps for joy
    drawPerson(ctx, this, look, cheer || this.stack.length > 0);
    ctx.restore();
    if (!(this.job?.k === 'waiter' && !this.task && w.rest?.drawTray(ctx, this))) this.drawStack(ctx);
  }
  drawOverlay(ctx, w) {
    if (this.away || this.driving) return;
    this.drawRing(ctx);
    const n = this.stack.length, y = (n ? this.slot(n).y : this.y - 74) - 16, idle = this.idleT > 6 && !this.dayOff;
    // In Florida the goods in somebody's hands say enough.
    if (n && w.def.terrace && this.happyT <= 0) return;
    const icon = this.dayOff ? 'heart' : idle ? 'zzz' : w.jobIcon(this);
    disc(ctx, 'rgba(58,48,16,.2)', this.x, y + 2, 13); disc(ctx, idle ? '#dfe9ff' : '#fff', this.x, y, 13);
    drawIcon(ctx, icon, this.x, y, 0.72);
    if (this.happyT > 0) drawIcon(ctx, 'star', this.x, y - 24 - (3 - this.happyT) * 6, 1);
  }
}
