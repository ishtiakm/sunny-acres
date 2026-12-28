// Short, happy moments for when the team runs the farm: two special powers and three surprises.
// All of it is a bonus. Nothing goes wrong when nobody touches it. World inherits from Moments.

import { Customer, TREES, clamp, disc, dist, label, pick, rand } from './entities.js';
import { BUS, MERCHANT_DEAL, POWERS, PRIZE, STEP_CHARGE, SURPRISE, TOYS } from './rules.js';
import { Orders } from './bay.js';
import { Ride } from './vehicles.js';

const BUS_X = 1365, WAGON_X = 480;

/** A child from the bus: small, quick, and never a lost shopper. */
class Kid extends Customer {
  constructor(w, x, y, wants, i) {
    super(w, x, y, wants);
    this.kid = true; this.speed = rand(185, 225); this.look.hat = ''; this.pat = 1;
    this.path = [{ x: this.lane, y: 1150 }, { x: this.lane, y: 560 }];
    this.wait = i * 0.28;
  }
  enter(dt, w) { if ((this.wait -= dt) > 0) return; super.enter(dt, w); }
  exit(w) { super.exit(w); this.path[this.path.length - 1] = { x: this.path[0].x, y: 1190 }; this.path.push({ x: BUS_X + 80, y: 1200 }); }
  /** Children never give up. They take whatever is there. */
  lose() {}
  startShelf(w) {
    const o = this.wants[this.at], s = o && w.shelves[o.type];
    if (o && !o.got && (!s || s.count < 1 || w.blocked(o.type))) { const best = Object.keys(w.shelves).filter((t) => !w.blocked(t)).sort((a, b) => w.shelves[b].count - w.shelves[a].count)[0]; if (best) o.type = best; }
    super.startShelf(w);
  }
  small(ctx, k, fn) { ctx.save(); ctx.translate(this.x, this.y); ctx.scale(k, k); ctx.translate(-this.x, -this.y); fn(); ctx.restore(); }
  draw(ctx, w) { if (this.wait > 0) return; this.small(ctx, 0.74, () => super.draw(ctx, w)); }
  drawBubble(ctx, w) { if (this.wait > 0) return; this.small(ctx, 0.84, () => super.drawBubble(ctx, w)); }
}

export class Moments extends Orders {
  setupMoments() {
    this.setupOrders();
    this.charge = { harvest: 0.3, express: 0.3 };
    this.wave = null;                // Big Harvest while it rolls
    this.express = null;             // Express Checkout while it lasts
    this.rides = [];                 // vehicles on the road
    this.surprise = null;            // the bus, the golden crop or the merchant
    this.surpriseDay = 0;            // at most one a day
    this.surpriseAt = rand(...SURPRISE.at);
    this.lastSurprise = '';
    this.promised = [];                  // surprises that the level promised
    this.stepsDone = 0;
    this.hushed = false;             // main.js: a card or a story is on the screen, or about to be
  }
  /** A promised bus that is on the road while somebody leaves comes again. */
  packMoments() { const p = this.surprise?.promised; return { charge: this.charge, surpriseDay: p ? this.day - 1 : this.surpriseDay, lastSurprise: this.lastSurprise, promised: p ? [this.surprise.k, ...this.promised] : this.promised, steps: this.stepsDone }; }
  loadMoments(s = {}) {
    for (const k in this.charge) if (Number.isFinite(s.charge?.[k])) this.charge[k] = clamp(s.charge[k], 0, 1);
    this.surpriseDay = Number.isFinite(s.surpriseDay) ? s.surpriseDay : 0;
    this.lastSurprise = SURPRISE.kinds.includes(s.lastSurprise) ? s.lastSurprise : '';
    this.promised = Array.isArray(s.promised) ? s.promised.filter((k) => SURPRISE.kinds.includes(k)).slice(0, 3) : [];
    // A save from before 3.1 does not celebrate steps that are long done.
    this.stepsDone = Number.isFinite(s.steps) ? clamp(s.steps, 0, 2) : this.steps.filter((n) => this.progress(this.level.goal)[0] >= n).length;
  }
  /** Extra money that no shopper paid. */
  bonus(n) { this.money += n; this.farm.today.earned += n; this.lv.earned += n; }
  /** Money for Rose's travel fund, which lasts for the whole journey. */
  toFund(n, at, what = '') {
    if (this.chest.prize(n, this.level.key + what, this.day)) this.events.push({ type: 'fund', n, at });
    else { this.bonus(n); this.events.push({ type: 'toast', text: `A golden prize: +$${n}!` }); }
  }

  updateMoments(dt) {
    for (const r of this.rides) r.update(dt);
    if (this.rides.some((r) => r.gone)) this.rides = this.rides.filter((r) => !r.gone);
    this.updateRoad(dt);
    if (this.wave) this.rollWave(dt);
    if (this.express) this.runExpress(dt);
    this.checkSteps();
    if (this.surprise) this[this.surprise.k](dt); else this.maybeSurprise();
  }

  /* ----------------------------------------------------------------- steps */

  /** The two marks on the way to the goal. */
  get steps() { const n = this.level.goal.n; return this.level.steps || [Math.ceil(n / 3), Math.ceil(n * 2 / 3)]; }
  checkSteps() {
    const [now, of] = this.progress(this.level.goal);
    if (this.stepsDone > 1 || now < this.steps[this.stepsDone] || now >= of) return;
    const i = this.stepsDone++, f = this.farm, r = f.register, promise = this.level.bring?.[i];
    if (promise) this.promised.push(promise);
    for (const k in this.charge) this.charge[k] = Math.min(1, this.charge[k] + STEP_CHARGE);
    this.confetti(r.x, r.y - 70, 34); this.ring(r.x, r.y - 30);
    for (const c of f.customers) if (c.state !== 'enter') c.clap(r);
    for (const w of f.workers) w.happyT = 1.6;
    this.events.push({ type: 'step', i, left: of - now });
  }

  /* ---------------------------------------------------------------- powers */

  /** Every sale fills both buttons a little: about once or twice a day. */
  charged() {
    if (!this.has('powers')) return;
    const day = 15 + 9 * Object.keys(this.farm.shelves).length * (this.level.crowd || 1);
    for (const k in POWERS) this.charge[k] = Math.min(1, this.charge[k] + 1 / (day * POWERS[k].days));
  }
  ready(k) { return this.has('powers') && this.phase === 'day' && this.charge[k] >= 1 && (k === 'harvest' ? !this.wave && !!this.waveField : !this.express && this.farm.queue.length > 0); }
  use(k) {
    if (!this.ready(k)) return false;
    this.charge[k] = 0;
    this.mark(k);
    if (k === 'harvest') { this.wave = { plot: this.waveField, t: 0 }; for (const c of this.wave.plot.crops) c.by?.release(); this.farm.sfx('upgrade'); }
    else { this.express = { t: POWERS.express.time, next: 0.1, n: 0, tips: 0 }; this.farm.sfx('ding'); }
    return true;
  }
  /** The field whose crops are needed most. */
  get waveField() {
    const f = this.farm;
    let best = null, top = -1;
    for (const t in f.plots) {
      const v = f.plots[t].crops.length * f.def.prices[t] * (f.short(t) || f.machines.some((m) => f.short(m.makes) && m.ports.some((p) => p.needs === t)) ? 3 : 1) * (f.plots[t].work ? 0.5 : 1);
      if (v > top) { top = v; best = f.plots[t]; }
    }
    return best;
  }
  rollWave(dt) {
    const v = this.wave, p = v.plot, f = this.farm, was = v.t;
    v.t += dt / POWERS.harvest.time;
    const edge = (t) => p.x - p.w / 2 - 30 + t * (p.w + 60);
    p.crops.forEach((c, i) => {
      if (c.x > edge(v.t) || c.x <= edge(was)) return;
      c.by?.release(); c.gold = 0; c.g = 0; c.pop = 0;
      f.puff(c.x, c.y - 18, 6, '#ffe58a');
      for (let j = 0; j < POWERS.harvest.each; j++) { f.today.made[p.type] = (f.today.made[p.type] || 0) + 1; this.fling(p.type, c.x, c.y - 26, i * 0.02 + j * 0.12); }
      f.sfx('pop', i % 12);
    });
    if (v.t >= 1) this.wave = null;
  }
  /** One item flies to wherever it is needed: a kitchen, its shelf, or the crates beside the shelf. */
  fling(type, x, y, delay = 0, only = false) {
    const f = this.farm, s = f.shelves[type], ports = f.targets().filter((q) => q.needs === type && q.space > 0).sort((a, b) => a.count + a.incoming - b.count - b.incoming), port = ports[0];
    const o = { dur: 0.75, h: 130, delay };
    if (port && (only || !s || s.space <= 0 || port.count + port.incoming < s.count + s.incoming)) { port.incoming++; this.send(type, x, y, { x: port.inX, y: port.inY - 14 }, () => { port.incoming--; port.count++; port.bump = 1; }, o); return; }
    if (!s) return;
    if (s.space > 0) { s.incoming++; this.send(type, x, y, s.itemPos(s.count + s.incoming - 1), () => { s.incoming--; if (!this.packs(type, s)) s.count = Math.min(s.cap, s.count + 1); s.bump = 1; }, o); } else this.send(type, x, y, { x: s.x + 77, y: s.y }, () => { s.back++; }, o);
  }
  runExpress(dt) {
    const e = this.express, f = this.farm, r = f.register;
    e.t -= dt; e.next -= dt;
    if (e.next <= 0 && f.queue.length) {
      e.next = 0.17;
      const c = f.queue.shift(), n = ++e.n, tip = Math.round(c.total * Math.min(POWERS.express.most, n * POWERS.express.tip));
      e.tips += tip; c.total += tip; e.last = this.time;
      f.checkout(c); c.exit(f);
      f.sfx('cash', n); r.bump = 1;
      this.coins(c.x, c.y - 40, 3);
      this.float(tip ? `+$${tip}` : '♥', c.x, c.y - 90, tip ? '#2f9e55' : '#e8503f', 21);
    }
    if (e.t <= 0) { this.express = null; if (e.n) this.events.push({ type: 'express', n: e.n, tips: e.tips }); }
  }

  /* ------------------------------------------------------------- surprises */

  maybeSurprise() {
    if (!this.has('surprises') || this.guided || this.hushed || (this.reached && !this.staying) || this.surpriseDay === this.day || this.t < SURPRISE.at[0] || this.t > this.dayLen - SURPRISE.end) return;
    const kinds = this.promised.length ? this.promised : this.t >= this.surpriseAt && !this.eventOn ? SURPRISE.kinds.filter((k) => k !== this.lastSurprise) : [];
    for (const k of [...kinds].sort(() => (this.promised.length ? 0 : Math.random() - 0.5))) if (this.start(k)) { if (this.promised.includes(k)) { this.promised.splice(this.promised.indexOf(k), 1); this.surprise.promised = true; } return; }
    this.surpriseAt = this.t + 6;
  }
  start(k) {
    const f = this.farm;
    if (k === 'bus') {
      if (this.t > this.dayLen - BUS.time) return false;
      const n = this.level.extra.k === 'kids' ? Math.ceil(this.level.extra.n * 1.35) : BUS.kids[0] + BUS.kids[1] * Object.keys(f.shelves).length;
      this.surprise = { k, n, served: 0, back: 0, kids: [], left: BUS.time, ride: new Ride('bus', BUS_X) };
      this.rides.push(this.surprise.ride);
      f.sfx('horn');
    } else if (k === 'crop') {
      const list = Object.values(f.plots).flatMap((p) => p.crops.filter((c) => c.ripe && !c.by));
      if (!list.length) return false;
      const c = pick(list);
      c.gold = SURPRISE.crop;
      this.surprise = { k, c, prize: PRIZE[this.level.state] };
      f.sfx('chime');
    } else {
      const o = this.merchantOffer();
      if (!o) return false;
      this.surprise = { k, offer: o, left: SURPRISE.deal, ride: new Ride('wagon', WAGON_X) };
      this.rides.push(this.surprise.ride);
      f.sfx('horn');
    }
    this.surpriseDay = this.day; this.lastSurprise = k;
    this.events.push({ type: 'surprise', k, at: k === 'crop' ? { x: this.surprise.c.x, y: this.surprise.c.y } : { x: this.surprise.ride.stop, y: 1190, road: true } });
    return true;
  }
  /** Closing time, or the end of a level. */
  endSurprise() { const s = this.surprise; if (!s) return; if (s.c) s.c.gold = 0; if (s.ride && s.ride.state !== 'out') s.ride.leave(1); this.surprise = null; }

  bus(dt) {
    const s = this.surprise, f = this.farm;
    if (s.ride.state === 'in') return;
    if (!s.out) {
      s.out = true; s.ride.seats = 0; s.left = Math.min(BUS.time, this.dayLen - this.t - 5);
      const types = Object.keys(f.shelves).sort((a, b) => f.shelves[b].count - f.shelves[a].count);
      for (let i = 0; i < s.n; i++) {
        const a = types[i % Math.min(types.length, 3)], two = Math.random() < 0.35, c = new Kid(f, BUS_X + 84 + rand(-6, 6), 1190, [{ type: a, n: two ? 2 : 1, got: 0 }], i);
        s.kids.push(c); f.customers.push(c);
      }
    }
    s.left -= dt;
    const away = s.kids.filter((c) => !c.gone && c.state !== 'leave');
    if (s.left <= 0 && !s.over) {
      s.over = true; s.left = 0; f.sfx('horn');
      for (const c of away) { const i = f.queue.indexOf(c); if (i >= 0) f.queue.splice(i, 1); for (const t of c.stack.splice(0)) f.putBack(t); c.exit(f); }
    }
    s.ride.seats = clamp(Math.round(5 * s.kids.filter((c) => c.gone).length / s.n), 0, 5);
    if (s.kids.some((c) => !c.gone)) return;
    // Everybody is back on board.
    const good = s.served >= s.n * BUS.good, pay = good ? s.served * PRIZE[this.level.state] / 5 : 0;
    if (pay) { this.bonus(pay); this.coins(s.ride.x, s.ride.y - 60, 16); }
    s.ride.leave(good ? 1 : 0);
    f.sfx('horn');
    this.events.push({ type: 'busOff', n: s.served, of: s.n, pay });
    this.surprise = null;
  }
  crop(dt) {
    const { c } = this.surprise, p = this.player;
    c.gold -= dt;
    if (Math.random() < dt * 9) this.puff(c.x + rand(-16, 16), c.y - rand(8, 46), 1, '#fff3a8');
    if (dist(p.x, p.y, c.x, c.y) < 40) { this.takeGold(); return; }
    if (c.gold <= 0) { c.gold = 0; this.surprise = null; }
  }
  /** Tapped or walked through. */
  takeGold() {
    const s = this.surprise;
    if (s?.k !== 'crop') return false;
    s.c.gold = 0; s.c.g = 0; s.c.pop = 0; this.surprise = null;
    this.mark('gold');
    this.confetti(s.c.x, s.c.y - 30, 34); this.ring(s.c.x, s.c.y - 10); this.farm.sfx('fanfare');
    this.toFund(s.prize, { x: s.c.x, y: s.c.y - 30 });
    return true;
  }
  /** What piles up the most, and a good price for it. */
  merchantOffer() {
    const f = this.farm, rare = Object.keys(TOYS).filter((id) => TOYS[id].rare && !this.chest.toys[id] && this.has('gear') && this.purse(TOYS[id].cost));
    if (rare.length && Math.random() < 0.5) { const toy = pick(rare); return { toy, pay: TOYS[toy].cost, from: this.purse(TOYS[toy].cost) }; }
    let best = null, top = 5;
    for (const t in f.shelves) { const s = f.shelves[t], n = s.count + s.back + Math.min(8, f.supply(t)); if (s.count >= 4 && n > top) { top = n; best = t; } }
    if (!best) return null;
    const n = Math.min(MERCHANT_DEAL.most, f.shelves[best].count - 1);
    return { type: best, n, pay: Math.max(5, Math.round(n * f.price(best, 1) * MERCHANT_DEAL.pay)) };
  }
  merchant(dt) {
    const s = this.surprise;
    if (!s.ride.stopped) return;
    s.left -= dt;
    if (s.left <= 0) this.answer(false);
  }
  /** Yes or no to the merchant. */
  answer(yes) {
    const s = this.surprise, f = this.farm;
    if (s?.k !== 'merchant' || !s.ride.stopped) return false;
    this.mark('merchant');
    const o = s.offer, shelf = f.shelves[o.type];
    if (yes && o.toy && this.buyToy(o.toy, o.from)) { this.confetti(s.ride.x, s.ride.y - 80, 30); this.events.push({ type: 'toy', id: o.toy }); }
    if (yes && shelf) {
      const n = Math.min(o.n, shelf.count), pay = Math.round(o.pay * n / o.n);
      for (let i = 0; i < n; i++) { const p = shelf.itemPos(--shelf.count); this.send(o.type, p.x, p.y, { x: s.ride.x - 20, y: s.ride.y - 50 }, () => { s.ride.bump = 1; f.sfx('pop', i % 12); }, { dur: 0.8, h: 120, delay: i * 0.06 }); }
      this.bonus(pay);
      for (const o2 of [f.today.sold, this.lv.sold]) o2[o.type] = (o2[o.type] || 0) + n;
      this.coins(s.ride.x, s.ride.y - 60, 14); f.sfx('cash', 5);
      this.events.push({ type: 'toast', text: `Barnaby pays $${pay}!` });
    }
    s.ride.leave(1); this.surprise = null;
    return true;
  }

  /* --------------------------------------------------------------- drawing */

  drawMoments(ctx) {
    const v = this.wave, r = this.farm.register, e = this.express, b = this.surprise;
    if (v) {
      const p = v.plot, x = p.x - p.w / 2 - 30 + v.t * (p.w + 60), top = p.y - p.h / 2 - 40, g = ctx.createLinearGradient(x - 90, 0, x + 14, 0);
      g.addColorStop(0, 'rgba(255,214,77,0)'); g.addColorStop(0.75, 'rgba(255,214,77,.65)'); g.addColorStop(1, 'rgba(255,255,230,.95)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 90, top + 20); for (let i = 0; i <= 8; i++) ctx.lineTo(x + Math.sin(this.time * 14 + i) * 9, top + i * (p.h + 60) / 8); ctx.lineTo(x - 90, top + p.h + 50); ctx.closePath(); ctx.fill();
      if (Math.random() < 0.6) this.puff(x, p.y + rand(-p.h / 2, p.h / 2), 2, '#fff3a8');
    }
    if (e) {
      const k = Math.min(1, e.t), s = 1 + Math.max(0, 0.18 - (this.time - (e.last ?? -9))) * 2;
      ctx.save(); ctx.globalAlpha = k; ctx.translate(r.x + 150, r.y - 104); ctx.scale(s, s);
      label(ctx, e.n ? `COMBO x${e.n}` : 'EXPRESS!', 0, 0, 34, '#fff', '#e8503f', 9); ctx.restore();
      ctx.save(); ctx.globalAlpha = k * (0.25 + Math.sin(this.time * 16) * 0.12); disc(ctx, '#ffd34d', r.x + 230, r.y + 22, 210, 44); ctx.restore();
    }
    if (b?.k === 'bus' && b.out) label(ctx, `${b.served} / ${b.n}`, b.ride.x, b.ride.y - 112, 26, '#fff', '#b57a10', 7);
  }
}
/** Trees glow higher up than plants. */
export const goldAt = (c) => c.y - (TREES.has(c.type) ? 44 : 24);
