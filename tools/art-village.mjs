// The village, drawn pixel by pixel at game size. docs/concept.png is only a guide.
// Rules: one palette, one dark outline, light from the top left, flat clean shapes and no noise.
import { canvas } from './canvas.mjs';

const INK = '2b1a26';
const STRAW = ['8a5228', 'b97c3a', 'dba450', 'f0c673', 'fde6a4'];
const WOOD = ['4e2d24', '7a4a30', 'a56c40', 'cb9258', 'ebbf82'];
const LEAF = ['1d4a35', '2b7040', '489a40', '80c247', 'bfe56a'];
const STONE = ['4d4c62', '777a90', 'a5a9bb', 'd8dbe2'];
const RED = ['8f2438', 'cf3f49', 'f07c6c'];
const CREAM = ['d9b780', 'f7e3b2', 'fff8e0'];
const CLAY = ['7d3626', 'b65c3a', 'e09060'];
const DARK = '2c1c2c';

export function drawVillage(out) {
  const prop = (name, w, h, draw, outline = true) => {
    const img = canvas(w, h), c = img.cell(0, 0, w, h);
    draw(c, c.rect);
    if (outline) c.outline(INK);
    img.save(out(`props/${name}`));
  };

  /** Straw roof made of rows of round bundles. `edge(y)` gives the left and right side at a height. */
  const thatch = (c, top, rows, tall, edge) => {
    for (let j = rows - 1; j >= 0; j--) {
      const y0 = top + j * tall;
      const [l, r] = edge(y0 + tall);
      for (let x = Math.round(l); x < Math.round(r); x++) {
        const k = (x - Math.round(l) + (j % 2) * 4) % 8;
        const drop = [0, 2, 3, 3, 3, 3, 2, 0][k];
        const shade = (x - l) / (r - l) > 0.72 ? 1 : 0;
        for (let y = y0; y < y0 + tall + drop; y++) {
          const [a, b] = edge(Math.min(y, top + rows * tall));
          if (x < Math.round(a) || x >= Math.round(b)) continue;
          const last = y0 + tall + drop - 1;
          let tone = k === 0 || k === 7 ? 1 : k < 4 ? 3 : 2;
          if (y < y0 + 4 && j > 0) tone = 1; // shadow of the row above
          else if (y === last) tone = 0;
          else if (y === last - 1 && k > 1 && k < 6) tone = 4;
          c.dot(x, y, STRAW[Math.max(0, tone - (tone > 1 ? shade : 0))]);
        }
      }
    }
  };
  /** Bamboo pole. */
  const pole = (r, x, y, w, h) => {
    r(x, y, w, h, WOOD[2]);
    if (w >= h) { r(x, y, w, 1, WOOD[4]); r(x, y + h - 1, w, 1, WOOD[1]); for (let i = x + 7; i < x + w - 2; i += 11) r(i, y, 1, h, WOOD[1]); }
    else { r(x, y, 1, h, WOOD[4]); r(x + w - 1, y, 1, h, WOOD[1]); for (let j = y + 6; j < y + h - 2; j += 9) r(x, j, w, 1, WOOD[1]); }
  };
  const planks = (r, x, y, w, h) => {
    r(x, y, w, h, WOOD[2]);
    for (let i = 0; i < w; i += 5) { r(x + i, y, 1, h, WOOD[1]); r(x + i + 1, y, 1, h, WOOD[3]); }
    r(x, y, w, 3, WOOD[0]); r(x, y + 3, w, 1, WOOD[1]); // shadow under the roof
  };
  const window_ = (r, x, y, w = 17, h = 13) => {
    r(x - 1, y - 1, w + 2, h + 2, WOOD[0]); r(x, y, w, h, WOOD[3]); r(x + 1, y + 1, w - 2, h - 2, '2e5c86');
    r(x + 1, y + 1, w - 2, 3, '23436a');
    const mid = x + Math.floor(w / 2);
    r(x + 3, y + 5, 2, 2, '9ad4ee'); r(mid + 3, y + 5, 2, 2, '9ad4ee'); r(x + 5, y + 7, 2, 1, '5ea6d2');
    r(mid, y, 1, h, WOOD[3]); r(x, y + Math.floor(h / 2) + 2, w, 1, WOOD[3]);
    r(x - 2, y + h, w + 4, 2, WOOD[4]); r(x - 2, y + h + 1, w + 4, 1, WOOD[1]);
  };
  const potPlant = (c, r, x, y, flower) => {
    c.oval(x, y - 9, 5, 4, LEAF[1]); c.oval(x - 1, y - 10, 3, 2, LEAF[3]); r(x - 5, y - 8, 2, 2, LEAF[2]); r(x + 3, y - 11, 2, 2, LEAF[2]);
    if (flower) { r(x - 3, y - 12, 2, 2, flower); r(x + 2, y - 9, 2, 2, flower); }
    r(x - 4, y - 5, 9, 2, CLAY[2]); r(x - 3, y - 3, 7, 4, CLAY[1]); r(x + 2, y - 3, 2, 4, CLAY[0]); r(x - 2, y - 3, 1, 3, CLAY[2]);
  };

  /** Bahay kubo: straw roof, bamboo walls, stilts and steps. */
  const house = ({ w, rows, ridge, windows, extra }) => (c, r) => {
    const roofTop = 8, tall = 10, eaves = roofTop + rows * tall, mid = Math.floor(w / 2);
    const wallL = 12, wallW = w - 24, floor = eaves + 32;
    // Dark space under the floor, with posts.
    r(wallL + 2, floor + 2, wallW - 4, 9, DARK);
    for (const x of [wallL, wallL + 22, w - wallL - 26, w - wallL - 4]) pole(r, x, floor, 4, 13);
    planks(r, wallL, eaves - 2, wallW, 34);
    for (const x of [wallL - 1, w - wallL - 3]) pole(r, x, eaves - 2, 4, 34);
    pole(r, wallL - 4, floor, wallW + 8, 4);
    // Door with a curtain, and steps.
    r(mid - 10, eaves + 3, 20, 29, WOOD[0]); r(mid - 8, eaves + 5, 16, 27, DARK);
    r(mid - 8, eaves + 5, 5, 17, RED[1]); r(mid - 8, eaves + 5, 2, 17, RED[2]); r(mid - 4, eaves + 5, 1, 17, RED[0]); r(mid - 8, eaves + 20, 5, 1, CREAM[1]);
    r(mid - 3, eaves + 5, 11, 2, RED[0]);
    for (const [i, y] of [[0, 1], [1, 6], [2, 11]]) { r(mid - 11 - i, floor + y, 22 + i * 2, 4, WOOD[3]); r(mid - 11 - i, floor + y, 22 + i * 2, 1, WOOD[4]); r(mid - 11 - i, floor + y + 3, 22 + i * 2, 1, WOOD[0]); }
    for (const x of windows) window_(r, x, eaves + 8);
    extra?.(c, r, eaves, floor);
    thatch(c, roofTop, rows, tall, (y) => { const t = Math.min(1, (y - roofTop) / (rows * tall)); return [(mid - ridge / 2) * (1 - t ** 1.25) + 1, w - 1 - (w - 1 - mid - ridge / 2) * (1 - t ** 1.25)]; });
    // Ridge pole with crossed ends.
    const l = mid - ridge / 2;
    pole(r, l - 5, 5, ridge + 10, 5);
    for (let x = l + 3; x < l + ridge; x += 9) r(x, 4, 3, 8, STRAW[0]), r(x, 4, 2, 7, CREAM[1]);
    for (const [x, s] of [[l - 3, -1], [l + ridge + 2, 1]]) { c.line(x, 8, x + s * 4, 1, 2, WOOD[3]); }
  };
  prop('kubo', 104, 108, house({ w: 104, rows: 5, ridge: 34, windows: [18, 69], extra: (c, r, e, f) => { potPlant(c, r, 35, f - 1, 'f07c6c'); } }));
  prop('long-hut', 120, 98, house({ w: 120, rows: 4, ridge: 66, windows: [18, 85], extra: (c, r, e, f) => {
    potPlant(c, r, 77, f - 1, 'fde6a4');
    for (const x of [38, 43]) { r(x, e + 2, 1, 4, CREAM[0]); r(x - 1, e + 6, 3, 4, STRAW[2]); r(x - 1, e + 6, 1, 4, STRAW[4]); } // hanging corn
  } }));

  // The store: a wide front gable over an open shop.
  prop('store', 132, 124, (c, r) => {
    const mid = 66, eaves = 62;
    r(14, eaves, 104, 56, '4a2c2c'); for (let x = 14; x < 118; x += 7) r(x, eaves, 1, 56, '3a2026');
    // Shelves with goods.
    for (const y of [92, 107]) { r(18, y, 96, 3, WOOD[3]); r(18, y, 96, 1, WOOD[4]); r(18, y + 3, 96, 1, DARK); }
    const jar = (x, y, p) => { r(x, y - 7, 6, 7, p[1]); r(x, y - 7, 2, 7, p[2]); r(x + 5, y - 7, 1, 7, p[0]); r(x + 1, y - 9, 4, 2, CREAM[0]); };
    const goods = [CLAY, ['3a6a34', '5fa046', 'a5d86a'], ['a8701e', 'f0b43c', 'fff0a8'], RED, ['4c3a80', '7c62bc', 'b8a4ec'], ['2c5c8c', '4a94c8', '9ad4ee']];
    [22, 31, 40, 87, 96, 105].forEach((x, i) => { jar(x, 92, goods[i]); jar(x, 107, goods[(i + 2) % 6]); });
    for (const x of [10, 116]) pole(r, x, eaves - 2, 6, 62);
    // Gable wall with a small window.
    c.poly([[mid, 16], [112, eaves], [20, eaves]], WOOD[2]);
    for (let x = 22; x < 112; x += 5) { const y = 16 + Math.abs(x - mid) * 1.0; r(x, Math.round(y), 1, Math.round(eaves - y), WOOD[1]); r(x + 1, Math.round(y + 1), 1, Math.round(eaves - y - 1), WOOD[3]); }
    r(58, 38, 16, 15, WOOD[0]); r(60, 40, 12, 11, DARK); r(65, 40, 2, 11, WOOD[3]); r(56, 53, 20, 2, WOOD[4]);
    pole(r, 12, eaves - 4, 108, 5);
    // Cloth: plain red, and a woven one.
    r(22, eaves + 1, 52, 22, RED[1]); r(22, eaves + 1, 52, 2, RED[0]); r(25, eaves + 5, 46, 1, CREAM[1]); r(25, eaves + 19, 46, 1, CREAM[1]); r(25, eaves + 5, 1, 15, CREAM[1]); r(70, eaves + 5, 1, 15, CREAM[1]);
    for (const x of [35, 48, 61]) r(x, eaves + 3, 1, 19, RED[0]), r(x + 1, eaves + 3, 2, 19, RED[2]);
    r(76, eaves + 1, 34, 25, CREAM[1]); r(76, eaves + 1, 34, 2, CREAM[0]); r(76, eaves + 24, 34, 2, RED[1]);
    for (const [x, y] of [[84, 71], [93, 71], [102, 71], [84, 80], [93, 80], [102, 80]]) { r(x - 1, y, 3, 1, RED[1]); r(x, y - 1, 1, 3, RED[1]); for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) c.dot(x + a, y + b, '4a94c8'); c.dot(x, y, STRAW[3]); }
    // Two straw slopes that meet at the top.
    const slope = (s) => {
      for (let i = 0; i <= 62; i++) {
        const x = mid + s * i, y = 6 + i * 0.94, bundle = i % 8, thick = 17 + [0, 2, 3, 3, 3, 3, 2, 0][bundle];
        for (let k = 0; k < thick; k++) {
          let tone = bundle === 0 || bundle === 7 ? 1 : bundle < 4 ? 3 : 2;
          if (k < 2) tone = 4; else if (k === 9 || k === 10) tone = 1; else if (k === thick - 1) tone = 0;
          if (s > 0 && tone > 1) tone--;
          c.dot(x, y + k, STRAW[tone]);
        }
      }
    };
    slope(1); slope(-1);
    r(mid - 3, 3, 7, 20, STRAW[1]); r(mid - 2, 3, 3, 19, STRAW[3]); c.line(mid - 3, 6, mid - 8, 0, 2, WOOD[3]); c.line(mid + 2, 6, mid + 7, 0, 2, WOOD[3]);
  });
  prop('store-counter', 88, 34, (c, r) => {
    r(3, 13, 82, 19, WOOD[2]); for (const x of [3, 23, 43, 63]) { r(x + 1, 16, 18, 13, WOOD[1]); r(x + 2, 17, 16, 11, WOOD[2]); r(x + 2, 17, 16, 1, WOOD[3]); r(x + 9, 21, 3, 2, STRAW[4]); }
    r(1, 10, 86, 5, WOOD[3]); r(1, 10, 86, 1, WOOD[4]); r(1, 14, 86, 1, WOOD[0]);
    c.oval(14, 9, 9, 3, CREAM[0]); for (const [x, y, p] of [[9, 6, RED], [15, 5, ['a8701e', 'f0b43c', 'fff0a8']], [20, 7, RED]]) c.ball(x, y, 3, 3, p); r(6, 9, 17, 3, 'f6c0b0'); r(6, 11, 17, 1, RED[2]);
    r(64, 3, 18, 8, WOOD[2]); r(64, 3, 18, 1, WOOD[4]); r(64, 7, 18, 1, WOOD[0]); for (const x of [66, 71, 76]) { r(x, 1, 4, 3, STRAW[3]); r(x, 1, 2, 1, STRAW[4]); }
  });

  // ---- Plants ----
  /** One leaf along a curve, with a light rib and a jagged edge. */
  const leaf = (c, x0, y0, dx, dy, bend, wide, [low, high, rib]) => {
    const n = Math.ceil(Math.hypot(dx, dy) * 1.6);
    const at = (t) => [x0 + dx * t, y0 + dy * t + bend * t * t];
    for (let i = 0; i <= n; i++) {
      const t = i / n, [x, y] = at(t), w = wide * Math.sin(Math.PI * Math.min(1, t * 0.82 + 0.16)) - (Math.floor(i / 2) % 3 === 0 ? 1.5 : 0);
      for (let k = 0; k <= w; k++) { c.dot(x, y + k, low); if (k < w * 0.7) c.dot(x, y - k, high); }
    }
    for (let i = 0; i <= n * 0.92; i++) { const [x, y] = at(i / n); c.dot(x, y, rib); }
  };
  const palm = (height, reach) => (c, r) => {
    const mid = reach + 4, top = Math.round(reach * 0.72), bottom = height - 2;
    for (let y = top; y < bottom; y++) {
      const x = Math.round(mid - 2 + Math.sin((y - top) / (height * 0.36)) * 3), ring = (y - top) % 6, w = y > bottom - 5 ? 7 : 5;
      r(x, y, w, 1, ring === 5 ? WOOD[0] : WOOD[2]); r(x, y, 2, 1, ring === 5 ? WOOD[1] : WOOD[4]); r(x + w - 1, y, 1, 1, WOOD[1]);
    }
    const back = [LEAF[0], LEAF[1], LEAF[2]], middle = [LEAF[1], LEAF[2], LEAF[3]], front = [LEAF[1], LEAF[3], LEAF[4]], w = reach * 0.17;
    for (const [x, y, b, p] of [[-0.45, -0.75, 0.3, back], [0.45, -0.75, 0.3, back], [-0.62, 0.1, 0.72, back], [0.62, 0.1, 0.72, back], [-0.95, -0.42, 0.62, middle], [0.95, -0.42, 0.62, middle], [-0.85, -0.05, 0.78, front], [0.85, -0.05, 0.78, front], [-0.32, 0.12, 0.66, front], [0.34, 0.12, 0.66, middle]]) leaf(c, mid, top, x * reach, y * reach, b * reach, w, p);
    for (const [x, y] of [[-3, 3], [3, 3], [0, 5]]) c.ball(mid + x, top + y, 2.6, 2.6, [WOOD[0], WOOD[1], WOOD[3]]);
  };
  prop('big-palm', 88, 96, palm(96, 40));
  prop('small-palm', 56, 66, palm(66, 24));

  const fern = (c, x, y, size, p) => { for (const [dx, dy] of [[-0.55, -0.9], [0.55, -0.9], [0, -1.1], [-1, -0.45], [1, -0.45]]) leaf(c, x, y, dx * size, dy * size, size * 0.42, size * 0.17, p); };
  prop('fern', 28, 22, (c) => fern(c, 13.5, 18, 12, [LEAF[1], LEAF[2], LEAF[4]]));
  prop('fern2', 24, 20, (c) => fern(c, 11.5, 17, 10, [LEAF[0], LEAF[1], LEAF[3]]));
  const bloom = (c, x, y, [dark, main, light], middle = STRAW[3]) => {
    for (const [a, b] of [[0, -3], [3, -1], [2, 2], [-2, 2], [-3, -1]]) { c.rect(x + a - 1, y + b - 1, 3, 3, main); c.dot(x + a - 1, y + b - 1, light); c.dot(x + a + 1, y + b + 1, dark); }
    c.rect(x - 1, y - 1, 2, 2, middle); c.dot(x, y, CREAM[2]);
  };
  const flowers = (list) => (c) => { fern(c, 13, 20, 10, [LEAF[1], LEAF[2], LEAF[3]]); for (const [x, y, p] of list) bloom(c, x, y, p); };
  const PINK = ['c25a80', 'f59ab4', 'ffd8e0'], WHITE = ['c2bcd6', 'f6f2ff', 'ffffff'], ORANGE = ['c8552a', 'f58f42', 'ffc98a'], BLUE = ['3d62ae', '6f9ce6', 'b8d6ff'];
  prop('flowers-red', 28, 24, flowers([[8, 9, RED], [19, 7, RED], [15, 15, RED]]));
  prop('flowers-orange', 28, 24, flowers([[7, 12, ORANGE], [18, 8, ORANGE]]));
  prop('flowers-blue', 28, 24, flowers([[7, 10, BLUE], [16, 6, WHITE], [20, 14, BLUE]]));
  prop('flowers-mix', 28, 24, flowers([[8, 8, PINK], [19, 9, WHITE], [12, 15, PINK]]));

  prop('garden-bush', 68, 48, (c, r) => { // a fenced bed of vegetables
    r(4, 8, 60, 32, '6b4030'); for (let y = 12; y < 40; y += 10) { r(4, y + 4, 60, 2, '4e2d24'); r(4, y - 2, 60, 1, '8a5a40'); }
    for (let y = 16; y < 42; y += 10) for (let x = 11; x < 62; x += 11) { c.oval(x, y - 3, 5, 4, LEAF[1]); c.oval(x - 1, y - 4, 3.4, 2.8, LEAF[2]); r(x - 3, y - 6, 2, 2, LEAF[4]); r(x + 1, y - 5, 2, 1, LEAF[3]); if ((x + y) % 3 === 0) { r(x + 1, y - 2, 3, 3, RED[1]); c.dot(x + 1, y - 2, RED[2]); } }
    for (const y of [3, 39]) { pole(r, 1, y + 2, 66, 3); for (let x = 1; x < 66; x += 13) { r(x, y - 2, 4, 9, WOOD[2]); r(x, y - 2, 1, 9, WOOD[4]); r(x + 3, y - 2, 1, 9, WOOD[1]); r(x, y - 2, 4, 1, WOOD[4]); } }
    for (const x of [1, 64]) pole(r, x, 6, 3, 34);
  });

  // ---- Things ----
  prop('wood-fence', 32, 20, (c, r) => {
    for (const y of [6, 12]) { r(1, y, 30, 3, WOOD[2]); r(1, y, 30, 1, WOOD[4]); r(1, y + 2, 30, 1, WOOD[1]); }
    for (const x of [2, 13, 24]) { r(x, 2, 6, 17, WOOD[2]); r(x, 2, 2, 17, WOOD[4]); r(x + 5, 2, 1, 17, WOOD[1]); r(x + 1, 1, 4, 1, WOOD[4]); for (const y of [7, 13]) r(x, y, 6, 1, CREAM[0]); }
  });
  prop('stone-well', 44, 48, (c, r) => {
    c.oval(21.5, 35, 19, 11, STONE[0]); c.oval(21.5, 29, 19, 10, STONE[1]); c.oval(21.5, 28, 17.5, 8.5, STONE[2]); c.oval(21.5, 28, 14, 6.5, '23436a'); c.oval(21.5, 29.5, 11.5, 4.5, '3f86bd'); r(14, 28, 8, 1, '9ad4ee'); r(23, 31, 5, 1, '9ad4ee');
    for (const [x, y] of [[4, 34], [11, 38], [19, 40], [27, 39], [34, 36]]) { r(x, y - 1, 6, 4, STONE[1]); r(x, y - 1, 6, 1, STONE[3]); r(x, y + 3, 6, 1, STONE[0]); }
    for (const [x, y] of [[8, 21], [18, 19], [28, 20], [36, 24], [4, 26]]) r(x, y + 1, 4, 1, STONE[3]);
    for (const x of [4, 36]) pole(r, x, 8, 4, 24);
    pole(r, 2, 6, 40, 4); r(21, 10, 1, 10, CREAM[0]); r(18, 18, 7, 6, WOOD[2]); r(18, 18, 7, 1, WOOD[4]); r(18, 21, 7, 1, WOOD[0]);
  });
  prop('leaf-pot', 24, 30, (c, r) => { fern(c, 11.5, 17, 11, [LEAF[1], LEAF[2], LEAF[4]]); r(4, 16, 15, 3, CLAY[2]); r(4, 18, 15, 1, CLAY[0]); r(5, 19, 13, 7, CLAY[1]); r(6, 26, 11, 2, CLAY[0]); r(6, 19, 2, 7, CLAY[2]); r(15, 19, 3, 7, CLAY[0]); r(8, 22, 7, 1, CREAM[0]); });
  prop('notice', 32, 42, (c, r) => {
    for (const x of [5, 23]) pole(r, x, 10, 4, 30);
    r(3, 12, 26, 20, WOOD[1]); r(4, 13, 24, 18, WOOD[3]); r(4, 13, 24, 1, WOOD[4]);
    r(7, 16, 9, 12, CREAM[1]); r(8, 18, 6, 1, WOOD[2]); r(8, 20, 7, 1, WOOD[2]); r(8, 22, 5, 1, WOOD[2]); r(18, 17, 7, 9, CREAM[2]); r(19, 19, 5, 4, '5ea6d2'); r(11, 15, 1, 2, RED[1]); r(21, 16, 1, 2, RED[1]);
    for (let j = 0; j < 10; j++) { const w = 12 + j * 2; r(16 - Math.floor(w / 2), 2 + j, w, 1, STRAW[j === 9 ? 0 : j === 0 || j === 5 ? 4 : j === 4 ? 1 : 3]); if (j > 0 && j < 9) for (let x = 16 - w / 2 + 3; x < 16 + w / 2; x += 5) c.dot(x, 2 + j, STRAW[1]); }
  });
  const boat = ([dark, main, light]) => (c, r) => { // a bangka with outriggers, seen from above
    for (const x of [2, 35]) pole(r, x, 14, 3, 46);
    for (const y of [22, 48]) pole(r, 2, y, 36, 3);
    c.poly([[20, 1], [27, 12], [29, 30], [28, 54], [24, 68], [16, 68], [12, 54], [11, 30], [13, 12]], main);
    c.poly([[20, 1], [13, 12], [11, 30], [12, 54], [16, 68], [17, 68], [14, 54], [13, 30], [15, 12]], light); c.poly([[20, 1], [27, 12], [29, 30], [28, 54], [24, 68], [22, 68], [26, 54], [27, 30], [25, 12]], dark);
    c.poly([[20, 10], [24, 18], [25, 32], [24, 54], [22, 62], [18, 62], [16, 54], [15, 32], [16, 18]], WOOD[0]); c.poly([[20, 14], [23, 20], [23, 54], [21, 59], [18, 54], [17, 20]], WOOD[1]);
    for (const y of [24, 36, 50]) { r(15, y, 10, 4, WOOD[3]); r(15, y, 10, 1, WOOD[4]); r(15, y + 3, 10, 1, WOOD[0]); }
  };
  prop('boat-brown', 40, 72, boat([WOOD[1], WOOD[3], WOOD[4]]));
  prop('boat-red', 40, 72, boat(RED));

  prop('stone-face', 48, 42, (c, r) => { // the Nuno's mound, with a small door and mushrooms
    c.ball(23.5, 26, 21, 14, ['6b4030', '946040', 'bd8858']); c.ball(23.5, 18, 14, 14, ['6b4030', '946040', 'bd8858']);
    c.oval(23.5, 7, 9, 4, LEAF[1]); c.oval(22, 6, 7, 2.6, LEAF[3]); for (const x of [15, 20, 27, 31]) r(x, 8, 2, 4, LEAF[2]);
    c.oval(23.5, 29, 7, 9, WOOD[0]); r(17, 29, 14, 9, WOOD[0]); c.oval(23.5, 29, 5.5, 7.5, DARK); r(18, 29, 12, 9, DARK); r(20, 28, 2, 2, STRAW[4]); r(26, 28, 2, 2, STRAW[4]);
    for (const [x, y] of [[8, 34], [38, 32], [42, 36]]) { r(x - 1, y, 3, 5, CREAM[1]); c.oval(x, y - 1, 4, 3, RED[1]); c.dot(x - 2, y - 2, CREAM[2]); c.dot(x + 1, y - 1, CREAM[2]); }
    for (const x of [2, 14, 33]) { r(x, 38, 1, 2, LEAF[3]); r(x + 2, 36, 1, 4, LEAF[2]); r(x + 4, 38, 1, 2, LEAF[3]); }
  });
}
