// The hero, painted and lit with pixelcore (MIT, github.com/xikhar/pixelcore). bake.mjs runs this once for every strip of pictures.
// The barrio hero: a loose camisa de chino, rolled-up pants, bare feet, a red waist sash, an anting-anting, a bolo, and a salakot on his back.
// He is our own design. hero.js is the earlier one with the scarf and the vest.
import * as P from './engine/pixelcore.js';
import { CLIPS, FRAMES, PER, SIZE, smooth } from './moves.mjs';
const { createApp, setFrame, setStyle, layerStack, bakeScene, buildPalette, registerPalette, hexToLinear, Z, shapeRect, shapePoly, shapeCurve, shapeEllipse, shapeBlob, shapeMove, formFlat, formRound, formSweep, formRelief, paintSurface } = P;
const strip = +(new URLSearchParams(globalThis.location?.search ?? '').get('pass') ?? 0), W = SIZE * PER, H = SIZE * 4;
/** His build. `head`: size of the head. `tall`: how far the body is stretched from the feet up. */
const BUILDS = { young: { head: 0.72, tall: 1.34 }, grown: { head: 0.66, tall: 1.56 } }, { head: HEAD, tall: TALL } = BUILDS[new URLSearchParams(globalThis.location?.search ?? '').get('build') ?? 'grown'], GROUND = 60, up = (y) => GROUND - (GROUND - y) * TALL;
setFrame(W, H, 1); setStyle({ seed: 3 });
const HAIR = [0x0c0812, 0x1c1422, 0x2c2032, 0x423046, 0x64506a, 0x9a849c], SKIN = [0x34161a, 0x6a3526, 0x9a5a38, 0xc28252, 0xdea472, 0xf4ca9a], SHIRT = [0x2a2434, 0x645a60, 0xa09488, 0xd4c8b0, 0xeee2c8, 0xfffaea], STRAW = [0x2a1810, 0x5a3a20, 0x8c6234, 0xba8c4a, 0xdcb66c, 0xf4dca0], VEST = [0x1c0c14, 0x3e1e1e, 0x643428, 0x8c5436, 0xb8804e, 0xe0b474];
const SCARF = [0x2a0816, 0x5a1022, 0x8c1a28, 0xb82c2e, 0xd8503c, 0xf08a60], PANTS = [0x0a0e20, 0x151f3c, 0x20345c, 0x2e4e7e, 0x4870a4, 0x7ca4cc], BOOT = [0x180a12, 0x381a1a, 0x5e3228, 0x885236, 0xb88452, 0xe4b87e], STEEL = [0x28304c, 0x56688c, 0x8ea2c0, 0xc4d2e2, 0xeef4fa, 0xffffff], GOLD = [0x4a2410, 0x8a5418, 0xc88a24, 0xf2ba3c, 0xffe07c, 0xfff6c4], INK = 0x100819, WHITE = 0xfffaf0, IRIS = 0x5a2a1c, BLUSH = 0xf09070, PINK = 0xff00ff;
registerPalette('hero', buildPalette({ ramps: [STRAW, HAIR, SKIN, SHIRT, VEST, SCARF, PANTS, BOOT, STEEL, GOLD], colors: [INK, WHITE, IRIS, BLUSH, PINK, 0x7a2028] }));
const stack = layerStack({ planes: 1, near: 0 }), rad = (d) => (d * Math.PI) / 180;

/** One picture. Points are in the hero's own 80 by 80 space; `to` turns and mirrors them. Light always comes from the top left, also when he looks left. */
class Pen {
  constructor(L, ox, oy, flip) { Object.assign(this, { L, ox, oy, flip, angle: 0, cx: 40, cy: 46, k: 1, kx: 0, ky: 0, tall: false }); }
  to(x, y) { if (this.tall) y = up(y); x = this.kx + (x - this.kx) * this.k; y = this.ky + (y - this.ky) * this.k; if (this.angle) { const c = Math.cos(this.angle), s = Math.sin(this.angle), dx = x - this.cx, dy = y - this.cy; x = this.cx + dx * c - dy * s; y = this.cy + dx * s + dy * c; } return [this.ox + (this.flip ? 79 - x : x), this.oy + y]; }
  /** Fills a shape. A line in its own darkest color goes around it, so every part stays clear. */
  fill(shape, form, ramp, body, { line = true, contrast = 1.3 } = {}) {
    if (line) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) paintSurface(this.L, shapeMove(shape, dx, dy), formFlat(), { ramp: [ramp[0], ramp[0]], body: 0, light: { unlit: true }, occ: 0 }, { z: Z.PROP, ztest: false });
    paintSurface(this.L, shape, form, { ramp, body, occ: 0, light: { ramp: true, contrast } }, { z: Z.PROP, ztest: false });
  }
  /** A bent member through [x, y, half width] points. */
  limb(points, ramp, body = 3, o) {
    if (points.length === 1) return this.oval(points[0][0], points[0][1], points[0][2], points[0][2], ramp, body, o);
    const at = points.map(([x, y]) => this.to(x, y)), n = points.length - 1, width = (t) => { const k = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(k); return 2 * this.k * (points[i][2] + (points[i + 1][2] - points[i][2]) * (k - i)) + 0.4; };
    this.fill(shapeCurve(at, { width }), formSweep(at, { width }), ramp, body, o);
  }
  oval(x, y, rx, ry, ramp, body = 3, o) { rx *= this.k; ry *= this.k; const [u, v] = this.to(x, y), s = shapeEllipse(u, v, rx, ry); this.fill(s, formRound({ of: 'sphere', box: [u - rx, v - ry, rx * 2, ry * 2] }), ramp, body, o); }
  poly(points, ramp, body = 3, o = {}) { const s = shapePoly(points.flatMap(([x, y]) => this.to(x, y))); this.fill(s, formRelief({ shape: s, round: o.round ?? 3, seed: 2 }), ramp, body, o); }
  dot(x, y, color, w = 1, h = 1) { const [u, v] = this.to(x, y); this.L.brush({ z: Z.PROP, occ: 0, mat: { unlit: true } }); const left = Math.round(u) - (this.flip ? w - 1 : 0); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.L.put(left + i, Math.round(v) + j, color); }
}

/** The locks of his hair: root, middle, tip, and how thick. The tips move most. */
const LOCKS = {
  front: { behind: [[-9, 3, -12, 6, -12, 10, 2.2], [9, 3, 12, 6, 12, 10, 2.2]], over: [[-9, -6, -13, -5, -16, -1, 2.4], [9, -6, 13, -5, 16, -2, 2.4], [-6, -10, -10, -12.5, -14, -11, 2.2], [6, -10, 10, -12.5, 14, -11.5, 2.2], [-1, -11, -1.5, -15, 3, -17, 2.2], [-10, -4, -12.4, 0, -11, 5, 2.2], [10, -4, 12.4, 0, 11, 5, 2.2], [6, -8, 9.4, -4, 8.6, 1, 2.5], [-6, -8, -9.4, -4, -8.4, 1.4, 2.5], [2, -10, 5, -5, 3.6, 0.6, 2.5], [-1, -10, -3.6, -5, -3, 1, 2.6]] },
  side: { behind: [[-7, 2, -11, 5, -13, 9, 2.4], [-5, 5, -8, 8, -9, 11, 2.2]], over: [[-9, -4, -13.5, -3, -17, 0, 2.5], [-7, -8, -11.5, -10, -16, -8, 2.4], [-3, -10.5, -7, -14, -12, -14, 2.2], [3, -10.5, 2, -15, -3, -17, 2.2], [-8, 0, -12, 2, -14.5, 5.5, 2.3], [-4, -7, -6.4, -1, -6, 4.6, 2.5], [7, -8.5, 11, -6, 12.4, -1, 2.3], [3, -10, 7.4, -5.6, 9, 0, 2.5], [-1, -10, 2, -5, 3.4, 1, 2.6]] },
  back: { behind: [], over: [[-9, -5, -13, -4.5, -16, -1, 2.4], [9, -5, 13, -4.5, 16, -1, 2.4], [-6, -10, -10, -12.5, -14, -11, 2.2], [6, -10, 10, -12.5, 14, -11, 2.2], [1, -11, 2, -15, -3, -17, 2.2], [-9, 1, -12, 5, -11.4, 9, 2.4], [9, 1, 12, 5, 11.4, 9, 2.4], [-5, 3, -6.6, 8, -5.4, 11.6, 2.6], [5, 3, 6.6, 8, 5.4, 11.6, 2.6], [0, 2, 1, 8, 0, 12.4, 2.7], [-3, -8, -5.6, -2, -4.6, 4, 2.6], [3, -8, 5.6, -2, 4.6, 4, 2.6]] },
};

function head(pen, view, x, y, p) {
  Object.assign(pen, { k: HEAD, kx: x, ky: y }); paintHead(pen, view, x, y, p); pen.k = 1;
}
function paintHead(pen, view, x, y, p) {
  const { sway: [sx], eyes = 'open', mouth = 'calm' } = p, lock = ([ax, ay, bx, by, cx, cy, w], i, body, bangs) => { const q = 0.8 + ((i * 7) % 5) * 0.12, sy = bangs ? Math.min(0, p.sway[1]) * 0.6 : p.sway[1]; pen.limb([[x + ax, y + ay, w], [x + bx + sx * 0.4 * q, y + by + sy * 0.4 * q, w * 0.86], [x + cx + sx * q, y + cy + sy * q, 0.4]], HAIR, body, { contrast: 1.5, ink: HAIR[0] }); }, set = LOCKS[view];
  set.behind.forEach((l, i) => lock(l, i, 2));
  if (view === 'back') { pen.oval(x - 11.5, y + 4, 2, 2.6, SKIN, 2); pen.oval(x + 11.5, y + 4, 2, 2.6, SKIN, 2); pen.oval(x, y - 1.5, 12, 11, HAIR, 2, { contrast: 1.7 }); }
  else {
    const f = view === 'side' ? 3 : 0; pen.oval(x - (view === 'side' ? 2.5 : 0), y - 1.5, 11.8, 10.6, HAIR, 2);
    if (view === 'front') for (const s of [-1, 1]) pen.oval(x + s * 10.6, y + 4.4, 1.9, 2.6, SKIN, 3);
    const [u, v] = pen.to(x + f, y + 3), q = HEAD, face = shapePoly((view === 'side' ? [[-8, -8], [7, -8], [9, -2], [9.4, 2], [8.6, 7], [5, 9.6], [0, 8.6], [-6, 5]].map(([a, b]) => [pen.flip ? -a : a, b]) : [[-10, -8], [10, -8], [10.4, 1], [8.6, 6], [3.4, 10], [-3.4, 10], [-8.6, 6], [-10.4, 1]]).flatMap(([a, b]) => [u + a * q, v + b * q])); pen.fill(face, formRelief({ shape: face, round: 5, seed: 1 }), SKIN, 4, { contrast: 0.8 });
    if (view === 'side') { pen.oval(x + 12, y + 5, 1.3, 1.1, SKIN, 4, { line: false }); pen.oval(x - 3.6, y + 4.6, 2, 2.6, SKIN, 3); }
    if (!pen.angle) { pen.k = 1; features(pen, view, Math.round(x), Math.round(y) - 1, eyes, mouth); pen.k = HEAD; }
    else for (const s of view === 'side' ? [1] : [-1, 1]) pen.limb([[x + (view === 'side' ? 6 : s * 4 - 1), y + 4.5, 0.4], [x + (view === 'side' ? 9 : s * 4 + 2), y + 4.8, 0.4]], [INK, INK], 0, { line: false });
    pen.oval(x - (view === 'side' ? 1 : 0), y - 7, view === 'side' ? 10.5 : 11, 5.6, HAIR, 3, { line: false, contrast: 1.7 });
  }
  set.over.forEach((l, i) => lock(l, i, i > set.over.length - 5 ? 3 : 2, view !== 'back' && i > set.over.length - 5));
  for (const [a, b, long] of view === 'side' ? [[-4, -9, 3], [0, -10, 3.4], [4, -9.4, 3]] : [[-6, -8.6, 2.6], [-2.4, -9.6, 3.4], [2, -9.8, 3], [6, -8.4, 2.4]]) pen.limb([[x + a, y + b + 1, 0.5], [x + a * 1.12, y + b + long, 0.4]], HAIR, 4, { line: false, contrast: 0.6 }); // shine
}
/** Eyes and mouth, dot by dot. */
function features(pen, view, x, y, eyes, mouth) {
  const eye = (ex, s) => { // `s` is where the nose is
    const d = (a, b, c, w = 1, h = 1) => pen.dot(s > 0 ? ex + a : ex + 3 - a - (w - 1), y + b, c, w, h);
    if (eyes === 'shut') { d(0, 4, INK, 4); d(0, 2, HAIR[1], 2); d(2, 3, HAIR[1], 2); return; }
    if (eyes === 'pain') { d(0, 3, INK, 2); d(2, 4, INK, 2); d(0, 5, INK, 2); return; }
    const low = eyes === 'fierce' ? 1 : 0; d(0, 1 + low, HAIR[0], 2); d(2, 2 + low, HAIR[0], 2); // the brow
    d(0, 3, INK, 4); d(0, 4, WHITE); d(1, 4, INK, 2); d(3, 4, WHITE); { d(1, 5, IRIS, 2); d(0, 5, SKIN[2]); d(3, 5, SKIN[2]); }
  };
  if (view === 'side') { eye(x + 4, -1); if (mouth === 'shout') { pen.dot(x + 5, y + 7, INK, 3); pen.dot(x + 5, y + 8, 0x7a2028, 2); } else pen.dot(x + 5, y + 8, SKIN[1], 3); return; }
  eye(x - 5, 1); eye(x + 1, -1); if (mouth !== 'shout') pen.dot(x, y + 5, SKIN[2], 1, 2);
  if (mouth === 'shout') { pen.dot(x - 1, y + 7, INK, 3); pen.dot(x - 1, y + 8, 0x7a2028, 3); pen.dot(x, y + 9, SKIN[1], 1); } else pen.dot(x - 1, y + 8, SKIN[1], 3);
}
function sword(pen, [x, y], deg) {
  const a = rad(deg), dx = Math.cos(a), dy = Math.sin(a), at = (s, k = 0) => [x + dx * s - dy * k, y + dy * s + dx * k];
  pen.limb([[...at(-4.5), 1.1], [...at(1.6), 1]], VEST, 3); pen.oval(...at(-5, 0.6), 1.5, 1.4, VEST, 4); pen.limb([[...at(1.8, -1.2), 0.8], [...at(1.8, 1.2), 0.8]], GOLD, 3);
  pen.poly([at(3, -1.4), at(13, -2), at(18, -1.6), at(21, 1), at(18.4, 3.4), at(13.5, 3.2), at(8, 1.8), at(3, 1.4)], STEEL, 3, { round: 2, contrast: 1.8 }); pen.limb([[...at(4, -0.5), 0.3], [...at(17, -0.7), 0.3]], [STEEL[1], STEEL[1]], 0, { line: false }); // the back of the blade is dark, the belly shines
}
/** His salakot. From behind it is a round woven hat with a point; from the side it is thin. */
function salakot(pen, x, y, view, p) {
  y += p.sway[1] * 0.3; x -= p.sway[0] * 0.1;
  if (view === 'side') { pen.poly([[x + 2, y - 6], [x - 4.4, y - 0.4], [x + 1.6, y + 5]], STRAW, 3, { round: 2 }); pen.limb([[x + 2, y - 6, 0.8], [x + 1.6, y + 5, 0.8]], STRAW, 4); pen.oval(x - 4.4, y - 0.4, 1.1, 1.1, GOLD, 3); return; }
  const [rx, ry] = view === 'back' ? [9.6, 9] : [12.4, 8]; pen.oval(x, y, rx, ry, STRAW, 3, { contrast: 1.5 }); if (view !== 'back') return;
  pen.tall = false; const v = up(y); for (const q of [0.45, 0.75]) for (let a = 0; a < 6.28; a += 0.09) pen.dot(x + Math.cos(a) * rx * q, v + Math.sin(a) * ry * q, STRAW[q < 0.6 ? 1 : 2]); for (let k = 0; k < 8; k++) for (let q = 0.2; q < 0.95; q += 0.12) pen.dot(x + Math.cos(k * 0.785 + 0.4) * rx * q, v + Math.sin(k * 0.785 + 0.4) * ry * q, STRAW[2]); pen.tall = true; pen.oval(x, y, 1.7, 1.6, GOLD, 3);
}
/** Loose ends of the sash: two ribbons that wave. */
function ribbons(pen, x, y, dir, p) {
  const { wind, phase, sway } = p, long = 5 + wind * 5, drop = 3.4 - wind * 2.6;
  for (const [k, w] of [[0, 1.6], [1, 1.4]]) { const pts = [0, 0.33, 0.66, 1].map((q) => [x + dir * long * q * (1 - k * 0.2) + sway[0] * q * 0.3, y + k * 1.2 + drop * q + k * q * 1.6 + Math.sin(phase * Math.PI * 2 - q * 4 - k) * (0.8 + wind * 0.7) * q, w * (1 - q * 0.25)]); pen.limb(pts, SCARF, 3 - k); pen.limb([pts[3], [pts[3][0] + dir * 0.8, pts[3][1] + 0.3, 0.6]], GOLD, 2, { line: false }); }
}
function body(pen, view, p) {
  const tip = up(p.hand[1]) + Math.sin(rad(p.angle)) * 23; if (tip < 2) p.hand = [p.hand[0], p.hand[1] + (2 - tip) / TALL]; // the sword stays inside the picture
  pen.tall = true;
  const side = view === 'side', bx = 40 + p.tx, by = p.ty, s = view === 'front' ? -1 : 1;
  const shoulders = side ? [[bx + 1, 44.5 + by], [bx - 1, 44.5 + by]] : [[bx + s * 7.8, 44 + by], [bx - s * 7.8, 44 + by]];
  const arm = ([ax, ay], [hx, hy], far) => { const mx = (ax + hx) / 2 + (side ? -1 : Math.sign(ax - bx)), my = (ay + hy) / 2 + 1.6, b = far ? 3 : 4; pen.limb([[mx, my, 1.9], [hx, hy, 1.8]], SKIN, b); pen.oval(hx, hy, 2.2, 2.1, SKIN, b); pen.limb([[ax, ay, 2.5], [(ax + mx) / 2, (ay + my) / 2, 2.8], [mx, my, 2.7]], SHIRT, far ? 2 : 3); pen.limb([[mx - 1.6, my + 0.2, 0.9], [mx + 1.6, my + 0.2, 0.9]], SHIRT, 5, { line: false }); };
  const leg = ([x, y], hip, far) => {
    const kx = (hip + x) / 2 + (side ? 1.8 : Math.sign(x - bx) * 0.8), ky = (51 + by + y) / 2 - 0.4, b = far ? 2 : 3;
    pen.limb([[kx, ky + 1, 1.9], [x - 0.4, y - 3, 1.7], [x - 0.3, y - 0.8, 1.5]], SKIN, b); if (side) pen.limb([[x - 0.8, y + 0.1, 1.2], [x + 1.4, y + 0.2, 1.1], [x + 3.4, y + 0.6, 0.6]], SKIN, b); else pen.oval(x, y - 0.2, 2.4, 1.5, SKIN, b);
    pen.limb([[hip, 50.5 + by, 3.1], [kx, ky, 2.9], [x, y - 4.6, 2.7]], PANTS, b); pen.limb([[x - 2.4, y - 3.9, 0.9], [x + 2.4, y - 3.9, 0.9]], PANTS, b + 2); // rolled up
  };
  const armed = () => { pen.tall = false; sword(pen, [p.hand[0], up(p.hand[1])], p.angle); pen.tall = true; arm(shoulders[0], p.hand); };
  if (p.behind) armed(); if (view !== 'back') salakot(pen, side ? bx - 6.4 : bx, (side ? 46 : 43.4) + by, view, p); if (side) arm(shoulders[1], p.off, true); if (view !== 'back') ribbons(pen, side ? bx - 4 : bx + 5, 49.4 + by, side ? -1 : 1, p);
  leg(p.feet[0], bx - (side ? 1 : 3.2), side); leg(p.feet[1], bx + (side ? 1 : 3.2), false);
  const w = side ? 5 : 7, top = 40.5 + by, x0 = bx - w;
  pen.poly([[x0 + 0.5, top], [bx + w - 0.5, top], [bx + w + 0.3, top + 6], [bx + w, top + 10.8], [x0, top + 10.8], [x0 - 0.3, top + 6]], SHIRT, 3, { round: 3 });
  pen.limb([[bx + (side ? 0.6 : 0), 38.6 + by, 2.4], [bx + (side ? 0.6 : 0), 40.6 + by, 2.4]], SKIN, 3);
  if (view === 'front') { pen.poly([[bx - 3, top - 0.4], [bx + 3, top - 0.4], [bx, top + 3.4]], SKIN, 4, { round: 1 }); for (const i of [4.4, 6, 7.6]) pen.dot(bx, top + i, VEST[2]); }
  if (side) for (const i of [3, 4.8, 6.6]) pen.dot(bx + 4, top + i, VEST[2]);
  if (view !== 'back') { const c = side ? bx + 3 : bx; pen.limb(side ? [[bx - 1, top, 0.4], [c, top + 3, 0.4]] : [[bx - 3.4, top - 0.2, 0.4], [bx, top + 3.4, 0.4], [bx + 3.4, top - 0.2, 0.4]], [VEST[0], VEST[1]], 1, { line: false }); pen.oval(c, top + 4, 1.4, 1.4, GOLD, 4); } // the anting-anting
  pen.limb([[x0 + 0.4, top + 8, 1.4], [bx, top + 8.4, 1.5], [bx + w - 0.4, top + 8, 1.4]], SCARF, 3); pen.oval(bx + (side ? -3 : 5), top + 8.4, 1.7, 1.7, SCARF, 4); // the sash and its knot
  if (view === 'back') { ribbons(pen, bx - 4, 49.4 + by, -0.6, p); salakot(pen, bx, 45.4 + by, view, p); } if (!side) arm(shoulders[1], p.off);
  pen.tall = false; head(pen, view, 40 + p.hx, up(41) - 12.6 * HEAD + p.hy, p); pen.tall = true;
  if (!p.behind) armed(); pen.tall = false;
}
/** Curled up like a ball. To the side the whole ball turns; toward us or away from us each part goes around a drum. */
function ball(pen, view, p) {
  const { turn, hop } = p;
  if (view === 'side') {
    pen.angle = turn; pen.cy = 47; pen.oy -= hop; const q = { ...p, sway: [-4, 1], eyes: 'shut' };
    sword(pen, [45, 56], 200); pen.limb([[34, 57, 1.9], [28, 59, 1.7], [25, 60, 1.2]], SCARF); pen.oval(30, 49, 3.4, 8, STRAW, 3); pen.limb([[37, 55, 6.4], [35, 47, 6.4]], SHIRT, 3); pen.limb([[34, 58, 1.7], [41, 60, 1.7]], SCARF, 3); pen.limb([[46, 58, 2.2], [51, 58.4, 1.7]], SKIN); pen.limb([[38, 57, 3.8], [48, 50, 3.5], [46, 56, 2.8]], PANTS); head(pen, 'side', 41, 40, q); pen.limb([[39, 49, 3], [46, 53, 2.5]], SHIRT, 3); pen.oval(48, 54, 2.3, 2.3, SKIN, 4); pen.oy += hop; pen.angle = 0; return;
  }
  const s = view === 'front' ? 1 : -1, cy = 47 - hop, at = (a, r) => { const q = turn * s + rad(a); return [cy + Math.sin(q) * r, Math.cos(q)]; }, parts = [];
  // `a` is where the part sits on the drum: -20 the face, -100 the top of the head, 180 the back, 60 the knees, 85 the boots.
  const add = (a, r, draw) => { const [y, z] = at(a, r); parts.push([z, () => draw(y, z)]); };
  add(180, 5, (y, z) => { const h = 6 + Math.abs(z) * 4; pen.oval(40, y, 10.4, h, STRAW, 3); if (z > 0.2) { for (const q of [0.45, 0.75]) for (let a = 0; a < 6.28; a += 0.1) pen.dot(40 + Math.cos(a) * 10.4 * q, y + Math.sin(a) * h * q, STRAW[q < 0.6 ? 1 : 2]); pen.oval(40, y, 1.7, 1.6, GOLD, 3); } });
  add(140, 9, (y, z) => { if (z > -0.3) pen.limb([[33, y, 1.9], [40, y + 1, 2.2], [47, y, 1.9]], SHIRT, 3); });
  add(72, 8, (y) => { for (const k of [-1, 1]) { pen.oval(40 + k * 5, y, 4.4, 4.6, PANTS, 3); } });
  add(98, 11, (y) => { for (const k of [-1, 1]) pen.oval(40 + k * 4.6, y, 3, 2.5, SKIN, 3); });
  add(45, 10, (y) => { for (const k of [-1, 1]) { pen.limb([[40 + k * 11, y - 3, 2.8], [40 + k * 8, y + 1, 2.6]], SHIRT, 3); pen.oval(40 + k * 5, y + 1.6, 2.2, 2, SKIN, 4); } });
  add(-28, 6, (y, z) => { const v = z > 0.45 ? 'front' : 'back'; head(pen, v, 40, y - (v === 'front' ? 1 : 0), { sway: [0, -3 * Math.sin(turn)], eyes: 'shut' }); });
  parts.sort((a, b) => a[0] - b[0]).forEach(([, draw]) => draw());
}
const main = (app) => ({
  camera: { x: 0, y: 0 },
  enter() {
    const baked = bakeScene({ seed: 3, view: [W, H], size: [W, H], layers: stack.layers.map((l) => ({ ...l, finish: false })), stages: [{ name: 'hero', paint({ layers: { surface: L } }) {
      paintSurface(L, shapeRect(0, 0, W, H), formFlat(), { ramp: [PINK, PINK], body: 0, light: { unlit: true }, occ: 0 }, { z: Z.WALL });
      FRAMES.slice(strip * PER, (strip + 1) * PER).forEach(({ clip, t }, i) => ['front', 'left', 'side', 'back'].forEach((name, row) => { const view = name === 'left' ? 'side' : name, p = smooth(view, clip, t), pen = new Pen(L, i * SIZE, row * SIZE, name === 'left'); if (p.ball) ball(pen, view, p); else body(pen, view, p); }));
    } }] });
    app.renderer.setEnvironment(stack.apply({ palette: 'hero', bloom: { halo: 0 }, ambient: { near: [0.5, 0.5, 0.56], far: [0.5, 0.5, 0.56] }, sun: { dir: [-0.55, -0.7], color: hexToLinear(0xffffff), intensity: 0.56, cast: { floor: 1 } }, lights: { dither: 0 } }));
    app.renderer.preloadPalette('hero'); app.setLayers(baked);
  },
  update() {}, render() {},
});
const app = await createApp({ canvas: document.getElementById('view'), width: W, height: H, seed: 3, rendererOptions: { depth: stack.depth }, scenes: { main }, initial: 'main' });
app.start();
