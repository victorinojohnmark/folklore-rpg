// The mangroves come from docs/concept.png, because the owner likes them as they are.
// The ground around them is removed, loose pixels go, and they get one dark outline.
import { canvas } from './canvas.mjs';
import { fit, keepBiggest, light, mirror, readPng, stamp, trim } from './concept.mjs';

const LEAF_INK = '10302c';
const water = ([r, g, b]) => b > 135 && r < 130 && b > g;
const foam = ([r, g, b]) => b > 200 && g > 200 && r > 120;

const within = (points, x, y) => {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i], [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function drawMangroves(out) {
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

  const tile = lift([[738, 866], [830, 866], [830, 958], [738, 958]], [([r, g, b]) => (r + g + b) / 3 > 222, water, foam, ([r, g, b]) => b > 120 && b > r * 1.3 && g > 110]);
  const roots = without(tile, ([r, g, b]) => b > 105 && b > r * 1.25 && b > g * 0.95);
  save('mangrove1', tidy(fit(roots, 0.76)), LEAF_INK);
  save('mangrove2', tone(tidy(fit(mirror(roots), 0.7)), [0.8, 0.92, 0.96]), LEAF_INK);
}
