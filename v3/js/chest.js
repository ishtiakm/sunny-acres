// What belongs to the player and not to a farm: Rose's travel fund and what it bought.
// It rides along on the truck, so it lasts for the whole journey.

const whole = (v, max = 1e9) => (Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);

export class Chest {
  constructor(s) {
    s = s && typeof s === 'object' ? s : {};
    this.fund = whole(s.fund);
    this.gold = {};                  // the last day in each level on which a prize went into the fund
    for (const k in s.gold || {}) this.gold[k] = whole(s.gold[k], 9999);
  }
  pack() { return { fund: this.fund, gold: this.gold }; }

  /** A prize for the fund. Each day of a level pays once, so starting again never pays twice. */
  prize(n, key, day) {
    if ((this.gold[key] || 0) >= day) return false;
    this.gold[key] = day;
    this.fund += n;
    return true;
  }
}
