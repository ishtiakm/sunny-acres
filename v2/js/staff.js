// Workers: people with a face, three skills, a trait, a wage, a mood and a job.

import { Actor, SKINS, HAIR, SHIRTS, clamp, lerp, rand, pick, dist, drawPerson, drawIcon, disc, Shelf } from './entities.js';
import { JOB_SKILL, NAMES, SKILLS, STAFF, TRAITS } from './rules.js';

const KINDS = Object.keys(SKILLS);
export const sameJob = (a, b) => (!a && !b) || (!!a && !!b && a.k === b.k && a.id === b.id);

/* ------------------------------------------------------------- candidates */

/** What someone with these skills usually earns per day. */
export function fairWage(skill, trait, factor = 1) {
  const v = KINDS.map((k) => Math.floor(skill[k])).sort((a, b) => b - a), w = STAFF.wage;
  return Math.round((w.base + v[0] * w.best + (v[1] + v[2]) * w.other) * (TRAITS[trait]?.wage ?? 1) * factor);
}
const newLook = () => { const c = pick(SHIRTS); return { skin: pick(SKINS), hair: pick(HAIR), shirt: c, band: c, bun: Math.random() < 0.3, long: Math.random() < 0.4, apron: '#7a5638', shoes: '#4e3527', hat: Math.random() < 0.6 ? 'straw' : '' }; };

/** `level` rises slowly over the game, so later applicants are better. */
export function candidate(world, level, want) {
  const skill = {}, best = want || pick(KINDS), used = new Set([...world.everyone(), ...world.pool, ...world.returning].map((w) => w.name));
  for (const k of KINDS) skill[k] = k === best ? clamp(Math.round(level + rand(-0.6, 1.1)), 1, 5) : clamp(Math.round(rand(0.6, level * 0.75)), 1, 4);
  const trait = pick(Object.keys(TRAITS)), free = NAMES.filter((n) => !used.has(n));
  const wage = Math.max(20, Math.round(fairWage(skill, trait, world.rules.wage) * rand(0.92, 1.1)));
  return { id: world.nextId++, name: pick(free.length ? free : NAMES), look: newLook(), skill, trait, wage, mood: 70 };
}

/* ----------------------------------------------------------------- worker */

const SAVED = ['id', 'name', 'look', 'skill', 'trait', 'wage', 'mood', 'job', 'job2', 'manager', 'asks', 'refused', 'warned', 'dayOff', 'moveTo', 'days'];

export class Worker extends Actor {
  constructor(d, x, y) {
    super(x, y);
    Object.assign(this, { job: null, job2: null, manager: false, asks: 0, refused: 0, warned: false, dayOff: false, moveTo: null, days: 0, mood: 70 }, d);
    Object.assign(this, { task: null, wait: 0, think: rand(0, 0.4), route: null, idleT: 0, busyT: 0, workT: 0, xp: { field: 0, kitchen: 0, shop: 0 }, picked: 0, atTill: false, happyT: 0 });
  }
  pack() { const o = {}; for (const k of SAVED) o[k] = this[k]; return o; }

  /* ------------------------------------------------------------- abilities */

  stars(kind) { return Math.floor(this.skill[kind]); }
  /** How well a job suits this worker, 1 to 5. */
  fit(w, job) {
    if (!job) return 3;
    const s = this.skill[JOB_SKILL[job.k]], m = job.k === 'machine' && w.machines.find((x) => x.id === job.id);
    let bonus = 0;
    if (this.trait === 'animals') bonus = m?.kind && m.kind !== 'house' ? 1 : -0.3;
    if (this.trait === 'chatty' && job.k === 'stock') bonus = 0.4;
    if (this.trait === 'strong' && (job.k === 'field' || job.k === 'dock')) bonus = 0.4;
    return clamp(s + bonus, 1, 5);
  }
  get moodFactor() { return this.mood > 66 ? 1.05 : this.mood > 33 ? 1 : 0.88; }
  get moodIcon() { return this.mood > 66 ? 'smile' : this.mood > 33 ? 'meh' : 'frown'; }

  pace(w, kind) {
    let k = (STAFF.pace[0] + STAFF.pace[1] * this.skill[kind]) * this.moodFactor * w.order;
    if (this.trait === 'owl') k *= w.world.t < 50 ? 0.75 : 1.14;
    if (this.trait === 'animals') { const m = this.task?.m; k *= m && m.kind !== 'house' ? 1.28 : 0.96; }
    return k;
  }
  tillSpeed(w) { return this.pace(w, 'shop') * (sameJob(this.job, { k: 'till' }) ? STAFF.focus : 1) * (this.trait === 'chatty' ? 0.82 : 1); }

  /* ----------------------------------------------------------- finding work */

  /** All errands that belong to a job; `null` means anything useful. */
  errands(w, job, add) {
    const all = !job, k = job?.k;
    for (const type in w.plots) {
      if (!(all || (k === 'field' && job.id === type))) continue;
      this.offer(w, type, 'field', add, null);
    }
    for (const m of w.machines) {
      if (m.locked || !(all || (k === 'machine' && job.id === m.id))) continue;
      for (const p of m.ports) if (p.space > 2) add(p.needs, p, 'kitchen', 1.5 + (1 - Math.min(1, (m.output + p.count) / 8)) * 1.6 + (w.short(m.makes) ? 1.8 : 0), m);
      this.offer(w, m.makes, 'kitchen', add, m);
    }
    if (all || k === 'stock') for (const type in w.shelves) this.toShelf(w, type, 'shop', add, null);
    if (w.truck && (all || k === 'dock')) for (const l of w.truck.lines) if (l.space > 0) add(l.needs, l, 'shop', k === 'dock' ? 6 : 2.4, null);
    if (w.dry && (all || k === 'water')) for (const t in w.plots) if (w.plots[t].space > 0) add('water', w.plots[t], 'field', w.plots[t].water < 0.25 ? 5 : 1.6, null);
  }
  toShelf(w, type, kind, add, m) {
    const s = w.shelves[type], heading = w.workers.reduce((a, h) => a + (h !== this && h.task?.to === s ? h.load : 0), 0), space = s.space - heading;
    if (space >= 2) add(type, s, kind, 1 + (space / s.cap) * 1.7 + (w.short(type) ? 1.7 : 0), m);
  }
  /** Goods from one field or machine: to the shelf, or wherever else they are an ingredient. */
  offer(w, type, kind, add, m) {
    this.toShelf(w, type, kind, add, m);
    for (const o of w.machines) if (!o.locked) for (const p of o.ports) if (p.needs === type && p.space > 2) add(type, p, kind, 1.2 + (1 - Math.min(1, (o.output + p.count) / 8)) * 1.5 + (w.short(o.makes) ? 1.5 : 0), m);
  }

  choose(w, job) {
    let best = null, top = 0;
    const cap = this.capacity('field');
    this.errands(w, job, (type, to, kind, score, m) => {
      const n = type === 'water' ? 9 : w.supply(type);
      if (!n) return;
      for (const h of w.workers) if (h !== this && h.task) { if (h.task.to === to) score -= 0.9; else if (h.task.type === type) score -= 0.45; }
      if (!job) score += (this.skill[kind] - 2.5) * 0.35;      // people drift to what they are good at
      score += Math.min(n, cap) * 0.09 - dist(this.x, this.y, to.x ?? to.inX, to.y ?? to.inY) * 0.0002;
      if (score > top) { top = score; best = { type, to, kind, m, focused: !!job }; }
    });
    return best;
  }
  capacity(kind) { return Math.round(STAFF.load[0] + STAFF.load[1] * this.skill[kind]) + (this.trait === 'strong' ? 3 : 0); }

  /* ---------------------------------------------------------------- moving */

  goto(w, dt, x, y) {
    const r = this.route;
    if (!r || Math.abs(r.x - x) > 3 || Math.abs(r.y - y) > 3) this.route = { x, y, via: w.waypoints(this.x, this.y, x, y) };
    const via = this.route.via[0];
    if (via) { if (this.walkTo(dt, via.x, via.y + (this.phase - 3) * 5, this.walkSpeed)) this.route.via.shift(); return false; }
    return this.walkTo(dt, x, y, this.walkSpeed);
  }

  update(dt, w) {
    this.vx = this.vy = 0;
    this.workT += dt;
    this.happyT = Math.max(0, this.happyT - dt);
    const kind = this.task?.kind || JOB_SKILL[this.job?.k] || 'field', focus = this.task?.focused ? STAFF.focus : 1;
    this.rate = this.pace(w, kind) * focus;
    this.walkSpeed = 158 * (0.28 + 0.72 * this.rate) * (this.trait === 'strong' ? 0.9 : 1);
    this.cap = this.capacity(kind);
    const wasTill = this.atTill;
    this.atTill = false;
    if (this.dayOff) this.goto(w, dt, this.homeX(w), this.homeY(w));
    else if (this.manager) this.goto(w, dt, w.ox + 850, 830);
    else if (!this.task && !this.load && this.wantsTill(w, wasTill)) this.runTill(w, dt);
    else if (!this.task && !this.load) {
      this.think -= dt;
      if (this.think <= 0) {
        this.task = this.choose(w, this.job) || (this.job && this.job2 && !sameJob(this.job2, { k: 'till' }) ? this.choose(w, this.job2) : null);
        this.think = this.job ? 0.3 : 0.9;           // deciding for yourself takes a moment
        this.step = 'gather'; this.wait = 0;
      }
      if (!this.task) { this.idleT += dt; if (this.idleT > 0.8) this.goto(w, dt, this.homeX(w), this.homeY(w)); }
    } else if (!this.task) { this.task = this.redirect(w); this.step = 'deliver'; }
    else {
      this.idleT = 0; this.busyT += dt; this.xp[kind] += dt;
      if (this.step === 'gather') this.gather(w, dt); else this.deliver(w, dt);
    }
    this.animate(dt);
  }
  homeX(w) { return w.ox + 548 + (w.workers.indexOf(this) % 6) * 52; }
  homeY(w) { return 812 + Math.floor(w.workers.indexOf(this) / 6) * 34; }

  /** The register is a place to stand, not an errand. */
  wantsTill(w, was) {
    const taken = w.workers.some((h) => h !== this && h.atTill && (h.job?.k === 'till' || !(this.job?.k === 'till')));
    if (taken) return false;
    if (this.job?.k === 'till') return !(this.job2 && !w.queue.length && !was);
    if (w.workers.some((h) => h !== this && h.job?.k === 'till' && !h.dayOff && !h.manager)) return false;
    return (!this.job || this.job2?.k === 'till') && w.queue.length >= (was ? 1 : 2) && !w.register.helping(w);
  }
  runTill(w, dt) {
    const r = w.register;
    if (this.job?.k === 'till' && this.job2 && !w.queue.length) { this.think -= dt; if (this.think <= 0) { this.think = 0.5; this.task = this.choose(w, this.job2); this.step = 'gather'; if (this.task) return; } }
    this.atTill = true;
    this.ready = this.goto(w, dt, r.x + 26, r.y - 34);
    if (this.ready) { this.fx = lerp(this.fx, 0.75, dt * 8); this.fy = lerp(this.fy, 0.5, dt * 8); }
    if (w.queue.length) { this.busyT += dt; this.xp.shop += dt; this.idleT = 0; } else if (w.world.t > 12) this.idleT += dt * 0.2;
  }

  gather(w, dt) {
    const { type, to } = this.task, plot = w.plots[type];
    if (to.m?.locked || plot?.locked) { this.release(); this.task = null; return; }
    if (this.full || (this.load && this.load >= to.space)) { this.release(); if (!this.incoming) { this.step = 'deliver'; this.wait = 0; } return; }
    if (plot) {
      let c = this.crop;
      if (!c) {
        let best = 1e9;
        for (const k of plot.crops) { const d = dist(this.x, this.y, k.x, k.y + 12); if (k.ripe && !k.by && d < best) { best = d; c = k; } }
      }
      if (c) {
        this.wait = 0;
        if (this.goto(w, dt, c.x, c.y + 12)) { const n = this.incoming; this.harvest(w, dt, 0.5 * this.rate, 30, type); if (this.incoming > n) this.picked++; }
        return;
      }
    } else {
      const m = type === 'water' ? w.well : w.machines.find((k) => k.makes === type);
      if (this.goto(w, dt, m.outX, m.outY + 10) && m.output > 0) {
        this.wait = 0;
        if (!this.xfer) { m.give(w, this); this.xfer = 0.2; }
        return;
      }
      if (m.output > 0) return;
    }
    // Nothing left to pick: leave with what we have, or look for something else.
    this.wait += dt;
    if (this.wait > 0.7 && !this.incoming) { this.wait = 0; if (this.stack.length) this.step = 'deliver'; else this.task = null; }
  }

  deliver(w, dt) {
    const { to } = this.task, shelf = to instanceof Shelf;
    if (!this.stack.length) { if (!this.incoming) { this.task = null; this.think = this.job ? 0 : 0.35; } return; }
    const [x, y] = shelf ? [to.x, to.y - 48] : [to.inX, to.inY + 10];
    if (!this.goto(w, dt, x, y)) return;
    if (to.space > 0) {
      this.wait = 0;
      if (this.xfer) return;
      this.xfer = 0.15;
      if (this.trait === 'clumsy' && Math.random() < 0.09) { const p = this.take(); w.puff(p.x, p.y, 6, '#d9b98a'); w.today.dropped++; return; }
      to.accept(w, this, true);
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
    const other = w.targets().find((t) => t.needs === type && t.space > 0);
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
      this.skill[k] = Math.min(5, this.skill[k] + STAFF.growth * speed * (this.xp[k] / 150) * (2 / Math.max(1, this.skill[k])));
      if (this.stars(k) > before) won.push(k);
      this.xp[k] = 0;
    }
    return won;
  }
  /** Mood drifts with pay, a fitting job and rest. */
  sleep(w, fair, cheer) {
    const busy = this.workT ? this.busyT / this.workT : 0;
    let d = (62 - this.mood) * 0.1;
    if (this.dayOff) d += 24;
    else {
      if (busy > 0.8 && this.trait !== 'steady') d -= 7;
      else if (busy < 0.6) d += 3;
      const f = this.job ? this.fit(w, this.job) : 3;
      d += f >= 3.5 ? 5 : f < 2 ? -6 : 1;
      if (this.manager) d += 3;
    }
    d += this.wage < fair * 0.9 ? -6 : this.wage >= fair * 1.02 ? 3 : 0;
    this.mood = clamp(this.mood + d + (cheer ? 3 : 0), 0, 100);
    this.busyT = this.workT = 0;
    this.dayOff = false;
    this.days++;
  }

  /* --------------------------------------------------------------- drawing */

  get jobIcon() { return this.icon; }
  draw(ctx, w) {
    const look = this.manager ? { ...this.look, hat: 'cap', band: '#3a4a68', apron: '', shirt: '#4c6190' } : this.look;
    if (!this.face || this.face.of !== this.mood < 25) this.face = { of: this.mood < 25 };
    drawPerson(ctx, this, this.mood < 25 ? { ...look, sad: true } : look, this.stack.length > 0);
    this.drawStack(ctx);
  }
  drawOverlay(ctx, w) {
    this.drawRing(ctx);
    if (!w.world.has('staff')) return;
    const n = this.stack.length, y = (n ? this.slot(n).y : this.y - 74) - 16, idle = this.idleT > 6 && !this.dayOff && !this.manager;
    const icon = this.dayOff ? 'heart' : idle ? 'zzz' : w.jobIcon(this);
    disc(ctx, 'rgba(58,48,16,.2)', this.x, y + 2, 13); disc(ctx, idle ? '#dfe9ff' : '#fff', this.x, y, 13);
    drawIcon(ctx, icon, this.x, y, 0.72);
    if (this.happyT > 0) drawIcon(ctx, 'star', this.x, y - 24 - (3 - this.happyT) * 6, 1);
  }
}
