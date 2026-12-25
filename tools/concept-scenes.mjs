// Cuts scenery, creatures, faces and the logo out of docs/concept.png, already at game size.
import { canvas, gap } from './canvas.mjs';
import { cut, dress, hex, keepBiggest, light, mirror, ramp, readPng, stamp, trim, VILLAGERS } from './concept.mjs';

/** The hero in the village scene is 66 pixels tall and 42 in the game. */
const SCENE = 42 / 66;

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

  // ---- Buildings ----
  // The "Baryo" label hides part of the roof, so the left half is mirrored. The seller is painted out.
  scene('store', [[596, 48], [650, 48], [690, 2], [742, 2], [772, 28], [790, 58], [804, 100], [810, 140], [796, 138], [800, 254], [612, 250], [612, 140], [596, 150]], [],
    (x, y, g) => (y < 66 && x > 740 ? g(1434 - x, y) : (x > 684 && x < 734 && y > 198) || (x > 634 && x < 790 && y > 224) ? g(640 + (x % 40), 200 + (y % 22)) : g(x, y)));
  scene('store-counter', [[646, 232], [676, 228], [680, 243], [742, 243], [744, 228], [774, 228], [774, 288], [646, 288]], ['lawn'],
    (x, y, g) => (y < 252 && x > 684 && x < 736 ? g(740, y) : g(x, y)));
  // The logo hides the left of this roof; the right side is repeated there.
  scene('long-hut', [[190, 100], [350, 100], [358, 240], [318, 242], [312, 330], [222, 330], [220, 262], [194, 258], [190, 240]], ['lawn'],
    (x, y, g) => { const X = y < 182 && x < 300 ? 298 + ((x * 1 + (y > 140 ? 17 : 0)) % 48) : x; return g(X, y); });
  // The example tile has a dark line around its grass. It is removed there, so the hut sits on our own grass.
  const kubo = trim(cut(get, 498, 866, 108, 108, { clean: 1 }));
  for (let round = 0; round < 3; round++) {
    const rim = [];
    kubo.forEach((row, y) => row.forEach((p, x) => { if (p && y > kubo.length * 0.42 && light(p) < 75 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !kubo[y + b]?.[x + a])) rim.push([x, y]); }));
    for (const [x, y] of rim) kubo[y][x] = null;
  }
  save('props/kubo', trim(kubo), 40);

  // ---- Plants ----
  scene('big-palm', [[258, 366], [416, 366], [414, 490], [402, 482], [394, 500], [380, 484], [368, 520], [358, 548], [340, 548], [340, 480], [326, 508], [318, 490], [304, 474], [292, 494], [276, 490], [282, 440], [258, 432]], ['lawn', 'path', 'wood']);
  scene('small-palm', [[640, 390], [700, 390], [700, 452], [676, 452], [676, 500], [662, 500], [662, 446], [640, 446]], ['lawn', 'wood']);
  scene('fern', [[404, 236], [412, 236], [422, 250], [421, 266], [406, 272], [390, 264], [388, 250]], ['lawn', 'path']);
  scene('fern2', box(486, 66, 30, 42), ['lawn', 'path']);
  scene('flowers-red', [[528, 32], [548, 32], [551, 46], [542, 54], [536, 72], [516, 76], [511, 62], [520, 48], [528, 48]], ['lawn', 'path']);
  scene('flowers-orange', box(600, 284, 50, 32), ['lawn', 'path']);
  scene('flowers-blue', box(576, 534, 40, 32), ['lawn', 'path']);
  scene('flowers-mix', [[84, 272], [98, 272], [112, 292], [108, 312], [92, 318], [70, 298], [68, 284]], ['lawn', 'path']);
  scene('garden-bush', [[18, 182], [104, 182], [112, 252], [92, 280], [14, 280], [8, 246]], ['lawn', 'path']);

  // ---- Village things ----
  scene('stone-well', box(550, 464, 58, 62), ['lawn', 'path']);
  scene('stone-face', box(620, 504, 72, 66), ['lawn']);
  scene('boat-brown', [[40, 306], [47, 306], [48, 338], [62, 340], [62, 392], [44, 424], [24, 392], [24, 340], [40, 338]], ['water', 'path']);
  scene('boat-red', [[86, 392], [93, 392], [94, 412], [108, 414], [108, 450], [90, 470], [70, 450], [70, 414], [86, 412]], ['water']);
  scene('wood-fence', box(676, 0, 1, 1).map((_, i) => [[256, 334], [302, 334], [302, 366], [256, 366]][i]), ['lawn']);
  scene('notice', [[546, 148], [596, 148], [596, 178], [590, 236], [548, 236]], ['lawn']);
  scene('leaf-pot', [[522, 166], [546, 166], [548, 218], [516, 218], [514, 188], [522, 186]], ['lawn', 'path']);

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
  // Her body is dressed in dark red cloth, and she ends at the waist like in the stories.
  const lady = trim(cut(get, 174, 830, 104, 92)).map((row, y, all) => row.map((p, x) => {
    if (!p) return null;
    const middle = Math.abs(x - row.length / 2 + 1) < row.length * 0.085, at = y / all.length;
    return middle && at > 0.43 && at < 0.78 && light(p) > 62 && p[0] > p[2] * 1.25 && p[1] > p[0] * 0.4 ? ramp(['5a1224', '8e1f33', 'c23a4c'], (light(p) - 60) / 150) : p;
  }));
  sheet('manananggal', fit(lady, 0.85), 96, flying(12));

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
