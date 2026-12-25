// The hero in a fight. The head is the same one as outside of fights; the body, arms, legs and weapons are drawn for each pose.
// One sheet per weapon: 20 poses across, and down, left, right, up in rows, like the walking sheet.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { canvas } from './canvas.mjs';

const SIZE = 80, INK = '100819';
const PANTS = ['21314a', '21426c', '21528c', '315a94', '4a78b4'], SHIRT = ['8c7373', 'bdad9c', 'dcd4cc', 'efefe6', 'ffffff'], SKIN = ['9c6352', 'd68c70', 'f7b594', 'f7cea5', 'f7cea5'];
const BOOT = ['3a1921', '5a3129', '7b4231', '9c6352', 'b58c7b'], VEST = ['3a1921', '5a3129', '7b4231', '9c6352'], SCARF = ['6b1921', 'a51921', 'd62929', 'de523a', 'f07a5a'];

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
function drawWeapon(c, id, x, y, angle) {
  const { from, to, at } = WEAPON[id], dx = Math.cos(angle), dy = Math.sin(angle);
  part(c, (t) => {
    for (let s = from; s <= to; s += 0.4) {
      const [w, [dark, middle, light]] = at(s);
      for (let k = -w; k <= w; k += 0.4) { const lit = k * (dx - dy > 0 ? 1 : -1); t.dot(x + dx * s - dy * k, y + dy * s + dx * k, lit < -w * 0.3 ? light : lit > w * 0.45 ? dark : middle); }
    }
  });
}

const rad = (deg) => (deg * Math.PI) / 180;
/** Where everything goes in one pose. `view` is front, side (facing right) or back; angles are on screen, 0 is right, 90 is down. */
function pose(view, f, spear) {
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

/** Outside of fights: 0-1 breathing, 2 blink, 3-4 scratching the head, 5-12 one full walk of two steps. */
const WALK_POSES = 13;
function calmPose(view, f) {
  const side = view === 'side', s = view === 'back' ? 1 : -1;
  const p = { tx: 0, ty: 0, hx: 0, hy: 0, feet: side ? [[37, 59], [42, 59]] : [[36, 59], [44, 59]], hand: side ? [40, 52] : [40 + s * 9, 51], off: side ? [42, 51] : [40 - s * 9, 51], eyes: 'open', wind: 0 };
  if (f < 5) {
    const low = f === 1 || f === 2 ? 1 : 0;
    p.hy = low; p.wind = low; p.hand[1] += low; p.off[1] += low;
    if (f === 2) p.eyes = 'shut';
    if (f > 2) { p.hand = side ? [f === 3 ? 31 : 32, f === 3 ? 30 : 32] : [40 + s * (f === 3 ? 12 : 11), f === 3 ? 31 : 33]; p.hx = -s; p.eyes = view === 'front' ? 'shut' : 'open'; }
    return p;
  }
  const a = ((f - 5) / 8) * 2 * Math.PI, swing = Math.cos(a), up = (k) => Math.max(0, k) * 4; // the legs are half a turn apart
  p.ty = Math.abs(swing) > 0.5 ? 1 : 0; p.hy = Math.abs(Math.cos(a - 0.7)) > 0.5 ? 1 : 0; // the head follows a little later
  p.wind = 2 + ((f - 5) >> 1) % 2;
  if (side) {
    p.tx = 1; p.hx = 2;
    p.feet = [[40 - swing * 7, 59 - up(-Math.sin(a))], [40 + swing * 7, 59 - up(Math.sin(a))]];
    p.hand = [41 - swing * 7, 51 - Math.abs(swing) * 2]; p.off = [41 + swing * 7, 50 - Math.abs(swing) * 2];
  } else {
    p.tx = Math.round(Math.sin(a)); p.hx = p.tx;
    p.feet = [[36.5, 59 - up(-Math.sin(a)) + Math.max(0, -swing)], [43.5, 59 - up(Math.sin(a)) + Math.max(0, swing)]];
    p.hand = [40 + s * (9 - Math.max(0, swing * -s) * 2), 50 - swing * 2.4]; p.off = [40 - s * (9 - Math.max(0, swing * s) * 2), 50 + swing * 2.4];
  }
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
  const tail = () => part(c, (t) => { // loose ends of the scarf
    const [ox, oy] = side ? [bx - 4, 42 + by] : view === 'back' ? [bx + 1, 43 + by] : [bx + 5, 42 + by], w = p.wind, dir = side ? -1 : view === 'back' ? 0.35 : 1;
    const len = [5, 6, 10, 10][w], drop = [6, 5, 1, -1][w];
    for (const [k, r] of [[0, 1.6], [3, 1.3]]) limb(t, [[ox, oy + k * 0.4, r], [ox + dir * len * 0.5, oy + drop * 0.5 + k + (w % 2 ? 1 : -1), r], [ox + dir * (len - k), oy + drop + k, 0.7]], SCARF);
  });
  const armed = () => { if (weapon) drawWeapon(c, weapon, ...p.hand, rad(p.angle)); arm(shoulders[0], p.hand); };

  if (p.behind) armed();
  if (side) arm(shoulders[1], p.off);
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
  part(c, (t) => { // scarf
    const y = 40 + by;
    if (side) t.poly([[bx - 4, y], [bx + 5, y], [bx + 5, y + 4], [bx + 3, y + 7], [bx - 3, y + 3]], SCARF[2]); else t.poly([[bx - 6, y], [bx + 7, y], [bx + 5, y + 3], [bx + 0.5, y + 8], [bx - 4, y + 3]], SCARF[2]);
    t.rect(bx - 3, y + 1, side ? 6 : 7, 1, SCARF[3]); t.rect(bx - 2, y + 3, 5, 1, SCARF[1]);
  });
  if (view === 'back') tail();
  if (!side) arm(shoulders[1], p.off);
  const winner = !!p.raised;
  if (!p.behind && winner) armed();
  // The hero's own head.
  const X = 24 + bx - 40 + p.hx - p.tx, Y = 18 + p.hy;
  for (let y = 0; y < 23; y++) for (let x = 0; x < 32; x++) { const color = head(x, y); if (color) c.dot(X + x, Y + y, color); }
  if (p.eyes !== 'open' && view !== 'back') for (const [x, y] of side ? [[18, 15]] : [[11, 15], [18, 15]]) {
    c.rect(Math.round(X + x), Math.round(Y + y), 4, 4, SKIN[2]);
    const mark = p.eyes === 'happy' ? [[0, 2], [1, 1], [2, 1], [3, 2]] : [[0, 1], [1, 2], [2, 2], [3, 1]];
    for (const [a, b] of mark) c.dot(X + x + a, Y + y + b, INK);
  }
  if (!p.behind && !winner) armed();
}

export function drawFighter(out) {
  const get = readSprite(out('player'));
  const heads = { front: get, side: (x, y) => get(31 - x, 44 + y), back: (x, y) => get(x, 132 + y) };
  /** Rows are down, left, right and up. Left is the mirrored right side. */
  const drawSheet = (poses, name, draw) => {
    const sheet = canvas(SIZE * poses, SIZE * 4);
    for (let f = 0; f < poses; f++) ['front', 'left', 'side', 'back'].forEach((view, row) => {
      const one = canvas(SIZE, SIZE), c = sheet.cell(f * SIZE, row * SIZE, SIZE, SIZE);
      draw(one.cell(0, 0, SIZE, SIZE), view === 'left' ? 'side' : view, f);
      for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const k = (y * SIZE + x) * 4; if (one.px[k + 3]) c.dot(view === 'left' ? SIZE - 1 - x : x, y, one.px.toString('hex', k, k + 3)); }
    });
    sheet.save(out(name));
  };
  for (const weapon of Object.keys(WEAPON)) {
    const spear = weapon === 'bamboo-spear';
    drawSheet(20, `hero-${weapon}`, (c, view, f) => {
      if (f === 19) drawWeapon(c, weapon, 40, 40, -Math.PI / 2); // only the weapon, for the toss
      else drawHero(c, heads[view], view, pose(view, f, spear), f === 18 ? undefined : weapon);
    });
  }
  drawSheet(WALK_POSES, 'hero-walk', (c, view, f) => drawHero(c, heads[view], view, calmPose(view, f)));

  // ---- The trail of each weapon, pointing right. Three steps across, one weapon per row ----
  const T = 112, reach = { sword: [20, 19], 'bamboo-spear': [32, 20], 'iron-bolo': [20, 20], kampilan: [28, 23] }; // same as src/data/weapons.ts
  const trail = canvas(T * 3, T * 4);
  Object.entries(reach).forEach(([weapon, [far, wide]], row) => { for (let f = 0; f < 3; f++) {
    const c = trail.cell(f * T, row * T, T, T), m = T / 2, R = far + wide * 0.85;
    if (weapon === 'bamboo-spear') {
      const [a, b, w] = [[14, 26, 3], [16, R + 2, 6], [30, R, 3]][f];
      for (let x = a; x <= b; x += 0.5) { const s = (x - a) / (b - a), h = w * Math.sin(Math.PI * s ** 1.6); for (let k = -h; k <= h; k += 0.5) c.dot(m + x, m + k, Math.abs(k) < h * 0.45 ? 'ffffff' : Math.abs(k) < h * 0.8 ? 'bfe8f5' : '7cc8ee'); }
      if (f) for (const k of [-10, 10]) for (let x = a + 6 * f; x < b - 8; x++) c.dot(m + x, m + k * (1 - (x - a) / (b - a) / 2), x % 7 < 5 ? 'bfe8f5' : 'ffffff');
      continue;
    }
    const [from, to, thick] = [[-95, -45, 5], [-85, 45, 10], [0, 80, 6]][f];
    for (let a = from; a <= to; a += 0.6) {
      const s = (a - from) / (to - from), w = thick * Math.sin(Math.PI * Math.min(1, s ** 1.5 * 0.94 + 0.03));
      for (let d = 0; d < w; d += 0.4) { if (f === 2 && (Math.floor(a / 9) + Math.floor(d / 2)) % 3 === 0) continue; c.dot(m + Math.cos(rad(a)) * (R - d), m + Math.sin(rad(a)) * (R - d), d < w * 0.35 ? 'ffffff' : d < w * 0.7 ? 'bfe8f5' : '7cc8ee'); }
    }
  } });
  trail.save(out('slash'));

  // ---- A small burst where a weapon hits ----
  const spark = canvas(32 * 3, 32);
  for (let f = 0; f < 3; f++) {
    const c = spark.cell(f * 32, 0, 32, 32), [r0, r1] = [[0, 8], [3, 13], [9, 14]][f];
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + 0.2, k = i % 2 ? 0.65 : 1; c.line(16 + Math.cos(a) * r0, 16 + Math.sin(a) * r0, 16 + Math.cos(a) * r1 * k, 16 + Math.sin(a) * r1 * k, f === 1 && i % 2 === 0 ? 2 : 1, f === 2 ? 'f2b63d' : 'ffe08a'); }
    if (f < 2) { c.oval(16, 16, 4 - f, 4 - f, 'ffffff'); }
  }
  spark.save(out('spark'));
}
