// The farmer finds the way alone, around fences, shelves and buildings. Used by "Build it".

const CELL = 34, R = 18;

/** Points from one place to another, or a straight line when there is no better way.
    `solids` are the things in the way, `area` is { l, t, r, b }: where feet may go. */
export function route(solids, area, x0, y0, x1, y1) {
  const free = (x, y) => x >= area.l && x <= area.r && y >= area.t && y <= area.b && !solids.some((s) => x > s.x - R && x < s.x + s.w + R && y > s.y - R && y < s.y + s.h + R);
  const clear = (ax, ay, bx, by) => { const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 12); for (let i = 1; i < n; i++) if (!free(ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return false; return true; };
  if (clear(x0, y0, x1, y1)) return [{ x: x1, y: y1 }];
  const W = Math.ceil((area.r - area.l) / CELL) + 1, H = Math.ceil((area.b - area.t) / CELL) + 1;
  const X = (i) => area.l + i % W * CELL, Y = (i) => area.t + Math.floor(i / W) * CELL, near = (x, y) => { let best = -1, d = 1e9; for (let i = 0; i < W * H; i++) { const q = Math.hypot(X(i) - x, Y(i) - y); if (q < d && free(X(i), Y(i))) { d = q; best = i; } } return best; };
  const a = near(x0, y0), b = near(x1, y1);
  if (a < 0 || b < 0) return [{ x: x1, y: y1 }];
  const cost = new Map([[a, 0]]), from = new Map(), open = [[0, a]], done = new Set();
  while (open.length) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i;
    const [, i] = open.splice(k, 1)[0];
    if (i === b) break;
    if (done.has(i)) continue;
    done.add(i);
    const cx = i % W, cy = Math.floor(i / W);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = cx + dx, ny = cy + dy, j = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || done.has(j) || !free(X(j), Y(j)) || (dx && dy && !(free(X(i) + dx * CELL, Y(i)) && free(X(i), Y(i) + dy * CELL)))) continue;
      const c = cost.get(i) + Math.hypot(dx, dy);
      if (c >= (cost.get(j) ?? 1e9)) continue;
      cost.set(j, c); from.set(j, i); open.push([c + Math.hypot(X(j) - X(b), Y(j) - Y(b)) / CELL, j]);
    }
  }
  if (!from.has(b) && a !== b) return [{ x: x1, y: y1 }];
  const all = [{ x: x1, y: y1 }];
  for (let i = b; i !== undefined; i = from.get(i)) all.unshift({ x: X(i), y: Y(i) });
  // Straight lines wherever nothing is in between.
  const out = []; let p = { x: x0, y: y0 }, i = 0;
  while (i < all.length) { let j = all.length - 1; while (j > i && !clear(p.x, p.y, all[j].x, all[j].y)) j--; out.push(all[j]); p = all[j]; i = j + 1; }
  return out;
}
