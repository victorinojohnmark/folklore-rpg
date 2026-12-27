// The hero of ../hero5 (the user's own picture, cut into parts), without the scarf and with a salakot on the back. Everything else is the same.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { weapon } from '../weapons/sheet.mjs';

/** Where he stands in the picture. All places below are pixels inside this box. */
const BOX = [655, 380, 160, 200];
function decode(path) {
  const f = readFileSync(path), w = f.readUInt32BE(16), h = f.readUInt32BE(20), type = f[25], n = type === 6 ? 4 : 3, parts = [];
  if (f[24] !== 8 || (type !== 6 && type !== 2) || f[28]) throw new Error('reference.png must be a plain 8-bit color PNG');
  for (let at = 8; at < f.length; at += f.readUInt32BE(at) + 12) if (f.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(f.subarray(at + 8, at + 8 + f.readUInt32BE(at)));
  const raw = inflateSync(Buffer.concat(parts)), line = w * n, out = Buffer.alloc(line * h);
  for (let y = 0; y < h; y++) { const kind = raw[y * (line + 1)]; for (let x = 0; x < line; x++) {
    const a = x >= n ? out[y * line + x - n] : 0, b = y ? out[(y - 1) * line + x] : 0, c = x >= n && y ? out[(y - 1) * line + x - n] : 0, p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    out[y * line + x] = raw[y * (line + 1) + 1 + x] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][kind];
  } }
  return (x, y) => { const k = y * line + x * n; return [out[k], out[k + 1], out[k + 2]]; };
}
const pic = decode(new URL('../hero5/reference.png', import.meta.url)), src = (x, y) => pic(BOX[0] + x, BOX[1] + y);
const inside = (poly, x, y) => { let hit = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[i], [bx, by] = poly[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit; } return hit; };
const INK = [24, 14, 30];
/** A picture of one part: color and alpha for each pixel of the box. */
const blank = () => ({ px: new Float32Array(BOX[2] * BOX[3] * 4) });
function cut(poly, ground) {
  const [, , w, h] = BOX, one = blank(), on = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) on[y * w + x] = inside(poly, x + 0.5, y + 0.5) ? 1 : 0;
  // The ground around him is taken away from the outside in. It stops at his dark outline.
  const isGround = ([r, g, b]) => { const lum = (r + g + b) / 3; return (g > r + 3 && b < g + 14 && lum < 120) || (ground === 'scarf' && r > g + 26 && r > b + 12) || (ground === 'path' && lum > 58 && lum < 135 && r - b < 52 && r >= g && g >= b - 2); };
  const todo = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on[y * w + x]) todo.push(y * w + x);
  while (todo.length) { const k = todo.pop(), x = k % w, y = (k / w) | 0; for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const q = v * w + u; if (u < 0 || v < 0 || u >= w || v >= h || !on[q] || !isGround(src(u, v))) continue; on[q] = 0; todo.push(q); } }
  for (let k = 0; k < w * h; k++) if (on[k]) one.px.set([...src(k % w, (k / w) | 0), 1], k * 4);
  return one;
}
const put = (one, x, y, color) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < BOX[2] && y < BOX[3]) one.px.set([...color, 1], (y * BOX[2] + x) * 4); };
const copy = (one) => ({ px: one.px.slice() });
/** A round stroke on a part, from [x, y, half width] to the next, light at the upper left. */
function stroke(one, points, ramp, keep = false) {
  for (let i = 0; i < points.length - 1; i++) { const [a, b] = [points[i], points[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2) + 1; for (let s = 0; s <= n; s++) { const [x, y, w] = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * s) / n); for (let v = -w; v <= w; v += 0.5) for (let u = -w; u <= w; u += 0.5) if (u * u + v * v <= w * w) { const X = Math.round(x + u), Y = Math.round(y + v); if (keep && !one.px[(Y * BOX[2] + X) * 4 + 3]) continue; const lit = (-u * 0.6 - v * 0.8) / w; put(one, X, Y, ramp[lit > 0.45 ? 2 : lit > -0.35 ? 1 : 0]); } } }
}
const PURPLE = [[38, 28, 46], [56, 46, 66], [76, 66, 84]], RED = [[92, 22, 36], [150, 28, 44], [186, 40, 54]], SHIRT = [[84, 86, 106], [128, 130, 148], [166, 166, 180]], SKIN = [[168, 92, 76], [222, 146, 118], [242, 180, 146]], LEATHER = [[70, 34, 28], [112, 60, 40], [156, 92, 56]];

export const PARTS = {
  head: cut([[49, 44], [54, 27], [64, 16], [72, 15], [80, 18], [98, 17], [106, 11], [116, 14], [122, 20], [131, 21], [134, 34], [138, 43], [144, 50], [143, 60], [138, 68], [131, 78], [124, 77], [123, 86], [116, 92], [108, 95], [92, 94], [80, 87], [70, 87], [60, 80], [55, 66], [50, 56]], 'path'),
  torso: cut([[78, 102], [82, 98], [113, 101], [115, 112], [113, 126], [112, 137], [83, 137], [80, 128], [77, 118]]),
  sword: cut([[12, 84], [31, 85], [47, 94], [65, 109], [72, 111], [74, 116], [68, 122], [66, 131], [58, 139], [50, 136], [48, 128], [55, 125], [40, 116], [26, 107], [16, 96]], 'scarf'),
  sleeve: cut([[62, 104], [68, 97], [76, 96], [80, 101], [80, 111], [76, 115], [69, 113], [64, 111], [59, 109]]),
  hand: cut([[66, 124], [71, 121], [78, 124], [83, 128], [82, 136], [74, 137], [67, 132]]),
  farSleeve: cut([[113, 99], [118, 97], [126, 105], [131, 112], [132, 123], [128, 127], [125, 121], [117, 120], [114, 110]]),
  farHand: cut([[112, 131], [117, 126], [122, 126], [125, 132], [125, 140], [120, 142], [114, 137]]),
  leg: cut([[82, 135], [101, 136], [100, 147], [88, 152], [82, 161], [76, 164], [56, 159], [56, 152], [64, 143], [72, 138]]),
  farLeg: cut([[94, 135], [122, 137], [126, 146], [124, 155], [111, 158], [104, 153], [97, 147]]),
  boot: cut([[54, 157], [62, 159], [75, 163], [74, 168], [69, 171], [68, 184], [64, 189], [49, 189], [44, 183], [46, 175], [52, 170]]),
  farBoot: cut([[106, 156], [113, 157], [121, 152], [127, 153], [127, 163], [135, 165], [140, 170], [140, 179], [111, 178], [109, 165]]),
};
// The red of the scarf is taken away from the parts that touched it.
const isRed = (r, g, b) => r > 58 && r > g * 1.9 && r > b * 1.45;
for (const name of ['head', 'torso', 'sleeve', 'farSleeve']) { const one = PARTS[name]; for (let y = 82; y < 118; y++) for (let x = 40; x < 135; x++) { const k = (y * BOX[2] + x) * 4; if (!one.px[k + 3]) continue; const [r, g, b] = one.px.subarray(k, k + 3); if (name === 'torso' && y < 110 && x > 79 && x < 114) { if (y < 109 && (isRed(r, g, b) || y < 105 || (r + g + b) / 3 < 62)) put(one, x, y, SHIRT[x < 90 ? 2 : x < 105 ? 1 : 0]); } else if (isRed(r, g, b)) { if (name === 'head') one.px[k + 3] = 0; else put(one, x, y, SHIRT[name === 'sleeve' ? 1 : 0]); } } }
{ // an open collar, some skin, and the cord that holds the salakot
  const one = PARTS.torso; for (let y = 96; y < 111; y++) for (let x = 84; x < 110; x++) if (Math.abs(x - 98) < (111 - y) * 0.62) put(one, x, y, SKIN[y < 101 ? 0 : x < 97 ? 2 : 1]);
  stroke(one, [[87, 97, 1.7], [92, 104, 1.6], [98, 111, 1.2]], [SHIRT[0], SHIRT[2], [196, 196, 206]]); stroke(one, [[110, 97, 1.7], [104, 104, 1.6], [98, 111, 1.2]], [SHIRT[0], SHIRT[1], SHIRT[2]]);
  const CORD = [[96, 58, 30], [176, 122, 58], [226, 180, 100]]; stroke(one, [[82, 100, 1.2], [88, 110, 1.2], [97, 117, 1.2]], CORD, true); stroke(one, [[113, 101, 1.2], [107, 110, 1.2], [97, 117, 1.2]], CORD, true); stroke(one, [[97, 117, 2.4], [97, 119, 2.2]], [[120, 40, 34], [186, 66, 48], [232, 120, 80]], true); stroke(one, [[96, 121, 0.9], [95, 126, 0.8]], CORD, true); stroke(one, [[98, 121, 0.9], [100, 125, 0.8]], CORD, true);
}
/** The salakot: a cone of woven straw, seen from above (on his back) and from the side. */
const STRAW = [[70, 42, 32], [116, 76, 48], [164, 118, 72], [202, 160, 102], [232, 204, 150]], BRASS = [[122, 70, 28], [206, 146, 54], [255, 226, 134]], RIM = [[70, 36, 26], [112, 62, 36], [152, 94, 50]];
const weave = (one, x, y, r, a, light) => { // r: 0 at the top of the cone, 1 at the brim. a: the way around
  if (r > 0.9) return put(one, x, y, RIM[light > 0.35 ? 2 : light > -0.3 ? 1 : 0]); const n = 4.3, ring = (r * n) % 1, way = (a / (Math.PI * 2)) * 14 + 70, rib = Math.abs((way % 1) - 0.5); let k = 2.2 + light * 1.7; if (ring < 0.26) k -= 1.5; else if (ring > 0.72) k += 0.5; if (rib > 0.4 && r > 0.25) k -= 0.8; put(one, x, y, STRAW[Math.max(0, Math.min(4, Math.round(k)))]); };
PARTS.hatBack = blank(); { const [cx, cy, R] = [97, 117, 30]; for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) { const u = (x - cx) / R, v = (y - cy) / (R * 0.97), r = Math.hypot(u, v); if (r <= 1) weave(PARTS.hatBack, x, y, r, Math.atan2(v, u), (-u * 0.55 - v * 0.8) / Math.max(0.3, r) * 0.95); } for (const [r, i] of [[5, 0], [4, 1]]) stroke(PARTS.hatBack, [[cx, cy, r], [cx, cy, r]], [BRASS[0], BRASS[i], BRASS[i * 2]]); stroke(PARTS.hatBack, [[cx - 1, cy - 1, 1.4], [cx - 1, cy - 1, 1.4]], [BRASS[2], BRASS[2], [255, 248, 210]]); }
PARTS.hatSide = blank(); { // the top of the cone points away from the back, to the left and a little up
  const c = [66, 110], tip = [41, 97], ry = 35, rx = 12, turn = 0.36, L = [Math.cos(turn), Math.sin(turn)];
  for (let y = 60; y < 150; y++) for (let x = 24; x < 100; x++) { let best = null; for (let r = 0; r <= 1.0001; r += 0.02) { const px = tip[0] + (c[0] - tip[0]) * r, py = tip[1] + (c[1] - tip[1]) * r, dx = x - px, dy = y - py, u = (dx * L[0] + dy * L[1]) / (rx * r + 0.6), v = (-dx * L[1] + dy * L[0]) / (ry * r + 0.6); if (Math.hypot(u, v) <= 1) { best = [r, u, v]; break; } } if (!best) continue; const [r, , v] = best; weave(PARTS.hatSide, x, y, r, Math.asin(Math.max(-1, Math.min(1, v))) * 1.05, -v * 0.85 + 0.12); }
  stroke(PARTS.hatSide, [[tip[0] + 2, tip[1] + 0.5, 3.6], [tip[0], tip[1], 3]], BRASS); }
// Eyes shut, and an open mouth, on copies of the head.
const lids = (one) => { for (const [x, y, w] of [[86, 66, 14], [110, 65, 11]]) { for (let v = 1; v < 13; v++) for (let u = 0; u < w; u++) put(one, x + u, y + v, SKIN[v < 5 ? 1 : 2]); stroke(one, [[x + 1, y + 7, 0.9], [x + w / 2, y + 9, 1], [x + w - 2, y + 7, 0.9]], [INK, INK, INK]); } return one; };
PARTS.headShut = lids(copy(PARTS.head));
PARTS.headShout = copy(PARTS.head); stroke(PARTS.headShout, [[101, 85, 2], [107, 85, 2]], [INK, [92, 26, 34], [92, 26, 34]]);
// From behind: hair where the face was. The locks follow the round head.
PARTS.headBack = copy(PARTS.head);
{ // his own hair again, upside down, so the locks stay the same; it gets darker toward the neck
  const one = PARTS.headBack, from = PARTS.head.px, at = (x, y) => (Math.round(y) * BOX[2] + Math.round(x)) * 4;
  for (let y = 47; y < 95; y++) for (let x = 56; x < 126; x++) {
    if (!one.px[at(x, y) + 3]) continue; const [r, g, b] = [0, 1, 2].map((k) => from[at(x, y) + k]); if (y < 60 && b > g && r < b + 6 && r < 95) continue; // this is hair already
    const k = at(92 + (x - 92) * 0.8 + Math.sin(y * 0.5) * 1.2, 46 - (y - 47) * 0.42), dark = 1 - Math.max(0, (y - 58) / 38) * 0.42, own = from[k + 3] ? [from[k], from[k + 1], from[k + 2]] : PURPLE[1]; put(one, x, y, own.map((v) => v * dark));
  }
  for (const [x, y, dx, len] of [[66, 58, -3, 20], [76, 64, 2, 24], [87, 60, -2, 30], [98, 66, 3, 25], [108, 60, 0, 30], [118, 58, 4, 22]]) stroke(one, [[x, y, 0.7], [x + dx, y + len * 0.5, 1.3], [x + dx * 0.3 + 2, y + len, 0.6]], [PURPLE[0], PURPLE[0], PURPLE[0]], true);
  for (const [x, y, len] of [[71, 60, 12], [92, 62, 14], [113, 61, 12]]) stroke(one, [[x, y, 0.7], [x - 1.5, y + len, 0.5]], [PURPLE[2], PURPLE[2], PURPLE[2]], true);
}
PARTS.torsoBack = copy(PARTS.torso);
{ const one = PARTS.torsoBack; for (let y = 98; y < 126; y++) for (let x = 77; x < 116; x++) if (one.px[(y * BOX[2] + x) * 4 + 3]) put(one, x, y, SHIRT[x < 90 ? 2 : x < 104 ? 1 : 0]); stroke(one, [[92, 108, 1], [90, 124, 1]], [SHIRT[0], SHIRT[0], SHIRT[0]], true); stroke(one, [[84, 98, 2.6], [98, 101, 2.4], [112, 98, 2.6]], [SHIRT[0], SHIRT[1], SHIRT[2]], true); for (let y = 126; y < 136; y++) for (let x = 80; x < 114; x++) if (one.px[(y * BOX[2] + x) * 4 + 3]) put(one, x, y, y < 127 || y > 133 ? INK : LEATHER[y < 129 ? 1 : 0]); }

/** The painted weapons. The sword is a part of the picture; the others come from ../weapons. */
const ARMS = {}, armsOf = (name) => (ARMS[name] ??= weapon(['bamboo-spear', 'iron-bolo', 'kampilan'].indexOf(name)));
export const BLADE = Math.atan2(87 - 129, 15 - 74);
// ---------------------------------------------------------------- One pose
export const WORK = 320, FLOOR = [160, 218], MID = [92, 184];
/** Joints in the picture. */
const J = { neck: [93, 92], hips: [98, 136], shoulder: [74, 101], elbow: [68, 113], hand: [74, 129], farShoulder: [118, 102], farElbow: [126, 119], farHand: [119, 134], hip: [90, 142], ankle: [64, 161], farHip: [109, 141], farAnkle: [117, 156] };
export const REST = { x: 0, y: 0, lean: 0, headX: 0, headY: 0, headTurn: 0, hand: J.hand, tool: 0, off: J.farHand, foot: J.ankle, footTurn: 0, farFoot: J.farAnkle, farTurn: 0, wind: 0.4, flap: 0, hair: 0, shut: 0, shout: 0, behind: 0 };
const rot = ([x, y], a, [ox, oy]) => { const c = Math.cos(a), s = Math.sin(a); return [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]; };
export function draw(p, view = 'front') {
  const px = new Float32Array(WORK * WORK * 4), back = view === 'back', X = FLOOR[0] - MID[0], Y = FLOOR[1] - MID[1];
  const over = (k, r, g, b, a) => { const q = px[k + 3], n = a + q * (1 - a); if (n <= 0) return; for (const [i, v] of [[0, r], [1, g], [2, b]]) px[k + i] = (v * a + px[k + i] * q * (1 - a)) / n; px[k + 3] = n; };
  /** Lays a part down so that point a goes to A and point b goes to B. The width stays the same. */
  const lay = (one, a, A, b, B, { edge = 0, bend } = {}) => {
    const d = [b[0] - a[0], b[1] - a[1]], D = [B[0] - A[0], B[1] - A[1]], long = Math.hypot(...d), LONG = Math.max(1, Math.hypot(...D)), e = [d[0] / long, d[1] / long], E = [D[0] / LONG, D[1] / LONG], k = long / LONG;
    const alpha = new Float32Array(WORK * WORK), color = new Float32Array(WORK * WORK * 3);
    for (let y = 0; y < WORK; y++) for (let x = 0; x < WORK; x++) {
      const qx = x + 0.5 - X - A[0], qy = y + 0.5 - Y - A[1], s = (qx * E[0] + qy * E[1]) * k, t = -qx * E[1] + qy * E[0]; let u = a[0] + s * e[0] - t * e[1] - 0.5, v = a[1] + s * e[1] + t * e[0] - 0.5; if (bend) u -= bend(v);
      if (u < -1 || v < -1 || u > BOX[2] || v > BOX[3]) continue;
      const u0 = Math.floor(u), v0 = Math.floor(v), fu = u - u0, fv = v - v0; let q = 0, r = 0, g = 0, bl = 0;
      for (const [i, j, w] of [[0, 0, (1 - fu) * (1 - fv)], [1, 0, fu * (1 - fv)], [0, 1, (1 - fu) * fv], [1, 1, fu * fv]]) { const U = u0 + i, V = v0 + j; if (U < 0 || V < 0 || U >= BOX[2] || V >= BOX[3]) continue; const m = (V * BOX[2] + U) * 4, o = one.px[m + 3] * w; q += o; r += one.px[m] * o; g += one.px[m + 1] * o; bl += one.px[m + 2] * o; }
      if (q > 0.01) { alpha[y * WORK + x] = q; color.set([r / q, g / q, bl / q], (y * WORK + x) * 3); }
    }
    if (edge) for (let y = 2; y < WORK - 2; y++) for (let x = 2; x < WORK - 2; x++) { if (alpha[y * WORK + x] > 0.9) continue; let near = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) near = Math.max(near, alpha[(y + j) * WORK + x + i]); if (near > 0.3) over((y * WORK + x) * 4, ...INK, Math.min(1, near)); }
    for (let k2 = 0; k2 < WORK * WORK; k2++) if (alpha[k2]) over(k2 * 4, color[k2 * 3], color[k2 * 3 + 1], color[k2 * 3 + 2], Math.min(1, alpha[k2]));
  };
  /** A drawn limb with an outline, for what the picture does not show. */
  const limb = (points, ramp) => { for (const grow of [1.8, 0]) for (let i = 0; i < points.length - 1; i++) { const [a, b] = [points[i], points[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])) + 1; for (let s = 0; s <= n; s++) { const [x, y, w0] = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * s) / n), w = w0 + grow; for (let v = Math.floor(-w); v <= w; v++) for (let u = Math.floor(-w); u <= w; u++) if (u * u + v * v <= w * w) { const m = (Math.round(y + v + Y) * WORK + Math.round(x + u + X)) * 4; if (m < 0 || m >= px.length) continue; const lit = (-u * 0.5 - v * 0.85) / w; over(m, ...(grow ? INK : ramp[lit > 0.4 ? 2 : lit > -0.4 ? 1 : 0]), 1); } } } };
  const fold = (points, color) => { for (let i = 0; i < points.length - 1; i++) for (let s = 0; s <= 1; s += 0.05) { const x = points[i][0] + (points[i + 1][0] - points[i][0]) * s, y = points[i][1] + (points[i + 1][1] - points[i][1]) * s; for (const d of [0, 1]) over((Math.round(y + d + Y) * WORK + Math.round(x + X)) * 4, ...color, 1); } };
  const go = (q) => { const [x, y] = rot(q, p.lean, J.hips); return [x + p.x, y + p.y]; };
  const down = (q) => [q[0], q[1] + 20], turned = (q, a, A, t) => { const [x, y] = rot(q, t, a); return [x - a[0] + A[0], y - a[1] + A[1]]; };
  const elbow = (S, H, la, lb, bend) => { const d = [H[0] - S[0], H[1] - S[1]], far = Math.max(1, Math.hypot(...d)), D = Math.min(la + lb - 0.5, far), c = Math.max(-1, Math.min(1, (la * la + D * D - lb * lb) / (2 * la * D))), a = Math.atan2(d[1], d[0]) + bend * Math.acos(c); return [S[0] + Math.cos(a) * la * Math.max(1, far / (la + lb)), S[1] + Math.sin(a) * la * Math.max(1, far / (la + lb))]; };

  /** The salakot hangs from the neck. It lifts in the wind and swings a little later than the body. */
  const salakot = () => { const J0 = [93, 96], at = go(J0), swing = back ? (p.hair * 0.012 + Math.sin(p.flap * Math.PI * 2) * 0.05) : 0.02 + (p.wind - 0.4) * 0.34 + Math.sin(p.flap * Math.PI * 2) * 0.035 + p.hair * 0.008; lay(PARTS[back ? 'hatBack' : 'hatSide'], J0, [at[0], at[1] + (back ? Math.abs(p.headY) * 0.5 : 0)], down(J0), turned(down(J0), J0, [at[0], at[1] + (back ? Math.abs(p.headY) * 0.5 : 0)], p.lean + swing), { edge: 1 }); };
  const neck = () => { const a = go([98, 101]), n = go(J.neck); limb([[a[0], a[1], 6.4], [n[0] + 4 + p.headX * 0.6, n[1] - 3 + p.headY * 0.6, 6.2]], [SKIN[0], SKIN[0], SKIN[1]]); };
  const leg = (part, boot, H, A, a, foot, turn) => { const h = go(H); lay(PARTS[part], H, h, A, foot, { edge: 1 }); lay(PARTS[boot], A, foot, down(A), turned(down(A), A, foot, turn), { edge: 0 }); };
  const arm = (S, E, H, sleeve, hand, target, bend) => { const s = go(S), e = elbow(s, target, 14, 16, bend); limb([[...e, 4.2], [...target, 4]], SKIN); lay(PARTS[sleeve], S, s, E, e, { edge: 1 }); const ang = Math.atan2(target[1] - e[1], target[0] - e[0]) - Math.atan2(H[1] - E[1], H[0] - E[0]); lay(PARTS[hand], H, target, down(H), turned(down(H), H, target, ang), { edge: 1 }); };
  const hand = [p.hand[0] + p.x, p.hand[1] + p.y], off = [p.off[0] + p.x, p.off[1] + p.y];
  /** A painted weapon in the hand. `p.slide` moves the hand along the handle; `p.flip` turns the sharp side over. */
  const hold = () => { const one = armsOf(p.weapon), a = BLADE + p.tool, c = Math.cos(a), s = Math.sin(a), n = 3; for (let y = 0; y < WORK; y++) for (let x = 0; x < WORK; x++) { const mx = x + 0.5 - X - hand[0], my = y + 0.5 - Y - hand[1], mu = mx * c + my * s + one.mid[0] + (p.slide ?? 0), mv = -mx * s + my * c; if (mu < -2 || mu > one.w + 2 || Math.abs(mv) > one.mid[1] + 2) continue; let r = 0, g = 0, b = 0, q = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = x + (i + 0.5) / n - X - hand[0], dy = y + (j + 0.5) / n - Y - hand[1], u = Math.floor(dx * c + dy * s + one.mid[0] + (p.slide ?? 0)), v = Math.floor((-dx * s + dy * c) * (p.flip ? -1 : 1) + one.mid[1]); if (u < 0 || v < 0 || u >= one.w || v >= one.h) continue; const k = (v * one.w + u) * 4; if (!one.px[k + 3]) continue; r += one.px[k]; g += one.px[k + 1]; b += one.px[k + 2]; q++; } if (q) over((y * WORK + x) * 4, r / q, g / q, b / q, q / (n * n)); } };
  const armed = () => { if (p.weapon && p.weapon !== 'sword') hold(); else lay(PARTS.sword, J.hand, hand, down(J.hand), turned(down(J.hand), J.hand, hand, p.tool), {}); arm(J.shoulder, J.elbow, J.hand, 'sleeve', 'hand', hand, 1); };

  if (p.behind) armed();
  if (!back) salakot(); neck();
  leg('farLeg', 'farBoot', J.farHip, J.farAnkle, 0, p.farFoot, p.farTurn); leg('leg', 'boot', J.hip, J.ankle, 0, p.foot, p.footTurn);
  lay(PARTS[back ? 'torsoBack' : 'torso'], J.hips, go(J.hips), J.neck, go(J.neck), { edge: 1 });
  arm(J.farShoulder, J.farElbow, J.farHand, 'farSleeve', 'farHand', off, -1);
  if (!p.behind && !p.over) armed();
  if (back) salakot();
  const n = go(J.neck), N = [n[0] + p.headX, n[1] + p.headY], face = back ? 'headBack' : p.shut > 0.5 ? 'headShut' : p.shout > 0.5 ? 'headShout' : 'head';
  lay(PARTS[face], J.neck, N, down(J.neck), turned(down(J.neck), J.neck, N, p.lean * 0.6 + p.headTurn), { bend: (v) => (v < 62 ? (p.hair * (62 - v)) / 48 : 0) });
  if (p.over && !p.behind) armed();
  return px;
}
