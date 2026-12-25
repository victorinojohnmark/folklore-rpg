// Cuts scenery, creatures, faces and the logo out of docs/concept.png, already at game size.
import { canvas } from './canvas.mjs';
import { cut, dress, fit, hex, keepBiggest, light, mirror, ramp, readPng, stamp, trim, VILLAGERS } from './concept.mjs';

/** The hero in the village scene is 66 pixels tall and 42 in the game. */
const SCENE = 42 / 66;

const GROUND = {
  lawn: ([r, g, b]) => g > 128 && r > 78 && b < g * 0.66 && g > r * 1.02,
  path: ([r, g, b]) => r > 195 && g > 160 && b > 95 && r - b < 130,
  wood: ([r, g, b]) => r > 150 && g > 90 && g < 190 && b < 130 && r > g * 1.15,
  water: ([r, g, b]) => b > 170 && r < 120 && g < 225,
};
const within = (points, x, y) => {
  let hit = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i], [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

export function drawScenes(out) {
  const get = readPng(new URL('../docs/concept.png', import.meta.url));
  /** Lifts a shape off the page. `points` is a rough outline; `ground` pixels that touch it are removed. */
  const lift = (points, ground = [], fix) => {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const color = (x, y) => (fix ? fix(x, y, get) : get(x, y));
    const pic = Array.from({ length: y1 - y0 }, (_, j) => Array.from({ length: x1 - x0 }, (_, i) => (within(points, x0 + i + 0.5, y0 + j + 0.5) ? color(x0 + i, y0 + j) : null)));
    const isGround = (p) => ground.some((g) => GROUND[g](p));
    const todo = [];
    pic.forEach((row, y) => row.forEach((p, x) => { if (p && isGround(p) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !pic[y + b]?.[x + a])) todo.push([x, y]); }));
    while (todo.length) {
      const [x, y] = todo.pop(), p = pic[y]?.[x];
      if (!p || !isGround(p)) continue;
      pic[y][x] = null;
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    keepBiggest(pic);
    return trim(pic);
  };
  const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const save = (name, pic, colors = 32, edge = false) => {
    const pad = edge ? 1 : 0, img = canvas(pic[0].length + pad * 2, pic.length + pad * 2);
    stamp(img.cell(0, 0, img.w, img.h), pic, Math.floor(pic[0].length / 2) + pad, img.h - pad);
    if (edge) img.cell(0, 0, img.w, img.h).outline('1d1420');
    img.save(out(name), colors);
  };
  const scene = (name, points, ground, fix, k = SCENE) => save(`props/${name}`, fit(lift(points, ground, fix), k), 32, ['store', 'long-hut'].includes(name));

  // ---- Logo, without the "TBD" label ----
  save('logo', trim(lift([[34, 47], [60, 43], [160, 52], [166, 44], [192, 44], [200, 54], [250, 54], [260, 72], [260, 90], [272, 104], [294, 112], [294, 158], [264, 164], [262, 182], [100, 185], [92, 182], [60, 182], [58, 160], [32, 160], [22, 130], [20, 96], [26, 60]], ['lawn', 'path'])), 48);

  // ---- Creatures: calm, warning, attack, tired, calm ----
  const sheet = (name, pic, size, pose) => {
    const img = canvas(size * 5, size);
    for (let f = 0; f < 5; f++) stamp(img.cell(f * size, 0, size, size), pic, size / 2, Math.round(size / 2 + pic.length / 2), pose(f));
    img.save(out(name), 32);
  };
  // Wings bend at the shoulders; the body leans with the action.
  const flying = (span) => (f) => (x, y) => {
    const side = Math.max(0, Math.abs(x) - span);
    const lift_ = [0, -0.45, 0.35, 0.5, 0.3][f] * side;
    return [x, Math.round(y + lift_ + [0, -3, 2, 4, 1][f])];
  };
  sheet('aswang', fit(trim(cut(get, 90, 840, 84, 82)), 0.68), 64, flying(8));

  // The concept's Manananggal in dark red cloth. Everything below her waist is taken away: she is only half a body.
  const lady = trim(cut(get, 174, 830, 104, 92)), WAIST = Math.round(lady.length * 0.66);
  const half = lady.map((row, y) => row.map((p, x) => {
    if (!p) return null;
    const off = Math.abs(x - row.length / 2 + 1), at = y / lady.length;
    if (y >= WAIST && off < row.length * 0.13) return null;
    return off < row.length * 0.085 && at > 0.43 && light(p) > 62 && p[0] > p[2] * 1.25 && p[1] > p[0] * 0.4 ? ramp(['5a1224', '8e1f33', 'c23a4c'], (light(p) - 60) / 150) : p;
  }));
  const small = fit(half, 0.85), img = canvas(96 * 5, 96);
  for (let f = 0; f < 5; f++) {
    const c = img.cell(f * 96, 0, 96, 96), top = 48 - Math.round(small.length / 2), waist = top + Math.round(WAIST * 0.85) + [0, -3, 2, 4, 1][f];
    stamp(c, small, 48, top + small.length, flying(12)(f));
    const mouth = waist - 19; // open, with two fangs
    c.rect(47, mouth, 5, 2, '5e1226'); c.rect(47, mouth, 1, 2, 'fffaf0'); c.rect(51, mouth, 1, 2, 'fffaf0');
    c.rect(40, waist - 1, 14, 1, 'f0c04a'); c.rect(40, waist, 14, 2, '2a0a16'); // gold hem, then the dark open waist
    for (const [x, len] of [[40, 5], [43, 3], [46, 6], [49, 3], [52, 5]]) { c.rect(x, waist + 1, 2, len, 'a02438'); c.rect(x + 1, waist + 1, 1, len - 1, '5e1226'); c.rect(x, waist + 1 + len, 2, 1, '1d1420'); }
  }
  img.save(out('manananggal'), 40);

  // ---- Faces for the dialogue box, 56x56, at the concept's full detail ----
  save('hud-head', fit(trim(cut(get, 24, 624, 52, 88, { holes: 0.8 })).slice(0, 50), 0.72), 24);
  const face = (name, pic) => {
    const img = canvas(56, 56), c = img.cell(0, 0, 56, 56);
    c.rect(0, 0, 56, 56, '1b2947'); c.rect(0, 40, 56, 16, '16213c');
    stamp(c, pic, 28, 56);
    img.save(out(`portraits/${name}`), 32);
  };
  const front = trim(cut(get, 24, 624, 52, 88, { holes: 0.8 }));
  face('player', front.slice(0, 54));
  for (const [name, look] of Object.entries(VILLAGERS)) if (name !== 'aling-rosa') face(name, dress(front, { ...look, size: 80 }, 'front').slice(0, 55));
  face('aling-rosa', trim(cut(get, 502, 697, 44, 70, { clean: 0 })).slice(0, 56));
  face('white-lady', trim(cut(get, 344, 826, 58, 108, { clean: 1 })).slice(0, 56));
  face('nuno', trim(cut(get, 282, 852, 54, 84)).slice(0, 56));
  face('tikbalang', mirror(trim(cut(get, 14, 818, 74, 122, { dropShadow: true })).slice(0, 56).map((r) => r.slice(4, 60))));
}
