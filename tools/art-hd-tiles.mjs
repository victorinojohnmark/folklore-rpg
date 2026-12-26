// Ground tiles at full size (32x32), in the colors of docs/concept.png.
import { canvas, seeded } from './canvas.mjs';
import { COLS, T } from './tiles.mjs';

export function drawHdGround(sheet) {
  const tile = (name, draw) => {
    const i = T[name] - 1;
    draw(sheet.cell((i % COLS) * 32, Math.floor(i / COLS) * 32, 32, 32));
  };
  const wrap = (c) => (x, y, w, col) => { for (let i = 0; i < w; i++) c.dot((x + i + 32) % 32, (y + 32) % 32, col); };
  // Leafy ground: many small tufts, darker below and lighter above.
  const lawn = (p, seed, tufts) => (c) => {
    const rand = seeded(seed), put = wrap(c);
    c.rect(0, 0, 32, 32, p[2]);
    for (let i = 0; i < 80; i++) put(Math.floor(rand() * 32), Math.floor(rand() * 32), 1 + Math.floor(rand() * 3), p[rand() < 0.55 ? 1 : 3]);
    for (let i = 0; i < tufts; i++) {
      const x = Math.floor(rand() * 32), y = Math.floor(rand() * 32);
      for (const [dx, tall] of [[-2, 2], [0, 4], [2, 3]]) for (let k = 0; k < tall; k++) put(x + dx + (dx * k > 3 ? 1 : 0), y - k, 1, k === tall - 1 ? p[4] : p[3]);
      put(x - 2, y + 1, 5, p[0]);
    }
  };
  const G = ['5a9430', '82b83c', '98c947', 'acd955', 'd2ee80'], F = ['3f7d2c', '5c9c34', '6fb03c', '84c247', 'aedc6a'], M = ['17383a', '234f49', '2e6154', '3f7a5e', '66a273'];
  const bloom = (c, x, y, petal, middle) => { for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) c.oval(x + dx, y + dy, 1.5, 1.5, petal); c.rect(x - 1, y - 1, 2, 2, middle); };
  tile('grass', lawn(G, 5, 7)); tile('grass2', lawn(G, 81, 13));
  tile('flowers', (c) => { lawn(G, 5, 6)(c); bloom(c, 8, 9, 'f2606a', 'ffe28a'); bloom(c, 23, 21, 'fffdf0', 'f2b63d'); bloom(c, 13, 25, 'ff9fb0', 'fff1c9'); });
  tile('forest', lawn(F, 7, 7)); tile('forest2', lawn(F, 52, 13));
  tile('forestFlowers', (c) => { lawn(F, 7, 6)(c); bloom(c, 9, 20, 'b79cf2', 'fff1c9'); bloom(c, 23, 9, 'f4f2ff', 'f2b63d'); });
  tile('mud', lawn(M, 7, 5)); tile('mud2', lawn(M, 34, 10));
  tile('tallGrass', (c) => {
    lawn(F, 7, 3)(c); const rand = seeded(3);
    for (let i = 0; i < 15; i++) { const x = 1 + i * 2.1, h = 12 + rand() * 13, lean = (rand() - 0.5) * 7; c.line(x, 31, x + lean, 31 - h, 1, F[i % 3 === 0 ? 0 : 3]); c.line(x + 1, 31, x + 1 + lean, 31 - h + 2, 1, F[i % 2 ? 4 : 3]); }
  });
  // Packed earth with long faint streaks, like the paths in the concept.
  const earth = (p, seed, stones) => (c) => {
    const rand = seeded(seed), put = wrap(c);
    c.rect(0, 0, 32, 32, p[1]);
    for (let i = 0; i < 34; i++) put(Math.floor(rand() * 32), Math.floor(rand() * 32), 3 + Math.floor(rand() * 8), p[rand() < 0.5 ? 0 : 2]);
    for (let i = 0; i < stones; i++) { const x = 4 + rand() * 22, y = 4 + rand() * 22; c.oval(x, y + 1, 3, 2, p[3]); c.oval(x, y, 2.6, 1.6, p[4]); }
  };
  const E = ['e6c186', 'f1d099', 'f8ddac', 'c79c66', 'fce9c4'];
  tile('path', earth(E, 3, 1)); tile('path2', earth(E, 44, 3));
  tile('sand', earth(['ecd396', 'f5e0aa', 'fbebc0', 'd9ba7c', 'fff6da'], 12, 1));
  const S = ['432f42', '533a4c', '634758', '2c1e30', '85636e'];
  tile('caveFloor', earth(S, 8, 1)); tile('cave2', (c) => { earth(S, 21, 0)(c); c.line(6, 7, 14, 13, 1, S[3]); c.line(14, 13, 12, 22, 1, S[3]); c.line(14, 13, 22, 16, 1, S[3]); });
  tile('rubble', (c) => { earth(S, 8, 0)(c); for (const [x, y, r] of [[7, 20, 4], [20, 9, 3.4], [24, 24, 3]]) { c.oval(x, y + 1.5, r + 1, r * 0.8, S[3]); c.ball(x, y, r, r * 0.75, ['54466a', '7a6a96', 'a898c4']); } });
  const waves = (name, p, f) => tile(name, (c) => {
    const rand = seeded(17), put = wrap(c);
    c.rect(0, 0, 32, 32, p[1]);
    for (let i = 0; i < 26; i++) put(Math.floor(rand() * 32) + f * 3, Math.floor(rand() * 32), 3 + Math.floor(rand() * 6), p[rand() < 0.5 ? 0 : 2]);
    for (const [x, y, w] of [[3, 6, 7], [19, 12, 6], [8, 20, 5], [22, 27, 7]]) { put(x + f * 3, y, w, p[3]); put(x + f * 3 + 1, y - 1, w - 3, p[4]); }
  });
  ['water', 'water2', 'water3'].forEach((n, f) => waves(n, ['0884dc', '0c9fec', '28b4f6', '7cdcfc', 'e6faff'], f));
  ['sea', 'sea2', 'sea3'].forEach((n, f) => waves(n, ['0a6cbc', '0e82cc', '1c98da', '64c4ee', 'd2f2fc'], f));
  tile('wetSand', (c) => { earth(['a8926e', 'b8a27a', 'c8b48a', '8c7a60', 'd8c8a0'], 15, 1)(c); for (const [x, y, w] of [[9, 10, 6], [22, 23, 7]]) { c.oval(x, y, w, 2.6, '4f9cb4'); c.oval(x - 1, y - 0.6, w - 2, 1.4, '9cdce4'); } });
  // The Siyokoy's cave: pale blue stone with shells, and walls of old coral.
  const C = ['2c5268', '386478', '467688', '1f3c54', '7fb4b4'];
  tile('coralFloor', earth(C, 18, 1)); tile('coralFloor2', (c) => { earth(C, 47, 0)(c); c.oval(10, 12, 3.4, 2.6, 'c89a90'); c.oval(9.6, 11.4, 2.4, 1.6, 'f0cabc'); for (const x of [8, 10, 12]) c.line(10, 14, x, 10, 1, 'b07a78'); c.oval(24, 24, 2, 1.4, 'e8dcc0'); });
  tile('coralWall', (c) => {
    const rand = seeded(33), p = [['7a2f52', 'b04a68', 'e0808a'], ['8a4a3a', 'c87850', 'f0b07a'], ['3a4a7c', '5a74a8', '92b0d4']];
    c.rect(0, 0, 32, 32, '16203a');
    for (let i = 0; i < 15; i++) { const x = (i * 9 + rand() * 4) % 32, y = 4 + Math.floor(i / 4) * 7 + rand() * 2, r = 3.4 + rand() * 2.4; c.ball(x, y, r, r * 0.8, p[Math.floor(rand() * 3)]); c.dot(x - 1, y - 1, 'fff0dc'); }
    c.rect(0, 28, 32, 4, '0c1226');
  });
  // The Moon Temple: pale blue slabs, some with a carved moon.
  const moonSlab = (seed, moon) => (c) => {
    const rand = seeded(seed), p = ['2c3358', '3c4670', '4a5684', '5c6a9a', '8494c0'];
    c.rect(0, 0, 32, 32, p[1]);
    for (const [x, y, w, h] of moon ? [[0, 0, 32, 32]] : [[0, 0, 16, 16], [16, 0, 16, 16], [-8, 16, 16, 16], [8, 16, 16, 16], [24, 16, 16, 16]]) { c.rect(x + 1, y + 1, w - 2, h - 2, p[2]); c.rect(x + 1, y + 1, w - 2, 1, p[3]); c.rect(x + 1, y + 1, 1, h - 2, p[3]); c.rect(x, y + h - 1, w, 1, p[0]); c.rect(x + w - 1, y, 1, h, p[0]); }
    for (let i = 0; i < 16; i++) c.rect(Math.floor(rand() * 30), Math.floor(rand() * 30), 1 + Math.floor(rand() * 3), 1, p[rand() < 0.5 ? 1 : 3]);
    if (moon) { c.oval(16, 16, 9, 9, p[0]); c.oval(16, 16, 8, 8, p[4]); c.oval(19, 14, 7, 7, p[2]); }
  };
  tile('moonFloor', moonSlab(71, false)); tile('moonFloor2', moonSlab(72, true));
  tile('moonWall', (c) => {
    const p = ['1c2142', '3a4270', '56629a', '7a88bc', 'b4c0e4'];
    c.rect(0, 0, 32, 32, p[0]);
    for (const [x, y, w] of [[0, 0, 15], [16, 0, 15], [-8, 10, 15], [8, 10, 15], [24, 10, 15], [0, 20, 15], [16, 20, 15]]) { c.rect(x, y, w, 9, p[1]); c.rect(x, y, w, 7, p[2]); c.rect(x, y, w, 1, p[3]); }
    c.rect(0, 9, 32, 1, 'c9a24a'); c.rect(0, 29, 32, 3, '12142c'); c.oval(16, 14, 4, 4, p[4]); c.oval(18, 13, 3.4, 3.4, p[2]);
  });
  tile('moonTop', (c) => { const rand = seeded(12); c.rect(0, 0, 32, 32, '12142c'); for (let i = 0; i < 9; i++) c.rect(rand() * 26, rand() * 30, 3 + rand() * 6, 1, i % 2 ? '1a1e3c' : '20264a'); });
  waves('shallow', ['2a5f62', '32706c', '3f8478', '58a08a', 'a4e4c4'], 1);
  // The bottom of a drained pool: cracked mud.
  tile('dryMud', (c) => { earth(['5a4a44', '6c5a50', '7e6a5c', '463a3a', '94806c'], 61, 0)(c); for (const [a, b, d, e] of [[0, 10, 9, 13], [9, 13, 14, 4], [9, 13, 13, 24], [13, 24, 3, 31], [13, 24, 25, 21], [25, 21, 31, 26], [25, 21, 22, 10], [22, 10, 31, 7], [14, 4, 22, 10]]) c.line(a, b, d, e, 1, '3a2e32'); });
  tile('coralTop', (c) => { const rand = seeded(9); c.rect(0, 0, 32, 32, '0e1630'); for (let i = 0; i < 10; i++) c.oval(rand() * 32, rand() * 32, 2 + rand() * 2, 1.4, i % 2 ? '17233f' : '131d38'); });
  ['bog', 'bog2', 'bog3'].forEach((n, f) => waves(n, ['123c4a', '184a57', '215c66', '3a8486', '8fdcc4'], f));
  tile('rice', (c) => {
    c.rect(0, 0, 32, 32, '7a962c'); const rand = seeded(6);
    for (const y of [15, 31]) { c.rect(0, y - 1, 32, 2, '3f7a3a'); for (let x = 0; x < 32; x += 2) { const h = 9 + rand() * 5, l = (rand() - 0.5) * 4; c.line(x, y - 1, x + l, y - h, 1, ['8fae2e', 'b4cc3c', 'd6e25a'][Math.floor(rand() * 3)]); if (rand() < 0.5) c.dot(x + l, y - h, 'f6e27a'); } }
  });
  const planks = (c) => {
    const rand = seeded(9);
    for (let x = 0; x < 32; x += 8) { c.rect(x, 0, 8, 32, 'b9854c'); c.rect(x, 0, 1, 32, '5a3a22'); c.rect(x + 1, 0, 1, 32, 'dcb072'); for (let i = 0; i < 5; i++) c.rect(x + 2 + Math.floor(rand() * 5), Math.floor(rand() * 26), 1, 3 + Math.floor(rand() * 5), i % 2 ? '9a6a3a' : 'cb9a5e'); c.rect(x + 4, 2, 1, 1, '3f2818'); c.rect(x + 4, 29, 1, 1, '3f2818'); }
  };
  tile('bridge', planks); tile('dock', planks);
  // The hidden city: pale stone with gold lines, and a garden that glows.
  const slab = (seed, gold) => (c) => {
    const rand = seeded(seed), put = wrap(c);
    c.rect(0, 0, 32, 32, 'ddd3ee');
    for (let i = 0; i < 26; i++) put(Math.floor(rand() * 32), Math.floor(rand() * 32), 3 + Math.floor(rand() * 6), rand() < 0.5 ? 'd0c4e6' : 'ebe4f7');
    c.rect(0, 0, 32, 1, 'f8f4ff'); c.rect(0, 0, 1, 32, 'f8f4ff'); c.rect(0, 31, 32, 1, 'a99bc9'); c.rect(31, 0, 1, 32, 'a99bc9');
    if (gold) { for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { c.dot(16 + s * i, 7 + i, 'd9a441'); c.dot(16 + s * i, 25 - i, 'd9a441'); } c.oval(16, 16, 3, 3, 'f2c14e'); c.dot(15, 15, 'fff1c9'); }
  };
  tile('marble', slab(5, false)); tile('marble2', slab(9, true));
  tile('garden', lawn(['243f5e', '2f5673', '386783', '4a8197', '8fd0c8'], 15, 9));
  tile('fence', (c) => {
    for (const y of [12, 22]) { c.rect(0, y, 32, 5, '3a2417'); c.rect(0, y, 32, 4, 'a06d36'); c.rect(0, y, 32, 1, 'e6bd78'); }
    for (const [x, top] of [[1, 4], [12, 6], [22, 3]]) { c.rect(x, top, 8, 28 - top + 4, '3a2417'); c.rect(x + 1, top + 1, 6, 29 - top, 'b98645'); c.rect(x + 1, top + 1, 2, 29 - top, 'e6bd78'); c.rect(x + 6, top + 1, 1, 29 - top, '8a5c2e'); c.rect(x + 1, top + 1, 6, 1, 'f6dca4'); for (const y of [13, 23]) { c.rect(x, y, 8, 2, 'efe0b8'); c.rect(x, y + 1, 8, 1, 'b59b68'); } }
  });
  // Inside the giant balete: worn wood with long grain, and thick bark.
  const grain = (p, seed, ring) => (c) => {
    const rand = seeded(seed), put = wrap(c);
    c.rect(0, 0, 32, 32, p[1]);
    for (let i = 0; i < 46; i++) put(Math.floor(rand() * 32), Math.floor(rand() * 32), 4 + Math.floor(rand() * 11), p[rand() < 0.55 ? 0 : 2]);
    if (ring) for (const [r, k] of [[8, 0], [6.6, 2], [5, 0], [3.6, 2], [2, 3]]) c.oval(16, 17, r * 1.25, r * 0.8, p[k]);
  };
  const W = ['5c3b30', '6d4838', '7d5542', '3f2824'];
  tile('woodFloor', grain(W, 31, false)); tile('woodFloor2', grain(W, 57, true));
  tile('barkWall', (c) => {
    const rand = seeded(23); c.rect(0, 0, 32, 32, '3a2320');
    for (let x = 0; x < 32; x += 4) { const h = rand() * 6; c.rect(x, 0, 3, 32, '5e3c2c'); c.rect(x, 0, 1, 32, '85583a'); c.rect(x + 1, Math.floor(h * 3), 1, 7, 'a8754a'); c.rect(x, Math.floor(8 + h * 3), 3, 1, '3a2320'); }
    c.rect(0, 28, 32, 4, '20131a'); c.oval(9, 5, 5, 2.4, '3f7d3a'); c.oval(8, 4, 3, 1.4, '6fae4c');
  });
  tile('barkTop', (c) => { const rand = seeded(4); c.rect(0, 0, 32, 32, '20131a'); for (let i = 0; i < 9; i++) c.rect(rand() * 26, rand() * 30, 3 + rand() * 5, 1, i % 2 ? '2c1b20' : '35212a'); });
  // High in the crown: thick leaves to walk on, and open sky around them.
  tile('leafFloor', lawn(['2c6242', '3c7c48', '4b9150', '60a858', '94cc6e'], 19, 12));
  tile('sky', (c) => { const rand = seeded(8), put = wrap(c); c.rect(0, 0, 32, 32, '8cc4e6'); for (let i = 0; i < 16; i++) put(Math.floor(rand() * 32), Math.floor(rand() * 32), 6 + Math.floor(rand() * 10), rand() < 0.6 ? '9bcfec' : 'b4dff4'); });
  // Terraces: a wall of fitted stones with grass on top, and stone steps.
  // The sea of clouds below the mountain village: soft round tops, blue in the shadows.
  tile('cloud', (c) => {
    c.rect(0, 0, 32, 32, 'd6e2f4');
    for (const [x, y, rx, ry] of [[7, 8, 14, 4], [22, 19, 13, 4], [5, 28, 10, 3]]) for (const [dy, color, k] of [[1, 'dde7f6', 1], [0, 'e4ecf9', 0.8]])
      for (const ox of [-32, 0, 32]) for (const oy of [-32, 0, 32]) c.oval(x + ox, y + oy + dy, rx * k, ry * k, color);
  });
  tile('terrace', (c) => {
    const rand = seeded(29); c.rect(0, 0, 32, 32, '4a4238');
    for (let j = 0; j < 4; j++) for (let i = -1; i < 4; i++) { const x = i * 10 + (j % 2) * 5 + rand() * 2, y = j * 8 + 1; c.rect(x, y, 9, 7, '8a7c66'); c.rect(x, y, 9, 2, 'b0a288'); c.rect(x + 1, y + 1, 4, 1, 'cfc3a6'); c.rect(x, y + 6, 9, 1, '655a4a'); }
    for (let i = 0; i < 5; i++) c.rect(rand() * 28, rand() * 28, 3, 1, '6f9a44');
  });
  tile('stairs', (c) => { for (let y = 0; y < 32; y += 8) { c.rect(0, y, 32, 8, 'a89a80'); c.rect(0, y, 32, 3, 'd6caac'); c.rect(0, y + 6, 32, 2, '5e5344'); c.rect(9 + y, y + 3, 1, 3, '857860'); } });
  // Rough purple rock.
  tile('caveWall', (c) => {
    const rand = seeded(13); c.rect(0, 0, 32, 32, '1d1730');
    for (const [x, y, rx, ry] of [[4, 7, 7, 7], [17, 6, 8, 6], [29, 8, 6, 8], [9, 20, 9, 7], [25, 21, 8, 7], [0, 22, 4, 6]]) { c.oval(x, y, rx, ry, '443c56'); c.oval(x - 1, y - 1.5, rx * 0.82, ry * 0.75, '625a78'); c.oval(x - 2, y - 3, rx * 0.5, ry * 0.35, '877f9c'); for (let i = 0; i < 4; i++) c.dot(x + (rand() - 0.5) * rx, y + (rand() - 0.3) * ry, '463963'); }
    c.rect(0, 28, 32, 4, '140f22');
  });
  tile('caveTop', (c) => { const rand = seeded(2); c.rect(0, 0, 32, 32, '1b152b'); for (let i = 0; i < 8; i++) { const x = rand() * 26, y = rand() * 28; c.oval(x + 3, y + 2, 4, 2, '221a35'); c.rect(x + 1, y, 4, 1, '2c2344'); } });
}

/**
 * Edges drawn over a tile where its neighbor is grass (or sand).
 * Columns: north, east, south, west, then corners NE, SE, SW, NW.
 * Rows: grass, forest, grass by water, forest by water, sand by water, mud by water.
 */
export function drawHdFringe(path) {
  const img = canvas(32 * 8, 32 * 6, { hd: true });
  const G = ['5a9430', '82b83c', '98c947', 'acd955', 'd2ee80'], F = ['3f7d2c', '5c9c34', '6fb03c', '84c247', 'aedc6a'];
  const kinds = [[G, false], [F, false], [G, true], [F, true], [['c9a968', 'e3c888', 'f5e0aa', 'fbebc0', 'fff6da'], true], [['17383a', '234f49', '2e6154', '3f7a5e', '66a273'], true]];
  kinds.forEach(([p, wet], row) => {
    const wave = (i) => Math.round(7 + 2 * Math.sin((i / 32) * Math.PI * 4) + 1.4 * Math.sin((i / 32) * Math.PI * 10 + 1));
    const bank = (put, i, d) => { // the ground's side, then foam
      if (!wet) { put(i, d, p[0]); put(i, d + 1, 'b98d55'); return; }
      for (let k = 0; k < 4; k++) put(i, d + k, k < 1 ? p[0] : k < 3 ? '7d5a3a' : '563c2a');
      if (i % 7 > 1) put(i, d + 4, 'c8f0fb');
      if (i % 9 < 5) put(i, d + 6, '8fdaf6');
    };
    for (let col = 0; col < 8; col++) {
      const c = img.cell(col * 32, row * 32, 32, 32), rand = seeded(col * 9 + row + 1);
      if (col < 4) {
        const put = (i, d, color) => { const [x, y] = [[i, d], [31 - d, i], [i, 31 - d], [d, i]][col]; c.dot(x, y, color); };
        for (let i = 0; i < 32; i++) { const deep = wave(i); for (let d = 0; d < deep; d++) put(i, d, d > deep - 3 ? p[1] : rand() < 0.16 ? p[rand() < 0.5 ? 1 : 3] : p[2]); bank(put, i, deep); }
        if (row !== 4) for (let i = 1; i < 32; i += 4) { const deep = wave(i); put(i, deep - 1, p[3]); put(i, deep - 2, p[4]); put(i + 1, deep - 1, p[3]); put(i, deep, p[1]); }
      } else {
        const [ox, oy] = [[31, 0], [31, 31], [0, 31], [0, 0]][col - 4];
        for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
          const d = Math.hypot(x - ox, y - oy) + (((x * 5 + y * 3) % 4) - 1.5) * 0.4;
          if (d < 6.5) c.dot(x, y, d > 4.5 ? p[1] : p[2]); else if (d < 7.6) c.dot(x, y, p[0]);
          else if (wet && d < 9.6) c.dot(x, y, '7d5a3a'); else if (wet && d < 10.6) c.dot(x, y, 'c8f0fb'); else if (!wet && d < 8.4) c.dot(x, y, 'b98d55');
        }
      }
    }
  });
  img.save(path, 40);
}
