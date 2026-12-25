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
};
