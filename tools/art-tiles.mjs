// Better ground tiles and the soft edges between them.
import { canvas, seeded } from './canvas.mjs';

const GRASS = ['4f9a3e', '5fae47', '6dbb4e', '86cd5c', 'a5de72'];
const FOREST = ['2c6b3c', '367a43', '418a4b', '529c52', '6eb45e'];

const MUD = ['23443f', '2f5a4c', '3a6b55', '4a7d5c', '6a9a68'];

/** Draws the ground tiles over the simple ones. */
export function drawGround(tile) {
  const lawn = (colors, seed, tufts) => (r, c) => {
    const rand = seeded(seed);
    r(0, 0, 16, 16, colors[2]);
    for (let i = 0; i < 9; i++) r(Math.floor(rand() * 15), Math.floor(rand() * 15), 2, 1, colors[1]);
    for (let i = 0; i < tufts; i++) {
      const x = 1 + Math.floor(rand() * 12), y = 3 + Math.floor(rand() * 10);
      c.dot(x, y, colors[3]); c.dot(x, y + 1, colors[3]); c.dot(x + 2, y, colors[4]); c.dot(x + 2, y + 1, colors[3]);
      c.dot(x + 1, y + 1, colors[0]); c.dot(x + 1, y + 2, colors[0]);
    }
  };
  tile('grass', lawn(GRASS, 5, 2));
  tile('grass2', lawn(GRASS, 21, 4));
  tile('forest', lawn(FOREST, 7, 2));
  tile('forest2', lawn(FOREST, 40, 4));
  const bloom = (r, x, y, petal, middle) => { r(x, y - 1, 2, 4, petal); r(x - 1, y, 4, 2, petal); r(x, y, 2, 2, middle); };
  tile('flowers', (r, c) => { lawn(GRASS, 5, 1)(r, c); bloom(r, 3, 4, 'f06a72', 'ffe28a'); bloom(r, 10, 10, 'fff6e0', 'f2b63d'); });
  tile('forestFlowers', (r, c) => { lawn(FOREST, 7, 1)(r, c); bloom(r, 4, 9, 'b79cf2', 'fff1c9'); bloom(r, 11, 4, 'f2f0ff', 'f2b63d'); });
  tile('tallGrass', (r, c) => {
    lawn(FOREST, 7, 0)(r, c);
    for (const [x, h] of [[1, 8], [4, 11], [7, 9], [10, 12], [13, 8]]) {
      c.line(x, 15, x - 1, 15 - h + 3, 1, FOREST[0]); c.line(x + 1, 15, x + 1, 15 - h, 1, FOREST[4]); c.line(x + 2, 15, x + 3, 15 - h + 2, 1, FOREST[3]);
    }
  });
  tile('mud', lawn(MUD, 7, 1));
  tile('mud2', lawn(MUD, 33, 3));
  ['bog', 'bog2', 'bog3'].forEach((name, f) => tile(name, (r) => {
    r(0, 0, 16, 16, '1c4a55');
    for (const [x, y, w] of [[2, 4, 5], [10, 9, 4], [4, 13, 4]]) {
      for (let k = 0; k < w; k++) { r((x + f * 2 + k) % 16, y, 1, 1, '34717a'); r((x + f * 2 + k + 1) % 16, y + 1, 1, 1, '163c48'); }
    }
    r((8 + f * 3) % 15, 6, 1, 1, '7fd6c0');
  }));
  tile('lily', (r, c) => {
    c.ball(6, 6, 4.5, 3, ['1f5c4a', '3b8a5c', '6dbb72']); c.line(6, 6, 10, 5, 1, '1c4a55');
    c.ball(11, 12, 3.4, 2.2, ['1f5c4a', '3b8a5c', '6dbb72']); r(5, 4, 3, 2, 'f7c6dc'); r(6, 3, 1, 1, 'fff1f7'); r(6, 4, 1, 1, 'ffe15a');
  });
  tile('reeds', (r, c) => {
    for (const [x, h] of [[2, 11], [5, 14], [9, 12], [13, 9]]) { c.line(x, 15, x + 1, 15 - h, 1, '5f8c5a'); c.line(x + 1, 15, x + 3, 15 - h + 4, 1, '3b6a50'); }
    r(6, 1, 2, 4, '8a5c3a'); r(10, 3, 2, 4, '8a5c3a');
  });
  const dirt = (seed, stones) => (r) => {
    const rand = seeded(seed);
    r(0, 0, 16, 16, 'dfb878');
    for (let i = 0; i < 10; i++) r(Math.floor(rand() * 15), Math.floor(rand() * 16), 2, 1, i % 2 ? 'd3a967' : 'e9c88c');
    for (let i = 0; i < stones; i++) {
      const x = 2 + Math.floor(rand() * 11), y = 2 + Math.floor(rand() * 11);
      r(x, y, 3, 2, 'b98f56'); r(x, y, 2, 1, 'f4dcab');
    }
  };
  tile('path', dirt(3, 1));
  tile('path2', dirt(18, 3));
  tile('sand', (r) => {
    const rand = seeded(9);
    r(0, 0, 16, 16, 'f1dca6');
    for (let i = 0; i < 9; i++) r(Math.floor(rand() * 15), Math.floor(rand() * 16), 2, 1, i % 2 ? 'e3c888' : 'fbebc2');
  });
  ['water', 'water2', 'water3'].forEach((name, f) => tile(name, (r) => {
    r(0, 0, 16, 16, '2f8ccb');
    for (const [x, y, w] of [[1, 3, 5], [9, 6, 4], [3, 10, 4], [10, 13, 5]]) {
      const sx = (x + f * 2) % 16;
      for (let k = 0; k < w; k++) { r((sx + k) % 16, y, 1, 1, '5db4e4'); r((sx + k + 1) % 16, y + 1, 1, 1, '2479b5'); }
    }
    r((5 + f * 3) % 15, 7, 2, 1, 'b9e6f7');
  }));
  tile('rice', (r, c) => {
    r(0, 0, 16, 16, '4d7f3a'); r(0, 7, 16, 1, '3b6a55'); r(0, 15, 16, 1, '3b6a55');
    for (const y of [0, 8]) for (let x = 1; x < 16; x += 4) {
      c.line(x + 1, y + 7, x, y + 2, 1, '79b04a'); c.line(x + 1, y + 7, x + 2, y + 1, 1, 'a8cf5c'); c.dot(x + 2, y + 1, 'f0dc6a'); c.dot(x, y + 2, 'e2c44e');
    }
  });
  const planks = (across) => (r) => {
    r(0, 0, 16, 16, 'b07d48');
    for (let i = 0; i < 16; i += 4) {
      const p = (a, b, w, h, col) => (across ? r(b, a, h, w, col) : r(a, b, w, h, col));
      p(i, 0, 1, 16, '6b4528'); p(i + 1, 0, 1, 16, 'd0a062'); p(i + 3, (i * 3) % 12, 1, 3, '8f6238');
    }
  };
  tile('bridge', (r) => { planks(false)(r); });
  tile('dock', (r) => { planks(false)(r); });
  const stone = (seed, cracks) => (r, c) => {
    const rand = seeded(seed);
    r(0, 0, 16, 16, '54435a');
    for (let i = 0; i < 9; i++) r(Math.floor(rand() * 14), Math.floor(rand() * 16), 3, 1, i % 2 ? '4a3a51' : '5f4d66');
    if (cracks) { c.line(3, 4, 7, 7, 1, '3d2f45'); c.line(7, 7, 6, 11, 1, '3d2f45'); c.dot(8, 7, '715d78'); }
  };
  tile('caveFloor', stone(4, false));
  tile('cave2', stone(12, true));
  tile('rubble', (r, c) => { stone(4, false)(r, c); for (const [x, y] of [[3, 9], [9, 4], [11, 11]]) { c.oval(x + 1, y + 1, 2.4, 1.8, '3a2d42'); c.oval(x + 1, y, 2, 1.5, '85739a'); } });
  tile('caveWall', (r) => {
    r(0, 0, 16, 16, '44395f');
    for (const [x, y, w, h] of [[0, 1, 7, 6], [8, 1, 8, 6], [0, 8, 3, 6], [4, 8, 7, 6], [12, 8, 4, 6]]) {
      r(x, y, w, h, '54487a'); r(x, y, w, 1, '7d6ea8'); r(x, y + h - 1, w, 1, '392f52');
    }
    r(0, 14, 16, 2, '1d1730');
  });
  tile('caveTop', (r) => { r(0, 0, 16, 16, '1b152b'); r(3, 4, 4, 1, '271f3c'); r(10, 11, 4, 1, '271f3c'); r(12, 3, 2, 1, '231b36'); });
  tile('fence', (r) => {
    r(0, 6, 16, 3, '8a5c2e'); r(0, 6, 16, 1, 'd9ab62'); r(0, 11, 16, 3, '8a5c2e'); r(0, 11, 16, 1, 'd9ab62');
    for (const x of [1, 6, 11]) { r(x, 2, 4, 14, '6b4528'); r(x, 2, 3, 13, 'c4924e'); r(x, 2, 1, 13, 'efcf8a'); r(x, 5, 3, 1, '8a5c2e'); r(x, 10, 3, 1, '8a5c2e'); }
  });
}

/**
 * Edges drawn over a tile where its neighbor is grass (or sand).
 * Columns: north, east, south, west, then corners NE, SE, SW, NW.
 * Rows: grass, forest, grass by water, forest by water, sand by water, mud by water.
 */
export function drawFringe(path) {
  const img = canvas(16 * 8, 16 * 6);
  const kinds = [[GRASS, false], [FOREST, false], [GRASS, true], [FOREST, true], [['c9a968', 'e3c888', 'f1dca6', 'fbebc2', 'fff5d8'], true], [MUD, true]];
  kinds.forEach(([colors, wet], row) => {
    const depthAt = (i) => [3, 4, 4, 3, 2, 3, 4, 5, 4, 3, 3, 2, 3, 4, 4, 3][i];
    for (let col = 0; col < 8; col++) {
      const c = img.cell(col * 16, row * 16, 16, 16);
      // Turn everything so the grass is always "above".
      const put = (side, i, d, color) => {
        const [x, y] = [[i, d], [15 - d, i], [i, 15 - d], [d, i]][side];
        c.dot(x, y, color);
      };
      if (col < 4) {
        for (let i = 0; i < 16; i++) {
          const deep = depthAt(i);
          for (let d = 0; d < deep; d++) put(col, i, d, d === deep - 1 ? colors[1] : colors[2]);
          if (i % 3 === 0) put(col, i, deep - 2, colors[3]);
          put(col, i, deep, wet ? '7a5a3c' : colors[0]);
          if (wet) { put(col, i, deep + 1, '5a4030'); if (i % 5) put(col, i, deep + 2, 'c6ecf8'); }
        }
      } else {
        const [ox, oy] = [[15, 0], [15, 15], [0, 15], [0, 0]][col - 4];
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
          const d = Math.hypot(x - ox, y - oy);
          if (d < 3.4) c.dot(x, y, colors[2]);
          else if (d < 4.4) c.dot(x, y, wet ? '7a5a3c' : colors[0]);
          else if (wet && d < 5.4) c.dot(x, y, 'c6ecf8');
        }
      }
    }
  });
  img.save(path);
}
