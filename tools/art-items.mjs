// Item pictures drawn at 32x32. All original drawings, lit from the top left like the rest of the art.
import { canvas, seeded } from './canvas.mjs';

const INK = '2a1d2b';
/** Draws one part on its own sheet and outlines it, so parts stay readable where they overlap. */
function part(c, draw, ink = INK) {
  const sheet = canvas(32, 32), t = sheet.cell(0, 0, 32, 32);
  draw(t);
  t.outline(ink);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const k = (y * 32 + x) * 4;
    if (sheet.px[k + 3]) c.dot(x, y, sheet.px.subarray(k, k + 3).toString('hex'));
  }
}
const leaf = (c, x0, y0, x1, y1, wide) => part(c, (t) => {
  const n = 40, dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  for (let i = 0; i <= n; i++) {
    const s = i / n, w = wide * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.08));
    for (let k = -w; k <= w; k += 0.5) t.dot(x0 + dx * s - (dy / len) * k, y0 + dy * s + (dx / len) * k, k < -0.4 ? '9bd455' : k > 0.6 ? '2f7a3c' : '55a644');
  }
}, '16402f');

/** A folded cloth with a fringe. `color` paints each spot of the pattern. */
function folded(c, color, edge) {
  part(c, (t) => { for (let x = 5; x < 28; x += 2) t.rect(x, 26, 1, 4, edge); });
  part(c, (t) => { for (let y = 5; y < 27; y++) for (let x = 4; x < 28; x++) t.dot(x, y, color(x, y)); t.rect(4, 5, 24, 2, edge); t.rect(4, 25, 24, 2, edge); });
}

export const ITEM_ART = {
  bamboo(c) {
    const stalk = (x0, y0, x1, y1, r) => part(c, (t) => {
      const n = 80, len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
      for (let i = 0; i <= n; i++) {
        const s = i / n, joint = Math.abs(((s * len + 3) % 9) - 4.5) < 0.8;
        for (let k = -r; k <= r; k += 0.4) t.dot(x0 + (x1 - x0) * s + nx * k, y0 + (y1 - y0) * s + ny * k, joint ? (k < 0 ? '5f9438' : '3c6b2c') : k < -r * 0.45 ? 'd2ec86' : k < r * 0.35 ? '93c44c' : '5f9438');
      }
      t.oval(x1, y1, r * 0.85, r * 0.85, 'e9f0b4'); t.oval(x1, y1, r * 0.45, r * 0.45, '5d6b34'); // the cut end
    }, '1f3f26');
    stalk(11, 28, 27, 12, 2.6); stalk(5, 25, 21, 7, 3.2);
    leaf(c, 12, 15, 3, 9, 2); leaf(c, 13, 14, 8, 4, 1.8);
  },
  coconut(c) {
    const rand = seeded(4);
    part(c, (t) => { // whole nut behind
      t.ball(18.5, 12.5, 10.5, 10, ['4a2b20', '7a4a2e', 'a87142']);
      for (let i = 0; i < 34; i++) { const a = rand() * 6.28, d = Math.sqrt(rand()) * 8.5, x = 18.5 + Math.cos(a) * d, y = 12.5 + Math.sin(a) * d; t.line(x, y, x + 1, y + 2, 1, rand() < 0.5 ? '5c3524' : '94603a'); }
      for (const [x, y] of [[21, 7], [25, 9], [21, 11]]) t.oval(x, y, 1.1, 1.3, '2a1712');
    });
    part(c, (t) => { // open half in front
      t.ball(12, 21, 10, 9, ['4a2b20', '7a4a2e', '94603a']);
      t.oval(12.5, 20, 8.6, 6.8, 'd9cfc0'); t.oval(12.2, 19.6, 8, 6.2, 'fffaf0');
      t.oval(12.8, 20.8, 5.6, 4, 'c5d6da'); t.oval(12.8, 21.4, 4.8, 3.1, 'e4f1f2'); t.rect(10, 20, 3, 1, 'ffffff');
    });
  },
  pandesal(c) {
    const rand = seeded(9);
    const roll = (x, y, rx, ry) => part(c, (t) => {
      t.ball(x, y, rx, ry, ['a8632c', 'd9964a', 'f3c67c']);
      t.oval(x - rx * 0.3, y - ry * 0.45, rx * 0.3, ry * 0.2, 'ffe3a8');
      t.line(x - rx * 0.6, y + ry * 0.05, x + rx * 0.55, y - ry * 0.12, 1, 'b97236'); // the split on top
      for (let i = 0; i < 12; i++) t.dot(x + (rand() - 0.5) * rx * 1.5, y - rand() * ry * 0.7, 'fff0cc'); // crumbs
    }, '4a2618');
    roll(16, 10, 8.5, 6.5); roll(9, 20, 8.2, 6.8); roll(22.5, 21, 8.4, 6.8);
  },
  sinigang(c) {
    part(c, (t) => { // clay bowl
      for (let j = 0; j < 14; j++) { const w = 14.5 * Math.sqrt(1 - (j / 15.5) ** 2); for (let x = -w; x <= w; x++) t.dot(16 + x, 16 + j, x < -w * 0.55 ? 'd98455' : x > w * 0.5 ? '7a3a28' : 'b45c38'); }
      t.rect(10, 29, 12, 2, '7a3a28');
      for (let x = 5; x < 27; x += 4) { t.rect(x, 21, 2, 1, 'f0c890'); t.dot(x + 2, 22, 'f0c890'); }
      t.oval(16, 15.5, 15, 6.4, 'e39a68'); t.oval(16, 15.8, 13, 5, '7a3a28');
      t.oval(16, 16.2, 12.4, 4.4, 'd9a03c'); t.oval(14, 15.6, 8, 2.6, 'f0c65c');
    });
    part(c, (t) => { t.oval(9, 14.5, 3, 2.4, 'e0483e'); t.oval(8.4, 13.8, 1.6, 1.1, 'ff8f74'); }, '6e1f28'); // tomato
    part(c, (t) => { t.oval(22.5, 14.5, 3.4, 2.4, 'd8d2c4'); t.oval(22, 14, 2.6, 1.7, 'fffdf4'); }, '6e5a50'); // radish
    part(c, (t) => { t.line(13, 16, 17, 13, 2, 'f08a5a'); t.line(17, 13, 19, 15, 2, 'f08a5a'); t.dot(14, 15, 'ffd0b0'); t.dot(17, 13, 'ffd0b0'); }, '8a3424'); // shrimp
    leaf(c, 14, 14, 11, 7, 2); leaf(c, 18, 13, 22, 7, 2);
    for (const [x, y] of [[15, 2], [26, 3]]) { c.rect(x, y, 1, 2, 'f4f0ea'); c.rect(x + 1, y + 2, 1, 2, 'f4f0ea'); c.rect(x, y + 4, 1, 2, 'd5cfd6'); } // steam
  },
  iron(c) {
    const lump = (points, top, side) => part(c, (t) => { t.poly(points, '666f80'); t.poly(top, 'a9b3c3'); t.poly(side, '414858'); });
    lump([[9, 5], [18, 2], [25, 7], [26, 15], [9, 17], [6, 11]], [[9, 5], [18, 2], [21, 6], [12, 10], [6, 11]], [[21, 6], [25, 7], [26, 15], [20, 16]]);
    lump([[3, 17], [11, 13], [18, 17], [18, 27], [6, 28], [2, 23]], [[3, 17], [11, 13], [15, 17], [7, 20]], [[15, 17], [18, 17], [18, 27], [13, 28]]);
    lump([[17, 18], [24, 14], [30, 19], [29, 28], [18, 28], [15, 24]], [[17, 18], [24, 14], [27, 18], [20, 21]], [[27, 18], [30, 19], [29, 28], [25, 28]]);
    for (const [x, y, w] of [[13, 11, 4], [16, 12, 3], [6, 22, 3], [9, 24, 3], [20, 23, 3], [21, 25, 3]]) { c.rect(x, y, w, 2, 'c4693a'); c.rect(x, y, w - 1, 1, 'f0a060'); } // rust-red ore
    for (const [x, y] of [[13, 4], [8, 16], [22, 17]]) { c.rect(x, y, 3, 1, 'eef3fa'); c.dot(x, y + 1, 'eef3fa'); }
  },
  // ---- Charms and things from the night market ----
  tagabulag(c) { // a closed eye on a dark stone
    part(c, (t) => { t.line(9, 2, 15, 9, 1, 'c9a24a'); t.line(22, 2, 16, 9, 1, 'c9a24a'); });
    part(c, (t) => t.ball(15.5, 18.5, 10, 9.6, ['241c44', '43387a', '7a6cc0']));
    part(c, (t) => { for (let x = -6; x <= 6; x++) t.rect(15 + x, Math.round(18 + 3 * (1 - (x * x) / 36)), 1, 2, 'f3e6b8'); for (const x of [-5, -2, 2, 5]) t.line(15 + x, 21, 15 + x * 1.3, 25, 1, 'f3e6b8'); }, '1a1433');
  },
  tagaliwas(c) { // a white feather tied with red thread
    part(c, (t) => { for (let i = 0; i <= 60; i++) { const s = i / 60, w = 5.4 * Math.sin(Math.PI * Math.min(1, s * 0.85 + 0.12)), x = 9 + s * 15, y = 26 - s * 23; for (let k = -w; k <= w; k += 0.5) if ((i + Math.round(k)) % 13) t.dot(x + k * 0.84, y + k * 0.55, k < -1 ? 'ffffff' : k > 2 ? '9fb4d8' : 'd8e4f6'); } });
    c.line(7, 29, 23, 4, 1, '7c90b8');
    part(c, (t) => { t.rect(7, 23, 7, 3, 'd8393f'); t.rect(7, 23, 7, 1, 'f58a72'); t.line(8, 26, 4, 30, 1, 'd8393f'); });
  },
  kabal(c) { // a bronze plate with old marks
    part(c, (t) => { t.line(9, 1, 14, 7, 1, 'c9a24a'); t.line(22, 1, 17, 7, 1, 'c9a24a'); });
    part(c, (t) => { t.poly([[5, 9], [15.5, 6], [26, 9], [25, 20], [15.5, 30], [6, 20]], 'a8642c'); t.poly([[7, 10], [15.5, 8], [15.5, 27], [8, 19]], 'e0984a'); t.line(7, 10, 15, 8, 1, 'ffd79a'); });
    for (const [a, b, d, e] of [[15, 11, 15, 24], [11, 14, 20, 14], [12, 18, 19, 18], [13, 22, 18, 22]]) c.line(a, b, d, e, 1, '5a2c14');
  },
  bayong(c) { // a woven bag
    part(c, (t) => { t.oval(15.5, 11, 8, 8, '8f552b'); t.oval(15.5, 11.6, 5.6, 5.8, '000000'); }, null);
    for (let y = 4; y < 18; y++) for (let x = 9; x < 23; x++) if (((x - 15.5) / 5.6) ** 2 + ((y - 11.6) / 5.8) ** 2 < 1) c.dot(x, y, '3a2030');
    part(c, (t) => { for (let y = 12; y < 30; y++) for (let x = 4; x < 28; x++) t.dot(x, y, ((x >> 1) + (y >> 1)) % 2 ? (x < 11 ? 'ffe0a0' : 'e6c37c') : y > 17 && y < 24 ? 'b43240' : 'a87838'); t.rect(4, 12, 24, 2, '8f552b'); t.rect(4, 12, 24, 1, 'd89b4a'); });
  },
  fireflyMap(c) { // an open map with three glowing lights
    part(c, (t) => { t.poly([[3, 7], [11, 4], [20, 7], [28, 4], [28, 25], [20, 28], [11, 25], [3, 28]], 'e6c37c'); t.poly([[11, 4], [20, 7], [20, 28], [11, 25]], 'cda45c'); t.line(4, 8, 11, 5, 1, 'fff6d6'); t.line(20, 7, 27, 5, 1, 'fff6d6'); });
    c.line(7, 21, 14, 14, 1, '6e4030'); c.line(14, 14, 17, 20, 1, '6e4030'); c.line(17, 20, 24, 11, 1, '6e4030');
    for (const [x, y] of [[7, 21], [15, 15], [24, 11]]) { c.oval(x, y, 3, 3, '9ad84c'); c.oval(x, y, 1.8, 1.8, 'eaff9c'); c.dot(x, y, 'ffffff'); }
  },
  // ---- From the burrows ----
  starIron(c) { // a dark stone with a bright star inside
    part(c, (t) => { t.poly([[6, 14], [13, 5], [23, 7], [28, 17], [22, 27], [10, 27], [4, 21]], '3a4468'); t.poly([[6, 14], [13, 5], [17, 13], [11, 20]], '6a7cae'); t.poly([[13, 5], [23, 7], [17, 13]], '93a8d8'); t.poly([[22, 27], [28, 17], [20, 19]], '262c4a'); }, '14142c');
    c.line(17, 8, 17, 24, 1, '8ff0ff'); c.line(9, 16, 25, 16, 1, '8ff0ff'); c.oval(17, 16, 4, 4, '8ff0ff'); c.oval(17, 16, 2.4, 2.4, 'ffffff');
    for (const [x, y] of [[4, 6], [27, 4], [29, 27]]) { c.rect(x - 1, y, 3, 1, 'cff8ff'); c.rect(x, y - 1, 1, 3, 'cff8ff'); }
  },
  wildHoney(c) { // honeycomb with a slow drop
    for (const [x, y] of [[10, 9], [21, 9], [5, 18], [15.5, 18], [26, 18], [10, 27], [21, 27]]) part(c, (t) => { t.poly([[x - 4.6, y - 2.4], [x, y - 5.4], [x + 4.6, y - 2.4], [x + 4.6, y + 2.6], [x, y + 5.2], [x - 4.6, y + 2.6]], 'e8962c'); t.oval(x, y, 2.8, 3, y > 20 ? 'b45f1c' : 'ffcf4a'); t.dot(x - 1, y - 2, 'fff3b0'); }, '6a3412');
  },
  // ---- From the cloud village ----
  abaca(c) { // long pale fiber
    part(c, (t) => { // two loops of thread, tied in the middle
      for (const side of [-1, 1]) for (let i = 0; i < 6; i++) for (let k = 0; k <= 60; k++) {
        const a = (k / 60) * Math.PI * 2, wide = 6.6 - i * 0.75, tall = 9 - i * 1.15;
        t.dot(15.5 + side * (6.6 - Math.cos(a) * wide), 16 + Math.sin(a) * tall, ['c9a865', 'fff4cf', 'dcc080', 'ecd9a0', 'b08c4c', 'f6e6b4'][i]);
      }
    });
    part(c, (t) => { t.rect(13, 12, 6, 9, '2f6aa8'); t.rect(13, 12, 6, 1, 'a8dcf6'); t.rect(13, 16, 6, 1, '1f3a68'); });
  },
  binakol(c) { // black and white squares that seem to turn
    folded(c, (x, y) => { const far = (v) => Math.sign(v) * Math.sqrt(Math.abs(v)) * 2.1; return (Math.floor(far(x - 15.5)) + Math.floor(far(y - 16))) & 1 ? 'f4f0ea' : '252a4c'; }, 'b43240');
  },
  cloudCloth(c) { // soft white and sky blue
    folded(c, (x, y) => { const at = (y + Math.round(Math.sin(x / 2.6) * 1.6)) % 8; return at < 3 ? 'ffffff' : at < 5 ? 'a8dcf6' : at < 6 ? '57a6dc' : 'e4eefa'; }, '2f6aa8');
  },
  terraceCloth(c) { // green steps, like the rice fields
    folded(c, (x, y) => { const step = (y + (Math.floor(x / 4) % 2) * 2) % 9; return step < 1 ? 'ffe08a' : step < 5 ? '469a45' : step < 6 ? '185643' : '7cc04b'; }, 'd89b4a');
  },
  fluteItem(c) { // a bamboo flute with a red thread
    part(c, (t) => { t.limb(5, 27, 27, 5, 3, 2.6, ['8a6a2c', 'd8b45c', 'ffe9a4']); });
    for (const [x, y] of [[12, 20], [15, 17], [18, 14], [21, 11]]) { c.oval(x, y, 1.6, 1.6, '4a2a18'); c.dot(x - 1, y - 1, '6e4030'); }
    c.line(7, 23, 10, 26, 1, '6e8a3c'); c.line(23, 7, 26, 10, 1, '6e8a3c');
    part(c, (t) => { t.line(8, 22, 12, 26, 2, 'd8393f'); t.line(11, 26, 13, 30, 1, 'd8393f'); t.line(10, 26, 9, 30, 1, 'f58a72'); });
  },
  kalamay(c) { // sticky brown cake on a banana leaf
    leaf(c, 2, 25, 30, 21, 6);
    part(c, (t) => { t.oval(16, 19, 11, 6.4, '6e3418'); t.oval(16, 15, 11, 6.4, '9c5224'); t.oval(15, 14, 9, 4.8, 'c4783a'); t.oval(13, 12.6, 4, 1.6, 'f0b46a'); });
    part(c, (t) => { t.poly([[11, 12], [17, 10], [22, 13], [21, 19], [19, 15], [16, 20], [14, 15]], 'ffc23c'); t.line(12, 12, 17, 11, 1, 'fff3b0'); }, null);
  },
};
