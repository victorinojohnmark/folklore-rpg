// Paints like the hero's picture: soft round shapes, light from the upper left, a dark line around every part, and a face made from his own.
import { PARTS } from '../../monsters/hero5/puppet.mjs';
export const WORK = 320, INK = [24, 14, 30], ORIGIN = [160 - 96, 218 - 184];
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, s) => { const u = x / s, v = y / s, a = Math.floor(u), b = Math.floor(v), f = (t) => t * t * (3 - 2 * t), p = f(u - a), q = f(v - b); return (hash(a, b) * (1 - p) + hash(a + 1, b) * p) * (1 - q) + (hash(a, b + 1) * (1 - p) + hash(a + 1, b + 1) * p) * q; };
const rgb = (c) => (typeof c === 'string' ? [0, 2, 4].map((k) => parseInt(c.slice(k, k + 2), 16)) : c);
/** Four colors, from dark to light. */
export const ramp = (...c) => c.map(rgb);
const pick = (r, t) => { const v = Math.max(0, Math.min(r.length - 1, Math.round(t * 2) / 2)), i = Math.min(r.length - 2, Math.floor(v)), f = v - i; return [0, 1, 2].map((k) => r[i][k] + (r[i + 1][k] - r[i][k]) * f); };
const smooth = (points) => { if (points.length < 3) return points; const out = []; for (let i = 0; i < points.length - 1; i++) for (let s = 0; s < 1; s += 0.125) { const [a, b, d, e] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]]; out.push(b.map((_, k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * s + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * s * s + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * s ** 3))); } out.push(points.at(-1)); return out; };

export function brush() {
  const px = new Float32Array(WORK * WORK * 4); let move = (q) => q, size = 1;
  const over = (k, c, a = 1) => { const q = px[k + 3], n = a + q * (1 - a); if (n <= 0) return; for (let i = 0; i < 3; i++) px[k + i] = (c[i] * a + px[k + i] * q * (1 - a)) / n; px[k + 3] = n; };
  const at = (q) => { const [x, y] = move(q); return [x + ORIGIN[0], y + ORIGIN[1]]; };
  /** Fills everything where `test` is true, round at the edge. `tone` is the middle color; `mark` changes it in places; `paint` can give another color. */
  function fill(box, test, colors, { tone = 1.6, round = 7, line = 1.5, ink = INK, mark, paint, flat = 1, seed = 0 } = {}) {
    const [x0, y0, x1, y1] = [Math.max(3, Math.floor(box[0] - 3)), Math.max(3, Math.floor(box[1] - 3)), Math.min(WORK - 4, Math.ceil(box[2] + 3)), Math.min(WORK - 4, Math.ceil(box[3] + 3))], w = x1 - x0 + 1, h = y1 - y0 + 1; if (w < 3 || h < 3) return;
    const on = new Uint8Array(w * h), far = new Float32Array(w * h).fill(99); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) on[y * w + x] = test(x + x0 + 0.5, y + y0 + 0.5) ? 1 : 0;
    for (let k = 0; k < w * h; k++) if (!on[k]) far[k] = 0;
    for (const [dir, start] of [[1, 0], [-1, w * h - 1]]) for (let n = 0, k = start; n < w * h; n++, k += dir) { const x = k % w; if (!far[k]) continue; const s = dir, a = far[k - s] ?? 0, b = far[k - s * w] ?? 0; far[k] = Math.min(far[k], a + 1, b + 1, (x > 0 && x < w - 1 ? Math.min(far[k - s * w - 1] ?? 0, far[k - s * w + 1] ?? 0) : 0) + 1.41); }
    if (line) { const L = Math.ceil(line); for (let y = L; y < h - L; y++) for (let x = L; x < w - L; x++) { if (on[y * w + x]) continue; let near = 0; for (let j = -L; j <= L; j++) for (let i = -L; i <= L; i++) if (i * i + j * j <= line * line && on[(y + j) * w + x + i]) near = 1; if (near) over(((y + y0) * WORK + x + x0) * 4, ink); } }
    const R = round * size, up = (k) => { const d = Math.min(1, (far[k] ?? 0) / R); return Math.sqrt(1 - (1 - d) * (1 - d)) * R; };
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const k = y * w + x; if (!on[k]) continue; const gx = (up(k + 1) - up(k - 1)) / 2, gy = (up(k + w) - up(k - w)) / 2, X = x + x0, Y = y + y0, lit = (-gx * -0.55 + -gy * -0.8) * flat; let t = tone + Math.max(-1.5, Math.min(1.3, lit * 1.15)) + (noise(X + seed * 31, Y * 1.2, 7) - 0.5) * 0.55; if (mark) t += mark(X - ORIGIN[0], Y - ORIGIN[1]) ?? 0; const other = paint?.(X - ORIGIN[0], Y - ORIGIN[1]); over((Y * WORK + X) * 4, pick(other ?? colors, t)); }
  }
  const inside = (p) => (x, y) => { let hit = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit; return hit; };
  const boxOf = (p, r = 0) => [Math.min(...p.map((q) => q[0])) - r, Math.min(...p.map((q) => q[1])) - r, Math.max(...p.map((q) => q[0])) + r, Math.max(...p.map((q) => q[1])) + r];
  const B = {
    px, set(f, s = 1) { move = f; size = s; }, at,
    /** A shape from corners. `soft` makes the corners round. */
    poly(points, colors, o = {}) { let p = o.soft ? smooth([...points, points[0]].map((q) => [...q])) : points; p = p.map(at); fill(boxOf(p), inside(p), colors, o); },
    /** A bending tube through [x, y, half width]. */
    tube(points, colors, o = {}) { const p = smooth(points).map(([x, y, r]) => [...at([x, y]), r * size]), dist = (x, y) => { for (let i = 0; i < p.length - 1; i++) { const [ax, ay, ar] = p[i], [bx, by, br] = p[i + 1], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), r = ar + (br - ar) * t, u = x - ax - dx * t, v = y - ay - dy * t; if (u * u + v * v <= r * r) return true; } return false; }; fill(boxOf(p, Math.max(...p.map((q) => q[2]))), dist, colors, { round: Math.max(2, Math.max(...points.map((q) => q[2]))), ...o }); },
    oval([x, y], rx, ry, colors, o = {}) { const [cx, cy] = at([x, y]), a = rx * size, b = ry * size, c = Math.cos(o.turn ?? 0), s = Math.sin(o.turn ?? 0), r = Math.max(a, b); fill([cx - r, cy - r, cx + r, cy + r], (u, v) => { const p = u - cx, q = v - cy, e = (p * c + q * s) / a, f = (-p * s + q * c) / b; return e * e + f * f <= 1; }, colors, { round: Math.min(rx, ry), ...o }); },
    /** A plain line, without light. */
    line(points, color, wide = 1) { const c = rgb(color), p = smooth(points).map((q) => at([q[0], q[1]])); for (let i = 0; i < p.length - 1; i++) { const n = Math.ceil(Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]) * 2) + 1; for (let s = 0; s <= n; s++) { const x = p[i][0] + ((p[i + 1][0] - p[i][0]) * s) / n, y = p[i][1] + ((p[i + 1][1] - p[i][1]) * s) / n, r = (wide * size) / 2; for (let v = Math.floor(y - r); v <= y + r; v++) for (let u = Math.floor(x - r); u <= x + r; u++) if ((u + 0.5 - x) ** 2 + (v + 0.5 - y) ** 2 <= r * r + 0.3) over((v * WORK + u) * 4, c); } } },
    /** A picture part of the hero. `color` can change every dot, or leave it out. */
    stamp(part, color) { const from = PARTS[part].px, [ax, ay] = at([0, 0]), [bx, by] = at([160, 200]); for (let Y = Math.floor(ay); Y < by; Y++) for (let X = Math.floor(ax); X < bx; X++) { const u = ((X + 0.5 - ax) / (bx - ax)) * 160, v = ((Y + 0.5 - ay) / (by - ay)) * 200, x = Math.floor(u), y = Math.floor(v), k = (y * 160 + x) * 4; if (x < 0 || y < 0 || x > 159 || y > 199 || !from[k + 3] || X < 0 || Y < 0 || X >= WORK || Y >= WORK) continue; const c = color([from[k], from[k + 1], from[k + 2]], x, y); if (c) over((Y * WORK + X) * 4, c); } },
  };
  return B;
}
