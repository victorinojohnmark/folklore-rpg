// Buildings, trees and village things. All original drawings; docs/concept.png is only the inspiration.
// The look: streaky straw, dark wood, layered leaves, light from the top left, and a dark outline around every part.
import { canvas, seeded } from './canvas.mjs';

const INK = '1e131f', LEAF_INK = '0d2a2c';
const STRAW = ['5a3220', '8f552b', 'bd7d38', 'd89b4a', 'ebb865', 'f9d98f'];
const WOOD = ['2e1a20', '4c2c2a', '6e4030', '91583a', 'b67c4c', 'd9a468'];
const LEAF = ['113b3a', '185643', '27764a', '469a45', '7cc04b', 'b9e069'];
const DEEP = ['0d2f38', '124642', '1c6350', '2f8354', '55a456', '8ecb66'];
const PALM = ['0f4038', '176046', '248148', '4aa644', '86cc4e', 'c6ea78'];
const STONE = ['2a2438', '443c56', '625a78', '877f9c', 'aca6bd', 'd2cedb'];
const RED = ['7c1f30', 'b43240', 'e0524c', 'f58a72'], CREAM = ['b98d50', 'e6c37c', 'f8e2a8', 'fff6d6'], BLUE = ['1f3a68', '2f6aa8', '57a6dc', 'a8dcf6'];
const CLAY = ['5e2a22', '8f4630', 'c06c42', 'e39a68'], DARK = '1c1220';

/** Draws one part on its own sheet, outlines it, then lays it over the picture. */
function part(c, w, h, draw, ink = INK) {
  const sheet = canvas(w, h), t = sheet.cell(0, 0, w, h);
  draw(t, t.rect);
  if (ink) t.outline(ink);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4;
    if (sheet.px[k + 3]) c.dot(x, y, sheet.px.subarray(k, k + 3).toString('hex'));
  }
}
const pick = (ramp, v) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(v)))];

/** Straw in rows. `edge(y)` gives the left and right side. Every column is a streak with its own tone. */
function straw(c, y0, y1, rowH, edge, seed, { fringe = 4, skip = () => false } = {}) {
  const rand = seeded(seed), W = 200;
  const rows = Math.ceil((y1 - y0) / rowH);
  for (let j = rows - 1; j >= 0; j--) {
    const top = y0 + j * rowH, end = Math.min(y1, top + rowH), last = j === rows - 1;
    let tone = 3, run = 0;
    for (let x = 0; x < W; x++) {
      if (run-- <= 0) { tone = [2, 3, 3, 4, 3, 4, 2][Math.floor(rand() * 7)]; run = Math.floor(rand() * 2); }
      const drop = Math.floor(rand() * (last ? fringe + 1 : 3)), nick = rand();
      for (let y = top; y < end + drop; y++) {
        const [l, r] = edge(Math.min(y, y1 - 1));
        if (x < l || x > r || skip(x, y)) continue;
        const across = (x - l) / (r - l), left = end + drop - y;
        let v = tone + (across < 0.12 ? 0.6 : across > 0.8 ? -1 : 0);
        if (y - top < 2 && j > 0) v -= 1.2; // shadow of the row above
        else if (y - top < 5 && y - top > 2) v += nick > 0.6 ? 1 : 0;
        if (left === 1) v = last ? 0 : 1; else if (left === 2) v -= 1;
        if (nick > 0.93 && left > 2) v -= 1;
        c.dot(x, y, pick(STRAW, v));
      }
    }
  }
}
/** Upright boards, darker near the top where the roof throws a shadow. */
function boards(r, x, y, w, h, seed, wide = 5) {
  const rand = seeded(seed);
  for (let i = 0; i < w; i += wide) {
    const base = 2 + Math.floor(rand() * 2), ww = Math.min(wide, w - i);
    for (let j = 0; j < h; j++) { const v = base - (j < 3 ? 2 : j < 6 ? 1 : 0); r(x + i, y + j, ww, 1, pick(WOOD, v)); r(x + i, y + j, 1, 1, pick(WOOD, v - 2)); if (ww > 2) r(x + i + 1, y + j, 1, 1, pick(WOOD, v + 1)); }
    for (let k = 0; k < h / 9; k++) r(x + i + 2 + Math.floor(rand() * 2), y + 5 + Math.floor(rand() * (h - 8)), 1, 2 + Math.floor(rand() * 3), pick(WOOD, base - 1));
  }
}
const post = (c, W, H, x, y, w, h) => part(c, W, H, (_t, r) => {
  r(x, y, w, h, WOOD[3]); r(x, y, 1, h, WOOD[5]); r(x + 1, y, 1, h, WOOD[4]); r(x + w - 1, y, 1, h, WOOD[1]);
  for (let j = y + 7; j < y + h - 3; j += 11) { r(x, j, w, 1, WOOD[1]); r(x, j + 1, w, 1, WOOD[4]); }
});
const beam = (c, W, H, x, y, w, h = 4) => part(c, W, H, (_t, r) => {
  r(x, y, w, h, WOOD[3]); r(x, y, w, 1, WOOD[5]); r(x, y + h - 1, w, 1, WOOD[1]);
  for (let i = x + 9; i < x + w - 3; i += 13) { r(i, y, 1, h, WOOD[1]); r(i + 1, y, 1, h - 1, WOOD[4]); }
});
const jar = (c, W, H, x, y, p, tall = 6) => part(c, W, H, (_t, r) => { r(x, y - tall, 5, tall, p[1]); r(x, y - tall, 1, tall, p[2]); r(x + 4, y - tall, 1, tall, p[0]); r(x + 1, y - tall - 2, 3, 2, CREAM[1]); }, DARK);

// ---- Leaves ----
/** A mass of leaves in overlapping rows, like roof tiles: light on top, dark below. */
function clump(c, x, y, rx, ry, p, rand, size = 4) {
  c.oval(x, y, rx, ry, p[0]);
  for (let row = ry; row >= -ry; row -= size * 0.72) {
    const half = rx * Math.sqrt(Math.max(0, 1 - (row / ry) ** 2)), n = Math.max(1, Math.round((half * 2) / (size * 1.25)));
    for (let i = 0; i <= n; i++) {
      const lx = x - half + (half * 2 * i) / n + (rand() - 0.5) * size * 0.9, ly = y + row + (rand() - 0.5) * 1.6;
      const v = 2.6 - (row / ry) * 1.9 - ((lx - x) / rx) * 0.8 + (rand() - 0.5) * 1.1, s = size * (0.8 + rand() * 0.35);
      for (let d = 0; d <= s; d++) { // one pointed leaf hanging down
        const w = Math.round((s * 0.72) * Math.sqrt(1 - d / (s + 0.6)));
        for (let k = -w; k <= w; k++) c.dot(lx + k, ly + d, pick(p, d > s - 1.4 || k === w ? v - 1.3 : d < 1.2 && k < w * 0.4 ? v + 1 : v));
      }
    }
  }
}
function trunk(t, x, top, bottom, w, seed) {
  const rand = seeded(seed);
  for (const [dx, len] of [[-1, 1], [1, 1], [-0.5, 0.7], [0.5, 0.7]]) t.limb(x + dx * w * 0.25, bottom - 8, x + dx * (w * 0.6 + 4 * len), bottom - 1, w * 0.26, 1.2, [WOOD[1], WOOD[3], WOOD[4]]);
  for (let y = top; y < bottom - 2; y++) {
    const half = w / 2 + Math.max(0, y - bottom + 12) * 0.16;
    for (let i = -half; i <= half; i++) { const a = (i + half) / (half * 2), g = Math.sin(i * 2.1 + Math.sin(y / 5) * 0.9); t.dot(x + i, y, pick(WOOD, (a < 0.2 ? 4.6 : a > 0.72 ? 1.6 : 3.2) + (g > 0.75 ? -1.4 : g < -0.8 ? 0.8 : 0))); }
  }
  for (let i = 0; i < 2; i++) t.oval(x - w * 0.2 + rand() * w * 0.4, top + (bottom - top) * (0.45 + rand() * 0.3), 1.2, 1.7, WOOD[0]);
}
/** A long leaf on a curve: light upper side, dark lower side, pale rib, notched edge. */
function blade(t, x0, y0, dx, dy, bend, wide, p, notch = 5) {
  const n = Math.ceil(Math.hypot(dx, dy) * 2);
  for (let i = 0; i <= n; i++) {
    const s = i / n, x = x0 + dx * s, y = y0 + dy * s + bend * s * s, w = wide * Math.sin(Math.PI * Math.min(1, s * 0.86 + 0.12)) * (notch && Math.floor(i / 2) % notch === 0 ? 0.62 : 1);
    const steep = Math.abs(dy + 2 * bend * s) > Math.abs(dx), stripe = Math.floor(i / 2) % notch === 1 ? 0.7 : 0;
    for (let k = 0; k <= w; k++) { const up = 3.6 + stripe - (k / (w + 1)) * 0.8, low = 2 - stripe * 0.5 - (k / (w + 1)) * 0.9; if (steep) { t.dot(x - k, y, pick(p, up)); t.dot(x + k, y, pick(p, low)); } else { t.dot(x, y + k, pick(p, low)); t.dot(x, y - k, pick(p, up)); } }
  }
  for (let i = 0; i <= n * 0.9; i++) { const s = i / n; t.dot(x0 + dx * s, y0 + dy * s + bend * s * s, p[5]); }
}

export function drawScenery(out) {
  const prop = (name, w, h, draw) => { const img = canvas(w, h), c = img.cell(0, 0, w, h); draw(c, c.rect, w, h); img.save(out(`props/${name}`), 48); };

  // ---- Buildings ----
  const windowPair = (c, W, H, x, y, w = 26, h = 16) => part(c, W, H, (_t, r) => {
    r(x, y, w, h, WOOD[3]); r(x, y, w, 1, WOOD[5]); r(x - 2, y + h, w + 4, 2, WOOD[4]); r(x - 2, y + h + 1, w + 4, 1, WOOD[1]);
    for (const wx of [x + 2, x + w / 2 + 1]) { const ww = w / 2 - 3; r(wx, y + 2, ww, h - 3, DARK); r(wx, y + 2, 3, h - 5, BLUE[1]); r(wx, y + 2, 1, h - 6, BLUE[2]); r(wx + ww - 3, y + 2, 3, h - 5, BLUE[1]); r(wx + ww - 2, y + 2, 1, h - 6, BLUE[2]); r(wx, y + 2, ww, 2, BLUE[2]); r(wx + 1, y + 2, ww - 2, 1, BLUE[3]); }
  });
  const doorway = (c, W, H, x, y, w, h) => part(c, W, H, (_t, r) => {
    r(x, y, w, h, WOOD[3]); r(x, y, w, 1, WOOD[5]); r(x, y, 1, h, WOOD[5]); r(x + 2, y + 2, w - 4, h - 2, DARK); r(x + 3, y + h - 5, w - 6, 5, '3a2430');
    for (const [cx, cw] of [[x + 2, 5], [x + w - 6, 4]]) { r(cx, y + 2, cw, h * 0.6, RED[1]); r(cx, y + 2, 1, h * 0.6, RED[3]); r(cx + cw - 1, y + 2, 1, h * 0.6, RED[0]); r(cx, y + Math.floor(h * 0.6), cw, 1, CREAM[2]); }
    r(x + 2, y + 2, w - 4, 2, RED[2]); r(x + 2, y + 4, w - 4, 1, RED[0]);
  });
  const steps = (c, W, H, x, y, w, n = 3) => { for (let i = 0; i < n; i++) part(c, W, H, (_t, r) => { r(x - i, y + i * 5, w + i * 2, 4, WOOD[4]); r(x - i, y + i * 5, w + i * 2, 1, WOOD[5]); r(x - i, y + i * 5 + 3, w + i * 2, 1, WOOD[1]); r(x + 5 + i * 4, y + i * 5 + 1, 3, 1, WOOD[3]); }); };

  prop('kubo', 108, 114, (c, r, W, H) => {
    const mid = 54, floor = 92, eaves = 58;
    r(22, floor, 64, 13, DARK); // the dark space under the house
    for (const x of [20, 40, 64, 84]) post(c, W, H, x, floor - 2, 5, 17);
    part(c, W, H, () => boards(r, 20, eaves - 4, 69, 38, 5));
    part(c, W, H, (_t, rr) => { boards(rr, 20, eaves - 4, 69, 38, 5); for (const y of [eaves + 20]) for (let x = 20; x < 89; x += 4) { rr(x, y, 2, 13, STRAW[2]); rr(x, y, 1, 13, STRAW[4]); rr(x + 2, y, 2, 13, STRAW[1]); } }); // woven bamboo below the windows
    for (const x of [18, 86]) post(c, W, H, x, eaves - 4, 5, 38);
    windowPair(c, W, H, 25, eaves + 5, 16, 13); windowPair(c, W, H, 68, eaves + 5, 16, 13);
    beam(c, W, H, 13, floor - 2, 83, 5);
    doorway(c, W, H, 44, eaves + 3, 21, 31);
    steps(c, W, H, 43, floor - 1, 23, 4);
    for (const x of [14, 26, 77, 90]) post(c, W, H, x, floor - 12, 3, 12); beam(c, W, H, 13, floor - 13, 19, 3); beam(c, W, H, 77, floor - 13, 19, 3); // porch rails
    // Wide lower roof, then the tall one on top.
    part(c, W, H, (t) => straw(t, 34, eaves + 2, 13, (y) => { const k = (y - 34) / (eaves - 32); return [26 - k * 23, 82 + k * 23]; }, 7, { fringe: 5 }));
    part(c, W, H, (t) => straw(t, 9, 40, 11, (y) => { const k = ((y - 9) / 31) ** 1.2; return [40 - k * 23, 68 + k * 23]; }, 3, { fringe: 4 }));
    part(c, W, H, (_t, rr) => { for (let i = 0; i < 11; i++) { rr(mid - i, 17 + i, i * 2 + 1, 1, WOOD[1]); if (i % 3 === 1) rr(mid - i, 17 + i, i * 2 + 1, 1, WOOD[3]); } rr(mid - 2, 22, 5, 6, DARK); }); // small vent under the ridge
    for (const s of [-1, 1]) part(c, W, H, (t) => { for (let i = 0; i < 15; i++) { t.rect(mid + s * i - 1, 14 + i, 3, 3, STRAW[i % 4 === 0 ? 3 : 4]); t.dot(mid + s * i - 1, 14 + i, STRAW[5]); } });
    beam(c, W, H, 37, 6, 34, 5);
    for (const x of [42, 53, 64]) part(c, W, H, (_t, rr) => { rr(x, 4, 3, 10, STRAW[4]); rr(x, 4, 1, 10, STRAW[5]); rr(x + 2, 5, 1, 9, STRAW[1]); });
    for (const [x, s] of [[38, -1], [69, 1]]) part(c, W, H, (t) => { t.line(x, 8, x + s * 5, 1, 2, WOOD[4]); });
    potted(c, W, H, 33, floor - 2, RED);
  });

  function potted(c, W, H, x, y, flower) {
    const rand = seeded(x);
    part(c, W, H, (t) => clump(t, x, y - 10, 5.5, 4.5, LEAF, rand, 3), LEAF_INK);
    for (const [dx, dy] of [[-3, -13], [2, -11], [-1, -9]]) { c.rect(x + dx, y + dy, 2, 2, flower[2]); c.dot(x + dx, y + dy, flower[3]); }
    part(c, W, H, (_t, r) => { r(x - 4, y - 6, 9, 2, CLAY[3]); r(x - 3, y - 4, 7, 4, CLAY[2]); r(x + 2, y - 4, 2, 4, CLAY[0]); r(x - 3, y - 4, 1, 4, CLAY[3]); });
  }

  prop('long-hut', 124, 122, (c, r, W, H) => {
    const eaves = 62, floor = 104;
    part(c, W, H, (_t, rr) => boards(rr, 14, eaves - 4, 96, 46, 11));
    r(14, floor - 2, 96, 4, WOOD[0]);
    for (const x of [12, 107]) post(c, W, H, x, eaves - 4, 5, 50);
    windowPair(c, W, H, 26, eaves + 5, 34, 17);
    doorway(c, W, H, 77, eaves + 5, 22, 37);
    steps(c, W, H, 75, floor - 2, 26, 2);
    // Work table with tools, a bowl and two stools.
    part(c, W, H, (_t, rr) => { for (const x of [22, 60]) { rr(x, 96, 4, 17, WOOD[2]); rr(x, 96, 1, 17, WOOD[4]); } });
    part(c, W, H, (_t, rr) => { rr(18, 88, 50, 9, WOOD[4]); rr(18, 88, 50, 1, WOOD[5]); rr(18, 95, 50, 2, WOOD[2]); for (const x of [27, 41, 55]) rr(x, 90, 6, 1, WOOD[3]); });
    jar(c, W, H, 23, 91, BLUE); jar(c, W, H, 31, 92, CLAY, 5);
    part(c, W, H, (t, rr) => { t.oval(48, 89, 6, 2.6, CREAM[1]); rr(44, 86, 9, 2, LEAF[4]); rr(46, 85, 3, 2, RED[2]); });
    for (const x of [30, 48]) { part(c, W, H, (_t, rr) => { rr(x + 1, 111, 2, 6, WOOD[2]); rr(x + 8, 111, 2, 6, WOOD[2]); }); part(c, W, H, (_t, rr) => { rr(x, 107, 11, 4, WOOD[4]); rr(x, 107, 11, 1, WOOD[5]); rr(x, 110, 11, 1, WOOD[1]); }); }
    potted(c, W, H, 107, 116, CREAM);
    part(c, W, H, (t) => straw(t, 9, eaves + 1, 13, (y) => { const k = (y - 9) / 53; return [15 - k * 11, 108 + k * 11]; }, 21, { fringe: 5 }));
    beam(c, W, H, 10, 5, 104, 6);
    for (let x = 18; x < 108; x += 14) part(c, W, H, (_t, rr) => { rr(x, 3, 3, 11, STRAW[4]); rr(x, 3, 1, 11, STRAW[5]); rr(x + 2, 4, 1, 10, STRAW[1]); });
    for (const x of [64, 69]) { r(x, eaves + 4, 1, 4, CREAM[2]); part(c, W, H, (_t, rr) => { rr(x - 1, eaves + 8, 3, 6, CREAM[1]); rr(x - 1, eaves + 8, 1, 6, CREAM[3]); }); } // corn hung to dry
  });

  prop('store', 142, 142, (c, r, W, H) => {
    const mid = 71, eaves = 76, bottom = 139;
    part(c, W, H, (_t, rr) => { rr(18, eaves, 106, 62, WOOD[1]); for (let x = 18; x < 124; x += 6) { rr(x, eaves, 1, 62, WOOD[0]); rr(x + 1, eaves, 1, 62, '5a3530'); } rr(18, eaves, 106, 5, WOOD[0]); });
    const goods = [CLAY.slice(1), [LEAF[1], LEAF[3], LEAF[4]], [CREAM[0], CREAM[1], CREAM[2]], RED.slice(0, 3), ['3f2f70', '6f57b0', 'a996e0'], BLUE.slice(0, 3)];
    for (const y of [111, 127]) { beam(c, W, H, 22, y, 98, 3); [25, 33, 41, 93, 101, 109].forEach((x, i) => jar(c, W, H, x, y - 1, goods[(i + y) % 6], 6 + (i % 2))); }
    for (const x of [13, 122]) post(c, W, H, x, eaves - 4, 7, bottom - eaves + 4);
    // Gable wall with a window.
    part(c, W, H, (t) => { t.poly([[mid, 26], [120, eaves], [22, eaves]], WOOD[2]); for (let x = 22; x < 120; x += 5) { const y = Math.round(27 + Math.abs(x - mid)); t.rect(x, y, 1, eaves - y, WOOD[0]); t.rect(x + 1, y + 1, 1, eaves - y - 1, WOOD[4]); t.rect(x + 2, y + 2, 2, eaves - y - 2, WOOD[x % 2 ? 2 : 3]); } });
    windowPair(c, W, H, mid - 11, 50, 22, 14);
    beam(c, W, H, 12, eaves - 5, 118, 6);
    // Red cloth that sags in the middle, and a woven one with a flower pattern.
    part(c, W, H, (_t, rr) => {
      for (let x = 26; x < 80; x++) {
        const s = (x - 26) / 54, sag = Math.round(Math.sin(s * Math.PI) * 2), fold = Math.sin(x * 0.55 + 1);
        for (let y = eaves + 2; y < eaves + 25 + sag; y++) { const d = y - eaves - 2; rr(x, y, 1, 1, d < 2 ? RED[0] : fold > 0.7 && d < 12 ? RED[1] : fold < -0.75 ? RED[3] : RED[2]); }
        rr(x, eaves + 20 + sag, 1, 1, CREAM[2]); rr(x, eaves + 22 + sag, 1, 1, CREAM[1]);
      }
      for (const x of [29, 75]) { rr(x, eaves + 3, 1, 18, CREAM[2]); rr(x + 1, eaves + 3, 1, 18, RED[1]); }
    });
    part(c, W, H, (t, rr) => {
      rr(83, eaves + 2, 32, 30, CREAM[2]); rr(83, eaves + 2, 32, 2, CREAM[1]); rr(83, eaves + 2, 1, 30, CREAM[3]); rr(113, eaves + 4, 2, 28, CREAM[1]); rr(83, eaves + 29, 32, 1, RED[2]); rr(83, eaves + 31, 32, 1, BLUE[1]);
      const X = 98, Y = eaves + 16;
      for (const [a, b] of [[0, -8], [8, 0], [0, 8], [-8, 0]]) { t.line(X, Y, X + a, Y + b, 1, BLUE[1]); rr(X + a - 1, Y + b - 1, 3, 3, BLUE[2]); }
      for (const [a, b] of [[-6, -6], [6, -6], [6, 6], [-6, 6]]) { t.line(X, Y, X + a, Y + b, 1, LEAF[3]); rr(X + a - 1, Y + b - 1, 3, 3, RED[2]); t.dot(X + a, Y + b, CREAM[3]); }
      t.oval(X, Y, 3, 3, RED[1]); t.oval(X, Y, 1.4, 1.4, CREAM[1]);
    });
    // One great roof with an opening for the gable.
    const gable = (x, y) => y > 33 + Math.abs(x - mid) * 0.86 + ((x * 7) % 5) * 0.7;
    part(c, W, H, (t) => {
      straw(t, 9, eaves + 7, 15, (y) => { const k = ((y - 9) / 74) ** 0.9; return [47 - k * 45, 95 + k * 45]; }, 31, { fringe: 4, skip: gable });
      for (const [x0, x1] of [[56, 34], [86, 108], [71, 71]]) for (let y = 11; y < (x0 === 71 ? 33 : 62); y++) { const x = Math.round(x0 + ((x1 - x0) * (y - 11)) / 52); if (!gable(x, y)) { t.dot(x, y, STRAW[1]); t.dot(x + 1, y, STRAW[5]); } }
    });
    beam(c, W, H, 42, 5, 58, 6);
    for (const x of [50, 69, 88]) part(c, W, H, (_t, rr) => { rr(x, 3, 4, 12, STRAW[4]); rr(x, 3, 1, 12, STRAW[5]); rr(x + 3, 4, 1, 11, STRAW[1]); });
    for (const [x, s] of [[43, -1], [97, 1]]) part(c, W, H, (t) => t.line(x, 7, x + s * 6, 0, 2, WOOD[4]));
    // Two lamps.
    for (const x of [21, 118]) part(c, W, H, (_t, rr) => { rr(x, eaves + 3, 1, 4, WOOD[4]); rr(x - 2, eaves + 7, 5, 6, CREAM[1]); rr(x - 1, eaves + 8, 3, 4, CREAM[3]); rr(x - 2, eaves + 7, 5, 1, WOOD[4]); });
  });

  prop('store-counter', 92, 40, (c, _r, W, H) => {
    part(c, W, H, (_t, r) => { r(5, 17, 82, 19, WOOD[2]); for (const x of [6, 27, 47, 67]) { r(x, 19, 18, 14, WOOD[1]); r(x + 1, 20, 16, 12, WOOD[3]); r(x + 1, 20, 16, 1, WOOD[4]); r(x + 1, 31, 16, 1, WOOD[1]); r(x + 7, 24, 4, 2, CREAM[1]); } for (const x of [5, 83]) r(x, 34, 4, 4, WOOD[2]); });
    part(c, W, H, (_t, r) => { r(29, 21, 14, 11, DARK); r(31, 26, 5, 6, BLUE[2]); r(37, 27, 5, 5, CLAY[2]); });
    part(c, W, H, (_t, r) => { r(47, 18, 19, 14, RED[1]); for (let x = 48; x < 66; x += 4) r(x, 18, 1, 14, RED[3]); r(47, 30, 19, 1, CREAM[1]); });
    part(c, W, H, (_t, r) => { r(2, 12, 88, 6, WOOD[4]); r(2, 12, 88, 1, WOOD[5]); r(2, 17, 88, 1, WOOD[1]); for (const x of [18, 44, 70]) r(x, 14, 8, 1, WOOD[3]); });
    part(c, W, H, (t) => { for (const [x, y, p] of [[12, 6, RED], [18, 5, [CREAM[0], CREAM[1], CREAM[3]]], [23, 7, [LEAF[1], LEAF[3], LEAF[5]]]]) t.ball(x, y, 3.2, 3.2, p); });
    part(c, W, H, (_t, r) => { for (let j = 0; j < 6; j++) r(7 + (j > 3 ? j - 3 : 0), 8 + j, 21 - (j > 3 ? (j - 3) * 2 : 0), 1, j === 0 ? 'ffd6cc' : j < 4 ? RED[3] : RED[1]); });
    part(c, W, H, (_t, r) => { r(66, 4, 19, 10, WOOD[3]); r(66, 4, 19, 1, WOOD[5]); for (const y of [7, 10]) r(66, y, 19, 1, WOOD[1]); for (const x of [68, 73, 78]) { r(x, 2, 4, 3, CREAM[1]); r(x, 2, 2, 1, CREAM[3]); } });
  });

  // ---- Trees ----
  const tree = (name, w, h, thick, p, seed, clumps, more) => prop(name, w, h, (c, _r, W, H) => {
    const rand = seeded(seed), mid = w / 2;
    part(c, W, H, (t) => { trunk(t, mid, h * 0.45, h - 1, thick, seed); for (const s of [-1, 1]) t.limb(mid, h * 0.62, mid + s * w * 0.2, h * 0.42, thick * 0.26, 1.4, [WOOD[1], WOOD[3], WOOD[4]]); });
    more?.(c, W, H, rand);
    for (const [x, y, rx, ry, dark] of clumps) part(c, W, H, (t) => clump(t, mid + x, y, rx, ry, dark ? [p[0], p[0], p[1], p[2], p[3], p[4]] : p, rand), LEAF_INK);
  });
  tree('tree1', 80, 80, 10, LEAF, 4, [[-20, 42, 12, 9, 1], [20, 43, 12, 9, 1], [0, 45, 15, 9, 1], [-14, 29, 15, 12], [15, 30, 15, 12], [0, 18, 18, 14]]);
  tree('tree2', 78, 84, 10, DEEP, 9, [[19, 47, 12, 9, 1], [-19, 45, 12, 9, 1], [1, 49, 14, 8, 1], [15, 33, 14, 12], [-13, 31, 16, 13], [3, 18, 17, 14]]);
  tree('tree3', 94, 88, 17, ['12383a', '1d5340', '33723f', '5c963e', '92bd4a', 'cbe070'], 21, [[-26, 44, 12, 10, 1], [26, 45, 12, 10, 1], [0, 48, 18, 9, 1], [-18, 30, 18, 13], [19, 31, 18, 13], [0, 18, 23, 14]],
    (c, W, H, rand) => { for (const x of [22, 29, 36, 59, 66, 73]) { const len = 14 + rand() * 18; part(c, W, H, (t) => { t.line(x, 46, x + 1, 46 + len, 1, WOOD[4]); t.dot(x + 1, 47 + len, LEAF[4]); }); } });
  tree('tree-small', 48, 50, 6, LEAF, 13, [[-9, 27, 9, 7, 1], [9, 28, 9, 7, 1], [0, 16, 14, 12]]);

  // ---- Palms and small plants ----
  const palm = (name, w, h, reach, seed, fruit) => prop(name, w, h, (c, _r, W, H) => {
    const mid = w / 2, top = Math.round(reach * 0.62) + 3;
    part(c, W, H, (_t, r) => { for (let y = top; y < h - 1; y++) { const s = (y - top) / (h - top), x = Math.round(mid - 3 + Math.sin(s * 2.6) * 4 * (h > 60 ? 1 : 0.4)), ring = (y - top) % 5, wide = 5 + (s > 0.9 ? 3 : s > 0.75 ? 1 : 0); r(x, y, wide, 1, ring === 4 ? WOOD[1] : ring === 0 ? WOOD[4] : WOOD[3]); r(x, y, 1, 1, ring === 4 ? WOOD[2] : WOOD[5]); r(x + wide - 1, y, 1, 1, WOOD[1]); } });
    const dim = [PALM[0], PALM[0], PALM[1], PALM[2], PALM[3], PALM[4]], lit = PALM, u = reach;
    for (const [x, y, b, p] of [[-0.35, -0.6, 0.12, dim], [0.38, -0.6, 0.14, dim], [-0.8, 0.12, 0.62, dim], [0.8, 0.14, 0.62, dim], [-0.18, 0.3, 0.55, dim], [0.95, -0.42, 0.5, lit], [-0.95, -0.4, 0.5, lit], [0.6, 0.1, 0.62, lit], [-0.62, 0.08, 0.64, lit], [0.12, 0.28, 0.5, lit]]) part(c, W, H, (t) => blade(t, mid, top, x * u, y * u, b * u, u * 0.15, p), LEAF_INK);
    if (fruit === 'coconut') for (const [x, y] of [[-4, 3], [3, 4], [0, 1]]) part(c, W, H, (t) => t.ball(mid + x, top + y, 2.8, 2.8, [WOOD[1], WOOD[3], WOOD[5]]));
    if (fruit === 'banana') for (let i = 0; i < 4; i++) part(c, W, H, (_t, r) => { const y = top + 5 + i * 3; r(mid + 3, y, 7 - (i > 2 ? 2 : 0), 3, 'e8b42e'); r(mid + 3, y, 7 - (i > 2 ? 2 : 0), 1, 'ffe678'); r(mid + 6, y, 1, 3, 'a8741e'); });
  });
  palm('big-palm', 96, 92, 44, 1, 'coconut'); palm('small-palm', 70, 78, 31, 2, 'coconut'); palm('banana', 58, 54, 25, 3, 'banana');
  const tuft = (c, W, H, x, y, size, p, list = [[-0.9, -0.5], [0.9, -0.5], [-0.55, -0.95], [0.55, -0.95], [0, -1.15], [-0.75, -0.1], [0.75, -0.1]]) => { for (const [a, b] of list) part(c, W, H, (t) => blade(t, x, y, a * size, b * size, size * 0.45, size * 0.17, p, 0), LEAF_INK); };
  prop('fern', 34, 28, (c, _r, W, H) => tuft(c, W, H, 17, 22, 14, PALM));
  prop('fern2', 28, 26, (c, _r, W, H) => tuft(c, W, H, 14, 21, 12, LEAF, [[-0.5, -0.8], [0.5, -0.8], [-0.25, -1.25], [0.28, -1.2], [-0.85, -0.3], [0.85, -0.3]]));
  prop('spiky', 26, 28, (c, _r, W, H) => { tuft(c, W, H, 13, 24, 12, DEEP, [[-0.7, -0.7], [0.7, -0.7], [-0.3, -1.5], [0.35, -1.4]]); part(c, W, H, (_t, r) => { r(12, 10, 3, 9, RED[2]); r(12, 10, 1, 9, RED[3]); r(14, 12, 1, 7, RED[0]); }); });
  prop('leafy', 48, 38, (c, _r, W, H) => { const rand = seeded(5); for (const [x, y, rx, ry] of [[14, 23, 8, 7], [34, 23, 8, 7], [24, 17, 11, 10]]) part(c, W, H, (t) => clump(t, x, y, rx, ry, PALM, rand, 5), LEAF_INK); });
  prop('bush', 42, 30, (c, _r, W, H) => { const rand = seeded(8); for (const [x, y, rx, ry] of [[13, 18, 8, 6], [29, 18, 8, 6], [21, 13, 10, 8]]) part(c, W, H, (t) => clump(t, x, y, rx, ry, LEAF, rand), LEAF_INK); });
  const flowers = (name, list) => prop(name, 32, 28, (c, _r, W, H) => {
    tuft(c, W, H, 16, 23, 11, LEAF);
    for (const [x, y, [d, m, l], big] of list) part(c, W, H, (t, r) => { const s = big ? 1 : 0; for (const [a, b] of [[0, -3 - s], [3 + s, -1], [2, 3], [-2, 3], [-3 - s, -1]]) { t.oval(x + a, y + b, 1.9 + s * 0.4, 1.9 + s * 0.4, m); t.dot(x + a - 1, y + b - 1, l); t.dot(x + a + 1, y + b + 1, d); } r(x - 1, y - 1, 2, 2, CREAM[1]); t.dot(x, y, CREAM[3]); });
  });
  const PINK = ['b04a78', 'ee86ac', 'ffc8da'], WHITE = ['a9a2c8', 'f0ecff', 'ffffff'], ORANGE = ['b8431f', 'f0813a', 'ffc27a'], SKY = ['34559c', '6a98e4', 'bcd8ff'], GUMAMELA = [RED[0], RED[2], RED[3]];
  flowers('flowers-red', [[9, 9, GUMAMELA, 1], [22, 13, GUMAMELA, 1]]); flowers('flowers-orange', [[10, 13, ORANGE, 1], [22, 9, ORANGE]]);
  flowers('flowers-blue', [[8, 12, SKY], [17, 7, WHITE], [24, 14, SKY]]); flowers('flowers-mix', [[9, 8, PINK], [22, 9, WHITE], [15, 16, PINK]]);

  // ---- Village things ----
  const fence = (c, W, H, x, y) => {
    for (const dy of [7, 14]) part(c, W, H, (_t, r) => { r(x + 2, y + dy, 29, 3, WOOD[3]); r(x + 2, y + dy, 29, 1, WOOD[5]); r(x + 2, y + dy + 2, 29, 1, WOOD[1]); });
    for (const [dx, top] of [[1, 1], [13, 3], [25, 1]]) part(c, W, H, (_t, r) => { r(x + dx, y + top + 1, 6, 21 - top, WOOD[3]); r(x + dx + 1, y + top, 4, 1, WOOD[5]); r(x + dx, y + top + 1, 6, 2, WOOD[4]); r(x + dx, y + top + 1, 1, 21 - top, WOOD[5]); r(x + dx + 5, y + top + 2, 1, 20 - top, WOOD[1]); r(x + dx + 2, y + 11, 1, 4, WOOD[2]); });
  };
  prop('wood-fence', 34, 25, (c, _r, W, H) => fence(c, W, H, 0, 1));
  prop('garden-bush', 74, 54, (c, r, W, H) => {
    const rand = seeded(3);
    part(c, W, H, (_t, rr) => { rr(4, 14, 66, 34, '5e3a2c'); for (let y = 18; y < 48; y += 9) { rr(4, y + 5, 66, 2, '42261f'); rr(4, y - 1, 66, 1, '7d5040'); } });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const x = 12 + i * 12.5, y = 17 + j * 10; part(c, W, H, (t) => clump(t, x, y, 6, 5, (i + j) % 2 ? PALM : LEAF, rand, 3), LEAF_INK); if ((i + j) % 2 === 0) for (const [a, b] of [[-3, 0], [2, 2]]) { r(Math.round(x + a), y + b, 3, 3, RED[2]); c.dot(x + a, y + b, 'ffd6cc'); } }
    fence(c, W, H, 2, 30); fence(c, W, H, 38, 30);
  });
  prop('stone-well', 46, 54, (c, _r, W, H) => {
    part(c, W, H, (t) => { t.oval(22.5, 40, 19, 11, STONE[1]); t.rect(4, 32, 38, 8, STONE[1]); });
    const rand = seeded(2);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = 5 + i * 6.6 + (j % 2) * 3, y = 35 + j * 5 + Math.sin(((x - 3) / 39) * Math.PI) * 4; if (x < 41) part(c, W, H, (t) => t.ball(x, y, 3.2, 2.2, [STONE[2], STONE[3], pick(STONE, 4 + rand() * 1.6)]), STONE[0]); }
    part(c, W, H, (t) => { t.oval(22.5, 32, 19.5, 9, STONE[3]); t.oval(21.5, 31, 18.5, 8, STONE[4]); }); part(c, W, H, (t) => { t.oval(22.5, 32, 14, 5.8, BLUE[1]); t.oval(22.5, 33.5, 11.5, 4, BLUE[2]); t.rect(15, 32, 7, 1, BLUE[3]); t.rect(25, 35, 5, 1, BLUE[3]); });
    for (const x of [3, 38]) post(c, W, H, x, 9, 5, 27); beam(c, W, H, 1, 6, 44, 5);
    part(c, W, H, (_t, r) => { r(22, 11, 1, 9, CREAM[1]); r(18, 19, 9, 8, WOOD[3]); r(18, 19, 2, 8, WOOD[5]); r(25, 19, 2, 8, WOOD[1]); r(18, 21, 9, 1, STONE[4]); r(18, 25, 9, 1, STONE[4]); });
  });
  prop('leaf-pot', 28, 36, (c, _r, W, H) => { tuft(c, W, H, 14, 21, 13, PALM); part(c, W, H, (_t, r) => { r(5, 20, 18, 3, CLAY[3]); r(5, 22, 18, 1, CLAY[1]); for (let j = 0; j < 10; j++) { const s = j > 6 ? j - 6 : 0; r(6 + s, 23 + j, 16 - s * 2, 1, CLAY[2]); r(6 + s, 23 + j, 2, 1, CLAY[3]); r(18 - s, 23 + j, 4, 1, CLAY[0]); } for (let x = 8; x < 20; x += 3) { r(x, 26, 1, 2, CREAM[1]); r(x + 1, 25, 1, 1, CREAM[1]); } }); });
  prop('notice', 40, 50, (c, _r, W, H) => {
    for (const x of [7, 28]) post(c, W, H, x, 12, 5, 36);
    part(c, W, H, (_t, r) => { r(4, 15, 32, 23, WOOD[2]); r(6, 17, 28, 19, WOOD[4]); for (const y of [22, 28, 33]) r(6, y, 28, 1, WOOD[3]); });
    part(c, W, H, (_t, r) => { r(8, 19, 11, 14, CREAM[2]); r(8, 19, 11, 1, CREAM[3]); for (const [y, w] of [[22, 7], [24, 8], [26, 5], [28, 7]]) r(10, y, w, 1, WOOD[3]); r(13, 18, 2, 2, RED[2]); });
    part(c, W, H, (_t, r) => { r(22, 20, 10, 11, CREAM[3]); r(23, 22, 8, 6, BLUE[2]); r(23, 26, 8, 2, LEAF[3]); r(28, 23, 2, 2, CREAM[1]); r(26, 19, 2, 2, RED[2]); });
    part(c, W, H, (t) => straw(t, 3, 14, 6, (y) => { const k = (y - 3) / 11; return [10 - k * 8, 29 + k * 8]; }, 44, { fringe: 2 }));
  });
  const boat = (name, p) => prop(name, 48, 80, (c, _r, W, H) => { // a bangka with bamboo floats, from above
    for (const x of [3, 41]) part(c, W, H, (_t, r) => { r(x, 16, 4, 50, STRAW[3]); r(x, 16, 1, 50, STRAW[5]); r(x + 3, 16, 1, 50, STRAW[1]); r(x + 1, 15, 2, 1, STRAW[4]); r(x + 1, 66, 2, 1, STRAW[1]); for (let y = 25; y < 64; y += 10) r(x, y, 4, 1, STRAW[1]); });
    for (const y of [26, 53]) part(c, W, H, (_t, r) => { r(3, y, 42, 3, STRAW[3]); r(3, y, 42, 1, STRAW[5]); r(3, y + 2, 42, 1, STRAW[1]); });
    const hull = (t, grow, color) => { for (let y = 2 - grow; y < 78 + grow; y++) { const s = (y - 2) / 76, w = Math.max(0, 11 * Math.sin(Math.PI * Math.min(1, Math.max(0, s * 0.92 + 0.02))) ** 0.55 + grow); for (let x = Math.ceil(24 - w); x < 24 + w; x++) t.dot(x, y, color(x, y, w)); } };
    part(c, W, H, (t) => hull(t, 0, (x, _y, w) => (x < 24 - w + 2 ? p[3] : x > 24 + w - 3 ? p[0] : x < 24 ? p[2] : p[1])));
    part(c, W, H, (t) => { for (let y = 13; y < 69; y++) { const w = 7.2 * Math.sin(Math.PI * ((y - 8) / 66)) ** 0.5; for (let x = Math.ceil(24 - w); x < 24 + w; x++) t.dot(x, y, x < 24 - w + 3 ? WOOD[0] : (x + 1) % 5 === 0 ? WOOD[1] : WOOD[2]); } });
    for (const y of [26, 39, 53]) part(c, W, H, (_t, r) => { r(17, y, 14, 5, WOOD[4]); r(17, y, 14, 1, WOOD[5]); r(17, y + 4, 14, 1, WOOD[2]); });
    part(c, W, H, (_t, r) => { r(20, 45, 3, 14, WOOD[5]); r(19, 57, 5, 7, WOOD[4]); r(20, 57, 1, 7, WOOD[5]); }); // paddle
  });
  boat('boat-brown', [WOOD[1], WOOD[3], WOOD[4], WOOD[5]]); boat('boat-red', RED);
  prop('stone-face', 54, 50, (c, r, W, H) => { // the Nuno's mound: an old stone face with a leafy beard
    const rand = seeded(6);
    part(c, W, H, (t) => { t.ball(27, 34, 24, 14, ['4e3228', '74503a', '9c7450']); });
    part(c, W, H, (t) => { t.ball(27, 23, 16, 18, [STONE[2], STONE[3], STONE[4]]); for (let i = 0; i < 16; i++) t.dot(14 + rand() * 26, 9 + rand() * 26, STONE[rand() < 0.5 ? 2 : 5]); });
    for (const x of [16, 30]) part(c, W, H, (_t, rr) => { rr(x, 20, 8, 4, DARK); rr(x + 3, 21, 2, 2, 'ffcf5a'); }); for (const x of [15, 29]) part(c, W, H, (_t, rr) => { rr(x, 16, 10, 3, STONE[4]); rr(x, 16, 10, 1, STONE[5]); });
    part(c, W, H, (_t, rr) => { rr(24, 21, 6, 8, STONE[4]); rr(24, 21, 2, 7, STONE[5]); rr(28, 23, 2, 6, STONE[2]); }); r(20, 32, 14, 2, DARK);
    for (const [x, y, rx, ry] of [[17, 38, 7, 6], [37, 38, 7, 6], [27, 40, 9, 7]]) part(c, W, H, (t) => clump(t, x, y, rx, ry, LEAF, rand), LEAF_INK);
    for (const [x, y, rx, ry] of [[18, 9, 8, 5], [35, 9, 8, 5], [27, 6, 9, 5]]) part(c, W, H, (t) => clump(t, x, y, rx, ry, LEAF, rand), LEAF_INK);
    for (const [x, y] of [[6, 38], [48, 36], [44, 43]]) { part(c, W, H, (_t, rr) => { rr(x - 1, y, 3, 6, CREAM[2]); rr(x + 1, y, 1, 6, CREAM[0]); }); part(c, W, H, (t) => { t.oval(x, y - 1, 4.4, 3, RED[2]); t.rect(x - 3, y, 7, 1, RED[1]); t.dot(x - 2, y - 2, CREAM[3]); t.dot(x + 1, y - 3, CREAM[3]); t.dot(x + 3, y - 1, CREAM[3]); }); }
  });

  // ---- Cave and forest things ----
  prop('cave-mouth', 68, 68, (c, r, W, H) => {
    const rand = seeded(14), stone = (x, y, rx, ry, up = 0) => part(c, W, H, (t) => { t.ball(x, y, rx, ry, [pick(STONE, 1 + up), pick(STONE, 2 + up), pick(STONE, 3.4 + up)]); if (rand() < 0.5) t.line(x - 1, y - 1, x + 2, y + 2, 1, STONE[1]); }, '15101f');
    r(8, 14, 52, 53, STONE[0]);
    for (let j = 0; j < 7; j++) for (const s of [-1, 1]) for (const k of [0, 1]) stone(34 + s * (20 + k * 9 + rand() * 2), 21 + j * 7 + k * 2, 6 + rand() * 2, 4.6 + rand(), k ? 0 : 0.5);
    part(c, W, H, (t) => { t.oval(34, 35, 15, 17, '0c0814'); t.rect(19, 35, 31, 32, '0c0814'); t.oval(34, 40, 11, 14, '171024'); t.rect(24, 40, 21, 26, '171024'); });
    for (let j = 0; j < 4; j++) for (let i = 0; i <= j + 1; i++) { const w = 22 + j * 3, x = 34 - w / 2 + (w / (j + 2)) * (i + 0.5); part(c, W, H, (t) => { t.oval(x, 50 + j * 5, w / (j + 2) / 2, 2.3, STONE[1 + (j > 1 ? 1 : 0)]); t.rect(x - 3, 49 + j * 5, 4, 1, STONE[2 + (j > 1 ? 1 : 0)]); }, '0c0814'); } // floor stones
    for (let i = 0; i < 7; i++) stone(8 + i * 8.7, 13 - Math.sin((i / 6) * Math.PI) * 6 + rand() * 2, 6.6, 5.4, 1); stone(20, 19, 6, 5, 1); stone(48, 19, 6, 5, 1); stone(34, 15, 9, 6, 1);
    for (const [x, y, rx] of [[13, 7, 7], [52, 6, 8]]) part(c, W, H, (t) => clump(t, x, y, rx, 4, DEEP, rand, 3), LEAF_INK);
    for (const x of [14, 53]) { part(c, W, H, (_t, rr) => { rr(x - 1, 48, 4, 12, WOOD[3]); rr(x - 1, 48, 1, 12, WOOD[5]); rr(x - 2, 47, 6, 3, STONE[3]); }); part(c, W, H, (t) => { t.oval(x + 0.5, 42, 3.4, 4.6, 'e8562c'); t.oval(x + 0.5, 43.5, 2.2, 3, 'ffa63c'); t.oval(x + 0.5, 44.5, 1.2, 1.6, 'fff0a0'); t.rect(x, 36, 2, 3, 'e8562c'); }, '5a1c18'); }
  });
  prop('forge', 96, 84, (c, _r, W, H) => { // the panday's open shed: a stone hearth, an anvil, a water tub and finished blades
    const rand = seeded(51), stone = (x, y, rx, ry, up) => part(c, W, H, (t) => t.ball(x, y, rx, ry, [pick(STONE, up), pick(STONE, 1 + up), pick(STONE, 2.4 + up)]), '15101f');
    part(c, W, H, (_t, r) => { r(10, 34, 76, 42, '2a1a1c'); for (let x = 12; x < 86; x += 6) { r(x, 34, 1, 42, '1c1114'); r(x + 1, 34, 1, 42, '3c2624'); } });
    // Blades on the wall.
    for (const [x, len, tip] of [[52, 18, 2], [60, 15, 3], [68, 20, 1], [76, 16, 3]]) part(c, W, H, (t, r) => { r(x, 38, 3, 5, WOOD[4]); r(x - 1, 43, 5, 1, STRAW[4]); t.poly([[x, 44], [x + 3, 44], [x + 2 + tip, 44 + len - 4], [x + 1, 44 + len]], 'a9b4c8'); t.line(x, 44, x + 1, 44 + len - 3, 1, 'eef3fa'); });
    // Hearth with a fire.
    part(c, W, H, (t) => { t.oval(28, 58, 14, 16, '4a1a14'); t.oval(28, 60, 11, 13, '8e2f1a'); t.oval(28, 63, 8.5, 10, 'e8662c'); t.oval(28, 66, 6, 7, 'ffb347'); t.oval(28, 68, 3.4, 4.4, 'fff0a8'); }, null);
    for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; stone(28 + Math.cos(a) * 15, 60 + Math.sin(a) * 18, 4.4, 3.8, 1 + rand() * 0.6); }
    for (const [x, y] of [[13, 67], [43, 67], [13, 74], [21, 76], [29, 77], [37, 76], [44, 74]]) stone(x, y, 4.8, 3.8, 0.8 + rand() * 0.6);
    for (let i = 0; i < 9; i++) c.dot(21 + rand() * 14, 66 + rand() * 6, i % 2 ? 'ffe58a' : 'e8562c');
    for (const x of [6, 84]) part(c, W, H, (_t, r) => { r(x, 28, 6, 53, WOOD[3]); r(x, 28, 2, 53, WOOD[5]); r(x + 5, 28, 1, 53, WOOD[1]); r(x, 44, 6, 1, WOOD[1]); r(x, 62, 6, 1, WOOD[1]); });
    straw(c, 4, 36, 7, (y) => { const k = (y - 4) / 32; return [22 - k * 21, 73 + k * 21]; }, 52);
    part(c, W, H, (t) => { t.limb(20, 5, 75, 5, 2.6, 2.6, [STRAW[1], STRAW[3], STRAW[5]]); for (let x = 24; x < 74; x += 8) t.line(x, 3, x + 2, 8, 1, STRAW[0]); });
    // Anvil on a tree stump, with a hammer.
    part(c, W, H, (t) => { t.oval(60, 78, 8, 3, WOOD[1]); t.rect(52, 70, 17, 9, WOOD[3]); t.rect(52, 70, 3, 9, WOOD[4]); t.rect(66, 70, 3, 9, WOOD[2]); t.oval(60, 70, 8, 2.6, WOOD[5]); });
    part(c, W, H, (t) => { t.poly([[49, 60], [70, 60], [70, 64], [64, 65], [64, 68], [67, 70], [54, 70], [57, 68], [57, 65], [53, 64]], '5c6478'); t.line(50, 60, 69, 60, 1, 'b4c0d4'); t.rect(57, 65, 2, 4, '7c88a0'); });
    part(c, W, H, (t) => { t.line(62, 58, 71, 55, 2, WOOD[5]); t.rect(59, 55, 5, 5, '8c94a8'); t.rect(59, 55, 5, 1, 'd8deea'); });
    // Tub of water.
    part(c, W, H, (t) => { t.rect(74, 68, 14, 12, WOOD[3]); t.oval(80.5, 80, 6.6, 2, WOOD[2]); for (const x of [77, 81, 85]) t.rect(x, 69, 1, 11, WOOD[1]); t.rect(74, 74, 14, 1, 'aeb2c4'); t.oval(80.5, 68, 7, 2.6, WOOD[5]); t.oval(80.5, 68, 5.4, 1.7, BLUE[1]); t.rect(77, 67, 3, 1, BLUE[3]); });
  });
  const stall = (name, cloth, goods) => prop(name, 72, 66, (c, _r, W, H) => { // a table under a cloth roof, with lanterns
    for (const x of [6, 62]) part(c, W, H, (_t, r) => { r(x, 14, 4, 50, WOOD[2]); r(x, 14, 1, 50, WOOD[4]); });
    part(c, W, H, (_t, r) => { r(9, 26, 54, 20, '1c1838'); for (let x = 12; x < 62; x += 7) r(x, 26, 1, 20, '2a2450'); });
    goods(c, W, H);
    part(c, W, H, (_t, r) => { r(3, 45, 66, 5, WOOD[4]); r(3, 45, 66, 1, WOOD[5]); r(3, 49, 66, 1, WOOD[1]); r(5, 50, 62, 13, cloth[1]); for (let x = 5; x < 67; x += 8) { r(x, 50, 3, 13, cloth[0]); r(x + 4, 50, 1, 13, cloth[2]); } r(5, 60, 62, 1, 'ffe08a'); });
    part(c, W, H, (t) => { for (let x = 1; x < 71; x++) { const sag = Math.sin((x / 71) * Math.PI) * 3, low = 20 + sag + Math.abs(((x + 4) % 10) - 5) * 0.9; for (let y = Math.round(5 - sag * 0.6); y < low; y++) t.dot(x, y, y > low - 2 ? 'ffe08a' : Math.floor((x + 4) / 10) % 2 ? cloth[y < 9 ? 2 : 1] : cloth[y < 9 ? 1 : 0]); } });
    for (const x of [16, 55]) part(c, W, H, (t) => { t.line(x, 22, x, 26, 1, WOOD[1]); t.oval(x, 30, 4, 4.6, 'e88a2c'); t.oval(x, 30, 2.6, 3.4, 'ffd45e'); t.oval(x, 30, 1.2, 2, 'fffbe0'); });
  });
  stall('stall-charms', ['5a2450', '8c3a74', 'c46aa8'], (c, W, H) => { // hanging charms and jars
    for (const [x, len, color] of [[24, 6, 'ffd45e'], [31, 10, '7fe0c8'], [38, 5, 'f08a72'], [46, 9, 'a8dcf6']]) { c.line(x, 24, x, 26 + len, 1, 'c9a24a'); part(c, W, H, (t) => { t.oval(x, 29 + len, 2.6, 3, color); t.dot(x - 1, 28 + len, 'ffffff'); }); }
    [22, 32, 42, 51].forEach((x, i) => jar(c, W, H, x, 45, [['3f2f70', '6f57b0', 'a996e0'], RED.slice(0, 3), BLUE.slice(0, 3), [LEAF[1], LEAF[3], LEAF[4]]][i], 5));
  });
  stall('stall-weaver', ['1f4a5a', '2f8088', '74c8bc'], (c, W, H) => { // woven bags and rolled maps
    for (const [x, y, w, a, b] of [[22, 33, 12, STRAW[3], STRAW[1]], [38, 32, 14, 'b43240', 'f8e2a8']]) { part(c, W, H, (t) => { t.oval(x + w / 2, y, w / 2 - 1, 4, WOOD[3]); t.oval(x + w / 2, y + 0.6, w / 2 - 2.4, 2.8, '1c1838'); }, null); part(c, W, H, (_t, r) => { for (let j = 0; j < 12; j++) for (let i = 0; i < w; i++) r(x + i, y + j, 1, 1, ((i >> 1) + (j >> 1)) % 2 ? a : b); }); }
    for (const x of [55, 59]) part(c, W, H, (_t, r) => { r(x, 36, 3, 9, CREAM[2]); r(x, 36, 1, 9, CREAM[3]); r(x, 40, 3, 1, RED[1]); });
  });
  prop('burrow', 112, 80, (c, _r, W, H) => { // a low grassy hill with a dark hole
    const rand = seeded(71), G = ['12402f', '1f5a34', '3a8a37', '58a63a', '7cc04b', 'a9d95c'];
    const top = (x) => 12 + (Math.abs(x - 56) / 54) ** 2.6 * 34, rim = (x) => top(x) + 20 - (Math.abs(x - 56) / 54) * 8;
    part(c, W, H, (t) => { for (let x = 3; x < 109; x++) for (let y = Math.ceil(rim(x)); y < 78; y++) t.dot(x, y, STONE[0]); }, '15101f');
    for (let y = 30; y < 78; y += 7) for (let x = 8 + ((y / 7) % 2 | 0) * 5; x < 107; x += 11) if (y > rim(x)) part(c, W, H, (t) => t.ball(x + rand() * 3, Math.min(74, y + rand() * 2), 5.6 + rand() * 1.6, 4.4 + rand(), [STONE[1], pick(STONE, 2 + rand()), pick(STONE, 3.4 + rand() * 1.4 - x / 90)]), '15101f');
    part(c, W, H, (t) => { for (let x = 1; x < 111; x++) { const drop = 2 + Math.abs(((x * 7) % 11) - 5) * 0.8; for (let y = Math.ceil(top(x)); y < rim(x) + drop; y++) { const n = Math.sin(x * 0.9 + y * 2.1) + Math.sin(x * 0.37 - y * 0.8); t.dot(x, y, pick(G, y > rim(x) + drop - 2 ? 1 : 3.4 - x / 110 + (n > 1.2 ? 1 : n < -1.3 ? -1 : 0))); } } }, LEAF_INK);
    part(c, W, H, (t) => { t.oval(56, 60, 17, 18, '0c0814'); t.rect(39, 60, 35, 18, '0c0814'); t.oval(56, 65, 12, 14, '171024'); t.rect(44, 65, 25, 13, '171024'); });
    for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; part(c, W, H, (t) => t.ball(56 + Math.cos(a) * 19, 60 + Math.sin(a) * 19, 5.4, 4.6, [STONE[1], STONE[3], pick(STONE, 5 - i * 0.2)]), '15101f'); }
    for (const x of [36, 77]) part(c, W, H, (t) => t.ball(x, 71, 6, 6, [STONE[1], STONE[3], STONE[4]]), '15101f');
    for (const [x, y, rx, ry] of [[14, 70, 11, 8], [98, 70, 11, 8], [32, 34, 9, 6], [84, 26, 11, 7]]) part(c, W, H, (t) => clump(t, x, y, rx, ry, DEEP, rand, 3), LEAF_INK);
    for (const [x, long] of [[45, 13], [52, 8], [61, 15], [67, 9]]) part(c, W, H, (t) => { for (let i = 0; i < long; i++) { t.dot(x + Math.sin(i * 0.6), 38 + i, DEEP[3]); if (i % 3 === 0) t.dot(x + 1 + Math.sin(i * 0.6), 38 + i, DEEP[4]); } }, null);
  });

  // ---- The cloud village ----
  prop('sky-house', 112, 122, (c, r, W, H) => { // one tall straw roof on four strong posts, with round boards that stop rats
    const mid = 56, floor = 92, eaves = 70;
    r(28, floor, 57, 22, DARK);
    for (const x of [24, 46, 62, 84]) { post(c, W, H, x, floor - 2, 5, 28); part(c, W, H, (t) => { t.oval(x + 2, floor + 6, 6.4, 2.6, WOOD[2]); t.oval(x + 2, floor + 5, 6.4, 2, WOOD[4]); }); }
    part(c, W, H, (_t, rr) => boards(rr, 24, eaves - 4, 65, 28, 41, 6));
    beam(c, W, H, 20, floor - 3, 73, 6);
    doorway(c, W, H, 47, eaves - 1, 19, 23);
    for (const x of [30, 74]) part(c, W, H, (_t, rr) => { rr(x, 80, 9, 6, DARK); rr(x, 80, 9, 1, WOOD[5]); rr(x + 4, 80, 1, 6, WOOD[3]); });
    part(c, W, H, (t) => { for (const x of [49, 62]) t.line(x, 91, x - 2, 119, 2, WOOD[4]); for (let y = 95; y < 118; y += 5) t.rect(48, y, 14, 2, WOOD[5]); }); // ladder
    part(c, W, H, (t) => straw(t, 10, eaves + 6, 13, (y) => { const k = ((y - 10) / 66) ** 1.15; return [mid - 6 - k * 45, mid + 6 + k * 45]; }, 77, { fringe: 5 }));
    part(c, W, H, (_t, rr) => { rr(mid - 8, 6, 17, 6, WOOD[3]); rr(mid - 8, 6, 17, 1, WOOD[5]); });
    for (const s of [-1, 1]) part(c, W, H, (t) => t.line(mid + s * 6, 9, mid + s * 12, 1, 2, WOOD[4]));
  });
  const pine = (name, seed, lean) => prop(name, 58, 92, (c, _r, W, H) => { // a mountain pine: layers of needles, wide below
    const rand = seeded(seed), P = ['0c2a30', '12403c', '1b5a48', '2f7a50', '58a05a', '94c46c'];
    part(c, W, H, (t) => trunk(t, 29, 40, H - 1, 7, seed));
    for (let i = 0; i < 6; i++) {
      const k = 5 - i, y = 12 + k * 11.5, half = 7 + k * 3.9, x = 29 + lean * i * 0.7;
      part(c, W, H, (t) => { for (let dx = -half; dx <= half; dx++) { const a = Math.abs(dx) / half, top = y - 9 + a * 11, low = y + 4 + a * 4 - ((Math.round(dx) + 60) % 4) * 1.3; for (let yy = Math.round(top); yy <= low; yy++) t.dot(x + dx, yy, pick(P, 3.7 - ((yy - top) / (low - top + 1)) * 2.5 - (dx / half) * 0.9 + (rand() - 0.5) * 1.5)); } }, LEAF_INK);
    }
  });
  pine('pine', 5, 0); pine('pine2', 23, 1);
  /** Three patterns: turning squares, clouds and steps. The same ones that Lola Sinag sells. */
  const WEAVES = [
    (x, y) => { const far = (v) => Math.sign(v) * Math.sqrt(Math.abs(v)) * 1.9; return (Math.floor(far(x - 9)) + Math.floor(far(y - 11))) & 1 ? CREAM[3] : '252a4c'; },
    (x, y) => { const at = (y + Math.round(Math.sin(x / 2.4) * 1.4) + 8) % 7; return at < 3 ? 'ffffff' : at < 5 ? BLUE[3] : BLUE[2]; },
    (x, y) => { const at = (y + (Math.floor(x / 4) % 2) * 2) % 8; return at < 1 ? CREAM[2] : at < 4 ? LEAF[3] : at < 5 ? LEAF[1] : LEAF[4]; },
  ];
  prop('cloth-line', 88, 54, (c, _r, W, H) => { // cloths hung to dry between two poles
    for (const x of [4, 80]) post(c, W, H, x, 6, 4, 47);
    part(c, W, H, (t) => t.limb(3, 11, 85, 11, 1.4, 1.4, [STRAW[1], STRAW[3], STRAW[5]]));
    WEAVES.forEach((weave, i) => part(c, W, H, (_t, r) => { const x0 = 11 + i * 23; for (let y = 0; y < 29 + (i % 2) * 4; y++) for (let x = 0; x < 20; x++) r(x0 + x, 11 + y, 1, 1, weave(x, y)); r(x0, 11, 20, 1, RED[3]); r(x0, 38 + (i % 2) * 4, 20, 2, RED[1]); }));
  });
  prop('old-loom', 62, 58, (c, _r, W, H) => { // an upright loom with a cloth that was never finished
    for (const x of [6, 51]) post(c, W, H, x, 4, 5, 52);
    part(c, W, H, (_t, r) => { r(12, 10, 38, 38, '1c1838'); for (let x = 13; x < 49; x += 2) r(x, 10, 1, 38, x % 4 === 1 ? CREAM[2] : CREAM[1]); });
    part(c, W, H, (_t, r) => { for (let y = 0; y < 17; y++) for (let x = 0; x < 38; x++) r(12 + x, 31 + y, 1, 1, y % 6 < 2 ? RED[2] : WEAVES[1](x, y)); r(12, 30, 38, 1, 'ffffff'); });
    beam(c, W, H, 3, 6, 56, 5); beam(c, W, H, 3, 47, 56, 5); beam(c, W, H, 9, 22, 44, 3);
    part(c, W, H, (t) => { t.oval(41, 28, 5, 2, WOOD[4]); t.oval(40, 27.6, 2.4, 0.8, RED[2]); }); // shuttle
    for (const [x, p] of [[14, RED], [21, BLUE], [45, CREAM]]) part(c, W, H, (t) => t.ball(x, 54, 3.4, 2.8, p.slice(0, 3)));
  });
  prop('loom-light', 54, 46, (c) => { // threads of light that weave alone at night
    for (let i = 0; i < 3; i++) for (let k = 0; k < 90; k++) { const s = k / 90, x = 4 + s * 46, y = 22 + Math.sin(s * 7 + i * 2.1) * (13 - i * 2), color = ['a8f0ff', 'ffffff', 'c8d8ff'][i]; c.dot(x, y, color); if (k % 3 === 0) c.dot(x, y + 1, color); if (k % 22 === i * 6) c.oval(x, y, 1.8, 1.8, 'ffffff'); }
  });
  prop('cloud-bank', 104, 44, (c) => { // a round, bright cloud in the sea of clouds
    const puffs = [[20, 30, 17, 9], [84, 31, 16, 8], [38, 23, 18, 13], [66, 24, 18, 12], [52, 18, 17, 14], [52, 33, 34, 8]];
    for (const [dy, color, k] of [[2, 'b9cbe8', 1], [0, 'dbe6f6', 0.97], [-2, 'f0f5fd', 0.84], [-4, 'ffffff', 0.62]]) for (const [x, y, rx, ry] of puffs) c.oval(x, y + dy, rx * k, ry * k, color);
  });
  prop('echo-stone', 34, 58, (c, _r, W, H) => { // a tall stone with four marks: one for each note
    const rand = seeded(9);
    part(c, W, H, (t) => t.ball(17, 52, 15, 5, [STONE[1], STONE[2], STONE[3]]));
    part(c, W, H, (t) => { t.poly([[7, 52], [6, 20], [10, 8], [18, 3], [25, 8], [28, 22], [27, 52]], STONE[3]); t.poly([[7, 52], [6, 20], [10, 8], [18, 3], [13, 14], [12, 52]], STONE[4]); t.poly([[23, 52], [24, 16], [25, 8], [28, 22], [27, 52]], STONE[2]); for (let i = 0; i < 26; i++) t.dot(9 + rand() * 17, 10 + rand() * 40, STONE[rand() < 0.5 ? 2 : 5]); });
    for (const [y, color, light] of [[13, 'ffe08a', 'fffbe0'], [22, '8ff0ff', 'ffffff'], [31, 'f58a72', 'ffd0c0'], [40, '9ad84c', 'eaff9c']]) part(c, W, H, (t) => { t.oval(17, y, 3.6, 3.4, color); t.oval(16.4, y - 0.8, 1.4, 1.2, light); }, STONE[0]);
    for (const [x, y, rx, ry] of [[6, 51, 5, 3.6], [28, 52, 5, 3.4]]) part(c, W, H, (t) => clump(t, x, y, rx, ry, LEAF, rand), LEAF_INK);
  });
  for (const open of [false, true]) prop(open ? 'small-mound-open' : 'small-mound', 34, 28, (c, _r, W, H) => { // a home of earth with a tiny door
    const rand = seeded(12), EARTH = ['4e3228', '74503a', '9c7450'];
    part(c, W, H, (t) => t.ball(17, 23, 15, 5, EARTH)); part(c, W, H, (t) => { t.ball(17, 15, 12, 11, EARTH); for (let i = 0; i < 9; i++) t.dot(9 + rand() * 16, 8 + rand() * 14, rand() < 0.5 ? EARTH[0] : 'bd9468'); });
    part(c, W, H, (t) => { t.oval(17, 18, 4.6, 5, open ? 'ffb347' : WOOD[2]); t.rect(13, 18, 9, 7, open ? 'ffb347' : WOOD[2]); if (open) { t.oval(17, 20, 3, 4, 'fff0a8'); t.rect(15, 19, 1, 2, DARK); t.rect(18, 19, 1, 2, DARK); } else { t.rect(15, 15, 1, 10, WOOD[1]); t.rect(19, 15, 1, 10, WOOD[1]); } });
    for (const [x, y, rx, ry] of [[11, 6, 6, 3.4], [21, 5, 7, 3.6], [4, 23, 4, 3], [30, 24, 4, 3]]) part(c, W, H, (t) => clump(t, x, y, rx, ry, LEAF, rand), LEAF_INK);
  });
  prop('omen-tree', 72, 88, (c, _r, W, H) => { // old and bare, at the edge of the clouds
    const bark = [WOOD[1], WOOD[3], WOOD[4]];
    part(c, W, H, (t) => { trunk(t, 34, 42, H - 1, 12, 17); for (const [x0, y0, x1, y1, a, b] of [[34, 48, 15, 28, 4, 2.4], [15, 28, 6, 12, 2.4, 1], [16, 30, 3, 31, 1.8, 0.8], [34, 46, 42, 20, 4.4, 2.6], [42, 20, 36, 4, 2.4, 1], [41, 27, 60, 21, 2.6, 1.8], [60, 21, 68, 10, 1.8, 0.9]]) t.limb(x0, y0, x1, y1, a, b, bark); });
    const rand = seeded(6); for (const [x, y] of [[8, 13], [36, 6], [67, 11]]) part(c, W, H, (t) => clump(t, x, y, 5, 3.6, DEEP, rand, 3), LEAF_INK);
    part(c, W, H, (_t, r) => { r(28, 66, 13, 4, RED[1]); r(28, 66, 13, 1, RED[3]); r(38, 69, 3, 9, RED[2]); }); // a red cloth, tied for respect
  });
  prop('omen-bird', 24, 20, (c, _r, W, H) => { // small and very blue
    part(c, W, H, (t) => { t.poly([[14, 11], [23, 15], [21, 18], [12, 14]], BLUE[0]); t.ball(11, 11, 6, 5, [BLUE[0], BLUE[1], BLUE[2]]); t.ball(6, 6, 4, 3.8, [BLUE[1], BLUE[2], BLUE[3]]); t.poly([[9, 8], [19, 11], [12, 15]], '17223f'); });
    c.dot(5, 5, DARK); c.rect(0, 6, 3, 1, 'f2b63d'); c.rect(9, 16, 1, 3, 'c9a24a'); c.rect(12, 16, 1, 3, 'c9a24a');
  });

  // ---- Things to fix in the village: a picture before, and one after ----
  const lampPost = (name, whole) => prop(name, 28, 56, (c, _r, W, H) => {
    if (whole) post(c, W, H, 12, 14, 4, 41); else part(c, W, H, (t) => t.limb(14, 54, 9, 20, 2.4, 2, [WOOD[1], WOOD[2], WOOD[4]]));
    for (const [x, y] of [[9, 53], [18, 54], [14, 55]]) part(c, W, H, (t) => t.ball(x, y - 1, 3.4, 2.4, [STONE[1], STONE[3], STONE[4]]), STONE[0]);
    if (!whole) { part(c, W, H, (_t, r) => { r(17, 45, 8, 7, WOOD[1]); r(18, 46, 6, 5, DARK); r(17, 44, 8, 1, WOOD[3]); r(20, 47, 1, 3, STONE[4]); }); return; }
    part(c, W, H, (_t, r) => { r(8, 12, 12, 13, WOOD[2]); r(10, 14, 8, 9, 'e88a2c'); r(11, 15, 6, 7, 'ffd45e'); r(12, 17, 4, 4, 'fffbe0'); r(8, 24, 12, 1, WOOD[1]); r(13, 14, 1, 9, WOOD[3]); });
    part(c, W, H, (_t, r) => { for (let j = 0; j < 7; j++) { r(13 - j, 5 + j, 2 + j * 2, 1, STRAW[j % 3 === 2 ? 2 : 4]); r(13 - j, 5 + j, 2, 1, STRAW[5]); r(13 + j, 5 + j, 2, 1, STRAW[1]); } });
  });
  lampPost('road-lamp', true); lampPost('road-lamp-old', false);
  const bed = (name, green) => prop(name, 100, 36, (c, _r, W, H) => {
    const rand = seeded(61), soil = green ? ['3a2222', '5a3428', '74462f'] : ['5e4a38', '806850', '9c8464'];
    part(c, W, H, (_t, r) => { r(3, 6, 94, 27, soil[1]); for (let y = 9; y < 32; y += 6) { r(4, y, 92, 1, soil[2]); r(4, y + 3, 92, 2, soil[0]); } });
    for (let i = 0; i < 40; i++) c.dot(5 + rand() * 90, 8 + rand() * 23, soil[Math.floor(rand() * 3)]);
    for (let i = 0; i < 13; i++) for (const y of [6, 33]) part(c, W, H, (t) => t.ball(5 + i * 7.5, y, 3.6 + rand() * 0.6, 2.4, [STONE[1], STONE[3], pick(STONE, 4 + rand())]), STONE[0]);
    if (green) for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const x = 9 + i * 10.2 + rand() * 2, y = 14 + j * 11 + rand() * 2; part(c, W, H, (t) => clump(t, x, y, 3.6 + rand(), 3.2, LEAF, rand, 3), LEAF_INK); if (rand() < 0.35) c.dot(x, y - 2, RED[2]); }
    else for (const [x, y] of [[14, 14], [33, 24], [55, 15], [71, 26], [86, 17]]) part(c, W, H, (t) => { t.line(x, y + 4, x - 2, y - 3, 1, STRAW[2]); t.line(x, y + 4, x + 3, y - 1, 1, STRAW[1]); });
  });
  bed('garden-bed', true); bed('garden-bed-old', false);
  const wheel = (c, W, H, x, y, s) => { part(c, W, H, (t) => { t.oval(x, y, s, s, WOOD[1]); t.oval(x, y, s - 1, s - 1, WOOD[4]); }); c.oval(x, y, s - 2.6, s - 2.6, DARK); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4 + 0.2; c.line(x - Math.cos(a) * (s - 2), y - Math.sin(a) * (s - 2), x + Math.cos(a) * (s - 2), y + Math.sin(a) * (s - 2), 1, WOOD[4]); } part(c, W, H, (t) => t.oval(x, y, 2.4, 2.4, CREAM[1])); };
  const kalesa = (name, whole) => prop(name, 96, 62, (c, _r, W, H) => {
    const low = whole ? 0 : 5, paint = whole ? RED : ['4a3434', '6a4a44', '86645a', 'a08474'];
    if (whole) { // Kidlat, a small brown horse
      const coat = ['5a3020', '8a4c2c', 'b06a3c', 'd08c54'];
      for (const x of [13, 18, 31, 36]) part(c, W, H, (_t, r) => { r(x, 42, 3, 16, coat[x % 2 ? 1 : 0]); r(x, 56, 3, 3, DARK); });
      part(c, W, H, (t) => { t.ball(26, 38, 15, 8.5, coat.slice(0, 3)); });
      part(c, W, H, (t) => { t.limb(16, 36, 10, 22, 5.4, 4, coat.slice(0, 3)); t.limb(10, 21, 4, 27, 4, 2.8, coat.slice(1, 4)); });
      part(c, W, H, (t) => { t.limb(12, 15, 20, 32, 2.6, 2, ['24161c', '38222a', '4e3238']); t.poly([[9, 18], [10, 12], [13, 17]], coat[2]); }, null);
      c.dot(7, 21, DARK); c.dot(7, 22, DARK); part(c, W, H, (t) => t.limb(40, 35, 44, 48, 2, 1.4, ['24161c', '38222a', '4e3238']));
      part(c, W, H, (_t, r) => { r(23, 30, 7, 14, RED[1]); r(23, 30, 7, 2, CREAM[2]); r(23, 42, 7, 2, CREAM[2]); }); c.line(5, 26, 48, 33, 1, CREAM[0]);
      c.line(14, 42, 56, 45, 2, WOOD[4]); c.line(14, 43, 56, 46, 1, WOOD[1]);
    } else part(c, W, H, (t) => t.line(26, 58, 54, 50, 2, WOOD[3]));
    for (const x of [51, 86]) part(c, W, H, (_t, r) => { r(x, 12 + low, 2, 30, WOOD[3]); r(x, 12 + low, 1, 30, WOOD[5]); });
    part(c, W, H, (_t, r) => { r(50, 32 + low, 40, 14, paint[1]); r(50, 32 + low, 40, 2, paint[3]); r(50, 44 + low, 40, 2, paint[0]); for (let x = 54; x < 88; x += 8) { r(x, 37 + low, 4, 4, whole ? CREAM[2] : paint[2]); r(x + 1, 38 + low, 2, 2, paint[0]); } });
    part(c, W, H, (_t, r) => { r(57, 26 + low, 28, 7, whole ? BLUE[1] : paint[2]); r(57, 26 + low, 28, 1, whole ? BLUE[3] : paint[3]); });
    part(c, W, H, (t) => { for (let x = 46; x < 94; x++) { const s = (x - 46) / 47, top = 11 + low - Math.sin(s * Math.PI) * 7; for (let y = Math.round(top); y < 15 + low; y++) { if (!whole && x > 68 && x < 76 && y > top + 1) continue; t.dot(x, y, y < top + 1.5 ? paint[3] : y > 12 + low ? (whole ? CREAM[(x >> 1) % 2 + 1] : paint[0]) : paint[s > 0.7 ? 0 : 1]); } } });
    if (whole) { wheel(c, W, H, 70, 47, 12); part(c, W, H, (t) => { t.oval(48, 24, 2.6, 3.4, 'e88a2c'); t.oval(48, 24, 1.4, 2, 'fffbe0'); }); }
    else { wheel(c, W, H, 32, 48, 10); part(c, W, H, (_t, r) => { r(60, 51, 5, 9, STONE[2]); r(80, 51, 5, 9, STONE[2]); r(60, 51, 5, 1, STONE[4]); r(80, 51, 5, 1, STONE[4]); }); }
  });
  kalesa('kalesa', true); kalesa('kalesa-old', false);
  const banderitas = (name, whole) => prop(name, 124, 70, (c, _r, W, H) => {
    for (const x of [12, 108]) { post(c, W, H, x, whole ? 6 : 14, 4, whole ? 62 : 54); part(c, W, H, (t) => t.ball(x + 2, 67, 5, 2.4, [STONE[1], STONE[3], STONE[4]]), STONE[0]); }
    if (!whole) { c.line(110, 18, 114, 40, 1, CREAM[0]); c.line(14, 18, 10, 30, 1, CREAM[0]); return; }
    [[10, 11, 0], [22, 9, 2]].forEach(([y, sag, shift]) => {
      const at = (x) => y + Math.sin(((x - 14) / 96) * Math.PI) * sag;
      for (let x = 14; x < 110; x++) c.dot(x, at(x), CREAM[1]);
      const colors = [RED, BLUE, [CREAM[0], CREAM[1], CREAM[2], CREAM[3]], [LEAF[1], LEAF[3], LEAF[4], LEAF[5]]];
      for (let i = 0; i < 10; i++) { const x = 18 + i * 9.2, p = colors[(i + shift) % 4], top = Math.round(at(x + 3)) + 1; part(c, W, H, (_t, r) => { for (let j = 0; j < 8; j++) { const w = 7 - Math.max(0, j - 1); if (w > 0) { r(x + (7 - w) / 2, top + j, w, 1, p[j < 2 ? 3 : 2]); r(x + (7 - w) / 2 + w - 1, top + j, 1, 1, p[1]); } } }); }
    });
    for (const x of [14, 110]) part(c, W, H, (t) => { t.oval(x, 5, 3.4, 3.4, RED[2]); t.dot(x - 1, 4, CREAM[3]); });
  });
  banderitas('banderitas', true); banderitas('banderitas-old', false);
  prop('cave-hill', 264, 144, (c, _r, W, H) => { // two steps of rock with grass on top. The cave mouth is another picture
    const rand = seeded(33), mid = 132;
    /** A step: `top(x)` is where its grass starts, `rim(x)` where the grass ends and the rock begins, `foot(x)` where the rock ends. */
    const step = (half, top, rim, foot, ramp) => {
      const inside = (x, y, grow = 0) => Math.abs(x - mid) < half + grow - Math.sin(y * 0.35 + (x < mid ? 0 : 2)) * 1.6;
      part(c, W, H, (t) => { for (let x = 0; x < W; x++) for (let y = Math.ceil(rim(x)); y < foot(x); y++) if (inside(x, y)) t.dot(x, y, STONE[0]); }, '15101f');
      const stones = [];
      for (let y = 4; y < H + 4; y += 7.4) for (let x = mid - half + 5 + ((y / 7.4) % 2 | 0) * 6; x < mid + half - 3; x += 12) stones.push([x + (rand() - 0.5) * 4, y + (rand() - 0.5) * 3]);
      for (const [x, y] of stones) {
        if (y < rim(x) + 1 || y > foot(x) - 3 || !inside(x, y, -4)) continue;
        const lit = 2.5 - Math.abs((x - mid + 40) / half) * 0.9 - ((y - rim(x)) / (foot(x) - rim(x))) * 0.7 + rand() * 0.8;
        part(c, W, H, (t) => { t.ball(x, y, 6 + rand() * 1.8, 4.6 + rand() * 1.2, [pick(STONE, lit - 1), pick(STONE, lit), pick(STONE, lit + 1.3)]); if (rand() < 0.4) { t.line(x, y - 1, x + 2, y + 1, 1, STONE[0]); t.line(x + 2, y + 1, x + 1, y + 3, 1, STONE[0]); } }, '15101f');
      }
      part(c, W, H, (t) => { // the grass, hanging over the rock in tufts
        for (let x = 0; x < W; x++) {
          const drop = 2 + Math.abs(((x * 7) % 11) - 5) * 0.7;
          for (let y = Math.ceil(top(x)); y < rim(x) + drop; y++) {
            if (!inside(x, y, 3)) continue;
            const n = Math.sin(x * 0.9 + y * 2.1) + Math.sin(x * 0.37 - y * 0.8), under = y > rim(x) + drop - 2;
            t.dot(x, y, pick(ramp, under ? 1 : 3 + (n > 1.25 ? 1 : n < -1.3 ? -1 : 0) - (y > rim(x) ? 0.6 : 0)));
          }
        }
      }, LEAF_INK);
    };
    const bow = (x, half, by) => by * Math.min(1, Math.abs(x - mid) / half) ** 2.4;
    const G = ['12402f', '1f5a34', '3a8a37', '58a63a', '7cc04b', 'a9d95c'];
    step(74, (x) => 10 + bow(x, 74, 34), (x) => 32 + bow(x, 74, 14), (x) => 74 + bow(x, 74, 4), G);
    step(121, (x) => 58 + bow(x, 121, 16), (x) => 86 + bow(x, 121, 4), () => 139, G);
    // Bushes, vines and loose stones, so the edges are not straight.
    for (const [x, y, rx, ry] of [[40, 74, 13, 8], [58, 70, 10, 7], [222, 73, 14, 9], [204, 69, 9, 6], [84, 24, 12, 8], [102, 16, 10, 7], [172, 20, 13, 9], [190, 32, 9, 6], [132, 72, 9, 5], [150, 70, 7, 4]]) part(c, W, H, (t) => clump(t, x, y, rx, ry, rand() < 0.5 ? DEEP : LEAF, rand, 3), LEAF_INK);
    for (const [x, y, long] of [[30, 90, 22], [52, 89, 14], [78, 88, 26], [186, 88, 24], [212, 89, 15], [236, 90, 20], [92, 38, 18], [168, 38, 22], [146, 35, 12]]) part(c, W, H, (t) => { for (let i = 0; i < long; i++) { const u = x + Math.sin(i * 0.5) * 1.3; t.dot(u, y + i, DEEP[2]); if (i % 3 === 0) { t.dot(u - 1, y + i, DEEP[4]); t.dot(u + 1, y + i + 1, DEEP[3]); } } }, null);
    for (const [x, y, rx, ry] of [[14, 135, 9, 7], [27, 138, 6, 5], [250, 135, 9, 7], [237, 138, 6, 5], [56, 62, 7, 5], [208, 62, 7, 5]]) part(c, W, H, (t) => { t.ball(x, y, rx, ry, [STONE[1], STONE[2], STONE[4]]); t.oval(x - 1, y - ry + 1, rx * 0.5, 1.2, DEEP[3]); }, '15101f');
  });
  { // Rock face for cave walls, 6 x 3 tiles, that repeats without a seam.
    const RW = 96, RH = 48, img = canvas(RW, RH), c = img.cell(0, 0, RW, RH), rand = seeded(27);
    c.rect(0, 0, RW, RH, '171224');
    for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) {
      const x = i * 12 + (j % 2) * 6 + (rand() - 0.5) * 4, y = j * 9.6 + 4 + (rand() - 0.5) * 3, rx = 5.8 + rand() * 2, ry = 4.6 + rand() * 1.4, up = rand() * 1.1, crack = rand(), moss = rand();
      const sheet = canvas(RW * 3, RH * 3), t = sheet.cell(0, 0, RW * 3, RH * 3), X = x + RW, Y = y + RH;
      t.ball(X, Y, rx, ry, [pick(STONE, 1), pick(STONE, 1.6 + up), pick(STONE, 2.8 + up)]);
      if (crack > 0.55) { t.line(X, Y - 1, X + 2, Y + 1, 1, STONE[0]); t.line(X + 2, Y + 1, X + 1, Y + 3, 1, STONE[0]); }
      if (moss > 0.86) { t.oval(X - 1, Y - ry + 1, 3.4, 1.6, DEEP[2]); t.rect(Math.round(X) - 3, Math.round(Y - ry), 3, 1, DEEP[4]); }
      t.outline('171224');
      for (let v = 0; v < RH * 3; v++) for (let u = 0; u < RW * 3; u++) { const k = (v * RW * 3 + u) * 4; if (sheet.px[k + 3]) c.dot(u % RW, v % RH, sheet.px.subarray(k, k + 3).toString('hex')); }
    }
    img.save(out('cliff'), 32);
  }
  prop('bamboo', 38, 60, (c, _r, W, H) => {
    const GREEN = ['2c5a2c', '4f8a34', '86b944', 'c8e47a'];
    for (const [x, top, lean] of [[9, 14, -3], [28, 11, 3], [14, 5, -1], [23, 3, 2], [18, 17, 0]]) part(c, W, H, (t) => { for (let y = top; y < 59; y++) { const sx = Math.round(x + (lean * (59 - y)) / 45), joint = (y - top) % 10; t.rect(sx, y, 4, 1, joint === 0 ? GREEN[0] : GREEN[2]); t.dot(sx, y, joint === 0 ? GREEN[1] : GREEN[3]); t.dot(sx + 3, y, GREEN[joint === 0 ? 0 : 1]); if (joint === 1) t.rect(sx, y, 4, 1, GREEN[3]); } }, LEAF_INK);
    for (const [x, y, s] of [[8, 14, -1], [13, 8, 1], [24, 6, 1], [28, 15, 1], [21, 20, -1], [11, 26, -1], [27, 29, 1], [16, 5, -1]]) for (const [dx, dy, b] of [[8, -3, 6], [7, 2, 5]]) part(c, W, H, (t) => blade(t, x, y, s * dx, dy, b, 1.6, LEAF, 0), LEAF_INK);
  });
  prop('rock', 26, 22, (c, _r, W, H) => { part(c, W, H, (t) => { t.ball(12.5, 13, 11, 7.5, [STONE[1], STONE[2], STONE[4]]); t.ball(9, 9, 6, 5, [STONE[2], STONE[3], STONE[5]]); t.line(15, 9, 18, 14, 1, STONE[1]); t.line(18, 14, 17, 17, 1, STONE[1]); }); part(c, W, H, (t) => { t.oval(19, 17, 4, 2.4, LEAF[2]); t.rect(16, 15, 4, 1, LEAF[4]); }, LEAF_INK); });
  // ---- The sea ----
  const branchy = (name, p, seed) => prop(name, 30, 32, (c, _r, W, H) => { // coral like small trees
    const rand = seeded(seed), grow = (t, x, y, a, len, w) => { const [u, v] = [x + Math.cos(a) * len, y + Math.sin(a) * len]; t.limb(x, y, u, v, w, w * 0.8, p); if (len > 4) for (const s of [-0.55, 0.5]) grow(t, u, v, a + s + (rand() - 0.5) * 0.3, len * 0.72, w * 0.8); else t.oval(u, v, 1.4, 1.4, p[2]); };
    part(c, W, H, (t) => grow(t, 15, 29, -Math.PI / 2, 8, 2.6), '2a1030'); part(c, W, H, (t) => t.ball(15, 29, 7, 2.6, [STONE[1], STONE[2], STONE[4]]));
  });
  branchy('coral-red', ['8a2444', 'd84a58', 'ff9a88'], 4); branchy('coral-gold', ['9a5a20', 'e8a03c', 'ffe08a'], 12); branchy('coral-violet', ['4a3488', '8a64cc', 'cdb0f8'], 20);
  prop('tide-shell', 36, 36, (c, r, W, H) => { // a giant clam with a moon in it: the horn wakes it
    part(c, W, H, (t) => t.ball(18, 31, 15, 4, [STONE[1], STONE[2], STONE[4]]));
    const p = ['6a4a78', 'b088b4', 'ecd0e0'];
    part(c, W, H, (t) => { t.ball(18, 15, 14, 12, p); for (let i = -3; i <= 3; i++) t.line(18, 26, 18 + i * 4.4, 5 + Math.abs(i) * 1.6, 1, p[0]); });
    part(c, W, H, (t) => t.oval(18, 21, 11, 5.5, '2c1c3c'));
    part(c, W, H, (t) => { t.oval(18, 20, 5, 5, '9cc4f4'); t.oval(17, 19, 3, 3, 'f0f8ff'); }, '4468a4');
    part(c, W, H, (t) => { t.ball(18, 27, 14, 4.6, p); for (let i = -3; i <= 3; i++) t.line(18 + i * 2, 30, 18 + i * 4, 24, 1, p[0]); });
    r(8, 8, 2, 1, 'ffffff');
  });
  prop('coral-mouth', 84, 76, (c, r, W, H) => { // the way into the Siyokoy's cave: a cliff door grown over with coral
    const rand = seeded(17), stone = (x, y, a, b, up = 0) => part(c, W, H, (t) => t.ball(x, y, a, b, [pick(STONE, 1 + up), pick(STONE, 2 + up), pick(STONE, 3.6 + up)]), '15101f');
    r(12, 18, 60, 58, STONE[0]);
    for (let j = 0; j < 8; j++) for (const s of [-1, 1]) for (const k of [0, 1]) stone(42 + s * (22 + k * 11 + rand() * 2), 20 + j * 7 + k * 2, 7 + rand() * 2, 5 + rand(), k ? 0 : 0.6);
    part(c, W, H, (t) => { t.oval(42, 40, 16, 20, '071428'); t.rect(26, 40, 33, 36, '071428'); t.oval(42, 48, 11, 15, '0e2a48'); t.rect(31, 48, 23, 28, '0e2a48'); t.oval(42, 60, 6, 9, '1c5476'); t.rect(36, 60, 13, 16, '1c5476'); });
    for (let i = 0; i < 9; i++) stone(8 + i * 8.6, 17 - Math.sin((i / 8) * Math.PI) * 9 + rand() * 2, 7, 6, 1);
    const p = [['8a2444', 'd84a58', 'ff9a88'], ['9a5a20', 'e8a03c', 'ffe08a'], ['4a3488', '8a64cc', 'cdb0f8']];
    for (const [x, y, n, h] of [[8, 60, 0, 12], [18, 16, 1, 9], [30, 9, 2, 7], [55, 9, 0, 8], [67, 17, 1, 9], [76, 58, 2, 13], [14, 74, 1, 9], [70, 74, 0, 10]]) part(c, W, H, (t) => { for (const a of [-0.6, 0, 0.6]) { t.limb(x, y, x + a * h, y - h, 2.4, 1.6, p[n]); t.oval(x + a * h, y - h, 1.8, 1.8, p[n][2]); } }, '2a1030');
    for (let i = 0; i < 6; i++) c.line(30 + i * 5, 24 + (i % 3), 30 + i * 5, 30 + (i * 5) % 9, 1, i % 2 ? LEAF[3] : LEAF[2]); // seaweed over the door
  });
  prop('wreck', 88, 60, (c, _r, W, H) => { // an old boat broken on the rocks
    part(c, W, H, (t) => { t.poly([[6, 30], [20, 48], [66, 50], [82, 22], [70, 30], [18, 34]], WOOD[2]); for (const y of [36, 41, 46]) t.line(14, y, 72, y, 1, WOOD[1]); t.line(8, 31, 70, 31, 2, WOOD[4]); });
    part(c, W, H, (t) => { t.poly([[34, 36], [46, 35], [43, 44], [37, 45]], DARK); });
    part(c, W, H, (t) => t.limb(44, 32, 54, 4, 2.4, 1.6, [WOOD[1], WOOD[3], WOOD[4]])); part(c, W, H, (t) => { t.poly([[53, 8], [72, 14], [66, 18], [70, 24], [50, 20]], CREAM[1]); t.line(53, 11, 66, 15, 1, CREAM[3]); });
    for (const [x, rx] of [[12, 9], [40, 12], [72, 11]]) part(c, W, H, (t) => t.ball(x, 52, rx, 6, [STONE[1], STONE[2], STONE[4]]));
  });
  // The hero's bangka at sea. The hull covers the legs of the person inside. Side view (going right) and front view.
  prop('bangka-side', 68, 30, (c, _r, W, H) => {
    const p = [RED[0], RED[1], RED[2]];
    part(c, W, H, (t) => { t.poly([[3, 3], [9, 11], [58, 11], [65, 2], [59, 19], [50, 23], [17, 23], [8, 18]], p[1]); t.line(9, 12, 58, 12, 2, STRAW[4]); t.line(12, 16, 57, 16, 1, p[2]); t.line(15, 21, 52, 21, 1, p[0]); });
    for (const x of [22, 46]) part(c, W, H, (_t, r) => { r(x, 10, 3, 16, STRAW[3]); r(x, 10, 1, 16, STRAW[5]); });
    part(c, W, H, (_t, r) => { r(8, 24, 52, 4, STRAW[3]); r(8, 24, 52, 1, STRAW[5]); r(8, 27, 52, 1, STRAW[1]); for (let x = 16; x < 58; x += 9) r(x, 24, 1, 4, STRAW[1]); });
  });
  prop('bangka-front', 48, 30, (c, _r, W, H) => {
    for (const x of [2, 42]) part(c, W, H, (t) => t.ball(x + 2, 22, 2.6, 4, [STRAW[1], STRAW[3], STRAW[5]]));
    part(c, W, H, (_t, r) => { r(4, 14, 40, 3, STRAW[3]); r(4, 14, 40, 1, STRAW[5]); });
    part(c, W, H, (t) => { t.poly([[11, 6], [36, 6], [32, 22], [24, 28], [23, 28], [15, 22]], RED[1]); t.line(12, 7, 35, 7, 2, STRAW[4]); t.poly([[13, 9], [20, 9], [22, 25], [17, 21]], RED[2]); t.line(24, 9, 24, 27, 1, RED[0]); });
  });
  // ---- The ruins and the Moon Temple ----
  const PALE = ['2a3058', '465084', '6474aa', '8c9ccc', 'bccaec', 'eef4ff'];
  const GOLDEN = ['8a5a1c', 'c9a24a', 'ffe58a'];
  for (const [name, s] of [['mirror-a', 1], ['mirror-b', -1]]) prop(name, 28, 34, (c, _r, W, H) => { // a silver mirror on a stone stand. a: like /, b: like \\
    part(c, W, H, (t) => { t.ball(14, 29, 9, 3.6, [PALE[0], PALE[1], PALE[3]]); t.limb(14, 20, 14, 28, 2.6, 3.6, [PALE[0], PALE[2], PALE[4]]); });
    part(c, W, H, (t) => { t.line(14 - 9 * s, 21, 14 + 9 * s, 3, 6, GOLDEN[1]); });
    c.line(15 - 8 * s, 21, 15 + 8 * s, 5, 4, '5a88cc'); c.line(15 - 8 * s, 20, 15 + 8 * s, 4, 3, 'b8dcf8'); c.line(15 - 6 * s, 18, 15 + 5 * s, 6, 1, 'ffffff');
  });
  prop('moon-eye', 24, 36, (c, _r, W, H) => { // drinks moonlight, and opens a door
    part(c, W, H, (_t, r) => { r(4, 29, 16, 5, PALE[1]); r(4, 29, 16, 1, PALE[3]); r(7, 15, 10, 15, PALE[2]); r(7, 15, 2, 15, PALE[4]); r(15, 15, 2, 15, PALE[1]); r(7, 22, 10, 1, GOLDEN[1]); });
    part(c, W, H, (t) => { t.oval(12, 10, 8.6, 8.6, GOLDEN[1]); t.oval(12, 10, 7, 7, '1c2148'); t.oval(12, 10, 5.4, 5.4, PALE[2]); t.oval(14, 8.6, 4.4, 4.4, '1c2148'); });
  });
  prop('moon-window', 26, 26, (c, _r, W, H) => { part(c, W, H, (t) => { t.oval(13, 13, 11, 11, GOLDEN[1]); t.oval(13, 13, 9, 9, '8cb4ec'); t.oval(12, 12, 7, 7, 'dcecff'); t.oval(11, 11, 4, 4, 'ffffff'); }); });
  prop('gong', 36, 40, (c, _r, W, H) => { // a big bossed gong on a wooden frame
    for (const x of [4, 31]) part(c, W, H, (t) => t.limb(x, 5, x, 37, 2, 2.6, [WOOD[1], WOOD[3], WOOD[5]]));
    part(c, W, H, (_t, r) => { r(1, 3, 34, 4, WOOD[3]); r(1, 3, 34, 1, WOOD[5]); r(1, 6, 34, 1, WOOD[1]); });
    c.line(12, 7, 14, 12, 1, STRAW[4]); c.line(24, 7, 22, 12, 1, STRAW[4]);
    part(c, W, H, (t) => { t.oval(18, 21, 11, 11, '7a4a1c'); t.oval(17.5, 20.5, 10, 10, 'c08a34'); t.oval(17, 20, 7.6, 7.6, 'dca84c'); t.oval(16, 18, 4, 3, 'f4cc74'); });
    part(c, W, H, (t) => t.ball(18, 21, 3.8, 3.8, ['a06a24', 'e8b858', 'fff0b0']), '7a4a1c');
  });
  prop('pillar', 26, 56, (c, _r, W, H) => { part(c, W, H, (_t, r) => { r(3, 48, 20, 6, PALE[1]); r(3, 48, 20, 1, PALE[3]); r(6, 8, 14, 41, PALE[2]); r(6, 8, 3, 41, PALE[4]); r(17, 8, 3, 41, PALE[1]); for (const y of [16, 27, 38]) { r(6, y, 14, 1, PALE[0]); r(6, y + 1, 14, 1, PALE[3]); } r(3, 3, 20, 6, PALE[3]); r(3, 3, 20, 1, PALE[5]); r(3, 8, 20, 1, PALE[0]); }); for (const [x, y] of [[13, 21], [13, 32], [13, 43]]) { c.oval(x, y, 3, 3, PALE[5]); c.oval(x + 1.4, y - 1, 2.6, 2.6, PALE[2]); } });
  prop('broken-pillar', 34, 34, (c, _r, W, H) => { // half fallen, with moss
    part(c, W, H, (_t, r) => { r(2, 26, 18, 6, PALE[1]); r(2, 26, 18, 1, PALE[3]); r(5, 11, 12, 16, PALE[2]); r(5, 11, 3, 16, PALE[4]); r(14, 11, 3, 16, PALE[1]); r(5, 18, 12, 1, PALE[0]); });
    c.rect(5, 9, 4, 3, PALE[4]); c.rect(10, 7, 3, 5, PALE[3]);
    part(c, W, H, (t) => t.ball(26, 28, 6, 4.6, [PALE[1], PALE[2], PALE[4]]));
    part(c, W, H, (t) => { t.oval(8, 25, 5, 2.4, LEAF[2]); t.rect(5, 24, 5, 1, LEAF[4]); t.oval(27, 25, 3, 1.4, LEAF[3]); }, LEAF_INK);
  });
  prop('moon-altar', 66, 50, (c, _r, W, H) => { // three round holes for the Moon Stones
    part(c, W, H, (_t, r) => { r(4, 34, 58, 13, PALE[1]); r(4, 34, 58, 2, PALE[3]); r(9, 23, 48, 12, PALE[2]); r(9, 23, 48, 2, PALE[4]); r(4, 46, 58, 1, PALE[0]); });
    part(c, W, H, (t) => { t.oval(33, 14, 13, 12, GOLDEN[1]); t.oval(33, 14, 11, 10, PALE[1]); t.oval(33, 14, 9, 8.4, PALE[4]); t.oval(37, 12, 8, 7.6, PALE[1]); });
    for (const x of [18, 33, 48]) { c.oval(x, 29, 4, 3, INK); c.oval(x, 29.5, 3, 2, PALE[0]); }
    for (const x of [14, 26, 40, 52]) c.rect(x, 39, 4, 4, GOLDEN[1]);
  });
  prop('moon-temple', 176, 136, (c, _r, W, H) => { // stairs, a dark door and a big stone moon. The door is in the middle of the bottom edge
    const rand = seeded(88), block = (x, y, w, h) => part(c, W, H, (_t, r) => { for (let j = 0; j < h; j += 8) for (let i = (j / 8) % 2 ? -8 : 0; i < w; i += 16) { const a = Math.max(0, i), b = Math.min(w, i + 16), v = 2 + (rand() < 0.25 ? 1 : 0); r(x + a, y + j, b - a, Math.min(8, h - j), PALE[0]); r(x + a, y + j, b - a - 1, Math.min(7, h - j), PALE[v]); r(x + a, y + j, b - a - 1, 1, PALE[v + 1]); } });
    block(10, 74, 156, 58); block(28, 48, 120, 28); block(46, 30, 84, 20);
    for (const [x, y, w] of [[6, 70, 164], [24, 44, 128], [42, 26, 92]]) part(c, W, H, (_t, r) => { r(x, y, w, 6, PALE[3]); r(x, y, w, 1, PALE[5]); r(x, y + 5, w, 1, PALE[1]); for (let i = 4; i < w - 4; i += 12) r(x + i, y + 2, 5, 2, GOLDEN[1]); });
    part(c, W, H, (t) => { t.oval(88, 24, 22, 22, GOLDEN[1]); t.oval(88, 24, 19.4, 19.4, '20284e'); t.oval(88, 24, 17, 17, 'e4ecff'); t.oval(95, 20, 15.6, 15.6, '20284e'); t.oval(82, 22, 3, 4, 'b4c4ec'); });
    part(c, W, H, (_t, r) => { r(66, 78, 44, 54, PALE[3]); r(66, 78, 44, 1, PALE[5]); r(66, 78, 3, 54, PALE[4]); r(72, 86, 32, 46, '0e1230'); r(76, 92, 24, 40, '182048'); r(80, 112, 16, 20, '2a3a78'); r(72, 84, 32, 2, GOLDEN[1]); });
    for (const x of [22, 44, 124, 146]) part(c, W, H, (_t, r) => { r(x, 82, 10, 50, PALE[3]); r(x, 82, 3, 50, PALE[5]); r(x + 8, 82, 2, 50, PALE[1]); r(x - 2, 80, 14, 4, PALE[4]); r(x - 2, 128, 14, 4, PALE[2]); });
    for (const [x, y, rx] of [[16, 72, 11], [156, 71, 13], [36, 46, 8], [136, 47, 9], [12, 128, 9], [164, 127, 10]]) part(c, W, H, (t) => clump(t, x, y, rx, rx * 0.5, LEAF, rand), LEAF_INK);
    for (let i = 0; i < 10; i++) { const x = [12, 18, 22, 150, 156, 162, 32, 38, 134, 140][i], y = i < 6 ? 76 : 50; c.line(x, y, x, y + 6 + rand() * 16, 1, LEAF[2 + (i % 2)]); }
    for (const [x, y] of [[54, 60], [118, 100], [34, 112], [62, 38]]) { c.line(x, y, x + 5, y + 6, 1, PALE[0]); c.line(x + 5, y + 6, x + 3, y + 12, 1, PALE[0]); }
  });
  prop('big-moon', 96, 96, (c) => { c.oval(48, 48, 46, 46, 'e8dca8'); c.oval(46, 46, 43, 43, 'fbf2cc'); c.oval(42, 41, 34, 34, 'fffbe6'); for (const [x, y, a] of [[30, 34, 8], [58, 28, 6], [62, 58, 10], [36, 64, 6], [48, 46, 4], [72, 42, 4], [50, 78, 5]]) { c.oval(x, y, a, a * 0.86, 'f0e4b4'); c.oval(x + 1, y + 1, a * 0.7, a * 0.6, 'e4d49c'); } });
  prop('moon-stone', 14, 14, (c, _r, W, H) => { part(c, W, H, (t) => { t.oval(6.5, 6.5, 5, 5, '8ca8e8'); t.oval(6, 6, 4, 4, 'd0e0ff'); t.oval(5, 5, 1.8, 1.8, 'ffffff'); }, '3a4a7c'); });
  prop('dry-fish', 22, 14, (c, _r, W, H) => { // a fish left on the mud by the Berberoka
    part(c, W, H, (t) => { t.poly([[14, 7], [20, 2], [20, 12]], 'd8743c'); t.ball(9, 7, 7, 4.2, ['c05a34', 'f0a04c', 'ffd890']); t.poly([[7, 3], [11, 0], [12, 4]], 'd8743c'); t.rect(4, 5, 2, 2, 'fff6d8'); t.dot(4, 6, '1a1020'); t.line(8, 5, 8, 9, 1, 'c05a34'); });
  });
  prop('old-roots', 44, 38, (c, _r, W, H) => { // thick roots that come out of the ground and go back in
    const bark = [WOOD[1], WOOD[2], WOOD[4]], dim = [WOOD[0], WOOD[1], WOOD[3]];
    const arch = (x0, x1, top, w, colors) => part(c, W, H, (t) => { const m = (x0 + x1) / 2; t.limb(x0, 35, x0 + 3, top + 9, w, w, colors); t.limb(x0 + 3, top + 9, m, top, w, w, colors); t.limb(m, top, x1 - 3, top + 9, w, w, colors); t.limb(x1 - 3, top + 9, x1, 35, w, w + 0.6, colors); });
    arch(14, 38, 7, 3, dim); arch(5, 28, 13, 3.6, bark); arch(22, 40, 20, 2.6, bark);
    for (const [x, y] of [[16, 11], [30, 5], [32, 19]]) part(c, W, H, (t) => { t.oval(x, y, 4.6, 2.2, LEAF[2]); t.rect(x - 2, y - 2, 4, 1, LEAF[4]); }, LEAF_INK);
    for (const [x, y, h] of [[14, 14, 7], [20, 13, 5], [31, 8, 8]]) c.line(x, y, x, y + h, 1, LEAF[3]);
  });
  prop('hook-post', 26, 40, (c, _r, W, H) => { // a strong post for the rope hook, with an iron ring
    part(c, W, H, (t) => t.ball(13, 35, 9, 3.4, [WOOD[0], WOOD[1], WOOD[3]]));
    part(c, W, H, (t) => { t.limb(13, 6, 13, 34, 4, 4.6, [WOOD[1], WOOD[3], WOOD[5]]); t.oval(13, 5, 3.8, 2, WOOD[5]); });
    part(c, W, H, (_t, r) => { r(8, 13, 10, 4, RED[2]); r(8, 13, 10, 1, RED[3]); r(8, 16, 10, 1, RED[0]); });
    part(c, W, H, (t) => { t.oval(13, 22, 4.6, 4.6, 'aeb2c4'); t.oval(13, 22, 2.6, 2.6, WOOD[2]); t.rect(10, 18, 3, 1, 'f4f6ff'); });
  });
  prop('water-wheel', 34, 38, (c, _r, W, H) => { // turns the water in the Sunken Roots
    part(c, W, H, (t) => t.ball(17, 34, 13, 3.4, [STONE[1], STONE[2], STONE[4]]));
    for (const x of [8, 23]) part(c, W, H, (_t, r) => { r(x, 17, 4, 17, WOOD[2]); r(x, 17, 1, 17, WOOD[4]); });
    part(c, W, H, (t) => { t.oval(17, 16, 14, 14, WOOD[4]); t.oval(17, 16, 10, 10, WOOD[1]); for (let a = 0; a < 6; a++) t.line(17, 16, 17 + Math.cos(a * Math.PI / 3) * 13, 16 + Math.sin(a * Math.PI / 3) * 13, 2, WOOD[5]); });
    for (let a = 0; a < 6; a++) part(c, W, H, (t) => t.oval(17 + Math.cos(a * Math.PI / 3) * 14, 16 + Math.sin(a * Math.PI / 3) * 14, 2, 2, STRAW[4]));
    part(c, W, H, (t) => t.oval(17, 16, 3.6, 3.6, RED[2]));
  });
  prop('root-door', 92, 78, (c, r, W, H) => { // a sunken gate under a tangle of old mangrove roots
    const rand = seeded(77), bark = [WOOD[0], WOOD[2], WOOD[4]], dim = [WOOD[0], WOOD[1], WOOD[3]];
    for (const [x, y, rx] of [[20, 22, 18], [72, 22, 18], [46, 13, 26]]) part(c, W, H, (t) => clump(t, x, y, rx, rx * 0.55, DEEP, rand), LEAF_INK);
    part(c, W, H, (t) => { t.oval(46, 44, 26, 22, '0c1a1e'); t.rect(20, 44, 53, 34, '0c1a1e'); });
    part(c, W, H, (t) => { t.oval(46, 56, 14, 16, '14343a'); t.rect(32, 56, 29, 22, '14343a'); t.oval(46, 66, 8, 9, '1f5a58'); t.rect(38, 66, 17, 12, '1f5a58'); }, null);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) part(c, W, H, (t) => { const x = 46 + s * (4 + i * 4), end = 46 + s * (18 + i * 4.2); t.limb(x, 18 + i, end, 44, 3.2, 3, i % 2 ? bark : dim); t.limb(end, 44, end + s * (i % 3), 76, 3, 2.4, i % 2 ? bark : dim); });
    for (const [x, y, rx] of [[12, 26, 12], [80, 26, 12], [34, 13, 17], [60, 13, 17], [46, 8, 15]]) part(c, W, H, (t) => clump(t, x, y, rx, rx * 0.55, LEAF, rand), LEAF_INK);
    for (let i = 0; i < 9; i++) { const x = 28 + i * 4.6; c.line(x, 22, x, 28 + rand() * 12, 1, i % 2 ? LEAF[3] : LEAF[2]); }
    r(40, 74, 14, 2, '3a8486');
  });
  prop('mushrooms', 28, 28, (c, _r, W, H) => { for (const [x, y, s] of [[8, 16, 0.8], [20, 18, 0.7], [14, 9, 1.1]]) { part(c, W, H, (t) => t.limb(x, y + 2, x, 26, 1.6 * s, 2.2 * s, ['b99a78', 'e6cfa8', 'fff2d8'])); part(c, W, H, (t) => { t.ball(x, y, 7 * s, 4.6 * s, ['1f7f86', '3fc0b4', 'a8f4dc']); t.rect(x - 3 * s, y - 2, 2, 1, 'eafff6'); t.rect(x + 2 * s, y, 2, 1, 'eafff6'); }, '123a44'); } });
  prop('knot', 28, 24, (c, _r, W, H) => { part(c, W, H, (t) => { t.limb(5, 20, 22, 19, 4, 4, [WOOD[1], WOOD[2], WOOD[4]]); t.ball(13, 13, 9, 8, [WOOD[1], WOOD[2], WOOD[4]]); t.oval(14, 12, 5, 4, WOOD[1]); t.oval(14, 12, 3.6, 2.8, WOOD[3]); t.oval(14, 12, 2, 1.5, WOOD[0]); }); part(c, W, H, (t) => { t.oval(7, 20, 4.4, 2.2, LEAF[2]); t.rect(5, 18, 4, 1, LEAF[4]); }, LEAF_INK); });
  // The Kapre's home. The door is in the middle of the bottom edge.
  prop('giant-tree', 224, 176, (c, r, W, H) => {
    const rand = seeded(61), bark = [WOOD[0], WOOD[2], WOOD[4]], dim = [WOOD[0], WOOD[1], WOOD[3]];
    const crown = (list, colors, step) => { for (const [x, y, rx] of list) part(c, W, H, (t) => clump(t, x, y, rx, rx * 0.55, colors, rand, step), LEAF_INK); };
    crown([[34, 58, 30], [190, 58, 30], [70, 34, 34], [154, 34, 34], [112, 26, 36]], DEEP, 4);
    for (const [x0, x1] of [[54, 24], [68, 44], [156, 180], [170, 200]]) part(c, W, H, (t) => t.limb(x0, 90, x1, 172, 6, 5, dim)); // roots that grew down
    part(c, W, H, (t) => { t.limb(112, 60, 112, 172, 40, 50, bark); t.rect(60, 172, 104, 4, WOOD[1]); });
    for (let i = 0; i < 15; i++) { const x = 68 + i * 6.3, d = (x - 112) / 44; part(c, W, H, (t) => t.limb(x, 74 + rand() * 12, 112 + d * 56, 173, 2 + rand() * 2, 2.6 + rand() * 2.4, i % 3 ? bark : dim), i % 2 ? INK : null); }
    part(c, W, H, (t) => { t.oval(112, 152, 19, 26, '1a0f16'); t.rect(93, 152, 39, 24, '1a0f16'); });
    part(c, W, H, (t) => { t.oval(112, 156, 13, 20, '3a2018'); t.rect(99, 156, 27, 20, '3a2018'); t.oval(112, 164, 8, 11, '8a4a22'); t.rect(104, 164, 17, 12, '8a4a22'); }, null); // warm light inside
    for (const s of [-1, 1]) part(c, W, H, (t) => { t.limb(112 + s * 22, 174, 112 + s * 19, 140, 5, 4, bark); t.limb(112 + s * 19, 140, 112, 124, 4, 4, bark); });
    crown([[112, 40, 44], [78, 48, 30], [146, 48, 30]], LEAF, 4);
    crown([[22, 78, 20], [202, 78, 20], [48, 70, 28], [176, 70, 28], [90, 60, 30], [136, 62, 30]], LEAF, 4);
    for (let i = 0; i < 18; i++) { const x = 16 + i * 11.4, top = 84 + rand() * 10, len = 14 + rand() * 26; if (Math.abs(x - 112) > 24) c.line(x, top, x + rand() * 3 - 1, top + len, 1, i % 2 ? WOOD[4] : WOOD[2]); }
    for (let i = 0; i < 9; i++) { const x = 20 + rand() * 184, y = 40 + rand() * 60; r(Math.round(x), Math.round(y), 2, 2, 'ffc24a'); r(Math.round(x), Math.round(y), 1, 1, 'fff2b0'); } // embers, or fireflies?
  });
  prop('horse-shrine', 72, 66, (c, _r, W, H) => {
    const grey = [STONE[1], STONE[3], STONE[5]], shade = [STONE[0], STONE[2], STONE[4]];
    // The stone base, in two steps, with offerings and moss.
    part(c, W, H, (_t, r) => { r(4, 54, 50, 9, STONE[2]); r(4, 54, 50, 2, STONE[4]); r(4, 61, 50, 2, STONE[1]); for (const x of [15, 29, 42]) r(x, 56, 1, 6, STONE[1]); });
    part(c, W, H, (_t, r) => { r(10, 46, 38, 9, STONE[3]); r(10, 46, 38, 2, STONE[5]); r(10, 53, 38, 2, STONE[1]); r(24, 48, 10, 4, STONE[1]); r(25, 49, 8, 2, 'c9a24a'); });
    // The horse's chest, neck and head, looking left. The back half is broken off.
    part(c, W, H, (t) => {
      t.ball(31, 39, 11, 8.5, grey); t.limb(30, 38, 25, 18, 8.5, 5.5, grey);
      t.poly([[34, 30], [44, 34], [40, 37], [46, 41], [40, 46], [30, 46]], STONE[2]);
    });
    part(c, W, H, (t) => { for (let i = 0; i < 6; i++) t.limb(29 + i * 1.3, 12 + i * 5, 35 + i * 1.1, 15 + i * 5, 2.6, 1.4, shade); }); // mane
    part(c, W, H, (t) => { t.limb(25, 15, 11, 24, 6, 4, grey); t.ball(10.5, 25, 4.2, 3.6, grey); });
    part(c, W, H, (t) => { t.poly([[24, 11], [25, 2], [29, 10]], STONE[4]); t.poly([[28, 12], [31, 4], [33, 12]], STONE[3]); });
    part(c, W, H, (_t, r) => { r(19, 15, 4, 3, DARK); r(20, 15, 2, 1, 'c9a24a'); }, null);
    part(c, W, H, (_t, r) => { r(8, 24, 2, 2, STONE[0]); r(8, 28, 6, 1, STONE[0]); }, null);
    part(c, W, H, (t) => { for (const [a, b, d, e] of [[27, 24, 31, 29], [31, 29, 28, 34], [28, 34, 33, 39]]) t.line(a, b, d, e, 1, STONE[0]); }, null);
    // Broken pieces on the ground: the back, and a leg with its hoof.
    part(c, W, H, (t) => { t.ball(60, 53, 9, 7, grey); t.poly([[50, 48], [55, 46], [53, 52], [56, 57], [50, 60]], STONE[1]); t.line(60, 48, 64, 55, 1, STONE[1]); });
    part(c, W, H, (t) => { t.limb(54, 62, 66, 61, 2.2, 2, grey); t.rect(65, 58, 4, 5, STONE[1]); });
    for (const [x, y, rx] of [[9, 53, 6], [45, 46, 5], [63, 47, 4]]) part(c, W, H, (t) => { t.oval(x, y, rx, 2.2, LEAF[2]); t.rect(Math.round(x - rx / 2), y - 2, Math.round(rx), 1, LEAF[4]); }, LEAF_INK);
  });
  prop('crystal', 30, 34, (c, _r, W, H) => { for (const [x, top, lean, w] of [[6, 16, -3, 6], [22, 13, 3, 6], [14, 3, 0, 8]]) part(c, W, H, (t) => { for (let y = top; y < 31; y++) { const k = Math.min(1, (y - top + 1) / 6), ww = Math.max(1, Math.round(w * k)), sx = Math.round(x + (w - ww) / 2 + (lean * (31 - y)) / 18); t.rect(sx, y, ww, 1, '6a52d8'); t.rect(sx, y, Math.ceil(ww * 0.45), 1, 'a08eff'); t.dot(sx, y, 'eae4ff'); if (ww > 3) t.dot(sx + ww - 1, y, '3c2c8c'); } }, '1c1440'); part(c, W, H, (t) => { t.oval(9, 31, 5, 2, STONE[2]); t.oval(20, 31, 6, 2, STONE[1]); }); });
  prop('campfire', 30, 30, (c, _r, W, H) => { for (const [x, y] of [[5, 22], [24, 22], [9, 26], [20, 26], [14.5, 27]]) part(c, W, H, (t) => t.ball(x, y, 3.4, 2.4, [STONE[1], STONE[3], STONE[5]])); part(c, W, H, (t) => t.limb(7, 23, 20, 19, 2, 2, [WOOD[1], WOOD[3], WOOD[5]])); part(c, W, H, (t) => t.limb(22, 23, 9, 19, 2, 2, [WOOD[1], WOOD[3], WOOD[5]])); });
  prop('sign', 30, 32, (c, _r, W, H) => { post(c, W, H, 13, 10, 5, 21); part(c, W, H, (_t, r) => { r(2, 4, 26, 13, WOOD[3]); r(2, 4, 26, 1, WOOD[5]); r(2, 16, 26, 1, WOOD[1]); r(2, 10, 26, 1, WOOD[2]); r(4, 7, 14, 1, CREAM[2]); r(4, 13, 18, 1, CREAM[2]); r(21, 6, 4, 3, CREAM[2]); r(25, 7, 1, 1, CREAM[2]); for (const x of [3, 26]) r(x, 5, 1, 1, WOOD[0]); }); part(c, W, H, (t) => t.oval(9, 30, 5, 1.6, LEAF[3]), LEAF_INK); });
  prop('pot', 20, 24, (c, _r, W, H) => { part(c, W, H, (t) => { t.ball(9.5, 15, 8, 7, [CLAY[0], CLAY[2], CLAY[3]]); for (let x = 3; x < 17; x += 3) t.rect(x, 16, 2, 1, CREAM[1]); }); part(c, W, H, (_t, r) => { r(5, 6, 10, 3, CLAY[2]); r(4, 4, 12, 2, CLAY[3]); r(4, 5, 12, 1, CLAY[1]); r(6, 4, 8, 1, DARK); }); });
}
