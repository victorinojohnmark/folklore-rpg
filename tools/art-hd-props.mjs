// Trees, huts and the store at full size, in the style of docs/concept.png.
// They replace the simpler ones from art-props.mjs. Sizes are twice the size used in the game.
import { canvas, seeded } from './canvas.mjs';

const INK = '1a1420';
const LEAF = ['123421', '1d5130', '2f7434', '4c9a3a', '78bf45', 'b4e063'];
const DEEP = ['0e2a26', '15423a', '1f5e42', '34804a', '56a251', '8fca62'];
const SWAMP = ['0b2429', '123a3d', '1b554a', '2e7657', '51996a', '8acb88'];
const BARK = ['2c1a14', '4f321f', '7a5030', 'a4733f', 'c99a5c'];
const STRAW = ['5e3a1c', '93622a', 'bf873a', 'dcab54', 'f3d07f', 'ffe9ae'];
const RED = ['55291b', '87462a', 'b06a3a', 'cf8f50', 'e8b873', 'fbdba0'];

/** A round mass of small leaves, light at the top left and dark below. */
function foliage(c, x, y, rx, ry, p, rand, size = 5) {
  c.oval(x, y, rx, ry, p[0]);
  const count = Math.round((rx * ry) / (size * 1.5));
  const tufts = Array.from({ length: count }, () => { const a = rand() * Math.PI * 2, d = Math.sqrt(rand()); return [x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d]; }).sort((a, b) => a[1] - b[1]);
  for (const [tx, ty] of tufts) {
    const lit = 0.52 - (ty - y) / ry / 2.1 - (tx - x) / rx / 4.5 + (rand() - 0.5) * 0.3;
    const k = Math.max(1, Math.min(p.length - 1, Math.floor(lit * p.length)));
    for (const [dx, dy] of [[-1, 0.5], [-0.65, 0.95], [0, 1.1], [0.65, 0.95], [1, 0.5]]) { // five leaves hang from each point
      c.line(tx, ty + 1, tx + dx * size, ty + dy * size + 1, 2, p[k - 1]);
      c.line(tx, ty, tx + dx * size * 0.85, ty + dy * size * 0.8, 1, p[k]);
    }
    if (k > 3) c.rect(tx - 1, ty, 3, 1, p[Math.min(5, k + 1)]);
  }
}

function trunk(c, x, top, bottom, w, rand) {
  for (let y = top; y < bottom; y++) {
    const flare = Math.max(0, y - bottom + 14) ** 1.5 / 6, half = w / 2 + flare;
    for (let i = -half; i < half; i++) {
      const t = (i + half) / (half * 2), g = Math.sin(i * 1.7 + Math.sin(y / 7) * 1.5);
      c.dot(x + i, y, BARK[t < 0.12 ? 3 : g > 0.72 ? 0 : t > 0.72 ? 1 : t < 0.4 && g < -0.6 ? 4 : 2]);
    }
  }
  for (let i = 0; i < 3; i++) c.line(x - w / 2 + rand() * w, top + rand() * (bottom - top - 16), x - w / 2 + rand() * w, top + 12, 1, BARK[0]);
}

export function drawHdProps(out) {
  const prop = (name, w, h, draw) => {
    const img = canvas(w, h, { hd: true }), c = img.cell(0, 0, w, h);
    draw(c, c.rect);
    c.outline(INK);
    img.save(out(name));
  };

  const tree = (p, seed) => (c) => {
    const rand = seeded(seed);
    trunk(c, 48, 66, 111, 15, rand);
    foliage(c, 25, 54, 22, 18, p, rand); foliage(c, 71, 54, 22, 18, p, rand); foliage(c, 48, 60, 27, 17, p, rand); foliage(c, 48, 30, 34, 27, p, rand);
  };
  prop('tree1', 96, 112, tree(LEAF, 11));
  prop('tree2', 96, 112, tree(DEEP, 77));
  prop('tree3', 96, 120, (c) => { // a balete, with hanging roots
    const rand = seeded(31);
    trunk(c, 48, 60, 119, 28, rand);
    for (const [x, len] of [[20, 34], [27, 44], [33, 50], [64, 48], [70, 38], [77, 28]]) { c.line(x, 62, x + 2, 62 + len, 2, BARK[1]); c.line(x, 62, x + 2, 62 + len, 1, BARK[3]); }
    foliage(c, 24, 48, 22, 20, DEEP, rand); foliage(c, 72, 48, 22, 20, DEEP, rand); foliage(c, 48, 55, 29, 16, DEEP, rand); foliage(c, 48, 27, 36, 25, DEEP, rand);
  });

  const mangrove = (seed, flip) => (c) => {
    const rand = seeded(seed), X = (x) => (flip ? 111 - x : x), wood = ['2b2220', '56433a', '8b7360'];
    for (const [x, back] of [[14, 1], [30, 1], [80, 1], [98, 1], [22, 0], [42, 0], [70, 0], [90, 0]]) {
      for (let t = 0; t <= 1; t += 0.008) { const px = 56 + (x - 56) * Math.sin((t * Math.PI) / 2), py = 66 + 56 * t * t; c.oval(X(px), py, back ? 1.6 : 2.4, 2, back ? '2b2220' : wood[1]); if (!back) c.dot(X(px) - 1, py - 1, wood[2]); }
    }
    c.limb(X(56), 80, X(52), 46, 8, 6, wood);
    foliage(c, X(28), 46, 24, 17, SWAMP, rand); foliage(c, X(83), 44, 24, 18, SWAMP, rand); foliage(c, X(56), 27, 35, 24, SWAMP, rand);
    for (const [x, len] of [[14, 20], [24, 13], [42, 16], [74, 18], [88, 13], [98, 22]]) { c.line(X(x), 56, X(x), 56 + len, 1, SWAMP[3]); for (let y = 58; y < 56 + len; y += 4) c.rect(X(x) - 1, y, 3, 1, SWAMP[4]); }
  };
  prop('mangrove1', 112, 124, mangrove(12, false));
  prop('mangrove2', 112, 124, mangrove(58, true));

  prop('palm', 128, 136, (c) => {
    for (let y = 46; y < 134; y++) {
      const x = 62 + Math.sin((y - 46) / 52) * 7, w = 5 + Math.max(0, y - 122) / 3, ring = y % 8;
      for (let i = -w; i <= w; i++) c.dot(x + i, y, BARK[ring === 0 ? 0 : ring === 1 ? 4 : i < -w * 0.4 ? 3 : i > w * 0.45 ? 1 : 2]);
    }
    const frond = (dx, dy, p) => {
      const at = (t) => [63 + dx * t, 44 + dy * t + 42 * t * t - 30 * t];
      for (let t = 0.08; t <= 1; t += 0.035) {
        const [x, y] = at(t), len = 16 * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.14)), way = Math.sign(dx) || 1;
        c.line(x, y, x + way * len * 0.35, y + len, 2, p[0]); c.line(x, y, x + way * len * 0.3, y + len * 0.88, 1, p[1]);
        c.line(x, y, x + way * len * 0.75, y - len * 0.3, 2, p[1]); c.line(x, y, x + way * len * 0.7, y - len * 0.32, 1, p[2]);
      }
      for (let t = 0; t <= 1; t += 0.01) { const [x, y] = at(t); c.dot(x, y, p[3]); }
    };
    const back = [LEAF[0], LEAF[1], LEAF[2], LEAF[3]], front = [LEAF[1], LEAF[3], LEAF[4], LEAF[5]], mid = [LEAF[1], LEAF[2], LEAF[3], LEAF[4]];
    for (const [x, y] of [[-34, -26], [34, -26], [-10, -34], [14, -34]]) frond(x, y, back);
    for (const [x, y] of [[-46, 14], [46, 14]]) frond(x, y, mid);
    for (const [x, y] of [[-52, -6], [52, -6], [-22, 18], [24, 18]]) frond(x, y, front);
    for (const [x, y] of [[56, 50], [70, 51], [63, 56]]) c.ball(x, y, 6, 6, ['3a2215', '6b4426', 'a8743f']);
  });

  prop('banana', 80, 80, (c) => {
    c.limb(41, 44, 41, 76, 5, 6, ['5c6e2f', '93ad4c', 'cbdc80']); for (let y = 50; y < 76; y += 6) c.line(37, y, 44, y + 2, 1, '6f8238');
    const leaf = (x, y, p) => {
      const at = (t) => [40 + (x - 40) * t, 40 + (y - 40) * t + 20 * t * t - 14 * t];
      for (let t = 0.05; t <= 1; t += 0.012) {
        const [px, py] = at(t), wide = 9 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08)), notch = Math.floor(t * 40) % 7 === 0 ? 0.6 : 1;
        c.rect(px, py - wide * 0.55 * notch, 2, wide * 0.55 * notch, p[2]); c.rect(px, py, 2, wide * notch, p[1]);
        if (Math.floor(t * 80) % 5 === 0) c.line(px, py - wide * 0.4, px + 1, py + wide * 0.7, 1, p[0]);
      }
      for (let t = 0; t <= 1; t += 0.01) { const [px, py] = at(t); c.dot(px, py, p[3]); }
    };
    const back = [LEAF[1], LEAF[2], LEAF[3], LEAF[4]], front = [LEAF[2], LEAF[3], LEAF[4], LEAF[5]];
    leaf(14, 8, back); leaf(66, 8, back); leaf(30, 0, back); leaf(52, 0, back); leaf(4, 34, front); leaf(76, 34, front); leaf(22, 50, front);
    for (let y = 48; y < 64; y += 5) for (const x of [47, 51, 55]) { c.rect(x, y, 3, 5, 'c79a2a'); c.rect(x, y, 2, 4, 'f7da4e'); }
  });

  prop('bush', 48, 40, (c) => {
    foliage(c, 23, 23, 20, 14, LEAF, seeded(14), 4);
    for (const [x, y, col] of [[11, 17, 'f2606a'], [27, 12, 'fff6e0'], [35, 24, 'f2606a'], [18, 27, 'ffd36a'], [29, 29, 'ff9fb0']]) { for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) c.oval(x + dx, y + dy, 1.5, 1.5, col); c.rect(x - 1, y - 1, 2, 2, 'f2b63d'); }
  });

  // Small plants scattered on the grass. 6 pictures: ferns, flowers, pebbles.
  const decor = canvas(48 * 6, 40, { hd: true });
  const fern = (c, p, seed, blooms) => {
    const rand = seeded(seed);
    for (const [dx, dy] of [[-16, -8], [16, -8], [-11, -19], [11, -19], [0, -25], [-19, 1], [19, 1]]) for (let t = 0; t <= 1; t += 0.06) {
      const x = 24 + dx * t, y = 34 + dy * t + 7 * t * t, len = 5 * Math.sin(Math.PI * Math.min(1, t + 0.15));
      c.line(x, y, x - len * 0.4, y + len, 1, p[1]); c.line(x, y, x + len * 0.4, y - len, 1, p[3]); c.rect(x, y, 2, 1, p[dy < -10 ? 4 : 3]);
    }
    for (const col of blooms) { const x = 10 + rand() * 28, y = 8 + rand() * 18; for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) c.oval(x + a, y + b, 1.6, 1.6, col); c.rect(x - 1, y - 1, 2, 2, 'f2b63d'); }
  };
  const stones = (c) => { for (const [x, y, r] of [[17, 29, 6], [29, 31, 5], [24, 25, 4]]) c.ball(x, y, r, r * 0.7, ['5d6470', '8f97a4', 'cdd3da']); };
  [(c) => fern(c, LEAF, 1, []), (c) => fern(c, LEAF, 5, ['f2606a', 'ff9fb0', 'f2606a']), (c) => fern(c, LEAF, 9, ['fffdf0', 'ffd36a', 'fffdf0', 'b79cf2']), stones,
    (c) => fern(c, DEEP, 3, []), (c) => fern(c, DEEP, 7, ['b79cf2', 'f4f2ff'])].forEach((draw, i) => { const c = decor.cell(i * 48, 0, 48, 40); draw(c); c.outline(i < 4 ? '24481f' : '12301f'); });
  decor.save(out('decor'));

  /** Nipa roof: overlapping rows of long straw. */
  const nipa = (c, x, y, w, h, inset, seed, p) => {
    const rand = seeded(seed), rows = Math.round(h / 17), tall = h / rows;
    const span = (yy) => inset * (1 - Math.min(1, (yy - y) / h)) ** 1.15;
    for (let j = 0; j < rows; j++) {
      const top = y + j * tall, bottom = top + tall;
      const cut = span(bottom);
      for (let i = x + cut; i < x + w - cut; i++) {
        const len = tall + 1 + rand() * 6, lit = 3.6 - (j / rows) * 0.9 - Math.abs(i - x - w * 0.38) / w * 1.8 + (rand() - 0.5) * 1.9;
        for (let k = 0; k < len; k++) {
          const yy = top + k; if (i < x + span(yy) || i > x + w - span(yy)) continue;
          const t = k < 4 ? lit - 1.7 : k > len - 3 ? lit + 0.7 : lit;
          c.dot(i, yy, p[Math.max(0, Math.min(5, Math.round(t)))]);
        }
      }
      for (let i = x + cut; i < x + w - cut; i += 2 + Math.floor(rand() * 4)) c.line(i, bottom + 3, i, bottom + 5 + rand() * 4, 1, p[0]);
    }
    const [l, r] = [x + inset - 5, x + w - inset + 5]; // bamboo ridge
    c.rect(l, y - 5, r - l, 8, p[0]); c.rect(l, y - 5, r - l, 6, 'c4924e'); c.rect(l, y - 5, r - l, 2, 'f2d59b');
    for (let i = l + 8; i < r; i += 16) { c.rect(i, y - 7, 4, 13, p[0]); c.rect(i, y - 7, 3, 12, 'e6d3a0'); }
    for (const [a, b] of [[x + inset * 0.96, x + 2], [x + w - inset * 0.96, x + w - 4]]) { c.line(a, y, b, y + h, 4, p[0]); c.line(a, y, b, y + h, 2, 'dcb072'); }
  };
  const post = (r, x, y, h, w = 7) => { r(x, y, w, h, BARK[0]); r(x + 1, y, w - 2, h, BARK[2]); r(x + 1, y, 2, h, BARK[4]); for (let k = y + 9; k < y + h; k += 14) r(x, k, w, 2, 'dcc48c'); };
  const slats = (r, x, y, w, h, seed) => {
    const rand = seeded(seed);
    for (let i = 0; i < w; i += 6) {
      const tone = ['b07a3e', 'bd8848', 'a26d35'][Math.floor(rand() * 3)], knot = Math.floor(rand() * 16);
      r(x + i, y, 6, h, tone); r(x + i, y, 1, h, '6a4322'); r(x + i + 1, y, 1, h, 'dfb473');
      for (let k = y + knot; k < y + h; k += 17) { r(x + i + 1, k, 5, 1, '7a4f28'); r(x + i + 1, k + 1, 5, 1, 'e6c084'); }
    }
  };
  const windowAt = (c, r, x, y, curtain) => {
    r(x - 3, y - 3, 44, 32, BARK[0]); r(x - 1, y - 1, 40, 28, BARK[3]); r(x + 2, y + 2, 34, 22, '1d3350'); r(x + 2, y + 2, 34, 6, '14233a');
    c.poly([[x + 2, y + 2], [x + 14, y + 2], [x + 7, y + 24], [x + 2, y + 24]], curtain); c.poly([[x + 36, y + 2], [x + 24, y + 2], [x + 31, y + 24], [x + 36, y + 24]], curtain);
    r(x + 18, y + 2, 2, 22, BARK[2]); r(x + 2, y + 12, 34, 2, BARK[2]); r(x + 13, y + 5, 3, 5, '5f9ac4'); r(x + 23, y + 16, 3, 4, '5f9ac4');
    r(x - 6, y + 27, 50, 5, BARK[0]); r(x - 6, y + 27, 50, 3, BARK[4]);
  };
  const pots = (c, x, y, seed) => { const rand = seeded(seed); for (const dx of [0, 15]) { c.ball(x + dx, y, 6, 6, ['7a3320', 'b8593a', 'e6936a']); foliage(c, x + dx, y - 10, 7, 6, LEAF, rand, 3); c.oval(x + dx - 2, y - 12, 1.5, 1.5, dx ? 'ffd36a' : 'f2606a'); } };

  const hut = (p, seed, curtain, extra) => (c, r) => { // 8 tiles wide; the door is on the 4th tile
    r(16, 178, 256, 14, '20141a');
    slats(r, 14, 104, 260, 74, seed);
    r(14, 104, 260, 14, '4b2d1a'); for (let x = 14; x < 274; x += 3) r(x, 116 + (x % 5), 2, 5, '4b2d1a');
    for (const x of [12, 92, 154, 268]) post(r, x, 104, x === 12 || x === 268 ? 92 : 74, 8);
    r(6, 176, 276, 9, BARK[0]); r(6, 176, 276, 6, BARK[3]); r(6, 176, 276, 2, BARK[4]);
    for (const x of [22, 78, 196, 252]) post(r, x, 185, 13);
    r(106, 118, 44, 60, BARK[0]); r(110, 122, 36, 56, '2c1a16'); r(110, 122, 24, 56, BARK[1]); for (let x = 110; x < 134; x += 6) { r(x, 122, 1, 56, BARK[0]); r(x + 1, 122, 1, 56, BARK[3]); } r(110, 140, 24, 3, BARK[3]); r(110, 160, 24, 3, BARK[3]); r(128, 150, 3, 4, 'ffe15a');
    for (const [i, y] of [[0, 178], [1, 186], [2, 193]]) { r(102 - i * 2, y, 52 + i * 4, 6, BARK[0]); r(102 - i * 2, y, 52 + i * 4, 4, 'c4924e'); r(102 - i * 2, y, 52 + i * 4, 1, 'f2d59b'); }
    windowAt(c, r, 40, 130, curtain); windowAt(c, r, 208, 130, curtain);
    extra(c, r);
    nipa(c, 2, 12, 284, 98, 48, seed, p);
  };
  prop('hut1', 288, 200, hut(STRAW, 5, 'e8dcc0', (c) => { pots(c, 172, 170, 4); }));
  prop('hut2', 288, 200, hut(RED, 9, 'd8747c', (c, r) => { for (const x of [168, 182]) { r(x, 118, 1, 14, 'e6d3a0'); c.ball(x, 138, 6, 7, ['a83a2a', 'f0813c', 'ffe28a']); r(x - 3, 145, 7, 2, '6b4426'); } pots(c, 172, 170, 8); }));
  prop('hut3', 288, 200, hut(STRAW, 23, '7aa8c4', (c, r) => {
    r(164, 124, 32, 40, '7c1f2a'); r(165, 125, 30, 38, 'd8393f'); // woven cloth
    for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) { const [a, b] = [168 + x * 7, 129 + y * 7]; c.oval(a + 1.5, b + 1.5, 2, 2, (x + y) % 2 ? 'ffd36a' : '2f4d7c'); c.dot(a + 1, b + 1, 'fff6e0'); }
    r(161, 122, 38, 3, BARK[4]); for (let x = 165; x < 195; x += 3) r(x, 163, 1, 5, 'ffd36a');
  }));

  prop('stall', 192, 164, (c, r) => {
    slats(r, 12, 80, 168, 82, 6); r(12, 80, 168, 14, '4b2d1a');
    r(18, 94, 156, 40, '3a2318');
    for (const y of [112, 134]) { r(16, y, 160, 5, BARK[0]); r(16, y, 160, 3, BARK[4]); }
    for (const [x, col, hi] of [[26, 'b8593a', 'eea077'], [42, '4c9a3a', 'a5d86a'], [58, 'e8752e', 'ffc07a'], [122, '7a4aa0', 'c39be6'], [138, 'f2c23d', 'fff0a8'], [154, 'c23a46', 'ff9c9c']]) { r(x, 98, 11, 14, INK); r(x + 1, 99, 9, 13, col); r(x + 2, 100, 2, 10, hi); r(x + 2, 96, 7, 3, 'e6d3a0'); }
    for (const x of [6, 178]) post(r, x, 72, 90, 9);
    nipa(c, 0, 12, 192, 54, 26, 17, STRAW);
    for (let i = 0; i < 12; i++) { // cloth awning
      const x = i * 16, red = i % 2 === 0, [a, b, d] = red ? ['8e1f2b', 'd8393f', 'f5736a'] : ['cdbb95', 'f6ead2', 'ffffff'];
      r(x, 68, 16, 22, b); c.oval(x + 7.5, 90, 7.5, 5, b); r(x + 1, 70, 3, 18, d); r(x + 13, 70, 3, 20, a); r(x, 68, 16, 3, a);
    }
  });
  prop('counter', 168, 48, (c, r) => {
    slats(r, 2, 16, 164, 31, 12); r(2, 16, 164, 5, '4b2d1a'); r(0, 10, 168, 8, BARK[0]); r(0, 10, 168, 6, 'd7a45c'); r(0, 10, 168, 2, 'f8dfa6');
    c.poly([[64, 12], [104, 12], [100, 36], [84, 42], [68, 36]], 'b32f3a'); for (let x = 70; x < 100; x += 8) c.oval(x, 24, 2.5, 2.5, 'ffd36a'); c.line(66, 33, 84, 39, 1, 'ffd36a'); c.line(84, 39, 102, 33, 1, 'ffd36a');
    for (const [x, p] of [[10, ['8e1f2b', 'e04a4a', 'ffb0a0']], [122, ['a8651e', 'f2a83d', 'ffe9a0']]]) { for (let i = 0; i < 4; i++) c.ball(x + 5 + i * 8, 6, 4.6, 4.6, p); r(x - 2, 8, 38, 6, BARK[0]); r(x - 1, 8, 36, 4, BARK[3]); for (let i = 0; i < 36; i += 4) r(x + i, 8, 1, 4, BARK[4]); }
    for (let i = 0; i < 3; i++) c.ball(68 + i * 15, 8, 6.5, 4, ['9a6a30', 'e8bd6d', 'fde9b8']);
  });

  // ---- The engkanto's world ----
  prop('balete', 176, 184, (c) => { // very old, with a glowing hollow like a door
    const rand = seeded(63);
    trunk(c, 88, 84, 182, 62, rand);
    for (const [x0, x1, w] of [[58, 40, 7], [70, 60, 6], [106, 116, 6], [118, 138, 7], [50, 24, 5], [126, 154, 5]]) c.limb(x0, 84, x1, 180, w, w * 0.6, BARK.slice(1, 4));
    c.oval(88, 150, 17, 31, '1a0f1c'); c.oval(88, 152, 14, 28, '7a5cc0'); c.oval(88, 155, 10, 23, 'c3a5f2'); c.oval(88, 159, 6, 17, 'fff1c9');
    for (const [x, len] of [[20, 46], [32, 60], [44, 50], [132, 52], [144, 62], [157, 42]]) { c.line(x, 88, x + 1, 88 + len, 2, BARK[1]); c.line(x, 88, x + 1, 88 + len, 1, BARK[3]); }
    foliage(c, 38, 72, 36, 27, DEEP, rand); foliage(c, 138, 72, 36, 27, DEEP, rand); foliage(c, 88, 82, 48, 21, DEEP, rand); foliage(c, 88, 42, 62, 38, DEEP, rand);
    for (let i = 0; i < 16; i++) { const a = rand() * 6.3, d = Math.sqrt(rand()); c.oval(88 + Math.cos(a) * 62 * d, 56 + Math.sin(a) * 40 * d, 1.5, 1.5, i % 2 ? 'fff1a8' : 'c3a5f2'); }
  });
  const SILVER = ['4a3a6e', '6c589a', '9680c4', 'bfaae6', 'e2d3fa', 'ffffff'];
  prop('silver-tree', 96, 112, (c) => {
    const rand = seeded(29);
    c.limb(48, 66, 48, 108, 6, 8, ['6d6488', 'b9b0d2', 'f1ecff']);
    foliage(c, 26, 54, 21, 17, SILVER, rand); foliage(c, 70, 54, 21, 17, SILVER, rand); foliage(c, 48, 60, 26, 15, SILVER, rand); foliage(c, 48, 31, 32, 26, SILVER, rand);
    for (let i = 0; i < 10; i++) c.oval(18 + rand() * 60, 14 + rand() * 52, 2, 2, 'ffd98a');
  });
  prop('lamp', 32, 72, (c, r) => {
    r(13, 26, 6, 42, '8a5c1e'); r(14, 26, 2, 42, 'f2c14e'); c.ball(15.5, 67, 9, 4, ['8a5c1e', 'd9a441', 'ffe9ae']);
    c.ball(15.5, 16, 9, 10, ['d9a441', 'ffe08a', 'fffdf0']); r(8, 4, 16, 3, 'd9a441'); r(12, 1, 8, 3, 'f2c14e'); r(9, 25, 14, 3, 'd9a441');
  });
  prop('feast', 112, 56, (c, r) => {
    c.poly([[6, 18], [106, 18], [111, 52], [1, 52]], '6e1626'); c.poly([[8, 18], [104, 18], [106, 48], [5, 48]], 'a3283a'); r(5, 44, 102, 2, 'f2c14e');
    for (let x = 12; x < 104; x += 12) c.line(x, 24, x - 1, 42, 1, '7e1c2c');
    c.oval(56, 17, 54, 8, '6e1626'); c.oval(56, 16, 53, 7, 'c23a4c');
    for (const [x, p] of [[20, ['8a5c1e', 'f2a83d', 'ffe9a0']], [92, ['4c2a78', '8a5cc8', 'd0b0f4']]]) { c.oval(x, 17, 11, 4, 'f2c14e'); for (const [a, b] of [[-5, 13], [5, 13], [0, 9]]) c.ball(x + a, b, 4.5, 4.5, p); }
    c.oval(56, 18, 19, 5, 'f2c14e'); c.oval(56, 17, 17, 4, 'fff1c9'); c.oval(56, 12, 13, 7, '17121f'); c.oval(53, 9, 7, 3, '3d3450'); for (let i = 0; i < 12; i++) c.dot(46 + i * 1.8, 8 + (i * 5) % 8, '6a5c86'); // black rice
  });
  prop('palace', 352, 232, (c, r) => {
    const gold = ['7a4d16', 'b87d28', 'e0a93c', 'f7d06a', 'fff0b8', 'ffffff'];
    const roof = (x, y, w, h) => { // steep, with curved ends
      for (let j = 0; j < h; j++) {
        const t = j / h, half = 3 + (w / 2 - 3) * t ** 1.7;
        for (let i = -half; i < half; i++) c.dot(x + i, y + j, gold[j % 8 === 7 ? 0 : Math.max(1, Math.min(4, Math.round(3.4 - (i / half + 0.4) * 1.5 + (j % 8 === 0 ? 1 : 0) - (Math.floor(i / 4) % 2 ? 0.4 : 0))))]);
      }
      for (const s of [-1, 1]) { c.line(x + s * (w / 2 - 2), y + h - 1, x + s * (w / 2 + 7), y + h - 9, 4, gold[2]); c.oval(x + s * (w / 2 + 8), y + h - 10, 2.5, 2.5, gold[4]); }
      r(x - 1, y - 12, 3, 13, gold[2]); c.oval(x, y - 13, 3.5, 3.5, gold[4]);
    };
    const wall = (x, y, w, h) => { r(x, y, w, h, 'e6def2'); r(x, y, w * 0.3, h, 'f8f4ff'); r(x + w * 0.8, y, w * 0.2, h, 'c3b6dd'); for (let k = y + 14; k < y + h; k += 16) r(x, k, w, 1, 'cfc3e4'); r(x, y, w, 5, '8d7fb0'); };
    const pane = (x, y, w, h) => { r(x - 2, y - 2, w + 4, h + 4, gold[1]); r(x, y, w, h, 'ffdf8e'); r(x, y, w, h * 0.4, 'fff5cf'); for (let i = 5; i < w; i += 6) r(x + i, y, 1, h, gold[1]); for (let j = 6; j < h; j += 7) r(x, y + j, w, 1, gold[1]); };
    wall(136, 72, 80, 60); wall(34, 104, 60, 120); wall(258, 104, 60, 120); wall(84, 136, 184, 88);
    roof(176, 16, 124, 58); roof(64, 54, 88, 52); roof(288, 54, 88, 52);
    for (let i = 74; i < 278; i++) for (let j = 0; j < 14; j++) c.dot(i, 126 + j, gold[j === 13 ? 0 : j < 3 ? 4 : Math.floor(i / 5) % 2 ? 2 : 3]);
    pane(164, 86, 24, 28); pane(144, 88, 12, 24); pane(196, 88, 12, 24);
    for (const x of [48, 272]) { pane(x, 122, 32, 26); pane(x, 170, 32, 30); }
    for (const x of [100, 226]) pane(x, 160, 26, 34);
    for (const x of [138, 206]) { r(x, 140, 9, 82, gold[1]); r(x + 1, 140, 3, 82, gold[4]); r(x - 2, 138, 13, 5, gold[3]); r(x - 2, 216, 13, 7, gold[2]); }
    c.oval(176, 176, 25, 26, gold[1]); r(151, 176, 51, 46, gold[1]); c.oval(176, 176, 21, 22, 'fff1c9'); r(155, 176, 43, 46, 'fff1c9'); c.oval(176, 184, 12, 18, 'ffffff'); r(164, 184, 25, 38, 'ffffff');
    r(24, 216, 304, 5, '8d7fb0'); for (const [i, y] of [[0, 219], [1, 225]]) r(134 - i * 8, y, 85 + i * 16, 6, i ? 'cfc3e4' : 'f8f4ff');
  });
}
