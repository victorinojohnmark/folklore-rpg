// Buildings, trees and other scenery from docs/concept.png, made the same way as the characters so they match.
// Every piece is cleaned: the ground around it is removed, loose pixels go, and it gets one dark outline.
import { canvas, seeded } from './canvas.mjs';
import { fit, keepBiggest, light, mirror, readPng, stamp, trim } from './concept.mjs';

/** The hero in the concept's village is 66 pixels tall and 42 in the game. */
const SCENE = 42 / 66;
const WOOD_INK = '1d1420', LEAF_INK = '10302c';

const lawn = ([r, g, b]) => g > 112 && g > r * 0.98 && b < g * 0.72;
const path = ([r, g, b]) => r > 190 && g > 155 && b > 90 && r - b < 135 && r - g < 60;
const water = ([r, g, b]) => b > 135 && r < 130 && b > g;
const foam = ([r, g, b]) => b > 200 && g > 200 && r > 120;
const shade = ([r, g, b]) => g > r * 1.12 && g > b * 1.02; // grass in shadow, only for things without leaves

const within = (points, x, y) => {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i], [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const round = (x, y, rx, ry) => Array.from({ length: 20 }, (_, i) => [x + Math.cos((i / 10) * Math.PI) * rx, y + Math.sin((i / 10) * Math.PI) * ry]);
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

export function drawConceptProps(out) {
  const get = readPng(new URL('../docs/concept.png', import.meta.url));

  /** Lifts a shape off the page. Ground colors that touch the outside are removed. */
  const lift = (points, ground = [], color = get) => {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    const pic = Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => (within(points, x0 + i + 0.5, y0 + j + 0.5) ? color(x0 + i, y0 + j) : null)));
    const back = (p) => p && ground.some((is) => is(p)), todo = [];
    pic.forEach((row, y) => row.forEach((p, x) => { if (back(p) && NEXT.some(([a, b]) => !pic[y + b]?.[x + a])) todo.push([x, y]); }));
    while (todo.length) {
      const [x, y] = todo.pop();
      if (!back(pic[y]?.[x])) continue;
      pic[y][x] = null;
      for (const [a, b] of NEXT) todo.push([x + a, y + b]);
    }
    keepBiggest(pic);
    return trim(pic);
  };
  /** Removes pixels that stick out alone and fills one-pixel holes. */
  const tidy = (pic) => {
    for (let round = 0; round < 2; round++) {
      const near = pic.map((row, y) => row.map((_, x) => NEXT.map(([a, b]) => pic[y + b]?.[x + a]).filter(Boolean)));
      pic.forEach((row, y) => row.forEach((p, x) => { if (p && near[y][x].length < 2) row[x] = null; else if (!p && near[y][x].length === 4) row[x] = near[y][x][0]; }));
    }
    return trim(pic);
  };
  const keep = (pic) => { const copy = pic.map((row) => [...row]); keepBiggest(copy); return trim(copy); };
  /** Draws a picture with an outline, but only where its edge is not dark already. */
  const place = (c, pic, x, bottom, ink) => {
    const left = x - Math.floor(pic[0].length / 2), top = bottom - pic.length;
    for (let j = -1; j <= pic.length; j++) for (let i = -1; i <= pic[0].length; i++) {
      if (!pic[j]?.[i] && NEXT.some(([a, b]) => pic[j + b]?.[i + a] && light(pic[j + b][i + a]) > 48)) c.dot(left + i, top + j, ink);
    }
    stamp(c, pic, x, bottom);
  };
  const save = (name, pic, ink = WOOD_INK, colors = 32) => {
    const img = canvas(pic[0].length + 2, pic.length + 2);
    place(img.cell(0, 0, img.w, img.h), pic, 1 + Math.floor(pic[0].length / 2), img.h - 1, ink);
    img.save(out(`props/${name}`), colors);
  };
  const tone = (pic, [r, g, b]) => pic.map((row) => row.map((p) => p && [Math.min(255, p[0] * r), Math.min(255, p[1] * g), Math.min(255, p[2] * b)]));
  const without = (pic, is) => pic.map((row, y) => row.map((p, x) => (p && is(p, x, y) ? null : p)));
  const wood = (name, points, ground, color, k = SCENE) => save(name, tidy(fit(lift(points, ground, color), k)));

  // ---- Buildings ----
  // The "Baryo" label hides part of the roof, so the left half is mirrored. The seller is painted out.
  const store = tidy(fit(lift([[596, 48], [650, 48], [690, 2], [742, 2], [772, 28], [790, 58], [804, 100], [810, 140], [796, 138], [800, 242], [612, 242], [612, 140], [596, 150]], [lawn, shade],
    (x, y) => (y < 66 && x > 740 ? get(1434 - x, y) : (x > 684 && x < 734 && y > 198) || (x > 634 && x < 790 && y > 224) ? get(640 + (x % 40), 200 + (y % 22)) : get(x, y))), SCENE));
  { // a bamboo pole along the top, because the concept picture ends there
    const img = canvas(store[0].length + 2, store.length + 5), c = img.cell(0, 0, img.w, img.h), top = store[1].map((p, x) => (p ? x : -1)).filter((x) => x >= 0);
    place(c, store, 1 + Math.floor(store[0].length / 2), img.h - 1, WOOD_INK);
    const [a, b] = [top[0] - 3, top.at(-1) + 5];
    c.rect(a, 1, b - a, 5, 'b07a40'); c.rect(a, 1, b - a, 1, 'eac27c'); c.rect(a, 5, b - a, 1, '5a3524');
    for (let x = a + 6; x < b; x += 11) { c.rect(x, 1, 1, 5, '5a3524'); c.rect(x + 1, 2, 1, 3, 'eac27c'); }
    for (let x = a; x < b; x++) { c.dot(x, 0, WOOD_INK); c.dot(x, 6, WOOD_INK); } for (let y = 1; y < 6; y++) { c.dot(a - 1, y, WOOD_INK); c.dot(b, y, WOOD_INK); }
    img.save(out('props/store'), 32);
  }
  wood('store-counter', [[646, 232], [676, 228], [680, 243], [742, 243], [744, 228], [774, 228], [774, 288], [764, 288], [762, 279], [730, 279], [728, 288], [646, 288]], [lawn, shade],
    (x, y) => (y < 252 && x > 684 && x < 736 ? get(740, y) : get(x, y)));
  // The logo hides the left of this roof; the right side is repeated there.
  wood('long-hut', [[190, 100], [350, 100], [358, 240], [330, 242], [328, 254], [318, 262], [312, 292], [312, 330], [222, 330], [214, 290], [212, 244], [192, 240]], [lawn, shade],
    (x, y) => get(y < 182 && x < 300 ? 298 + ((x + (y > 140 ? 17 : 0)) % 48) : x, y));
  // Only the house of the "Bahay Kubo" example. Its right half is clear of plants, so it is mirrored to the left.
  const half = without(lift([[553, 868], [560, 872], [574, 886], [588, 902], [600, 914], [597, 919], [586, 917], [586, 948], [574, 950], [572, 960], [553, 960]], [([r, g, b]) => Math.min(r, g, b) > 150, shade]), (p) => p[1] > p[0] * 0.94 && light(p) > 62);
  save('kubo', tidy(fit(half.map((row) => [...[...row].reverse(), ...row]), 1.04)), WOOD_INK, 40);

  // ---- Trees: the leaves of the concept's mangrove on different trunks ----
  const tile = lift([[738, 866], [830, 866], [830, 958], [738, 958]], [([r, g, b]) => (r + g + b) / 3 > 222, water, foam, ([r, g, b]) => b > 120 && b > r * 1.3 && g > 110]);
  const crown = trim(tile.map((row, y) => row.map((p, x) => (p && y < 34 + 11 * Math.sin((x / row.length) * Math.PI) && p[1] > p[0] * 0.95 ? p : null))));
  const leaves = (k, tint = [1, 1, 1], flip = false) => tone(tidy(fit(flip ? mirror(crown) : crown, k)), tint);
  const BARK = ['3a2220', '6e4530', 'a8703f'];
  const trunk = (c, x, top, bottom, w, seed) => {
    const rand = seeded(seed);
    for (const side of [-1, 0, 1]) c.limb(x + side * w * 0.3, bottom - 9, x + side * (w * 0.8 + 2), bottom - 2, w * 0.35, 1.4, BARK);
    c.limb(x, top, x, bottom - 4, w * 0.5, w * 0.62, BARK);
    for (let i = 0; i < w; i++) { const y = top + rand() * (bottom - top - 8), dx = (rand() - 0.5) * w * 0.8; c.line(x + dx, y, x + dx, y + 4, 1, BARK[i % 3 ? 0 : 2]); }
    c.outline(WOOD_INK);
  };
  const tree = (name, w, h, thick, seed, parts) => {
    const img = canvas(w, h), c = img.cell(0, 0, w, h);
    trunk(c, w / 2, h * 0.5, h - 1, thick, seed);
    for (const [x, bottom, k, tint, flip] of parts) place(c, leaves(k, tint, flip), Math.round(w / 2 + x), bottom, LEAF_INK);
    img.save(out(`props/${name}`), 32);
  };
  const DIM = [0.72, 0.8, 0.86], DEEP = [0.74, 0.9, 0.98], DEEPER = [0.52, 0.7, 0.84];
  tree('tree1', 66, 72, 9, 4, [[-9, 50, 0.5, DIM, false], [10, 51, 0.5, DIM, true], [0, 40, 0.68, [1, 1, 1], false]]);
  tree('tree2', 66, 76, 10, 9, [[9, 54, 0.52, DEEPER, false], [-10, 52, 0.5, DEEPER, true], [0, 43, 0.7, DEEP, true]]);
  tree('tree3', 72, 80, 15, 21, [[-13, 52, 0.52, DEEPER, true], [13, 53, 0.52, DEEPER, false], [0, 57, 0.45, DEEPER, false], [0, 42, 0.76, [0.84, 0.92, 0.8], false]]);
  const roots = without(tile, ([r, g, b]) => b > 105 && b > r * 1.25 && b > g * 0.95);
  save('mangrove1', tidy(fit(roots, 0.76)), LEAF_INK);
  save('mangrove2', tone(tidy(fit(mirror(roots), 0.7)), [0.8, 0.92, 0.96]), LEAF_INK);
  save('bush', leaves(0.36), LEAF_INK);

  const palmRaw = lift([[258, 366], [416, 366], [414, 490], [402, 482], [394, 500], [380, 484], [368, 520], [358, 548], [340, 548], [340, 480], [326, 508], [318, 490], [304, 474], [292, 494], [276, 490], [282, 440], [258, 432]], [lawn, path, ([r, g, b]) => r > 150 && g > 90 && b < 130 && r > g * 1.15]);
  // Bits of fence and flowers around the leaves are brown or red; only the middle may be.
  const middle = palmRaw[0].length * 0.52, palm = keep(without(palmRaw, (p, x, y) => p[0] > p[1] * 0.98 && Math.abs(x - middle) > (y > 60 ? 13 : 24)));
  save('big-palm', keep(tidy(fit(palm, SCENE))), LEAF_INK);
  const fronds = trim(palm.map((row, y) => (y < 128 ? row : row.map(() => null))));
  const palmTree = (name, k, h, tint, flip) => { // the same leaves on a tall trunk
    const top = tone(keep(tidy(fit(flip ? mirror(fronds) : fronds, k))), tint), w = top[0].length + 2, img = canvas(w, h), c = img.cell(0, 0, w, h), mid = Math.round(w / 2);
    for (let y = Math.round(top.length * 0.5); y < h - 1; y++) {
      const x = mid - 3 + Math.round(Math.sin(y / (h * 0.32)) * 2), ring = y % 5 === 0, wide = y > h - 6 ? 8 : 6;
      c.rect(x, y, wide, 1, ring ? '5a3524' : '96603c'); c.rect(x, y, 2, 1, ring ? '7a4a30' : 'cf9a5e'); c.rect(x + wide - 2, y, 2, 1, '5a3524');
    }
    c.outline(WOOD_INK);
    place(c, top, mid, top.length + 1, LEAF_INK);
    img.save(out(`props/${name}`), 32);
  };
  palmTree('small-palm', 0.42, 78, [1.05, 1.08, 1], false);
  palmTree('banana', 0.34, 54, [1.2, 1.18, 0.9], true);

  tree('tree-small', 40, 46, 6, 13, [[0, 30, 0.42, [0.95, 1, 0.95], false]]); // used where a big tree would hide something

  // ---- Small plants. Lawn is brighter than their dark outlines, so it can be peeled away ----
  const bright = ([r, g, b]) => g > 118 && r > 70 && b < g * 0.62;
  const plant = (name, points, k = SCENE, ground = [bright, path]) => save(name, tidy(fit(lift(points, ground), k)), LEAF_INK, 24);
  plant('fern', round(1060, 118, 20, 20), 0.66);
  plant('fern2', round(1070, 161, 17, 23), 0.62);
  plant('leafy', round(1126, 157, 27, 27), 0.5);
  plant('spiky', round(1086, 206, 17, 18), 0.66);
  plant('flowers-red', [[528, 32], [548, 32], [551, 46], [542, 54], [536, 72], [516, 76], [511, 62], [520, 48], [528, 48]]);
  plant('flowers-orange', box(604, 282, 44, 36));
  plant('flowers-mix', [[84, 272], [98, 272], [112, 292], [108, 312], [92, 318], [70, 298], [68, 284]]);
  plant('flowers-blue', box(576, 534, 40, 32));

  // ---- Village things ----
  wood('stone-well', box(550, 464, 58, 62), [lawn, path, shade]);
  wood('stone-face', box(620, 504, 72, 66), [lawn]);
  wood('boat-brown', [[40, 306], [47, 306], [48, 338], [62, 340], [62, 392], [44, 424], [24, 392], [24, 340], [40, 338]], [water, foam, path]);
  wood('boat-red', [[86, 392], [93, 392], [94, 412], [108, 414], [108, 450], [90, 470], [70, 450], [70, 414], [86, 412]], [water, foam]);
  const fence = tidy(fit(without(lift(box(360, 282, 44, 36), [lawn, shade]), (p) => p[1] > p[0] * 0.92), 0.72));
  save('wood-fence', fence);
  wood('notice', [[546, 148], [594, 148], [594, 178], [589, 178], [589, 232], [548, 232]], [lawn, shade]);
  { // the concept's basket with a leafy plant in it
    const img = canvas(26, 34), c = img.cell(0, 0, 26, 34);
    place(c, tidy(fit(lift(round(1070, 161, 17, 23), [bright, path]), 0.62)), 13, 26, LEAF_INK);
    place(c, tone(tidy(fit(lift([[203, 434], [227, 434], [227, 458], [203, 458]], [bright, path]), 0.7)), [1.5, 1.15, 0.9]), 13, 33, WOOD_INK);
    img.save(out('props/leaf-pot'), 24);
  }
  { // a garden bed: the concept's plants behind its fence
    const img = canvas(72, 50), c = img.cell(0, 0, 72, 50);
    const green = tidy(fit(lift(round(1060, 118, 20, 20), [bright, path]), 0.6)), flower = tidy(fit(lift(box(604, 282, 44, 36), [bright, path]), 0.55));
    for (const [pic, x, y] of [[green, 14, 28], [flower, 36, 27], [green, 58, 28], [flower, 15, 41], [green, 36, 41], [flower, 58, 41]]) place(c, pic, x, y, LEAF_INK);
    for (const x of [16, 55]) place(c, fence, x, 49, WOOD_INK);
    img.save(out('props/garden-bush'), 32);
  }
}
