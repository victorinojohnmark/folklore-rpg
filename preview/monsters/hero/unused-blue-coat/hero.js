// The hero, painted and lit with pixelcore (MIT, github.com/xikhar/pixelcore). bake.mjs runs this once for every strip of pictures.
// Few big shapes and quiet night colors, like the monsters and the arenas. His red scarf is the one strong color.
import * as P from './engine/pixelcore.js';
import { FOOT, FRAMES, PER, SIZE, smooth } from './moves.mjs';
import { joint } from './rig.mjs';
const { createApp, setFrame, setStyle, layerStack, bakeScene, buildPalette, registerPalette, hexToLinear, rampFrom, Z, shapeRect, shapePoly, shapeCurve, shapeEllipse, shapeMove, formFlat, formRound, formSweep, formRelief, paintSurface } = P;
const strip = +(new URLSearchParams(globalThis.location?.search ?? '').get('pass') ?? 0), W = SIZE * PER, H = SIZE * 4;
setFrame(W, H, 1); setStyle({ seed: 3 });
const ramp = (...c) => rampFrom(c, 9);
const HAIR = ramp(0x08060e, 0x171222, 0x2c2438, 0x4e4460, 0x8a80a0), SKIN = ramp(0x2c1420, 0x6a3a38, 0xa8684e, 0xd89c74, 0xf4cca0), LINEN = ramp(0x1c1828, 0x4a4454, 0x847a7c, 0xbcae9c, 0xe8dcc4), COAT = ramp(0x080a18, 0x141a30, 0x243050, 0x3c5074, 0x6c88a4);
const SCARF = ramp(0x1c0614, 0x4a0e20, 0x8a1c2a, 0xc03a34, 0xe87c54), PANTS = ramp(0x0a0812, 0x1a1624, 0x322c3c, 0x504a58, 0x807a80), WRAP = ramp(0x1c1418, 0x463630, 0x78614c, 0xa89070, 0xd4c09a), LEATHER = ramp(0x12080c, 0x2e181a, 0x54302a, 0x865640, 0xb88a60), STEEL = ramp(0x181e34, 0x425474, 0x8098b4, 0xc4d6e4, 0xffffff), GOLD = ramp(0x2c1810, 0x6a4418, 0xa87a2c, 0xe0b850, 0xfff0a8);
const INK = 0x120c1a, WHITE = 0xf0eadc, IRIS = 0x4a2a20, TONGUE = 0x7a2430, PINK = 0xff00ff;
registerPalette('hero', buildPalette({ ramps: [HAIR, SKIN, LINEN, COAT, SCARF, PANTS, WRAP, LEATHER, STEEL, GOLD], colors: [INK, WHITE, IRIS, TONGUE, PINK] }));
const stack = layerStack({ planes: 1, near: 0 }), rad = (d) => (d * Math.PI) / 180;
/** All his measures times this. */
const K = 0.9, LEG = 12.8, ARM = 10.4;
/** Thin lines along a bent shape: hair, and folds in cloth. */
const strands = (many, seed) => (F) => { const v = Math.sin(F.v * many + seed) + Math.sin(F.v * many * 0.43 + seed * 2 + F.u * 0.05) * 0.7; return v > 0.75 ? 1 : v < -0.8 ? -1 : 0; };
const folds = (seed, size = 0.5) => (F) => { const v = Math.sin((F.u * 0.55 + F.v * 1.15) * size + seed) + Math.sin(F.v * size * 1.9 - F.u * 0.2 + seed * 3) * 0.5; return v > 0.8 ? 1 : v < -0.85 ? -1 : 0; };

class Pen {
  constructor(L, ox, oy, flip) { Object.assign(this, { L, ox: ox + FOOT[0], oy: oy + FOOT[1], flip, angle: 0, cx: 0, cy: 0 }); }
  to([x, y]) { if (this.angle) { const c = Math.cos(this.angle), s = Math.sin(this.angle), dx = x - this.cx, dy = y - this.cy; x = this.cx + dx * c - dy * s; y = this.cy + dx * s + dy * c; } return [this.ox + (this.flip ? -x : x) * K, this.oy + y * K]; }
  /** A soft dark edge on the shadow side only, so the lit side melts into what is behind it. `edge` 2 goes all around. */
  fill(shape, form, r, body, { edge = 1, contrast = 2.1, pattern = null } = {}) {
    for (const [dx, dy] of edge === 2 ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : edge ? [[1, 0], [0, 1]] : []) paintSurface(this.L, shapeMove(shape, dx, dy), formFlat(), { ramp: [r[0], r[1]], body: 1, light: { unlit: true }, occ: 0 }, { z: Z.PROP, ztest: false });
    paintSurface(this.L, shape, form, { ramp: r, body, pattern, occ: 0, light: { ramp: true, contrast } }, { z: Z.PROP, ztest: false });
  }
  /** A bent shape through [x, y, half width]. */
  limb(points, r, body = 4, o) { const at = points.map((p) => this.to(p)), n = points.length - 1, width = (t) => { const k = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(k); return Math.max(0.9, 2 * K * (points[i][2] + (points[i + 1][2] - points[i][2]) * (k - i))); }; this.fill(shapeCurve(at, { width }), formSweep(at, { width }), r, body, o); }
  oval([x, y], rx, ry, r, body = 4, o) { const [u, v] = this.to([x, y]), a = rx * K, b = ry * K; this.fill(shapeEllipse(u, v, a, b), formRound({ of: 'sphere', box: [u - a, v - b, a * 2, b * 2] }), r, body, o); }
  poly(points, r, body = 4, o = {}) { const s = shapePoly(points.flatMap((p) => this.to(p))); this.fill(s, formRelief({ shape: s, round: o.round ?? 5, bumps: [[0.12, 1.2]], seed: 2 }), r, body, o); }
  /** Dots count from a place in real pixels, so a face stays sharp. */
  dot([u, v], a, b, color, w = 1, h = 1) { this.L.brush({ z: Z.PROP, occ: 0, mat: { unlit: true } }); const x = Math.round(u) + (this.flip ? -a - w + 1 : a); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.L.put(x + i, Math.round(v) + b + j, color); }
}
const mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], w = (p, r) => [p[0], p[1], r];

/** Hair in big locks: root, middle, tip and width. The tips move most. */
const LOCKS = {
  side: { back: [[-5, 2, -9, 6, -13, 9, 3.4], [-7, -3, -13, -1, -18, 2, 3.6], [-6, -7, -12, -9, -17, -8, 3.2]], front: [[-3, -9, -7, -13, -13, -14, 3], [1, -10, 2, -14, -3, -17, 2.6], [-4, -5, -7, 1, -6, 7, 3.2], [1, -10, 7, -8, 10.6, -2, 2.8], [-1, -10, 4, -6, 4.6, 0, 3], [-2, -9, 0, -4, -1, 2.4, 2.8]] },
  front: { back: [[-6, 2, -9, 6, -9, 10, 3], [6, 2, 9, 6, 9, 10, 3]], front: [[-7, -6, -12, -6, -15, -2, 2.8], [7, -6, 12, -6, 14, -3, 2.8], [-3, -10, -8, -13, -12, -12, 2.8], [4, -10, 9, -13, 12, -11, 2.6], [0, -10, -1, -14, 4, -16, 2.6], [-6, -6, -9, 0, -8, 5, 2.8], [6, -6, 9, 0, 8, 5, 2.8], [2, -10, 7, -6, 5.4, 0, 3], [0, -10, -5, -6, -4.4, 0.6, 3.2], [1, -10, 1.6, -5, 0.4, -0.6, 2.4]] },
  back: { back: [], front: [[-7, -6, -12, -5, -15, -1, 3], [7, -6, 12, -5, 15, -1, 3], [-3, -10, -8, -13, -12, -12, 2.8], [4, -10, 9, -13, 12, -12, 2.8], [0, -10, 2, -14, -3, -16, 2.6], [-6, -2, -9, 4, -8, 9, 3.4], [6, -2, 9, 4, 8, 9, 3.4], [-3, -4, -4, 5, -3, 11, 3.8], [3, -4, 4.4, 5, 4, 10.6, 3.8], [0, -8, 0.6, 1, 0, 9, 3.6]] },
};
function head(pen, view, at, p) {
  const [x, y] = at, [sx, sy] = p.sway, lock = ([ax, ay, bx, by, cx, cy, r], i, body, fall) => { const q = 0.75 + ((i * 7) % 5) * 0.14, f = fall ? Math.min(0, sy) * 0.6 : sy; pen.limb([[x + ax, y + ay, r], [x + bx + sx * 0.4 * q, y + by + f * 0.4 * q, r * 0.9], [x + cx + sx * q, y + cy + f * q, 0.3]], HAIR, body, { pattern: strands(1.5, i), contrast: 2.3 }); }, set = LOCKS[view];
  set.back.forEach((l, i) => lock(l, i, 3));
  if (view === 'back') pen.oval([x, y - 1], 9.6, 10, HAIR, 3, { pattern: strands(1.2, 2) });
  else {
    const side = view === 'side'; pen.oval([x - (side ? 2 : 0), y - 2], 9.4, 9.2, HAIR, 3); if (!side) for (const s of [-1, 1]) pen.oval([x + s * 8, y + 2], 1.5, 2.3, SKIN, 3);
    pen.poly((side ? [[-6, -7], [6, -8], [8.4, -3], [8.6, 1], [7.6, 4.6], [4, 8.8], [0.6, 8.4], [-4.4, 4.6]] : [[-8, -7], [8, -7], [8.2, 0.6], [6.8, 5], [2.6, 9], [-2.6, 9], [-6.8, 5], [-8.2, 0.6]]).map(([a, b]) => [x + a, y + b]), SKIN, 6, { round: 4, contrast: 1.5 });
    if (side) { pen.oval([x - 3.4, y + 1.8], 1.6, 2.4, SKIN, 5); } if (!pen.angle) face(pen, view, pen.to([x, y]), p);
  }
  set.front.forEach((l, i) => lock(l, i, i > set.front.length - 4 ? 4 : 3, view !== 'back' && i > set.front.length - 4));
}
function face(pen, view, c, { eyes, mouth }) {
  const d = (...a) => pen.dot(c, ...a), side = view === 'side', low = eyes === 'fierce' ? 1 : 0;
  // Every eye: where it starts, how wide it is, and where the nose is.
  for (const [ex, n, s] of side ? [[0, 3, 1], [5, 2, -1]] : [[-5, 3, 1], [2, 3, -1]]) {
    const at = (a, b, color, len = 1) => d(s > 0 ? ex + a : ex + n - a - len, b, color, len);
    if (eyes === 'shut' || eyes === 'pain') { at(0, 2, INK, n); if (eyes === 'pain') { at(0, 0, HAIR[1], n - 1); at(n - 1, 1, INK); } else at(0, 0, HAIR[2], n); continue; }
    at(0, -1 + low, HAIR[1], n - 1); at(n - 1, low, HAIR[1]); at(0, 1 + (low && n > 2 ? 0 : 0), INK, n); at(0, 2, WHITE, n - 1); at(n - 1, 2, IRIS); if (n > 2) { at(1, 2, IRIS, 2); at(0, 3, SKIN[4], n); }
  }
  const nose = side ? 5 : 0; d(nose - (side ? 1 : 0), 3, SKIN[5], 1, 2); d(nose, 4, SKIN[3]);
  if (mouth === 'shout') { d(nose - 2, 6, INK, 3); d(nose - 2, 7, TONGUE, 3); } else { d(nose - 2, 6, SKIN[2], 3); d(nose - 1, 7, SKIN[4], 2); }
}
/** A long, narrow kampilan-like blade that gets wider toward its tip. */
function sword(pen, [x, y], deg) {
  const a = rad(deg), c = Math.cos(a), s = Math.sin(a), at = (l, k = 0) => [x + c * l - s * k, y + s * l + c * k];
  pen.limb([w(at(-6), 1.1), w(at(1), 1.1)], LEATHER, 4, { edge: 2 }); pen.oval(at(-6.6), 1.5, 1.5, GOLD, 4);
  pen.poly([at(2, -1.6), at(22, -2.3), at(31, 0.8), at(23, 2), at(2, 1.5)], STEEL, 5, { round: 2, edge: 2, contrast: 1.6 }); pen.limb([w(at(4, 0.2), 0.3), w(at(23, 0.2), 0.3)], STEEL, 2, { edge: 0 }); pen.limb([w(at(4, -1.1), 0.3), w(at(25, -1.2), 0.3)], STEEL, 8, { edge: 0 }); pen.limb([w(at(1.6, -3), 1), w(at(1.6, 3), 1)], GOLD, 4);
}
/** The two long ends of the scarf. They are his flag: the wind and every move show in them. */
function tails(pen, [x, y], dir, p, still = 1) {
  const long = (17 + p.wind * 17) * still, drop = 27 - p.wind * 24;
  for (const [i, r] of [[1, 2], [0, 2.6]]) { const pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((q) => [x + dir * long * (0.25 + 0.75 * p.wind) * q * (1 - i * 0.16) + p.sway[0] * q * 0.7, y + i * 3.4 * (0.4 + q) + drop * q * (1 + i * 0.1) + Math.sin(p.phase * Math.PI * 2 - q * 4.4 - i * 1.1) * (1 + p.wind * 3.6) * q, r * (0.75 + Math.sin(q * 2.6) * 0.42)]); pen.limb(pts, SCARF, 4 - i, { pattern: strands(1.1, i + 1) }); const e = pts[5], f = pts[4]; for (const k of [-1.4, 0, 1.4]) pen.limb([[e[0] + k * 0.4, e[1] + k, 0.5], [e[0] + (e[0] - f[0]) * 0.45 + k * 0.4, e[1] + (e[1] - f[1]) * 0.45 + k, 0.4]], SCARF, 6, { edge: 0 }); }
}
function person(pen, view, p) {
  const side = view === 'side', front = view === 'front', { hip, chest, sway } = p, s = front ? -1 : 1, sh = side ? [[chest[0] + 1, chest[1] + 0.5], [chest[0] + 3, chest[1]]] : [[chest[0] + s * 8.4, chest[1] + 0.6], [chest[0] - s * 8.4, chest[1] + 0.6]];
  const bones = (a, b, l, bend) => { const far = Math.hypot(b[0] - a[0], b[1] - a[1]), n = side ? l : Math.min(l, far / 2 + 0.7); return joint(a, b, n, n, bend); };
  const leg = (foot, x, bend, far) => {
    const a = [hip[0] + x, hip[1] + 1], heel = [foot[0], foot[1] - 2.6], [knee, end] = bones(a, heel, LEG, bend), b = far ? 2 : 4;
    pen.limb([w(mid(knee, end, 0.35), 3), w(mid(knee, end, 0.75), 2.4), w(end, 2.2)], WRAP, far ? 3 : 4, { pattern: (F) => (Math.floor(F.u) % 4 === 0 ? -2 : 0) }); // cloth wound around his shins
    if (side) pen.limb([[end[0] - 1.6, end[1] + 1.2, 1.9], [end[0] + 2, end[1] + 1.4, 1.8], [end[0] + 5, end[1] + 2, 1.1]], LEATHER, b); else pen.oval([end[0], end[1] + 1.2], 2.7, 2.2, LEATHER, b);
    pen.limb([w(a, 4.2), w(mid(a, knee, 0.6), 4.3), w(knee, 3.9), w(mid(knee, end, 0.38), 3.2)], PANTS, b, { pattern: folds(far ? 2 : 5) });
  };
  const arm = (a, hand, bend, far) => { const [elbow, end] = bones(a, hand, ARM, bend), b = far ? 3 : 5; pen.limb([w(elbow, 2.1), w(mid(elbow, end, 0.6), 2), w(end, 1.6)], SKIN, b); pen.limb([w(mid(elbow, end, 0.45), 2.2), w(mid(elbow, end, 0.85), 1.9)], WRAP, far ? 3 : 4, { pattern: (F) => (Math.floor(F.u) % 3 === 0 ? -2 : 0) }); pen.oval(end, 2.1, 2, SKIN, b); pen.limb([w(a, 3.1), w(mid(a, elbow, 0.6), 3.3), w(elbow, 3), w(mid(elbow, end, 0.22), 2.7)], LINEN, far ? 3 : 5, { pattern: folds(far ? 1 : 4, 0.7) }); return end; };
  const armed = () => { const [, end] = bones(sh[0], p.hand, ARM, side ? 1 : s > 0 ? -1 : 1); sword(pen, end, p.angle); arm(sh[0], p.hand, side ? 1 : s > 0 ? -1 : 1); };
  const blow = [sway[0] * 0.8 - (side ? p.wind * 6 : 0), sway[1] * 0.5 - p.wind * 2], hem = hip[1] + 11 + blow[1];
  if (p.behind) armed(); if (view !== 'back') tails(pen, side ? [chest[0] - 3, chest[1] - 1] : [chest[0] + 5, chest[1] - 1], side ? -1 : 1, p);
  if (side) arm(sh[1], p.off, 1, true);
  if (view !== 'back') pen.poly([[hip[0] - 6, hip[1] - 4], [hip[0] + 5.5, hip[1] - 4], [hip[0] + 6 + blow[0] * 0.6, hem - 1], [hip[0] - 8 + blow[0], hem]], COAT, 2, { round: 2 }); // the inside of the coat
  leg(p.feet[0], side ? -1.6 : -3.6, side ? -1 : 1, side); leg(p.feet[1], side ? 1.2 : 3.6, -1, false);
  const c = chest, h = hip;
  if (side) {
    pen.poly([[c[0] - 5, c[1] - 1], [c[0] + 5.4, c[1] - 1], [c[0] + 6, c[1] + 7], [h[0] + 5, h[1] + 2], [h[0] - 5, h[1] + 2], [c[0] - 6, c[1] + 7]], LINEN, 4, { pattern: folds(3, 0.6) });
    pen.poly([[c[0] - 5.4, c[1] - 2], [c[0] + 2.4, c[1] - 2], [c[0] + 3.6, c[1] + 8], [h[0] + 2.6, h[1]], [h[0] + 3.6 + blow[0] * 0.5, hem - 1], [h[0] - 3 + blow[0], hem + 1.5], [h[0] - 9 + blow[0] * 1.3, hem - 0.5], [h[0] - 5.4, h[1] - 2], [c[0] - 6.4, c[1] + 7]], COAT, 4, { pattern: folds(6, 0.42) }); pen.limb([[c[0] + 2.6, c[1] + 1, 0.4], [c[0] + 3.4, c[1] + 8, 0.4], [h[0] + 2.6, h[1], 0.4], [h[0] + 3.4 + blow[0] * 0.5, hem - 1.5, 0.4]], GOLD, 4, { edge: 0 });
  } else if (front) {
    pen.poly([[c[0] - 6, c[1] - 1], [c[0] + 6, c[1] - 1], [h[0] + 5.4, h[1] + 2], [h[0] - 5.4, h[1] + 2]], LINEN, 4, { pattern: folds(3, 0.6) });
    for (const k of [-1, 1]) { pen.poly([[c[0] + k * 8.4, c[1] - 1], [c[0] + k * 3.4, c[1] - 2], [c[0] + k * 2.6, c[1] + 8], [h[0] + k * 2.4, h[1]], [h[0] + k * 3.4 + blow[0] * 0.4, hem], [h[0] + k * 9.4 + blow[0], hem - 1.4], [h[0] + k * 6, h[1] - 3], [c[0] + k * 7.6, c[1] + 8]], COAT, k < 0 ? 5 : 3, { pattern: folds(6 + k, 0.42) }); pen.limb([[c[0] + k * 2.8, c[1] + 3, 0.4], [h[0] + k * 2.4, h[1], 0.4], [h[0] + k * 3.4 + blow[0] * 0.4, hem - 1, 0.4]], GOLD, 4, { edge: 0 }); }
  } else pen.poly([[c[0] - 8, c[1] - 2], [c[0] + 8, c[1] - 2], [c[0] + 7.4, c[1] + 8], [h[0] + 6, h[1] - 3], [h[0] + 9 + blow[0], hem], [h[0] + 1 + blow[0], hem + 1.6], [h[0] - 8.6 + blow[0], hem], [h[0] - 6, h[1] - 3], [c[0] - 7.4, c[1] + 8]], COAT, 4, { pattern: folds(6, 0.42) });
  pen.limb(side ? [[h[0] - 5.6, h[1] - 2.4, 1.6], [h[0] + 5, h[1] - 2, 1.6]] : [[h[0] - 6.4, h[1] - 2.6, 1.6], [h[0], h[1] - 1.8, 1.7], [h[0] + 6.4, h[1] - 2.6, 1.6]], LEATHER, 4); if (view !== 'back') pen.oval([h[0] + (side ? 3.6 : 0), h[1] - 2], 1.5, 1.5, GOLD, 5);
  if (!side) arm(sh[1], p.off, s > 0 ? 1 : -1, false);
  if (view === 'back') tails(pen, [c[0] - 1, c[1]], -0.5, p); const n = [c[0] + (side ? 0.6 : 0), c[1] - 2.6];
  if (view !== 'back') pen.poly(side ? [[n[0] - 2, n[1] + 1], [n[0] + 6, n[1] + 1], [n[0] + 5.6, n[1] + 7], [n[0] + 2, n[1] + 10]] : [[n[0] - 6, n[1] + 1], [n[0] + 6, n[1] + 1], [n[0] + 3, n[1] + 8], [n[0] - 0.6, n[1] + 12], [n[0] - 4, n[1] + 7]], SCARF, 4, { pattern: folds(2, 0.7), round: 3 });
  pen.limb(side ? [[n[0] - 6, n[1] + 1.4, 2.6], [n[0], n[1] + 2.6, 3.2], [n[0] + 6, n[1] + 0.8, 2.6]] : [[n[0] - 7, n[1] + 0.6, 2.6], [n[0], n[1] + (view === 'back' ? 1.4 : 2.8), 3.3], [n[0] + 7, n[1] + 0.6, 2.6]], SCARF, 5, { pattern: strands(1.3, 4) });
  head(pen, view, p.head, p); if (!p.behind) armed();
}
/** Curled up. To the side the whole ball turns. Toward us or away from us, each part goes around a drum. */
function ball(pen, view, p) {
  if (view === 'side') {
    pen.cx = 0; pen.cy = -14; pen.oy -= p.hop; const back = pen.angle; tails(pen, [-6, -22], -1, { ...p, wind: 0.9 }, 0.8); pen.angle = p.turn;
    pen.limb([[5, -6, 5], [-5, -5, 7], [-8, -14, 7.4], [-3, -22, 6.4]], COAT, 4, { pattern: folds(4, 0.42) }); pen.limb([[8, -3, 2.2], [13, -4, 1.9]], LEATHER, 4); pen.limb([[10, -12, 3], [8, -4, 2.4]], WRAP, 4, { pattern: (F) => (Math.floor(F.u) % 4 === 0 ? -2 : 0) }); pen.limb([[-2, -6, 4.4], [6, -10, 4.4], [10, -14, 3.8]], PANTS, 4, { pattern: folds(3) }); pen.limb([[-5, -21, 2.8], [2, -21, 3]], SCARF, 5);
    head(pen, 'side', [3, -24], { ...p, sway: [-3, 1] }); pen.limb([[-3, -17, 3], [5, -14, 2.8]], LINEN, 5, { pattern: folds(4, 0.7) }); pen.limb([[5, -14, 2], [11, -12, 1.9]], SKIN, 5); pen.angle = back; pen.oy += p.hop; return;
  }
  const s = view === 'front' ? 1 : -1, cy = -14 - p.hop, parts = [], add = (a, r, draw) => { const q = p.turn * s + rad(a); parts.push([Math.cos(q), () => draw(cy + Math.sin(q) * r, Math.cos(q))]); };
  // The face is at -28, the back at 180, the knees at 72 and the feet at 98 degrees.
  add(180, 5, (y, z) => pen.oval([0, y], 11, 7.5 + Math.abs(z) * 4.5, COAT, 4, { pattern: folds(6, 0.42) })); add(140, 10, (y, z) => { if (z > -0.3) pen.limb([[-8, y, 2.4], [0, y + 1.4, 3], [8, y, 2.4]], SCARF, 5, { pattern: strands(1.3, 4) }); });
  add(72, 9, (y) => { for (const k of [-1, 1]) pen.oval([k * 5.4, y], 4.8, 5, PANTS, 4, { pattern: folds(3) }); }); add(98, 12, (y) => { for (const k of [-1, 1]) pen.oval([k * 4.8, y], 3.4, 2.8, LEATHER, 4); });
  add(45, 11, (y) => { for (const k of [-1, 1]) { pen.limb([[k * 12, y - 3, 3], [k * 8.6, y + 1.4, 2.8]], LINEN, 5); pen.limb([[k * 8.6, y + 1.4, 2], [k * 4, y + 2.6, 1.9]], SKIN, 5); } });
  add(-28, 7, (y, z) => head(pen, z > 0.45 ? 'front' : 'back', [0, y], { ...p, sway: [0, -2.4 * Math.sin(p.turn)] })); parts.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
  tails(pen, [0, cy - 4], 0.7, { ...p, wind: 0.7 }, 0.6);
}
const main = (app) => ({
  camera: { x: 0, y: 0 },
  enter() {
    const baked = bakeScene({ seed: 3, view: [W, H], size: [W, H], layers: stack.layers.map((l) => ({ ...l, finish: false })), stages: [{ name: 'hero', paint({ layers: { surface: L } }) {
      paintSurface(L, shapeRect(0, 0, W, H), formFlat(), { ramp: [PINK, PINK], body: 0, light: { unlit: true }, occ: 0 }, { z: Z.WALL });
      FRAMES.slice(strip * PER, (strip + 1) * PER).forEach(({ clip, t }, i) => ['front', 'left', 'side', 'back'].forEach((name, row) => { const view = name === 'left' ? 'side' : name, p = smooth(view, clip, t), pen = new Pen(L, i * SIZE, row * SIZE, name === 'left'); if (p.ball) ball(pen, view, p); else person(pen, view, p); }));
    } }] });
    app.renderer.setEnvironment(stack.apply({ palette: 'hero', bloom: { halo: 0 }, ambient: { near: [0.4, 0.42, 0.5], far: [0.4, 0.42, 0.5] }, sun: { dir: [-0.6, -0.75], color: hexToLinear(0xffffff), intensity: 0.85, cast: { floor: 1 } }, lights: { dither: 0 } }));
    app.renderer.preloadPalette('hero'); app.setLayers(baked);
  },
  update() {}, render() {},
});
const app = await createApp({ canvas: document.getElementById('view'), width: W, height: H, seed: 3, rendererOptions: { depth: stack.depth }, scenes: { main }, initial: 'main' });
app.start();
