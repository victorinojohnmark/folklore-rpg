// Small scenery: bamboo, pots, rocks, crystals, signs and fire.
import { canvas, seeded } from './canvas.mjs';

const LEAF = ['163f2c', '1f5c35', '2f7d43', '4a9c4a', '74bd55', 'a3d86a'];
const BARK = ['3a2418', '5a3a24', '7d5434', 'a07548'];
const INK = '1d1626';

export function drawProps(out) {
  const prop = (name, w, h, draw, outline = true) => {
    const img = canvas(w, h);
    const c = img.cell(0, 0, w, h);
    draw(c.rect, c);
    if (outline) c.outline(INK);
    img.save(out(name));
  };

  prop('bamboo', 32, 52, (_r, c) => {
    const rand = seeded(8);
    for (const [x, top, lean] of [[5, 12, -2], [11, 4, -1], [17, 7, 1], [23, 2, 2], [27, 14, 3]]) {
      for (let y = top; y < 51; y++) {
        const sx = Math.round(x + (lean * (51 - y)) / 40);
        const joint = (y - top) % 9 === 0;
        c.rect(sx, y, 3, 1, joint ? '4f7a2c' : '8ab843'); c.dot(sx, y, joint ? '6f9c38' : 'c3dd72'); c.dot(sx + 2, y, '5f8c34');
      }
    }
    for (let i = 0; i < 30; i++) {
      const x = 2 + rand() * 26, y = 2 + rand() * 24, d = rand() < 0.5 ? -1 : 1;
      c.line(x, y, x + d * 5, y + 3, 1, LEAF[2 + Math.floor(rand() * 3)]); c.line(x, y + 1, x + d * 3, y + 3, 1, LEAF[1]);
    }
  });
  prop('pot', 16, 20, (r, c) => { c.oval(7.5, 13, 6.4, 5.5, '8f3f28'); c.oval(6.5, 12, 5, 4.4, 'b8593a'); c.oval(5, 10.5, 2, 2, 'e08a5e'); r(4, 4, 8, 4, '8f3f28'); r(3, 3, 10, 2, 'c96d48'); r(3, 14, 10, 1, 'e8c07a'); });
  prop('rock', 20, 18, (_r, c) => { c.oval(9.5, 10, 8.5, 6.5, '453a5e'); c.oval(8.5, 8, 7, 5, '6a5c8c'); c.oval(6.5, 6, 3.5, 2.2, '9486b8'); c.line(11, 7, 13, 11, 1, '453a5e'); });
  prop('crystal', 24, 28, (_r, c) => {
    for (const [x, top, lean, w] of [[4, 13, -2, 5], [15, 10, 3, 5], [9, 2, 0, 7]]) {
      for (let y = top; y < 27; y++) {
        const k = Math.min(1, (y - top + 1) / 5), ww = Math.max(1, Math.round(w * k)), sx = Math.round(x + (w - ww) / 2 + (lean * (27 - y)) / 14);
        c.rect(sx, y, ww, 1, '6d5be0'); c.rect(sx, y, Math.ceil(ww / 2), 1, 'a596ff'); c.dot(sx, y, 'e6e0ff');
      }
    }
  });
  prop('campfire', 24, 26, (r, c) => {
    for (const [x, y] of [[4, 21], [9, 23], [15, 23], [19, 21]]) { c.oval(x, y, 2.6, 1.8, '6d7480'); c.dot(x - 1, y - 1, 'aeb6c4'); }
    c.line(5, 20, 16, 17, 3, BARK[1]); c.line(16, 20, 6, 17, 3, BARK[2]);
  });
  prop('sign', 24, 26, (r) => { r(10, 13, 4, 12, BARK[1]); r(10, 13, 1, 12, BARK[3]); r(2, 3, 20, 11, BARK[1]); r(3, 4, 18, 9, 'd6a662'); r(3, 4, 18, 1, 'f0cc8c'); r(6, 7, 12, 1, BARK[1]); r(6, 10, 8, 1, BARK[1]); });

  // Moving flames, 4 frames.
  const fire = canvas(16 * 4, 20);
  for (let f = 0; f < 4; f++) {
    const c = fire.cell(f * 16, 0, 16, 20), s = [0, 1, 0, -1][f], tall = [0, 1, 2, 1][f];
    c.oval(7.5, 14, 5, 5, 'd8482e'); c.oval(7.5 + s, 9 - tall / 2, 3.5, 6, 'd8482e');
    c.oval(7.5, 14.5, 3.8, 4, 'f58a35'); c.oval(7.5 + s, 10.5 - tall / 2, 2.4, 4.5, 'f58a35');
    c.oval(7.5, 15.5, 2.4, 2.8, 'ffe27a'); c.dot(4 - s, 4 + f, 'f58a35'); c.dot(11 + s, 2 + ((f * 2) % 5), 'ffd36a');
  }
  fire.save(out('fire'));
}
