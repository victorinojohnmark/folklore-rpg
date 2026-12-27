// Drawing and movement helpers for the monster preview. The game does not use this folder.
import { canvas } from '../../tools/canvas.mjs';

export const INK = '1a1020', WHITE = 'fff8ea';
let S = 144;
/** Parts are drawn on a sheet as big as the monster. Smaller is faster. */
export const useSheet = (size) => { S = size; };

/** Draws one part on its own sheet and outlines it, so parts stay readable where they overlap. */
export function part(c, draw, ink = INK) {
  const sheet = canvas(S, S), t = sheet.cell(0, 0, S, S);
  draw(t);
  if (ink) t.outline(ink);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4; if (sheet.px[k + 3]) c.dot(x, y, sheet.px.subarray(k, k + 3).toString('hex')); }
}
/** Points on a smooth curve through [x, y, half width]. */
export function curve(points) {
  if (points.length === 1) return points;
  const all = [];
  for (let i = 0; i < points.length - 1; i++) for (let s = 0; s <= 1; s += 0.03) {
    const [a, b, d, e] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    all.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * s + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * s * s + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * s ** 3)));
  }
  return all;
}
/** Round body parts, lit from the top left. `strands` adds hair lines. */
export function flesh(t, shapes, ramp, strands = 0) {
  const best = new Map();
  for (const shape of shapes) for (const [x, y, w0] of curve(shape)) {
    const w = Math.max(0.5, w0);
    for (let v = Math.floor(y - w); v <= y + w; v++) for (let u = Math.floor(x - w); u <= x + w; u++) {
      const nx = (u - x) / w, ny = (v - y) / w, d = nx * nx + ny * ny;
      if (d > 1) continue;
      const z = Math.sqrt(1 - d) * w, key = (v + 500) * 1000 + u + 500, old = best.get(key);
      if (!old || z > old[0]) best.set(key, [z, -0.5 * nx - 0.65 * ny + 0.5 * Math.sqrt(1 - d)]);
    }
  }
  for (const [key, [, lit]] of best) {
    const v = Math.floor(key / 1000) - 500, u = (key % 1000) - 500, line = strands ? (Math.sin(u * 1.7 + v * 0.45) * 0.5 + Math.sin(u * 0.75 - v * 0.3 + 1) * 0.6) * strands : 0;
    t.dot(u, v, ramp[Math.max(0, Math.min(4, Math.floor((lit + 0.55 + line) * 3.4)))]);
  }
}
export const body = (c, shapes, ramp, strands, ink) => part(c, (t) => flesh(t, shapes, ramp, strands), ink);

/** Mixes numbers, lists and objects. Anything else comes from the nearer one. */
export const mix = (a, b, t) => {
  if (typeof a === 'number') return a + (b - a) * t;
  if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], t));
  if (a && typeof a === 'object') return Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], t)]));
  return t < 0.5 ? a : b;
};
/** A pose between key poses [[time, pose], ...]. */
export const between = (list, t) => {
  let i = 0;
  while (i < list.length - 2 && t >= list[i + 1][0]) i++;
  const [[t0, a], [t1, b]] = [list[i], list[i + 1]], s = Math.max(0, Math.min(1, (t - t0) / (t1 - t0)));
  return mix(a, b, s * s * (3 - 2 * s));
};
/** Finds the elbow or knee. `bend` 1 puts it to the left when the limb hangs down, -1 to the right. */
export const joint = (a, b, l1, l2, bend) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], far = Math.hypot(dx, dy) || 0.01;
  const d = Math.max(Math.abs(l1 - l2) + 0.5, Math.min(l1 + l2 - 0.3, far)), base = Math.atan2(dy, dx);
  const turn = base + bend * Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return [[a[0] + Math.cos(turn) * l1, a[1] + Math.sin(turn) * l1], [a[0] + Math.cos(base) * d, a[1] + Math.sin(base) * d]];
};
/** Where a foot is while walking: it pushes back on the floor, then swings forward in the air. */
export const step = (phase, stride, lift) => {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.55) return [stride * (1 - (2 * p) / 0.55), 0];
  const s = (p - 0.55) / 0.45;
  return [-stride * Math.cos(s * Math.PI), -Math.sin(s * Math.PI) * lift];
};
/** A turned set of points around [x, y]. The angle is in degrees. */
export const frame = (x, y, angle) => {
  const co = Math.cos((angle * Math.PI) / 180), si = Math.sin((angle * Math.PI) / 180);
  return (a, b, r) => { const q = [x + a * co - b * si, y + a * si + b * co]; if (r !== undefined) q.push(r); return q; };
};
/** Long bony fingers with nails. `angle` is where they point, in degrees. `curl` bends the nails in. */
export const talons = (c, x, y, angle, long, ramp, { nail = 'e8dcc0', spread = 24, palm = 2.4, curl = 0.3 } = {}) => {
  body(c, [[[x, y, palm]]], ramp);
  for (const k of [-1.5, -0.5, 0.5, 1.5]) {
    const a = ((angle + k * spread) * Math.PI) / 180, b = a + curl, at = (n, turn, from = [x, y]) => [from[0] + Math.cos(turn) * n, from[1] + Math.sin(turn) * n], mid = at(long * 0.6, a);
    part(c, (t) => { t.line(...at(2, a), ...mid, 1, ramp[3]); t.line(...mid, ...at(long * 0.5, b, mid), 1, nail); });
  }
};
