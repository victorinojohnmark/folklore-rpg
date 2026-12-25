// Large scenery: trees, huts, the store and other things bigger than one tile.
import { canvas, seeded } from './canvas.mjs';

const LEAF = ['163f2c', '1f5c35', '2f7d43', '4a9c4a', '74bd55', 'a3d86a'];
const DARK_LEAF = ['12332f', '1a4a3a', '256549', '368056', '559c5e', '83bb6a'];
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

  const trunk = (c, x, top, bottom, width) => {
    c.rect(x - width / 2, top, width, bottom - top, BARK[1]);
    c.rect(x - width / 2 + 1, top, Math.ceil(width / 2), bottom - top, BARK[2]);
    c.rect(x - width / 2 + 1, top, 1, bottom - top, BARK[3]);
    for (let y = top + 2; y < bottom - 2; y += 4) c.rect(x - 1 + (y % 3), y, 1, 3, BARK[0]);
    c.line(x - width / 2, bottom - 3, x - width / 2 - 3, bottom - 1, 2, BARK[1]);
    c.line(x + width / 2 - 2, bottom - 3, x + width / 2 + 2, bottom - 1, 2, BARK[0]);
  };
  const tree = (colors, seed) => (_r, c) => {
    const rand = seeded(seed);
    trunk(c, 24, 34, 55, 8);
    c.leaves(13, 27, 11, 9, colors, rand);
    c.leaves(35, 27, 11, 9, colors, rand);
    c.leaves(24, 29, 13, 9, colors, rand);
    c.leaves(24, 15, 16, 13, colors, rand);
  };
  prop('tree1', 48, 56, tree(LEAF, 11));
  prop('tree2', 48, 56, tree(DARK_LEAF, 77));
  prop('tree3', 48, 60, (_r, c) => { // a balete, with hanging roots
    const rand = seeded(31);
    trunk(c, 24, 32, 59, 14);
    for (const [x, len] of [[12, 16], [16, 22], [33, 20], [37, 14]]) c.line(x, 32, x + 1, 32 + len, 1, BARK[2]);
    c.leaves(12, 24, 11, 10, DARK_LEAF, rand); c.leaves(36, 24, 11, 10, DARK_LEAF, rand);
    c.leaves(24, 27, 14, 8, DARK_LEAF, rand); c.leaves(24, 13, 17, 12, DARK_LEAF, rand);
  });

  // Mangroves stand on arching roots.
  const mangrove = (seed, flip) => (r, c) => {
    const rand = seeded(seed), wood = ['2c2422', '4d3d34', '7a6350'], X = (x) => (flip ? 55 - x : x);
    for (const [x, back] of [[8, 1], [16, 1], [40, 1], [48, 1], [12, 0], [22, 0], [35, 0], [45, 0]]) {
      for (let t = 0; t <= 1; t += 0.02) {
        const px = 28 + (x - 28) * Math.sin((t * Math.PI) / 2), py = 34 + 27 * t * t;
        c.rect(X(px), py, 2, 2, wood[back ? 0 : 1]); if (!back) c.dot(X(px), py, wood[2]);
      }
    }
    c.limb(X(28), 40, X(26), 24, 4, 3, wood);
    const green = ['0f2f33', '17443f', '22604e', '37805b', '5ba56c', '8fcf82'];
    c.leaves(X(14), 23, 12, 8, green, rand); c.leaves(X(41), 22, 12, 9, green, rand); c.leaves(X(28), 13, 17, 11, green, rand);
    for (const [x, len] of [[8, 9], [20, 6], [37, 8], [47, 10]]) { c.rect(X(x), 28, 1, len, '37805b'); c.dot(X(x), 28 + len, '8fcf82'); }
  };
  prop('mangrove1', 56, 62, mangrove(12, false));
  prop('mangrove2', 56, 62, mangrove(58, true));

  prop('palm', 64, 68, (r, c) => {
    for (let y = 24; y < 67; y++) {
      const x = Math.round(30 + Math.sin((y - 24) / 26) * 3);
      r(x, y, 6, 1, y % 5 === 0 ? BARK[0] : BARK[2]); r(x, y, 2, 1, y % 5 === 0 ? BARK[1] : BARK[3]); r(x + 5, y, 1, 1, BARK[1]);
    }
    r(28, 65, 10, 2, BARK[0]);
    const frond = (dx, dy, back) => {
      for (let t = 0; t <= 1; t += 0.02) {
        const x = 32 + dx * t, y = 22 + dy * t + 20 * t * t - 14 * t;
        const len = Math.round(7 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.1)));
        c.line(x, y, x - Math.sign(dx || 1) * 2, y + len, 1, back ? LEAF[1] : LEAF[2]);
        c.line(x, y, x - Math.sign(dx || 1), y - Math.round(len * 0.4), 1, back ? LEAF[2] : LEAF[3]);
        c.rect(Math.round(x), Math.round(y), 1, 1, back ? LEAF[3] : LEAF[5]);
      }
    };
    for (const [x, y] of [[-20, -12], [20, -12], [-6, -18], [8, -18]]) frond(x, y, true);
    for (const [x, y] of [[-30, -2], [30, -2], [-24, 8], [24, 8], [-10, 10], [12, 10]]) frond(x, y, false);
    for (const [x, y] of [[28, 26], [35, 27], [32, 29]]) { c.oval(x, y, 3, 3, BARK[1]); c.dot(x - 1, y - 1, BARK[3]); }
  });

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

  prop('banana', 40, 40, (r, c) => {
    r(18, 18, 5, 21, '8aa84e'); r(18, 18, 2, 21, 'bdd070'); r(17, 36, 7, 3, '6b7f3a');
    const leaf = (x, y, light) => {
      for (let t = 0; t <= 1; t += 0.03) {
        const px = 20 + (x - 20) * t, py = 19 + (y - 19) * t + 9 * t * t - 6 * t;
        const wide = 4.2 * Math.sin(Math.PI * Math.min(1, t + 0.08));
        c.oval(px, py, Math.max(1, wide * 0.7), Math.max(1, wide), light ? LEAF[3] : LEAF[2]);
      }
      for (let t = 0; t <= 0.95; t += 0.03) c.rect(Math.round(20 + (x - 20) * t), Math.round(19 + (y - 19) * t + 9 * t * t - 6 * t), 1, 1, LEAF[5]);
    };
    leaf(4, 6, false); leaf(36, 6, false); leaf(20, -2, false); leaf(2, 18, true); leaf(38, 18, true); leaf(12, 26, true);
    for (let y = 24; y < 31; y += 2) { r(23, y, 5, 2, 'f2d23d'); r(23, y + 1, 5, 1, 'c79a2a'); }
  });

  prop('bush', 24, 20, (r, c) => {
    c.leaves(11.5, 11, 10, 7, LEAF, seeded(14), 2.4);
    for (const [x, y, col] of [[6, 8, 'f06a72'], [14, 6, 'fff6e0'], [17, 12, 'f06a72'], [9, 13, 'ffd36a']]) { r(x, y - 1, 1, 3, col); r(x - 1, y, 3, 1, col); }
  });
  prop('pot', 16, 20, (r, c) => { c.oval(7.5, 13, 6.4, 5.5, '8f3f28'); c.oval(6.5, 12, 5, 4.4, 'b8593a'); c.oval(5, 10.5, 2, 2, 'e08a5e'); r(4, 4, 8, 4, '8f3f28'); r(3, 3, 10, 2, 'c96d48'); r(3, 14, 10, 1, 'e8c07a'); });
  prop('well', 32, 38, (r, c) => {
    c.oval(15.5, 29, 13, 8, '5b6270'); c.oval(15.5, 25, 13, 7, '8b93a3'); c.oval(15.5, 25, 10, 5, '27455e'); c.oval(14, 25.5, 7, 3, '2f8ccb'); r(9, 24, 5, 1, 'b9e6f7');
    for (const [x, y] of [[4, 31], [10, 34], [17, 35], [24, 32]]) { r(x, y, 4, 1, 'aeb6c4'); r(x + 1, y + 1, 4, 1, '434956'); }
    r(4, 8, 3, 18, BARK[1]); r(4, 8, 1, 18, BARK[3]); r(25, 8, 3, 18, BARK[1]); r(25, 8, 1, 18, BARK[3]);
    for (let i = 0; i < 9; i++) { r(15 - i * 1.7, 1 + i, 2 + i * 3.4, 1, i % 3 === 2 ? 'a87332' : 'd9a552'); }
    r(15, 10, 1, 9, 'e6d3a0'); r(13, 18, 6, 5, '7d5434'); r(13, 18, 6, 1, 'a07548');
  });
  prop('mound', 32, 28, (r, c) => {
    c.oval(15.5, 20, 14, 7.5, '5a3a24'); c.oval(15.5, 15, 11, 11, '7d5434'); c.oval(13, 12, 7, 8, 'a0703f'); c.oval(11, 9, 3, 3.5, 'c4925a');
    c.oval(16, 20, 4, 5, '1d1218'); r(13, 19, 2, 1, 'ffe15a'); r(17, 19, 2, 1, 'ffe15a');
    c.leaves(4, 23, 4, 3, LEAF, seeded(3), 1.6); c.leaves(27, 23, 4, 3, LEAF, seeded(5), 1.6);
    r(24, 9, 1, 4, 'f3ead6'); c.oval(24, 8, 2.6, 2, 'e8505b'); c.dot(23, 7, 'ffffff');
  });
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
  prop('boat', 48, 24, (r, c) => {
    c.oval(23.5, 11, 22, 8, BARK[1]); c.oval(23.5, 9.5, 21, 6, 'd9ab62'); c.oval(23.5, 10, 18, 4.5, '8f6238');
    r(12, 6, 3, 9, 'd9ab62'); r(31, 6, 3, 9, 'd9ab62'); r(4, 20, 40, 2, 'c4924e'); r(12, 14, 2, 7, BARK[2]); r(33, 14, 2, 7, BARK[2]);
    r(5, 13, 6, 1, 'd8393f'); r(36, 13, 6, 1, 'd8393f');
  });

  /** Nipa roof: rows of straw that get wider toward the bottom. */
  const nipa = (c, x, y, w, h, inset, seed, tones) => {
    const rand = seeded(seed);
    for (let j = 0; j < h; j++) {
      const cut = Math.round(inset * (1 - j / h));
      for (let i = cut; i < w - cut; i++) {
        const band = j % 9;
        const light = 1 - j / h * 0.5 - Math.abs(i - w * 0.4) / w * 0.5 + (rand() - 0.5) * 0.45;
        let t = Math.max(1, Math.min(4, Math.round(light * 4)));
        if (band === 8 || (band === 7 && rand() < 0.5)) t = 0;
        if (band === 0) t = Math.min(4, t + 1);
        c.dot(x + i, y + j, tones[t]);
      }
    }
    for (let i = 0; i < w; i += 2) c.rect(x + i, y + h, 1, 1 + Math.floor(rand() * 3), tones[1]);
    c.rect(x + inset - 2, y - 2, w - inset * 2 + 4, 4, tones[0]);
    c.rect(x + inset - 2, y - 2, w - inset * 2 + 4, 2, tones[3]);
    for (let i = x + inset; i < x + w - inset; i += 7) c.rect(i, y - 3, 2, 5, tones[1]);
  };
  const STRAW = ['7a4c22', 'a56f31', 'c78f42', 'e0ae5a', 'f3cd7f'];
  const RED_STRAW = ['6b3420', '93502c', 'b8713c', 'd49352', 'ecb877'];
  const capiz = (r, x, y) => {
    r(x, y, 19, 14, BARK[0]); r(x + 1, y + 1, 17, 12, BARK[2]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { r(x + 2 + i * 4, y + 2 + j * 4, 3, 3, (i + j) % 2 ? 'dff1ea' : 'b4dcd8'); r(x + 2 + i * 4, y + 2 + j * 4, 1, 1, 'ffffff'); }
    r(x - 1, y + 14, 21, 2, BARK[3]);
  };
  const hut = (tones, seed, extra) => (r, c) => { // 8 tiles wide; the door is on the 4th tile
    r(6, 56, 132, 34, 'b88548');
    for (let x = 6; x < 138; x += 4) { r(x, 56, 1, 34, '93642f'); r(x + 1, 56, 1, 34, 'd3a563'); }
    for (const y of [66, 78]) for (let x = 6; x < 138; x++) if (Math.floor(x / 4) % 2) r(x, y, 1, 2, 'd9b070');
    r(6, 56, 132, 6, '6f4a26'); // shadow under the roof
    for (const x of [6, 134]) { r(x, 56, 4, 40, BARK[1]); r(x, 56, 1, 40, BARK[3]); }
    r(4, 88, 136, 4, BARK[1]); r(4, 88, 136, 1, BARK[3]);
    for (const x of [10, 40, 98, 130]) { r(x, 92, 4, 6, BARK[0]); r(x, 92, 1, 6, BARK[2]); }
    r(14, 92, 116, 2, '2a1a1c');
    // Door and bamboo steps.
    r(54, 60, 20, 30, BARK[0]); r(56, 62, 16, 28, '4a2d1c'); r(56, 62, 7, 28, '7d5434'); r(57, 62, 1, 28, 'a07548'); r(61, 76, 1, 2, 'ffe15a');
    r(53, 90, 22, 3, 'd9ab62'); r(53, 93, 22, 1, BARK[1]); r(53, 95, 22, 2, 'c4924e'); r(53, 97, 22, 1, BARK[0]);
    capiz(r, 22, 66); capiz(r, 96, 66);
    extra?.(r, c);
    nipa(c, 0, 5, 144, 52, 22, seed, tones);
  };
  prop('hut1', 144, 100, hut(STRAW, 5, (r) => { r(84, 80, 8, 9, 'b8593a'); r(85, 79, 6, 2, 'e08a5e'); r(86, 74, 1, 6, LEAF[3]); r(89, 73, 1, 7, LEAF[4]); }));
  prop('hut2', 144, 100, hut(RED_STRAW, 9, (r) => { for (let x = 80; x < 94; x += 5) { r(x, 62, 1, 5, 'e6d3a0'); r(x - 1, 67, 3, 5, 'ffd36a'); r(x - 1, 66, 3, 1, 'd8393f'); } }));
  prop('hut3', 144, 100, hut(STRAW, 23, (r) => { r(80, 66, 12, 17, 'd8393f'); for (let y = 68; y < 82; y += 4) for (let x = 81; x < 91; x += 4) { r(x, y, 2, 2, 'ffd36a'); r(x + 1, y + 1, 2, 2, '34507c'); } r(79, 65, 14, 1, BARK[3]); }));

  // The store: roof and back wall. The counter is a separate piece, drawn in front of the seller.
  prop('stall', 96, 82, (r, c) => {
    r(6, 40, 84, 41, '6f4a26');
    for (let x = 6; x < 90; x += 4) r(x, 40, 1, 41, '58381d');
    r(12, 58, 30, 2, 'c4924e'); r(54, 58, 30, 2, 'c4924e');
    for (const [x, col] of [[14, 'e8505b'], [21, 'f2b63d'], [28, '4a9c4a'], [35, 'b8593a'], [56, '7a4aa0'], [63, 'f2d23d'], [70, 'e8752e'], [77, '4a9c4a']]) { r(x, 52, 5, 6, col); r(x, 52, 5, 1, 'fff1c9'); }
    for (const x of [4, 88]) { r(x, 36, 4, 45, BARK[1]); r(x, 36, 1, 45, BARK[3]); }
    nipa(c, 0, 5, 96, 26, 12, 17, STRAW);
    for (let x = 2; x < 94; x += 8) { r(x, 33, 8, 12, (x - 2) % 16 ? 'f6ead2' : 'd8393f'); r(x, 33, 8, 2, (x - 2) % 16 ? 'd9c9a8' : 'a02a34'); r(x + 1, 45, 6, 2, (x - 2) % 16 ? 'e6d6b4' : 'b5303a'); }
  });
  prop('counter', 84, 24, (r, c) => {
    r(1, 6, 82, 17, '8f6238'); for (let x = 1; x < 83; x += 6) { r(x, 8, 1, 15, '6b4528'); r(x + 1, 8, 1, 15, 'b07d48'); }
    r(0, 5, 84, 4, 'e0b46c'); r(0, 5, 84, 1, 'f7dca0'); r(0, 9, 84, 1, '58381d');
    for (const [x, col, hi] of [[6, 'e8505b', 'ffb0b0'], [60, 'f2b63d', 'fff1b8']]) { r(x, 3, 18, 3, BARK[2]); for (let i = 0; i < 4; i++) { c.oval(x + 3 + i * 4, 2.5, 2, 2, col); c.dot(x + 2 + i * 4, 2, hi); } }
    for (let i = 0; i < 3; i++) { c.oval(33 + i * 7, 4, 3.2, 2, 'e8bd6d'); r(31 + i * 7, 3, 3, 1, 'fbe3a8'); }
  });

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
