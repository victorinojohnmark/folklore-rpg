// Cuts characters out of docs/concept.png and prepares them for the game.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { canvas, gap } from './canvas.mjs';

/** Reads an 8-bit RGB PNG. Returns [r, g, b] for a pixel. */
export function readPng(path) {
  const file = readFileSync(path);
  const [w, h] = [file.readUInt32BE(16), file.readUInt32BE(20)];
  if (file[24] !== 8 || file[25] !== 2) throw new Error('concept.png must be an 8-bit RGB PNG');
  const parts = [];
  for (let at = 8; at < file.length;) {
    const size = file.readUInt32BE(at);
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + size));
    at += size + 12;
  }
  const raw = inflateSync(Buffer.concat(parts)), row = w * 3, data = Buffer.alloc(row * h);
  for (let y = 0; y < h; y++) {
    const type = raw[y * (row + 1)];
    for (let i = 0; i < row; i++) {
      const left = i >= 3 ? data[y * row + i - 3] : 0, up = y ? data[(y - 1) * row + i] : 0, corner = i >= 3 && y ? data[(y - 1) * row + i - 3] : 0;
      const p = left + up - corner, [pa, pb, pc] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
      const guess = [0, left, up, (left + up) >> 1, pa <= pb && pa <= pc ? left : pb <= pc ? up : corner][type];
      data[y * row + i] = raw[y * (row + 1) + 1 + i] + guess;
    }
  }
  return (x, y) => { const k = (y * w + x) * 3; return [data[k], data[k + 1], data[k + 2]]; };
}

export const hex = (rgb) => rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

export const light = ([r, g, b]) => r * 0.3 + g * 0.59 + b * 0.11;

/** Removes loose bits that are not joined to the main picture. */
export function keepBiggest(pixels) {
  const seen = new Set(), parts = [];
  const id = (x, y) => y * 1000 + x;
  pixels.forEach((row, y0) => row.forEach((p0, x0) => {
    if (!p0 || seen.has(id(x0, y0))) return;
    const part = [], todo = [[x0, y0]];
    seen.add(id(x0, y0));
    while (todo.length) {
      const [x, y] = todo.pop();
      part.push([x, y]);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!pixels[y + b]?.[x + a] || seen.has(id(x + a, y + b))) continue;
        seen.add(id(x + a, y + b));
        todo.push([x + a, y + b]);
      }
    }
    parts.push(part);
  }));
  parts.sort((a, b) => b.length - a.length).slice(1).flat().forEach(([x, y]) => (pixels[y][x] = null));
}

/** Averages a picture down to a new height. */
function shrink(pic, size) {
  const k = pic.length / size;
  return Array.from({ length: size }, (_, y) => Array.from({ length: Math.round(pic[0].length / k) }, (_, x) => {
    const sum = [0, 0, 0]; let n = 0, all = 0;
    for (let j = Math.floor(y * k); j < (y + 1) * k; j++) for (let i = Math.floor(x * k); i < (x + 1) * k; i++) {
      all++;
      const p = pic[j]?.[i];
      if (p) { n++; p.forEach((v, c) => (sum[c] += v)); }
    }
    return n * 2 >= all ? sum.map((v) => v / n) : null;
  }));
}

/** Makes a picture bigger: doubles it with smooth edges, then shrinks it to the wanted height. */
function grow(pic, size) {
  const small = canvas(pic[0].length, pic.length, { hd: true });
  stamp(small.cell(0, 0, small.w, small.h), pic, Math.floor(small.w / 2), small.h);
  const { px, w, h } = small.doubled();
  return shrink(Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (px[(y * w + x) * 4 + 3] ? [...px.subarray((y * w + x) * 4, (y * w + x) * 4 + 3)] : null))), size);
}

/** A picture with see-through parts: rows of [r, g, b] or null. */
export function cut(get, x0, y0, w, h, { size = h, dropShadow = false, holes = 1, clean = 2 } = {}) {
  const pale = ([r, g, b]) => Math.min(r, g, b) > 205 && Math.max(r, g, b) - Math.min(r, g, b) < 22;
  const gray = ([r, g, b]) => dropShadow && r > 95 && b >= r && b - r < 45 && Math.abs(r - g) < 22;
  const pixels = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => get(x0 + x, y0 + y)));
  // The background is every pale pixel that touches the border.
  const todo = [];
  for (let x = 0; x < w; x++) todo.push([x, 0], [x, h - 1]);
  for (let y = 0; y < h; y++) todo.push([0, y], [w - 1, y]);
  while (todo.length) {
    const [x, y] = todo.pop(), p = pixels[y]?.[x];
    if (!p || !(pale(p) || (y > h * 0.8 && gray(p)))) continue;
    pixels[y][x] = null;
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  // Gaps between the legs do not touch the border. `holes` is where to start looking for them (0 top, 1 bottom).
  for (let y = Math.floor(h * holes); y < h; y++) for (let x = 0; x < w; x++) if (pixels[y][x] && pale(pixels[y][x])) pixels[y][x] = null;
  // Remove the pale rim left by the white page, then darken the edge.
  const edge = () => pixels.flatMap((r, y) => r.map((p, x) => [x, y, p])).filter(([x, y, p]) => p && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !pixels[y + b]?.[x + a]));
  for (let i = 0; i < clean; i++) for (const [x, y, p] of edge()) if (light(p) > 95 && Math.max(...p) - Math.min(...p) < 60) pixels[y][x] = null;
  for (const [x, y, p] of edge()) if (light(p) > 50) pixels[y][x] = p.map((v) => v * 0.45);
  keepBiggest(pixels);
  if (size === h) return pixels;
  return shrink(pixels, size);
}
export const trim = (pic) => {
  const rows = pic.map((r, y) => (r.some(Boolean) ? y : -1)).filter((y) => y >= 0);
  const cols = pic[0].map((_, x) => (pic.some((r) => r[x]) ? x : -1)).filter((x) => x >= 0);
  return pic.slice(rows[0], rows.at(-1) + 1).map((r) => r.slice(cols[0], cols.at(-1) + 1));
};
export const mirror = (pic) => pic.map((r) => [...r].reverse());

/** Draws a picture with its feet at (x, bottom). `bend` can move each pixel. */
export function stamp(c, pic, x, bottom, bend = (px, py) => [px, py]) {
  const w = pic[0].length, h = pic.length;
  pic.forEach((row, y) => row.forEach((p, i) => {
    if (!p) return;
    const [nx, ny] = bend(i - Math.floor(w / 2), y - h);
    c.dot(x + nx, bottom + ny, hex(p));
  }));
}

// Villagers share the hero's body. Colors go from dark to light.
export const VILLAGERS = {
  'aling-rosa': { size: 76, hair: ['85839c', 'c4c3d3', 'f4f3f8'], scarf: ['a3875a', 'e0cc98', 'fff3cf'], shirt: ['2f5a24', '56913a', '8cc45a'], skirt: ['432c57', '6a4785', '9470b2'], bun: true },
  'mang-tomas': { size: 82, hair: ['221612', '3d2a1c', '61432c'], skin: 0.84, scarf: ['a5a5b6', 'dedee8', 'ffffff'], shirt: ['4c6a2c', '7ba046', 'b0cd74'], pants: ['4b3421', '755637', '9c7a52'], hat: true },
  'aling-nena': { size: 78, hair: ['17101e', '33243a', '5e4465'], scarf: ['b5762a', 'f2b63d', 'ffe08a'], shirt: ['9c4218', 'e06c28', 'ffa65c'], skirt: ['651a28', '96293b', 'c2505e'], apron: true, band: true, tail: true },
  'apo-ines': { size: 74, hair: ['8a8894', 'cfceda', 'fbfaff'], scarf: ['7a1f2c', 'c23a44', 'f08a72'], shirt: ['23232f', '3b3b4e', '5c5c74'], skirt: ['7a1f2c', 'b43240', 'e8c45a'], bun: true, band: true },
  dalisay: { size: 62, hair: ['17101e', '33243a', '5e4465'], skin: 0.9, scarf: ['a8741e', 'f2b63d', 'ffe58a'], shirt: ['23506a', '3f86a8', '84c6dc'], skirt: ['7a1f2c', 'b43240', 'e0626a'], tail: true },
  'lolo-isko': { size: 78, hair: ['8a8894', 'cfceda', 'fbfaff'], skin: 0.82, scarf: ['1d4f86', '3a86c8', '7dbdf0'], shirt: ['a3875a', 'e0cc98', 'fff3cf'], pants: ['23405a', '3f6a88', '74a4bc'], hat: true },
  maya: { size: 62, hair: ['17101e', '33243a', '5e4465'], skin: 0.86, scarf: ['9c4218', 'e06c28', 'ffa65c'], shirt: ['a8741e', 'f2b63d', 'ffe58a'], skirt: ['1f5a5a', '2f8a88', '74c8bc'], tail: true },
  'mang-berting': { size: 80, hair: ['2a2630', '55505e', '8a8494'], skin: 0.78, scarf: ['3a2418', '6e4630', 'a87048'], shirt: ['4a3a34', '8a7466', 'c4ac98'], pants: ['2c2a38', '4a485c', '727088'], leather: true },
  // The engkanto of the night market: one has a taro leaf for a hat, the other silver hair.
  ambo: { size: 56, hair: ['4a3a2a', '7c6446', 'b89a6c'], face: ['5c7a4c', '9cbc78', 'd0e4a8'], scarf: ['8a4a18', 'd8862c', 'ffc860'], shirt: ['5a2c4c', '8c4a78', 'c47cac'], pants: ['3a2c24', '64503c', '94795a'], leaf: true },
  lira: { size: 74, hair: ['6c7494', 'b4bedc', 'f2f6ff'], face: ['8a84b4', 'd4cdec', 'fbf6ff'], scarf: ['1f5a5a', '3fa89c', '9ce8d4'], shirt: ['3a3470', '6a5cac', 'a89ce0'], skirt: ['1f3a58', '3a6a90', '7cb4d0'], tail: true },
  // The cloud village: indigo, white and red stripes.
  'lola-sinag': { size: 74, hair: ['8a8894', 'cfceda', 'fbfaff'], scarf: ['1f3a68', '2f6aa8', 'a8dcf6'], shirt: ['8f9bb0', 'dfe4ee', 'ffffff'], skirt: ['1c2850', '34508c', '6a8cc8'], bun: true, band: true },
  banog: { size: 82, hair: ['17101e', '33243a', '5e4465'], skin: 0.8, scarf: ['7a1f2c', 'c23a44', 'f08a72'], shirt: ['1c2438', '34405e', '5c6c92'], pants: ['5a1c28', '96293b', 'c8505a'], band: true },
  tala: { size: 62, hair: ['17101e', '33243a', '5e4465'], skin: 0.88, scarf: ['8f9bb0', 'dfe4ee', 'ffffff'], shirt: ['7a1f2c', 'c23a44', 'f08a72'], skirt: ['1c2850', '34508c', '6a8cc8'], tail: true },
  totoy: { size: 64, hair: ['2a1a10', '54371f', '84603a'], skin: 0.88, scarf: ['1d4f86', '3a86c8', '7dbdf0'], shirt: ['1d4f86', '3a86c8', '8accf6'], pants: ['6c3018', 'a04a28', 'cc7446'] },
};
/** They share the hero's build too, with long hair and a gown. Their large faces come from the concept. */
export const LADIES = {
  // The Sirena: only half of her is above the water.
  sirena: { size: 80, fish: true, hair: ['0f3a4a', '1f6a78', '4cb0ac'], scarf: ['b0505c', 'f08a80', 'ffd0b8'], shirt: ['8a4a6c', 'd080a0', 'ffc8d4'], skirt: ['14605c', '2ea08c', '8ce4b8'], iris: '2f8ab8', mouth: 'c0504a', gown: true },
  'white-lady': { size: 78, hair: ['14121f', '2b2740', '55507a'], face: ['8f98c4', 'dfe4f8', 'ffffff'], scarf: ['5f6ca8', '8f9cd0', 'b4c0e8'], shirt: ['8f9bd0', 'd5dcf6', 'ffffff'], skirt: ['8f9bd0', 'd5dcf6', 'ffffff'], iris: 'e08a3c', mouth: '6a4a7a', gown: true },
  engkantada: { size: 78, hair: ['8a581c', 'd8a03a', 'ffe08a'], scarf: ['2f8a5c', '7fd0a0', 'd8ffe0'], shirt: ['2a7a56', '5cbc8a', 'c4f6d6'], skirt: ['2a7a56', '5cbc8a', 'c4f6d6'], iris: '3f9a68', mouth: 'c0504a', gown: true, crown: true },
};
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
export const ramp = (colors, t) => {
  const k = Math.max(0, Math.min(0.999, t)) * 2, i = Math.floor(k), [a, b] = [rgb(colors[i]), rgb(colors[i + 1])];
  return a.map((v, c) => v + (b[c] - v) * (k - i));
};

/** Gives the hero's picture other colors, clothes and hair. */
export function dress(pic, look, view) {
  if (!look.size) return pic;
  const h = pic.length, w = pic[0].length;
  const dyed = pic.map((row, y) => row.map((p) => {
    if (!p) return null;
    const [r, g, b] = p, l = light(p), at = y / h, spread = Math.max(r, g, b) - Math.min(r, g, b);
    if (l < 34) return p; // outlines and eyes
    if (look.gown && at > 0.5 && !(r > 170 && g > b && r > b * 1.25)) return ramp(look.shirt, (l - 25) / 170); // everything but the hands
    if (look.face && r > g && g > b && r > 120 && g > r * 0.5) return ramp(look.face, (l - 90) / 110);
    if (at > 0.42 && at < 0.8 && r > 110 && g < r * 0.5 && b < r * 0.55) return ramp(look.scarf, (l - 40) / 70);
    if (at > 0.6 && b > r * 1.2 && b > g * 1.05) return look.pants ? ramp(look.pants, (l - 34) / 75) : p;
    if (at > 0.45 && at < 0.82 && l > 120 && spread < 50) return ramp(look.shirt, (l - 110) / 140);
    if (at < 0.6 && l < 125 && b > g * 0.95 && spread < 45) return ramp(look.hair, (l - 34) / 75);
    if (look.skin && r > g && g > b && r > 140) return p.map((v, c) => v * (look.skin - c * 0.04));
    return p;
  }));
  const small = shrink(dyed, look.size), W = 64, H = 88, img = canvas(W, H, { hd: true }), c = img.cell(0, 0, W, H);
  const s = look.size / h, X = 32 + (view === 'side' ? -1 : 0), top = H - look.size, y = (part) => top + part * look.size;
  if (look.tail && view !== 'back') c.limb(view === 'side' ? 14 : 48, y(0.3), view === 'side' ? 11 : 51, y(0.68), 5, 2.5, look.hair);
  if (look.gown) { // long wavy hair behind the shoulders
    const dark = [look.hair[0], look.hair[0], look.hair[1]];
    for (const side of view === 'side' ? [-1] : [-1, 1]) for (const [a, b, c1, d, r0, r1] of [[13, 0.3, 17, 0.52, 7, 6], [17, 0.52, 15, 0.7, 6, 5], [15, 0.7, 18, 0.79, 5, 2]]) c.limb(32 + side * a, y(b), 32 + side * c1, y(d), r0, r1, view === 'side' ? look.hair : dark);
  }
  const hairline = look.hat ? Math.round(small.length * 0.27) : 0; // the hat covers everything above this
  stamp(c, small.map((row, j) => (j < hairline ? row.map(() => null) : row)), 32, H);
  if (look.fish) {
    const a = y(0.7), k = look.skirt;
    img.px.fill(0, (Math.round(a) - 1) * W * 4); // her legs are under water
    c.poly([[X - 9, a - 1], [X + 9, a - 1], [X + 11, H - 6], [X - 11, H - 6]], '1a1020'); c.poly([[X - 8, a], [X + 8, a], [X + 10, H - 7], [X - 10, H - 7]], k[1]);
    for (let j = 0; j < 4; j++) for (let i = -2; i <= 2; i++) { c.oval(X + i * 4 + (j % 2) * 2, a + 3 + j * 4, 1.8, 1.6, i < 0 ? k[2] : i > 1 ? k[0] : k[1]); c.dot(X + i * 4 + (j % 2) * 2, a + 5 + j * 4, k[0]); }
    const s = view === 'side' ? -1 : 1, tx = X + s * 21; // the tail fin rises out of the water beside her
    c.poly([[tx - 2, H - 4], [tx + 3, H - 4], [tx + 11, H - 24], [tx + 1, H - 17], [tx - 10, H - 23]], '1a1020'); c.poly([[tx - 1, H - 5], [tx + 2, H - 5], [tx + 8, H - 21], [tx + 1, H - 15], [tx - 7, H - 20]], k[2]); c.line(tx, H - 6, tx - 5, H - 18, 1, k[0]); c.line(tx + 1, H - 6, tx + 6, H - 19, 1, k[0]);
    c.oval(X, H - 4, 24, 4, '7cdcfc'); c.oval(X, H - 4, 21, 2.8, '28b4f6'); c.oval(X, H - 5, 11, 1.4, 'e6faff');
    c.rect(X - 8, a - 1, 17, 2, 'ffe08a');
  } else if (look.gown) {
    const wide = view === 'side' ? 13 : 17, a = y(0.7), z = H - 2, k = look.skirt;
    c.poly([[X - 9, a - 1], [X + 9, a - 1], [X + wide - 3, y(0.86)], [X + wide + 1, H], [X - wide - 1, H], [X - wide + 3, y(0.86)]], '1a1020');
    c.poly([[X - 8, a], [X + 8, a], [X + wide - 4, y(0.86)], [X + wide, z], [X - wide, z], [X - wide + 4, y(0.86)]], k[1]);
    c.poly([[X - 8, a], [X - 3, a], [X - 7, z], [X - wide, z], [X - wide + 4, y(0.86)]], k[2]);
    c.poly([[X + 4, a], [X + 8, a], [X + wide - 4, y(0.86)], [X + wide, z], [X + 9, z]], k[0]);
    for (const [x0, x1, tone] of [[-3, -5, 0], [1, 2, 2], [3, 6, 0]]) c.line(X + x0, a + 5, X + x1, z - 1, 2, k[tone]);
    c.rect(X - 8, a - 1, 17, 2, look.crown ? 'ffe08a' : k[0]);
  } else if (look.skirt) {
    const wide = view === 'side' ? 11 : 15, a = y(0.68), z = y(0.94);
    c.poly([[X - 10, a], [X + 10, a], [X + wide + 1, z + 1], [X - wide - 1, z + 1]], '1a1020');
    c.poly([[X - 9, a], [X + 9, a], [X + wide, z], [X - wide, z]], look.skirt[1]);
    c.poly([[X - 8, a], [X - 3, a], [X - 6, z - 1], [X - wide + 1, z - 1]], look.skirt[2]);
    c.poly([[X + 5, a], [X + 9, a], [X + wide, z], [X + 7, z]], look.skirt[0]);
    for (const x of [-5, 0, 5]) c.line(X + x * 0.8, a + 4, X + x * 1.5, z - 2, 1, look.skirt[0]);
    c.line(X - wide + 2, z - 4, X + wide - 2, z - 4, 1, look.skirt[2]);
    if (look.apron && view !== 'back') { const ax = view === 'side' ? X + 4 : X; c.poly([[ax - 7, a - 3], [ax + 7, a - 3], [ax + 8, z - 4], [ax - 8, z - 4]], 'f3e7cd'); c.line(ax - 7, a - 3, ax + 6, a - 3, 1, 'cdbd9a'); c.rect(ax - 4, a + 4, 8, 5, 'dccdaa'); }
  }
  if (look.tail && view === 'back') { c.limb(32, y(0.36), 32, y(0.76), 7, 3, look.hair); c.rect(28, y(0.42), 9, 2, 'f2b63d'); }
  if (look.gown) {
    if (view === 'back') { // hair covers the back
      c.poly([[17, y(0.3)], [47, y(0.3)], [48, y(0.6)], [44, y(0.76)], [38, y(0.72)], [32, y(0.78)], [26, y(0.72)], [20, y(0.76)], [16, y(0.6)]], look.hair[1]);
      for (const [x0, x1, tone] of [[21, 20, 2], [27, 27, 0], [35, 36, 0], [42, 43, 0]]) c.line(x0, y(0.22), x1, y(0.7), 2, look.hair[tone]);
    } else if (view === 'front') { // a lock in front of each shoulder
      for (const side of [-1, 1]) c.limb(32 + side * 14, y(0.36), 32 + side * 12, y(0.64), 3.4, 1.8, look.hair);
      for (const x of [24, 38]) c.rect(x, Math.round(y(0.38)), 2, 4, look.iris);
      c.rect(30, Math.round(y(0.475)), 4, 2, look.mouth);
    } else c.limb(26, y(0.4), 25, y(0.66), 4.5, 2.5, look.hair);
    if (look.crown) { c.rect(21, top + 6, 23, 3, 'd9a441'); for (const [x, t] of [[21, 4], [26, 6], [31, 9], [36, 6], [41, 4]]) c.rect(x, top + 6 - t, 3, t, 'ffe08a'); if (view !== 'back') c.rect(31, top + 5, 3, 3, 'e8505b'); }
    c.outline('1a1020'); c.outline('1a1020'); // two pixels here become one in the game
  }
  if (look.bun) { c.ball(view === 'side' ? 24 : 32, top + 1, 9.5, 8.5, ['1a1020', '1a1020', '1a1020']); c.ball(view === 'side' ? 24 : 32, top + 1, 8.5, 7.5, look.hair); c.line(view === 'side' ? 18 : 26, top + 8, view === 'side' ? 29 : 38, top + 7, 2, 'd8393f'); }
  if (look.band) { for (let i = -15; i <= 15; i++) { const by = y(0.12) + (i * i) / 22; c.rect(32 + i, Math.round(by), 1, 4, i < -6 ? 'ffe08a' : 'f2b63d'); c.dot(32 + i, by + 4, 'a8701e'); } }
  if (look.leather && view !== 'back') { // a blacksmith's apron
    const ax = view === 'side' ? X + 3 : X, half = view === 'side' ? 6 : 8, a = y(0.6), z = y(0.9);
    c.poly([[ax - half - 1, a], [ax + half + 1, a], [ax + half + 2, z + 1], [ax - half - 2, z + 1]], '1a1020'); c.poly([[ax - half, a], [ax + half, a], [ax + half + 1, z], [ax - half - 1, z]], '7a4a2c');
    c.line(ax - half + 1, a + 1, ax - half, z - 1, 2, 'a8683e'); c.rect(ax - half, a, half * 2 + 1, 2, '4c2c1c'); c.rect(ax - 3, a + 8, 7, 5, '5c3620');
  }
  if (look.leaf) { // a taro leaf, tied on like a hat
    const m = 32, base = y(0.3);
    c.poly([[m - 27, base + 3], [m - 15, top + 3], [m - 2, top - 3], [m + 14, top + 2], [m + 27, base + 5], [m + 13, base], [m, base + 3], [m - 13, base]], '0d2a2c');
    c.poly([[m - 24, base + 1], [m - 14, top + 5], [m - 2, top], [m + 13, top + 4], [m + 24, base + 2], [m + 12, base - 2], [m, base + 1], [m - 13, base - 2]], '3a8a44');
    c.poly([[m - 22, base], [m - 13, top + 6], [m - 2, top + 1], [m - 3, base - 1], [m - 13, base - 3]], '66b84e');
    for (const x of [-18, -9, 9, 18]) c.line(m - 1, top + 2, m + x, base - 2, 1, 'b4e07c');
    c.line(m - 1, top + 1, m, base, 1, 'd8f09c');
  }
  if (look.hat) { // salakot
    const m = 32, base = y(0.3), tip = top + 1;
    c.poly([[m - 28, base], [m, tip - 2], [m + 28, base], [m + 18, base + 6], [m - 18, base + 6]], '2a1810');
    c.poly([[m - 26, base - 1], [m, tip], [m + 26, base - 1], [m + 17, base + 4], [m - 17, base + 4]], 'd0a052');
    c.poly([[m - 24, base - 1], [m, tip + 1], [m - 3, base]], 'f0cc84'); c.poly([[m + 26, base - 1], [m, tip], [m + 9, base + 1]], 'a87838');
    for (let i = -22; i <= 22; i += 5) c.line(m, tip + 2, m + i, base, 1, i < 0 ? 'cfa055' : '8f6229');
    for (const k of [0.45, 0.75]) c.line(m - 26 * k + 1, tip + (base - tip) * k, m + 26 * k - 1, tip + (base - tip) * k, 1, '9a6a2c');
    c.line(m - 17, base + 4, m + 17, base + 4, 1, '7a4f22');
  }
  return trim(Array.from({ length: H }, (_, j) => Array.from({ length: W }, (_, i) => { const k = (j * W + i) * 4; return img.px[k + 3] ? [...img.px.subarray(k, k + 3)] : null; })));
}

/** Resizes without blur: each new pixel is the real color closest to the average. */
export function fit(pic, k) {
  const H = Math.round(pic.length * k), W = Math.round(pic[0].length * k);
  return Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => {
    const found = []; let all = 0;
    for (let j = Math.floor(y / k); j < (y + 1) / k; j++) for (let i = Math.floor(x / k); i < (x + 1) / k; i++) { all++; if (pic[j]?.[i]) found.push(pic[j][i]); }
    if (found.length * 2 < all) return null;
    const mean = [0, 1, 2].map((c) => found.reduce((n, p) => n + p[c], 0) / found.length);
    // Dark lines matter most in pixel art, so they win when they fill enough of the space.
    const ink = found.filter((p) => light(p) < 45);
    if (ink.length * 2.6 >= found.length) return ink[0];
    return found.reduce((a, b) => (gap(b, mean) < gap(a, mean) ? b : a));
  }));
}

/** Lifts Aling Rosa's head off the dark blue dialogue box. */
function rosaFace(get) {
  const pic = Array.from({ length: 51 }, (_, y) => Array.from({ length: 47 }, (_, x) => get(501 + x, 697 + y)));
  const blue = (p) => p && p[2] - p[0] > 12 && light(p) < 105, todo = [];
  for (let y = 0; y < pic.length; y++) for (const x of [0, 1, 45, 46]) todo.push([x, y]);
  for (let x = 0; x < 47; x++) todo.push([x, 0]);
  const seen = new Set();
  while (todo.length) {
    const [x, y] = todo.pop(), p = pic[y]?.[x];
    if (!p || seen.has(y * 99 + x) || !blue(p)) continue;
    seen.add(y * 99 + x); pic[y][x] = null;
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  keepBiggest(pic);
  for (const x0 of [19, 34]) for (let y = 30; y < 37; y++) for (let x = x0; x < x0 + 4; x++) pic[y][x] = [30, 21, 34]; // clear eyes at a small size
  return fit(trim(pic), 0.88);
}

export function drawFromConcept(out) {
  const get = readPng(new URL('../docs/concept.png', import.meta.url));

  // ---- Hero and villagers: 5 frames (stand, step, step, attack, stand) x 4 directions, 64x88 ----
  const legs = { holes: 0.8 };
  const front = trim(cut(get, 24, 624, 52, 88, legs)), right = trim(cut(get, 88, 624, 50, 88, legs)), back = trim(cut(get, 145, 624, 50, 88, legs));
  for (const [name, look] of [['player', {}], ...Object.entries({ ...VILLAGERS, ...LADIES })]) {
    const sheet = canvas(64 * 5, 88 * 4, { hd: true });
    const [down, side, up] = [[front, 'front'], [right, 'side'], [back, 'back']].map(([pic, view]) => dress(pic, look, view));
    if (name === 'aling-rosa') { // the concept shows her face, so it goes on her body
      const face = rosaFace(get), neck = Math.round(down.length * 0.53), pad = Math.floor((down[0].length - face[0].length) / 2);
      const wide = face.map((row) => Array.from({ length: down[0].length }, (_, x) => row[x - pad] ?? null));
      down.splice(0, neck, ...wide);
    }
    [[down, 0], [mirror(side), -1], [side, 1], [up, 0]].forEach(([pic, way], row) => {
      const knee = -Math.round(pic.length * 0.24);
      for (let f = 0; f < 5; f++) {
        const step = f === 1 ? 1 : f === 2 ? -1 : 0;
        stamp(sheet.cell(f * 64, row * 88, 64, 88), pic, 32, look.gown && f === 4 ? 82 : 84, (x, y) => {
          if (y < knee || look.skirt) return [x + (f === 3 ? Math.round(way * 3 * (-y / 80)) : 0), y + (step && y < knee ? 2 : 0)];
          if (!step) return [x, y];
          return way ? [x + (x < 0 ? -1 : 1) * Math.round(step * 3 * (1 - y / knee)), y] : [x, (x < 0) === (step > 0) ? Math.max(knee, y - 5) : y];
        });
      }
    });
    sheet.save(out(name));
  }

  // ---- The concept's White Lady ----
  const lady = trim(cut(get, 344, 826, 58, 108, { size: 84, clean: 1 }));
  // ---- Engkantada's face for the dialogue box: the same lady with golden hair, a green dress and a crown ----
  const queen = lady.map((row, y) => row.map((p, x) => {
    if (!p || light(p) < 34) return p;
    const l = light(p), at = y / lady.length, middle = Math.abs(x - row.length / 2) < row.length * 0.2;
    if (l < 100) return ramp(['6e4416', 'c98f2e', 'ffe08a'], (l - 34) / 60);
    if (at > 0.33) return middle || at > 0.6 ? ramp(['1f5e42', '4fae78', 'd8ffe0'], (l - 100) / 140) : [Math.min(255, p[0] * 1.08), p[1] * 0.92, p[2] * 0.78];
    return [Math.min(255, p[0] * 1.1), p[1] * 0.95, p[2] * 0.8];
  }));
  const fairy = canvas(64 * 5, 88 * 4, { hd: true });
  for (let row = 0; row < 4; row++) for (let f = 0; f < 5; f++) {
    const c = fairy.cell(f * 64, row * 88, 64, 88), top = 85 - lady.length;
    stamp(c, row === 2 ? mirror(queen) : queen, 32, 86);
    c.rect(24, top + 5, 17, 3, 'd9a441'); for (const [x, h] of [[24, 4], [28, 6], [32, 8], [36, 6], [40, 4]]) c.line(x, top + 5, x, top + 6 - h, 1, 'ffe08a'); c.rect(31, top + 5, 3, 2, 'e8505b');
  }
  const face = canvas(56, 56), fc = face.cell(0, 0, 56, 56);
  fc.rect(0, 0, 56, 56, '1b2947'); fc.rect(0, 40, 56, 16, '16213c');
  for (let y = 0; y < 56; y++) for (let x = 0; x < 56; x++) { const k = ((y - 3 + 88 - lady.length - 6) * fairy.w + x + 4) * 4; if (k >= 0 && fairy.px[k + 3]) fc.dot(x, y, hex([...fairy.px.subarray(k, k + 3)])); }
  face.save(out('portraits/engkantada'), 32);

  // ---- Dog: 2 frames ----
  const pup = trim(cut(get, 290, 654, 56, 60));
  const dog = canvas(64 * 2, 64, { hd: true });
  for (let f = 0; f < 2; f++) stamp(dog.cell(f * 64, 0, 64, 64), pup, 32, 60, (x, y) => [x, y + (f && y < -14 ? 1 : 0)]);
  dog.save(out('dog'));
}
