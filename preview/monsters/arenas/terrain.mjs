// Where the ground is worn and where it is wet. The painter and the page both use this, so the water moves where it was painted.
const hash = (x, y, n) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(n, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth noise, 0 to 1. */
export const noise = (x, y, size, n) => { const u = x / size, v = y / size, a = Math.floor(u), b = Math.floor(v), s = (t) => t * t * (3 - 2 * t), p = s(u - a), q = s(v - b); return (hash(a, b, n) * (1 - p) + hash(a + 1, b, n) * p) * (1 - q) + (hash(a, b + 1, n) * (1 - p) + hash(a + 1, b + 1, n) * p) * q; };
const toPath = (x, y, path, flat) => { let best = 1e9; for (let i = 1; i < path.length; i++) { const [ax, ay] = path[i - 1], [bx, by] = path[i], t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, (y - ay - (by - ay) * t) * flat)); } return best; };
const rough = (x, y) => (noise(x, y, 11, 4) - 0.5) * 13 + (noise(x, y, 4, 5) - 0.5) * 6;
/** Above 0 is bare earth: paths and yards. */
export const worn = ({ paths = [], yards = [] }, x, y) => {
  const mx = x + (noise(x, y, 70, 1) - 0.5) * 60, my = y + (noise(x, y, 70, 2) - 0.5) * 46, wide = 16 + noise(x, y, 90, 3) * 24; let best = -99;
  for (const path of paths) best = Math.max(best, wide - toPath(mx, my, path, 1.45)); for (const [cx, cy, rx, ry] of yards) best = Math.max(best, (1 - Math.hypot((mx - cx) / rx, (my - cy) / ry)) * ry); return best + rough(x, y);
};
/** Above 0 is water, and the number is how far it is from the shore. `sea` is a coast at the top; `flood` is water everywhere except on the islands. */
export const wet = ({ sea, ponds = [], rivers = [], flood, isles = [] }, x, y) => {
  const mx = x + (noise(x, y, 80, 31) - 0.5) * 50, my = y + (noise(x, y, 80, 32) - 0.5) * 36; let best = -99;
  if (sea) best = Math.max(best, sea + (noise(x, 0, 120, 33) - 0.5) * 46 + (noise(x, 0, 30, 34) - 0.5) * 10 - y); for (const [cx, cy, rx, ry] of ponds) best = Math.max(best, (1 - Math.hypot((mx - cx) / rx, (my - cy) / ry)) * ry); for (const { path, wide } of rivers) best = Math.max(best, wide - toPath(mx, my, path, 1.3));
  if (flood) { best = 60; for (const [cx, cy, rx, ry] of isles) best = Math.min(best, (Math.hypot((mx - cx) / rx, (my - cy) / ry) - 1) * ry); }
  return best + (sea ? 0 : rough(x, y) * 0.6);
};
/** The stone platform of the Moon Temple. Above 0 is stone. */
export const plate = ([cx, cy, rx, ry], x, y) => (1 - Math.pow(Math.pow(Math.abs(x - cx) / rx, 3.2) + Math.pow(Math.abs(y - cy) / ry, 3.2), 1 / 3.2)) * ry + (noise(x, y, 22, 51) - 0.5) * 9 + (noise(x, y, 7, 52) - 0.5) * 5;
