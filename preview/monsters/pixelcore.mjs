// Paints monsters with pixelcore's figure painter (MIT, tools/pixelcore). It works out the light, the shade and the dark lines between body parts.
// Its own outline lies inside a shape and would swallow thin claws, so the outline here goes around the outside, like on the Manananggal.
import { createFigure } from '../../tools/pixelcore/assets/engine/anim/figure.js';
import { curve } from './rig.mjs';

const EDGE = 8, INKY = '160c1e', ready = new Map(), hex = (c) => parseInt(c, 16);
/**
 * One layer of a monster. `parts` go from back to front: { name: [colors, options] }, colors from dark to light.
 * Places are pixels in the picture, y goes down.
 */
export function layer(c, size, key, parts, draw, { outline = INKY } = {}) {
  let fig = ready.get(key);
  if (!fig) ready.set(key, fig = createFigure({ size: [size + EDGE * 2, size + EDGE * 2], root: [EDGE, EDGE], light: [-0.6, -0.8], maxRects: 40000, parts: Object.fromEntries(Object.entries(parts).map(([name, [ramp, more]]) => [name, { ramp: ramp.map(hex), ...more }])) }));
  fig.begin({ turn: 1 });
  const id = (name) => { if (!(name in fig.part)) throw new Error(`${key}: no part ${name}`); return fig.part[name]; };
  draw({
    /** A round, bending shape through [x, y, half width]. */
    tube(name, points) { const all = curve(points).filter((_, i, list) => i % 4 === 0 || i === list.length - 1); if (all.length === 1) all.push(all[0]); for (let i = 0; i < all.length - 1; i++) { const [a, b] = [all[i], all[i + 1]]; fig.capsule(a[0], -a[1], b[0], -b[1], Math.max(0.5, a[2]), Math.max(0.5, b[2]), id(name)); } },
    oval(name, [x, y], rx, ry, angle = 0) { fig.ellipse(x, -y, rx, ry, id(name), (-angle * Math.PI) / 180); },
    poly(name, points) { fig.poly(points.map((q) => q[0]), points.map((q) => -q[1]), points.length, id(name)); },
    line(name, a, b) { fig.line(a[0], -a[1], b[0], -b[1], id(name)); },
  });
  fig.finish(); if (fig.G.list.dropped > 0) throw new Error(`${key}: too many pieces`);
  const full = size + EDGE * 2, cells = new Array(full * full);
  fig.draw({ rect(x, y, w, h, color) { const s = color.toString(16).padStart(6, '0'); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) cells[j * full + i] = s; } }, EDGE, EDGE);
  // Fire has no outline. Tiny gaps between its tongues are closed.
  if (!outline) for (let turn = 0; turn < 2; turn++) for (let k = full; k < full * (full - 1); k++) { if (cells[k]) continue; const near = [cells[k - 1], cells[k + 1], cells[k - full], cells[k + full]].filter(Boolean); if (near.length > 2) cells[k] = near[0]; }
  for (let y = 1; y < full - 1; y++) for (let x = 1; x < full - 1; x++) { const k = y * full + x, color = cells[k] ?? (outline && (cells[k - 1] || cells[k + 1] || cells[k - full] || cells[k + full]) ? outline : null); if (color) c.dot(x - EDGE, y - EDGE, color); }
}
/**
 * A bigger stage for bosses. Their poses were made for a picture of 128, with the feet at `floor`.
 * Here everything grows by `zoom` around the feet, so they still stand on the same spot.
 */
export function stage(cell, size, zoom, floor) {
  const m = ([x, y, r]) => { const out = [size / 2 + (x - 64) * zoom, size / 2 + floor - 64 + (y - floor) * zoom]; if (r !== undefined) out.push(r * zoom); return out; };
  return {
    size, zoom, at: m,
    layer: (key, parts, draw, more) => layer(cell, size, key, parts, (f) => draw({
      tube: (name, points) => f.tube(name, points.map(m)), oval: (name, q, rx, ry, angle) => f.oval(name, m(q), rx * zoom, ry * zoom, angle), poly: (name, points) => f.poly(name, points.map((q) => m([q[0], q[1]]))), line: (name, a, b) => f.line(name, m(a), m(b)),
    }), more),
    line: (a, b, color, w = 1) => cell.line(...m([a[0], a[1]]), ...m([b[0], b[1]]), w, color),
    oval: (q, rx, ry, color) => cell.oval(...m([q[0], q[1]]), rx * zoom, ry * zoom, color),
    dot: (q, color) => cell.dot(...m([q[0], q[1]]), color),
    /** A block of exact pixels. */
    box: (q, w, h, color) => { const [x, y] = m([q[0], q[1]]); cell.rect(Math.round(x), Math.round(y), w, h, color); },
  };
}
