// The game's own hero, improved: no scarf, a salakot on his back, a cleaner face, softer edges and moonlight. Body parts and moves come from ../hero.mjs.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { between, step } from '../rig.mjs';
import { CLIPS } from '../hero3/moves.mjs';
import { canvas } from '../../../tools/canvas.mjs';

const SIZE = 80, INK = '100819';
const PANTS = ['21314a', '21426c', '21528c', '315a94', '4a78b4'], SHIRT = ['8c7373', 'bdad9c', 'dcd4cc', 'efefe6', 'ffffff'], SKIN = ['9c6352', 'd68c70', 'f7b594', 'f7cea5', 'f7cea5'];
const BOOT = ['3a1921', '5a3129', '7b4231', '9c6352', 'b58c7b'], VEST = ['3a1921', '5a3129', '7b4231', '9c6352'];

/** Reads a picture made by canvas.save(). Returns a color or null for a pixel. */
function readSprite(path) {
  const file = readFileSync(path), w = file.readUInt32BE(16), parts = [];
  for (let at = 8; at < file.length; at += file.readUInt32BE(at) + 12) if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
  const raw = inflateSync(Buffer.concat(parts));
  return (x, y) => { const k = y * (w * 4 + 1) + 1 + x * 4; return raw[k + 3] ? raw.toString('hex', k, k + 3) : null; };
}
function part(c, draw, ink = INK) {
  const sheet = canvas(SIZE, SIZE), t = sheet.cell(0, 0, SIZE, SIZE);
  draw(t);
  if (ink) t.outline(ink);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const k = (y * SIZE + x) * 4; if (sheet.px[k + 3]) c.dot(x, y, sheet.px.toString('hex', k, k + 3)); }
}
/** A round limb through points [x, y, half width], lit from the top left. */
function limb(t, points, ramp) {
  const best = new Map();
  for (let i = 0; i < Math.max(1, points.length - 1); i++) for (let s = 0; s <= 1; s += 0.05) {
    const a = points[i], b = points[i + 1] ?? a, [x, y, w] = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * s);
    for (let v = Math.floor(y - w); v <= y + w; v++) for (let u = Math.floor(x - w); u <= x + w; u++) {
      const nx = (u - x) / w, ny = (v - y) / w, d = nx * nx + ny * ny, z = Math.sqrt(1 - d) * w, key = v * 100 + u;
      if (d <= 1 && !(best.get(key)?.[0] >= z)) best.set(key, [z, -0.5 * nx - 0.6 * ny + 0.5 * Math.sqrt(1 - d)]);
    }
  }
  for (const [key, [, lit]] of best) t.dot(key % 100, Math.floor(key / 100), ramp[Math.max(0, Math.min(4, Math.floor((lit + 0.5) * 3.4)))]);
}

/** Weapons are drawn along their own length, so every angle stays sharp. Each step gives [half width, dark, middle, light]. */
const STEEL = ['7c8aa4', 'b9c6d8', 'f4f8fc'], GRIP = ['3a1921', '6b4426', '8f6036'], GOLD = ['a8742a', 'f2b63d', 'ffe08a'], BAMBOO = ['4f7a2c', '86b944', 'c8e47a'], RED = ['7c1f30', 'd8393f', 'f07a5a'];
const WEAPON = {
  sword: { from: -4, to: 18, at: (s) => (s < 0 ? [0.9, GRIP] : s < 2 ? [3, GOLD] : [s > 15 ? (18.5 - s) * 0.45 : 1.4, STEEL]) },
  'bamboo-spear': { from: -14, to: 26, at: (s) => (s > 18 ? [s < 20 ? 1.6 : (26.5 - s) * 0.36, ['b9a78c', 'f3ead6', 'ffffff']] : s > 15 ? [1.5, RED] : [0.9, Math.round(s + 14) % 7 === 0 ? [BAMBOO[0], BAMBOO[0], BAMBOO[1]] : BAMBOO]) },
  'iron-bolo': { from: -4, to: 17, at: (s) => (s < 0 ? [1.1, GRIP] : s < 1 ? [1.6, GOLD] : [s > 12 ? (17.6 - s) * 0.55 : 1.2 + s * 0.14, STEEL]) },
  kampilan: { from: -5, to: 26, at: (s) => (s < -3 ? [2.2, GRIP] : s < 0 ? [0.9, GRIP] : s < 2 ? [2.6, GOLD] : [s > 22 ? (26.5 - s) * 0.55 : 1 + s * 0.055, STEEL]) },
};
function drawWeapon(c, id, x, y, angle, glint = -99) {
  const { from, to, at } = WEAPON[id], dx = Math.cos(angle), dy = Math.sin(angle);
  part(c, (t) => {
    for (let s = from; s <= to; s += 0.4) {
      const [w, [dark, middle, light]] = at(s);
      for (let k = -w; k <= w; k += 0.4) { const lit = k * (dx - dy > 0 ? 1 : -1); t.dot(x + dx * s - dy * k, y + dy * s + dx * k, lit < -w * 0.3 || (s > 2 && Math.abs(s + k - glint) < 1.3) ? (Math.abs(s + k - glint) < 1.3 ? 'ffffff' : light) : lit > w * 0.45 ? dark : middle); }
    }
  });
}

const mix = (a, b, k) => [0, 2, 4].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const STRAW = ['5c3a20', '8a5a2a', 'b9822f', 'dcab4a', 'f3d27c'];
/** The salakot: a wide cone of woven straw. x, y is the middle of the brim. */
function salakot(c, x, y, tilt = 0, wide = 16.5, tall = 11) {
  const deep = wide * 0.27, co = Math.cos(tilt), si = Math.sin(tilt);
  part(c, (t) => {
    for (let v = 0; v < SIZE; v++) for (let u = 0; u < SIZE; u++) {
      const dx = (u - x) * co + (v - y) * si, dy = (v - y) * co - (u - x) * si;
      // f: 0 at the brim, 1 at the tip. Every height of the cone is a smaller ellipse; take the highest one that touches this pixel.
      let f = -1; for (let k = 1; k >= 0; k -= 0.02) { const w = wide * (1 - k) + 0.8, d = deep * (1 - k) + 0.6, e = dy + k * tall; if ((dx / w) ** 2 + (e / d) ** 2 <= 1) { f = k; break; } }
      if (f < 0) continue;
      const across = dx / (wide * (1 - f) + 0.8), ring = Math.floor((1 - f) * 5.99), edge = Math.abs((1 - f) * 6 - Math.round((1 - f) * 6)) < 0.14 && f < 0.9;
      let tone = across < -0.55 ? 3 : across < 0.05 ? 4 : across < 0.5 ? 3 : 2; if (edge) tone -= 1; if (f < 0.06) tone = across < 0.3 ? 2 : 1; if (!edge && f > 0.06 && (ring * 3 + Math.floor((across + 1) * 5)) % 7 === 0) tone -= 1;
      t.dot(u, v, STRAW[Math.max(0, tone)]);
    }
    const tip = [x + tall * si, y - tall * co]; t.rect(Math.round(tip[0]), Math.round(tip[1]) - 1, 2, 2, GOLD[1]); t.dot(tip[0], tip[1] - 1, GOLD[2]);
  });
}
/** The same hat seen from above, when it lies on his back in a roll. */
function hatOnBack(c, x, y, size) {
  part(c, (t) => { for (let v = -size; v <= size; v++) for (let u = -size; u <= size; u++) { const d = Math.hypot(u, v); if (d > size) continue; const lit = (-u - v) / size; let tone = lit > 0.7 ? 4 : lit > -0.4 ? 3 : 2; if (Math.floor(d) % 4 === 3) tone -= 1; t.dot(x + u, y + v, d < 1.6 ? GOLD[1] : STRAW[tone]); } });
}
const rad = (deg) => (deg * Math.PI) / 180;
/** Where everything goes in one pose. `view` is front, side (facing right) or back; angles are on screen, 0 is right, 90 is down. */
export function pose(view, f, spear) {
  const face = { front: 90, side: 0, back: 270 }[view], side = view === 'side', fx = side ? 1 : 0, fy = view === 'front' ? 1 : view === 'back' ? -1 : 0;
  const p = { tx: 0, ty: 0, hx: 0, hy: 0, feet: side ? [[34, 59], [46, 59]] : [[34, 59], [46, 59]], hand: null, off: null, angle: 0, behind: false, eyes: 'open', wind: 0 };
  const hold = (angle, hand, off) => Object.assign(p, { angle, hand, off });
  const guard = (dx = 0, dy = 0) => {
    if (side) hold(spear ? -28 : -52, [47 + dx, 48 + dy], spear ? [41 + dx, 51 + dy] : [33 + dx, 49 + dy]);
    else if (view === 'front') hold(spear ? -118 : -112, [30 + dx, 48 + dy], [50 + dx, 48 + dy]);
    else hold(spear ? -62 : -68, [50 + dx, 48 + dy], [30 + dx, 48 + dy]);
  };
  if (f < 2) { p.ty = 1 + f; p.hy = 1 + f; guard(0, f); p.wind = f; } // ready, breathing
  else if (f < 6) { // run
    const n = f - 2, up = n % 2 ? 0 : 1, s = n < 2 ? 1 : -1;
    p.ty = up; p.hy = up; p.wind = 2 + (n % 2);
    if (side) { p.tx = 2; p.hx = 3; p.feet = n % 2 ? [[39, 59], [43, 57]] : s > 0 ? [[30, 56], [49, 59]] : [[48, 59], [31, 56]]; hold(spear ? 172 : 158, [33, 48 + up], [49 - up * 2, 46]); if (spear) hold(-12, [40, 49 + up], [48, 47 + up]); }
    else { p.feet = n % 2 ? [[36, 59], [44, 59]] : s > 0 ? [[35, 59], [45, 55]] : [[35, 55], [45, 59]]; guard(0, up); }
  } else if (f < 12) { // two swings that go opposite ways, or two thrusts
    const n = (f - 6) % 3, back = f > 8 ? -1 : 1, push = [-2, 4, 3][n];
    p.tx = fx * push; p.ty = 1 + fy * push * 0.5; p.hx = fx * push * 1.2; p.hy = 1 + fy * push * 0.5; p.wind = 2 + (n % 2);
    p.feet = side ? [[36, 59], [45, 59]] : [[35, 59], [45, 59]];
    if (n) p.feet = side ? [[30, 59], [51, 59]] : view === 'front' ? [[34, 57], [46, 61]] : [[34, 60], [46, 57]];
    const d = [Math.cos(rad(face)), Math.sin(rad(face))], cx = 40 + p.tx, cy = 47 + p.ty;
    if (spear) { const reach = [-6, 12, 9][n], tilt = back * [6, 0, -3][n], sx = side ? 0 : fy > 0 ? -4 : 11; hold(face + tilt, [cx + d[0] * reach + sx, cy + d[1] * reach * 0.8], [cx + d[0] * (reach - 8) + sx, cy + d[1] * (reach - 8) * 0.8]); p.behind = view === 'back'; }
    else {
      const turn = back * [-125, view === 'back' ? 42 : 8, 88][n], a = rad(face + turn * 0.75), o = rad(face + 180 + turn * 0.4);
      hold(face + turn, [cx + Math.cos(a) * 10, cy + Math.sin(a) * (view === 'back' ? 12 : 8)], [cx + Math.cos(o) * 8, cy + Math.sin(o) * 5]);
      p.behind = view === 'back' ? n > 0 : side ? n === 0 && back > 0 : n === 0;
    }
  } else if (f === 12) { // dodge: a low, quick dash
    p.wind = 3; p.ty = 5; p.hy = 6;
    if (side) { p.tx = 4; p.hx = 8; p.feet = [[25, 57], [45, 59]]; hold(176, [32, 50], [51, 53]); }
    else { p.feet = [[32, 58], [47, 60]]; p.hy = 6 + fy; hold(view === 'front' ? -145 : -35, view === 'front' ? [29, 50] : [51, 50], view === 'front' ? [51, 51] : [29, 51]); }
  } else if (f === 13) { // hurt
    p.eyes = 'shut'; p.tx = -fx * 3; p.hx = -fx * 5; p.ty = 1 - fy; p.hy = 1 - fy * 2; p.wind = 1; p.feet = side ? [[33, 59], [43, 57]] : [[35, 59], [46, 57]];
    if (side) hold(-100, [47, 43], [29, 44]); else hold(view === 'front' ? 205 : -25, view === 'front' ? [28, 44] : [52, 44], view === 'front' ? [52, 43] : [28, 43]);
  } else if (f === 16) { // ready to jump
    p.eyes = 'happy'; p.ty = 5; p.hy = 6; p.feet = [[34, 59], [46, 59]]; hold(view === 'front' ? 200 : -20, view === 'front' ? [29, 51] : [51, 51], view === 'front' ? [51, 51] : [29, 51]);
  } else if (f === 17) { // curled up in the air
    p.eyes = 'happy'; p.ty = -1; p.hy = 2; p.wind = 3; p.feet = [[36, 55], [45, 54]]; hold(view === 'front' ? 215 : -35, view === 'front' ? [30, 47] : [50, 47], view === 'front' ? [47, 52] : [33, 52]);
  } else if (f === 18) { // both hands up, waiting for the weapon
    const s = view === 'front' ? -1 : 1; p.eyes = 'happy'; p.wind = 1; p.feet = [[34, 59], [46, 59]]; p.raised = true; hold(0, [40 + s * 14, 35], [40 - s * 14, 37]);
  } else if (f === 14) { p.raised = true; p.eyes = 'happy'; p.wind = 1; p.feet = [[35, 59], [45, 59]]; const s = view === 'front' ? -1 : 1; hold(-90 + s * (spear ? 0 : 14), [40 + s * 14, 37], [40 - s * 9, 50]); } // win
  else { p.eyes = 'shut'; p.ty = 5; p.hy = 7; p.hx = side ? 2 : 0; p.wind = 0; p.kneel = true; p.feet = side ? [[32, 59], [47, 59]] : [[34, 59], [46, 59]]; const s = view === 'front' ? -1 : 1; hold(spear ? -88 : 92, [40 + s * 14, spear ? 50 : 42], [40 - s * 5, 54]); } // faint: down on one knee
  return p;
}

function drawHero(c, head, view, p, weapon) {
  const side = view === 'side', bx = 40 + p.tx, by = p.ty;
  const shoulders = side ? [[bx + 1, 44 + by], [bx - 1, 44 + by]] : view === 'front' ? [[bx - 6, 44 + by], [bx + 6, 44 + by]] : [[bx + 6, 44 + by], [bx - 6, 44 + by]];
  const arm = ([sx, sy], [hx, hy]) => {
    const mx = (sx + hx) / 2 + (side ? -1 : Math.sign(sx - bx)), my = (sy + hy) / 2 + 1.4;
    part(c, (t) => { limb(t, [[mx, my, 1.7], [hx, hy, 1.7]], SKIN); limb(t, [[hx, hy, 2.1]], SKIN); });
    part(c, (t) => limb(t, [[sx, sy, 2.7], [(sx + mx) / 2, (sy + my) / 2, 2.6]], SHIRT));
  };
  const leg = ([x, y], hip, far) => {
    const kx = (hip + x) / 2 + (side ? 1.6 : Math.sign(x - bx) * 0.8), ky = p.kneel ? 56 : (51 + by + y) / 2 - 0.5;
    part(c, (t) => { limb(t, [[kx, ky, 1.7], [x, y - 2, 1.6]], SKIN); });
    part(c, (t) => limb(t, [[hip, 50 + by, 2.9], [kx, ky, 2.5]], far ? [PANTS[0], PANTS[0], PANTS[1], PANTS[2], PANTS[2]] : PANTS));
    part(c, (t) => { t.rect(Math.round(x - 2), Math.round(y - 2), side ? 6 : 5, 3, BOOT[2]); t.rect(Math.round(x - 2), Math.round(y - 3), 4, 1, BOOT[3]); t.rect(Math.round(x - 2), Math.round(y), side ? 6 : 5, 1, BOOT[0]); t.dot(x - 1, y - 2, BOOT[4]); });
  };
  const tail = () => { // the loose end of his shirt, behind him, moves in the wind
    if (!side) return;
    const w = p.wind, len = 1.5 + w * 1.7, drop = 4 - w * 1.2;
    part(c, (t) => limb(t, [[bx - 3, 49 + by, 1.8], [bx - 3 - len * 0.6, 49 + by + drop * 0.5 + Math.sin(w * 4) * 0.8, 1.6], [bx - 3 - len, 49 + by + drop, 0.8]], SHIRT));
  };
  const armed = () => { if (weapon) drawWeapon(c, weapon, ...p.hand, rad(p.angle), p.glint); arm(shoulders[0], p.hand); };

  if (p.behind) armed();
  // The salakot hangs on his back by a cord. It swings a little later than the body.
  const swing = p.sway ?? 0, lift = (p.lift ?? 0) + Math.min(by, 3);
  if (side) arm(shoulders[1], p.off);
  if (side) salakot(c, bx - 4 - p.wind * 0.4, 43 + lift, rad(-99 + p.wind * 6 + swing), 10.5, 6);
  if (view === 'front') hatOnBack(c, Math.round(bx + swing * 0.4), Math.round(42 + lift), 12);
  if (view !== 'back') tail();
  leg(p.feet[0], bx - (side ? 1 : 3), side); leg(p.feet[1], bx + (side ? 1 : 3), false);
  part(c, (t) => { // shirt, vest and belt
    const w = side ? 4 : 6, top = 41 + by, x0 = bx - w;
    t.poly([[x0, top], [bx + w + 1, top], [bx + w, top + 10], [x0 + 1, top + 10]], SHIRT[2]);
    if (view === 'back') { t.rect(x0 + 1, top + 1, w * 2, 8, VEST[2]); t.rect(x0 + 1, top + 1, 2, 8, VEST[3]); t.rect(bx + w - 2, top + 1, 2, 8, VEST[1]); t.rect(bx, top + 3, 1, 6, VEST[1]); }
    else if (side) { t.rect(x0 + 1, top, 5, 9, VEST[2]); t.rect(x0 + 1, top, 1, 9, VEST[3]); t.rect(x0 + 5, top, 1, 9, VEST[0]); }
    else { t.rect(x0 + 1, top, 3, 9, VEST[2]); t.rect(x0 + 1, top, 1, 9, VEST[3]); t.rect(bx + w - 3, top, 3, 9, VEST[1]); t.rect(x0 + 4, top, 1, 9, VEST[0]); t.rect(bx + w - 4, top, 1, 9, VEST[0]); }
    t.rect(x0 + 1, top + 8, w * 2, 2, VEST[0]); if (view !== 'back') t.rect(bx + (side ? 2 : -1), top + 8, 2, 2, 'e0a93c');
  });
  // open collar: his neck, with the shadow of the head on it
  const y0 = 41 + by;
  if (view === 'front') { [[-3, 6], [-2, 5], [-1, 3], [0, 1]].forEach(([dx, n], k) => c.rect(bx + dx, y0 + k, n, 1, k < 1 ? SKIN[0] : SKIN[1])); for (const [dx, dy] of [[-4, 0], [-3, 1], [-2, 2], [3, 0], [3, 1], [2, 2]]) c.dot(bx + dx, y0 + dy, SHIRT[4]); }
  else if (side) { c.rect(bx + 1, y0, 3, 1, SKIN[0]); c.rect(bx + 2, y0 + 1, 2, 2, SKIN[1]); c.dot(bx + 1, y0 + 1, SHIRT[4]); }
  else { c.rect(bx - 4, y0, 9, 1, SHIRT[1]); c.rect(bx - 3, y0 + 1, 7, 1, SHIRT[3]); }
  if (view === 'back') tail();
  if (!side) arm(shoulders[1], p.off);
  if (view === 'back') hatOnBack(c, Math.round(bx + swing * 0.4), Math.round(45 + lift), 10);
  else for (const [dx, dy] of side ? [[-3, 0], [-2, 1], [-1, 1], [0, 2], [1, 2], [2, 3], [3, 3]] : [[-5, 0], [-4, 1], [-3, 2], [-2, 3], [-1, 4], [0, 4], [1, 4], [2, 3], [3, 2], [4, 1], [5, 0]]) c.dot(bx + dx, 41 + by + dy, STRAW[0]); // the cord
  const winner = !!p.raised;
  if (!p.behind && winner) armed();
  // The hero's own head.
  const X = 24 + bx - 40 + p.hx - p.tx, Y = 18 + p.hy;
  for (let y = 0; y < 23; y++) for (let x = 0; x < 32; x++) { const color = head(x, y); if (color) c.dot(X + x, Y + y, color); }
  if (p.eyes !== 'open' && view !== 'back') for (const [x, y] of side ? [[18, 15]] : [[10, 16], [18, 16]]) {
    c.rect(Math.round(X + x), Math.round(Y + y), 4, 3, SKIN[2]);
    const mark = p.eyes === 'happy' ? [[0, 2], [1, 1], [2, 1], [3, 2]] : [[0, 1], [1, 2], [2, 2], [3, 1]];
    for (const [a, b] of mark) c.dot(X + x + a, Y + y + b, INK);
  }
  if (!p.behind && !winner) armed();
}


// ---------------------------------------------------------------- New movement
export const HERO_CLIPS = CLIPS;
const wave = (t, late = 0) => Math.sin((t - late) * Math.PI * 2);
export function smooth(view, clip, t) {
  const side = view === 'side', s = view === 'front' ? -1 : 1;
  if (clip === 'ready') { const p = pose(view, 0, false), b = (wave(t) + 1) / 2, late = (wave(t, 0.14) + 1) / 2; p.ty = 1 + b; p.hy = 1 + late * 1.2; p.hand[1] += late * 1.4; p.off[1] += b * 1.2; p.angle += wave(t, 0.2) * 3; p.wind = 0.4 + late * 0.8; p.sway = wave(t, 0.2) * 1.2; p.glint = t < 0.5 ? 2 + t * 40 : -99; if (t > 0.8 && t < 0.9) p.eyes = 'shut'; return p; }
  if (clip === 'run') {
    const p = pose(view, 2, false), b = Math.abs(wave(t)); p.ty = 1.6 - b * 2.4; p.hy = 1.6 - Math.abs(wave(t, 0.06)) * 2.4; p.wind = 2.3 + wave(t * 2) * 0.6; p.lift = -Math.max(0, wave(t * 2, 0.1)); if (!side) p.sway = wave(t, 0.1) * 3;
    if (side) { const a = step(t, 10, 7), f = step(t + 0.5, 10, 7); p.tx = 2; p.hx = 4; p.feet = [[40 + f[0], 59 + f[1]], [41 + a[0], 59 + a[1]]]; p.hand = [34 - a[0] * 0.25, 48 + p.ty]; p.angle = 160 + wave(t) * 7; p.off = [44 + a[0] * 0.7, 48 + p.ty - Math.abs(a[0]) * 0.25]; }
    else { const up = (k) => Math.max(0, wave(t, k)) * 6; p.tx = wave(t) * 0.8; p.hx = p.tx; p.feet = [[36, 60 - up(0)], [44, 60 - up(0.5)]]; p.hand = [40 + s * 10, 48 + p.ty + wave(t) * 2]; p.off = [40 - s * 10, 48 + p.ty - wave(t) * 2.4]; }
    return p;
  }
  if (clip === 'swing' || clip === 'back') {
    // Pull back, whip through, go a little too far, and settle.
    const first = clip === 'swing' ? 6 : 9, dir = clip === 'swing' ? 1 : -1, n = t < 0.2 ? 0 : t < 0.5 ? 1 : 2, p = pose(view, first + n, false), face = { front: 90, side: 0, back: 270 }[view];
    const turn = dir * between([[0, -112], [0.16, -132], [0.5, 62], [0.68, 104], [1, 88]], t), push = between([[0, -1], [0.16, -3], [0.45, 5], [1, 3]], t), fx = side ? 1 : 0, fy = view === 'front' ? 1 : view === 'back' ? -1 : 0;
    p.tx = fx * push; p.ty = 1 + fy * push * 0.5; p.hx = fx * push * 1.25; p.hy = 1 + fy * push * 0.5 + (n === 1 ? 1 : 0); p.wind = between([[0, 0.5], [0.4, 3], [1, 1.5]], t);
    const cx = 40 + p.tx, cy = 47 + p.ty, a = rad(face + turn * 0.78), o = rad(face + 180 + turn * 0.4), reach = between([[0, 9], [0.4, 12.5], [1, 10]], t);
    p.angle = face + turn; p.hand = [cx + Math.cos(a) * reach, cy + Math.sin(a) * (view === 'back' ? 12 : 8)]; p.off = [cx + Math.cos(o) * 8, cy + Math.sin(o) * 5];
    const wide = side ? [[30, 59], [51, 59]] : view === 'front' ? [[34, 57], [46, 61]] : [[34, 60], [46, 57]], still = side ? [[36, 59], [45, 59]] : [[35, 59], [45, 59]]; p.feet = between([[0, still], [0.35, wide], [1, wide]], t);
    p.behind = view === 'back' ? n > 0 : side ? n === 0 && dir > 0 : n === 0; return p;
  }
  const hit = pose(view, 13, false), end = pose(view, 0, false), k = Math.max(0, (t - 0.25) / 0.75) * 0.8; // hurt
  for (const key of ['tx', 'ty', 'hx', 'hy', 'angle', 'wind']) hit[key] += ((key === 'angle' ? ((end[key] - hit[key] + 540) % 360) - 180 : end[key] - hit[key])) * k;
  for (const key of ['hand', 'off']) hit[key] = hit[key].map((v, i) => v + (end[key][i] - v) * k);
  if (t > 0.7) hit.eyes = 'open'; return hit;
}

/** The hero curled up like a ball, with the weapon along the back. */
function curled(c, head, view, weapon) {
  const put = (Y) => { for (let y = 0; y < 23; y++) for (let x = 0; x < 32; x++) { const color = head(x, y); if (color) c.dot(24 + x + (view === 'side' ? 1 : 0), Y + y, color); } };
  const VESTS = [VEST[0], VEST[1], VEST[2], VEST[2], VEST[3]], BOOTS = [BOOT[0], BOOT[1], BOOT[2], BOOT[3], BOOT[4]];
  if (view === 'side') {
    drawWeapon(c, weapon, 45, 57, rad(200));
    part(c, (t) => limb(t, [[37, 54, 6.4], [36, 47, 6.2]], VESTS)); part(c, (t) => limb(t, [[42, 50, 3.6]], SHIRT));
    part(c, (t) => limb(t, [[47, 51, 2.6], [45, 56, 2.2]], SKIN)); part(c, (t) => limb(t, [[45, 58, 2.6], [50, 58.6, 2]], BOOTS)); part(c, (t) => limb(t, [[38, 57, 3.4], [47, 50, 3.2]], PANTS));
    put(28); part(c, (t) => limb(t, [[46, 53, 2], [48, 54, 2.2]], SKIN)); part(c, (t) => limb(t, [[39, 49, 2.8], [45, 53, 2.4]], SHIRT));
    salakot(c, 32, 48, rad(-105), 14, 7);
  } else if (view === 'front') {
    part(c, (t) => limb(t, [[40, 51, 7]], SHIRT));
    for (const s of [-1, 1]) { part(c, (t) => limb(t, [[40 + s * 4, 58, 2.8]], BOOTS)); part(c, (t) => limb(t, [[40 + s * 4.6, 52, 3.8]], PANTS)); }
    put(27); for (const s of [-1, 1]) { part(c, (t) => limb(t, [[40 + s * 5, 55, 2.1]], SKIN)); part(c, (t) => limb(t, [[40 + s * 10, 49, 2.6], [40 + s * 8, 53, 2.3]], SHIRT)); }
  } else {
    for (const s of [-1, 1]) part(c, (t) => limb(t, [[40 + s * 8, 48, 2.8], [40 + s * 9, 52, 2.4]], SHIRT));
    part(c, (t) => limb(t, [[36, 58, 3.6], [44, 58, 3.6]], PANTS)); part(c, (t) => limb(t, [[37, 51, 6.6], [43, 51, 6.6]], VESTS)); put(27); hatOnBack(c, 40, 45, 13);
  }
}
/** His head, pixel for pixel, with the stray dots cleaned and the eyes made clear. Rows that are not here come from the game's picture. */
const INKS = { A: '211929', B: '100819', D: '423142', F: '524252', I: '5a3129', K: 'ad5a42', L: '9c6352', N: '7b4231', O: 'e69473', R: 'f7b594', S: 'f7cea5', W: 'ffffff' };
const CLEAN = {
  front: { 12: '.....AADDDFFDDDAFDDDDFDDDAB.....', 13: '......BDDDDADDDDDADDDADFDAB.....', 14: '......BDDADARADDADRADADDADB.....', 15: '......BADARARRADARRAARADABB.....', 16: '.....BBAAABBBRRRRRRBBBRAAA......', 17: '......BOLRRBFRSSSRRBFRRNOB......', 18: '.......OORRBBRSSSRRBBRRLOB......', 19: '.......BLORRRRSSOSSRRRROB.......', 20: '.........BORRRRRRRRRRROB........', 21: '..........BORRRKKKRRROB.........', 22: '...........BOORRRRROOB..........' },
  side: { 12: '......BDDDFDDDDDDDFDDAADDAB.....', 13: '.....BDADDDDDDADDDDADRADDAB.....', 14: '.....BADDDDDDDADADARSRSABB......', 15: '.....BABADDDAAAARRRBBBSIA.......', 16: '......BBADDAOOAARRSBWSSI........', 17: '.......BBDDORKARSSSBFSSI........', 18: '........ADAORLRSSSSSSSSSI.......', 19: '........AAAAORSSSSSSSSSI........', 20: '.........AABAORRSSSSSKKI........', 21: '...........BAOORRSSSSRI.........', 22: '............BNOORRRROB..........' },
  back: {},
};
const STRAY = { '21314a': '211929', '3a1921': '211929', '735a5a': '524252', '8c7373': '524252', '6b1921': '211929', 'de523a': '211929', 'a53a31': '211929' };
const cleaned = (view, get) => (x, y) => { const row = CLEAN[view][y]; if (row) return INKS[row[x]] ?? null; const color = get(x, y); return STRAY[color] ?? color; };
/** Softens the black outline: it takes the color of what it goes around, and the upper left side catches the moon. */
function finish(sheet) {
  const ink = INK, out = canvas(SIZE, SIZE), c = out.cell(0, 0, SIZE, SIZE), at = (x, y) => colorAt(sheet, x, y);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    let color = at(x, y); if (!color) continue;
    const open = [[-1, 0], [0, -1], [1, 0], [0, 1]].map(([a, b]) => !at(x + a, y + b));
    if (color === ink) {
      const near = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const n = at(x + a, y + b); if (n && n !== ink) near.push(n); }
      if (near.length) { const mean = near.reduce((m, n, i) => mix(m, n, 1 / (i + 1)), near[0]); color = mix(ink, mean, open.some(Boolean) ? 0.3 : 0.2); if (open[0] || (open[1] && !open[2])) color = mix(color, '8fb4dc', 0.38); }
    }
    c.dot(x, y, color);
  }
  return out;
}
const picture = (draw) => { const sheet = canvas(SIZE, SIZE); draw(sheet.cell(0, 0, SIZE, SIZE)); return sheet; };
const colorAt = (sheet, x, y) => { if (x < 0 || y < 0 || x >= sheet.w || y >= sheet.h) return null; const k = (y * sheet.w + x) * 4; return sheet.px[k + 3] ? sheet.px.toString('hex', k, k + 3) : null; };
/** Doubles a picture and keeps its edges smooth (the Scale2x rule). */
const twice = (one) => {
  const big = canvas(one.w * 2, one.h * 2), c = big.cell(0, 0, big.w, big.h), at = (x, y) => colorAt(one, x, y);
  for (let y = 0; y < one.h; y++) for (let x = 0; x < one.w; x++) { const p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), l = at(x - 1, y), d = at(x, y + 1); [l === a && l !== d && a !== b ? a : p, a === b && a !== l && b !== d ? b : p, d === l && d !== b && l !== a ? l : p, b === d && b !== a && d !== l ? d : p].forEach((v, i) => { if (v) c.dot(x * 2 + (i & 1), y * 2 + (i >> 1), v); }); }
  return big;
};
/** One picture of the roll. `t` goes from 0 to 1. */
function roll(c, heads, view, t, weapon) {
  const side = view === 'side', s = view === 'front' ? -1 : 1;
  if (t < 0.13 || t > 0.84) { // dive in, or come up on the feet
    const start = t < 0.13, k = start ? t / 0.13 : 1 - (t - 0.84) / 0.16, p = pose(view, 0, false);
    p.ty = 1 + k * 6; p.hy = 1 + k * (start ? 10 : 7); p.wind = start ? 2.6 : 2; p.tx = side ? k * (start ? 5 : 1) : 0; p.hx = side ? k * (start ? 9 : 3) : 0;
    p.feet = side ? (start ? [[33 - k * 4, 59 - k * 2], [44, 59]] : [[36, 59], [46, 59]]) : [[34, 59], [46, 59]];
    if (side) { p.hand = [46 + k * 3, 48 + k * 6]; p.off = [40 + k * 9, 49 + k * 7]; p.angle = -52 + k * (start ? 70 : 20); } else { p.hand = [40 + s * 10, 48 + k * 5]; p.off = [40 - s * 10, 48 + k * 5]; }
    return drawHero(c, heads[view], view, p, weapon);
  }
  const k = (t - 0.13) / 0.71, hop = Math.sin(k * Math.PI) * 2.5;
  if (side) { // turn the ball. It is made four times bigger first, so the edges stay clean
    const big = twice(twice(picture((q) => curled(q, heads.side, 'side', weapon)))), a = rad(38 + k * 322), co = Math.cos(a), si = Math.sin(a);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const dx = x - 41, dy = y - (46 - hop), color = colorAt(big, Math.round((40 + dx * co + dy * si) * 4 + 1.5), Math.round((45 - dx * si + dy * co) * 4 + 1.5)); if (color) c.dot(x, y, color); }
    return c.outline(INK);
  }
  // Toward us or away from us: wrap the front and the back around a drum, and turn the drum.
  const front = picture((q) => curled(q, heads.front, 'front', weapon)), back = picture((q) => curled(q, heads.back, 'back', weapon)), H = 26, top = 32, R = 15.5;
  const strip = (x, v) => { const w = ((v % (2 * H)) + 2 * H) % (2 * H); return w < H ? colorAt(front, x, top + Math.floor(w)) : colorAt(back, x, top + 2 * H - 1 - Math.floor(w)); };
  const turn = view === 'front' ? -(0.12 + k * 0.88) * 2 * H : H * -1 + (0.12 + k * 0.88) * 2 * H;
  // A narrow row (the neck, the seam between front and back) is widened toward its neighbours, in its own main color.
  const rows = [];
  for (let y = 0; y < SIZE; y++) {
    const v = (y - (46 - hop)) / R; if (Math.abs(v) > 1) continue;
    const row = (Math.asin(v) / Math.PI + 0.5) * H + turn, line = Array.from({ length: SIZE }, (_, x) => strip(x, row)), count = {};
    for (const color of line) if (color && color !== INK.replace('#', '')) count[color] = (count[color] ?? 0) + 1;
    const xs = line.flatMap((color, x) => (color ? [Math.abs(x - 39.5)] : [])).sort((a, b) => a - b);
    rows.push({ y, v, line, main: Object.keys(count).sort((a, b) => count[b] - count[a])[0], half: xs.length ? xs[Math.floor(xs.length * 0.94)] : 0 });
  }
  for (const r of rows) {
    const half = Math.min(14 * Math.pow(1 - Math.abs(r.v) ** 2.6, 0.42), Math.max(...rows.map((o) => o.half - Math.abs(o.y - r.y) * 0.45))), main = r.main ?? rows.find((o) => o.main)?.main;
    for (let x = 0; x < SIZE; x++) if (Math.abs(x - 39.5) <= half) { const own = r.line[x], edge = own === INK.replace('#', '') && Math.abs(x - 39.5) > r.half - 1.5; c.dot(x, r.y, own && !edge ? own : main); }
  }
  c.outline(INK);
}
export function drawHeroSheet(player, weapon = 'sword') {
  const get = readSprite(player), heads = { front: cleaned('front', get), side: cleaned('side', (x, y) => get(31 - x, 44 + y)), back: cleaned('back', (x, y) => get(x, 132 + y)) }, total = Object.values(HERO_CLIPS).reduce((a, b) => a + b, 0), sheet = canvas(SIZE * total, SIZE * 4);
  let at = 0;
  for (const [clip, n] of Object.entries(HERO_CLIPS)) for (let i = 0; i < n; i++, at++) ['front', 'left', 'side', 'back'].forEach((name, row) => {
    const view = name === 'left' ? 'side' : name, t = clip === 'ready' || clip === 'run' ? i / n : i / (n - 1), one = picture((c) => (clip === 'roll' ? roll(c, heads, view, t, weapon) : drawHero(c, heads[view], view, smooth(view, clip, t), weapon))), c = sheet.cell(at * SIZE, row * SIZE, SIZE, SIZE);
    const facing = finish(picture((q) => { for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const color = colorAt(one, x, y); if (color) q.dot(name === 'left' ? SIZE - 1 - x : x, y, color); } }));
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const color = colorAt(facing, x, y); if (color) c.dot(x, y, color); }
  });
  return sheet;
}
