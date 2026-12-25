// Draws all the art. Run with: npm run art
import { mkdirSync } from 'node:fs';
import { drawProps } from './art-props.mjs';
import { drawFringe, drawGround } from './art-tiles.mjs';
import { canvas } from './canvas.mjs';
import { COLS, ROWS, T } from './tiles.mjs';

const out = (path) => new URL(`../public/assets/${path}`, import.meta.url);

// ---- Tiles (16x16) ----
const sheet = canvas(COLS * 16, ROWS * 16);
const tile = (name, draw) => {
  const i = T[name] - 1;
  const c = sheet.cell((i % COLS) * 16, Math.floor(i / COLS) * 16, 16, 16);
  draw(c.rect, c);
};
const speckle = (r, base, dark, light) => {
  r(0, 0, 16, 16, base);
  for (const [x, y] of [[2, 3], [10, 1], [6, 8], [13, 10], [3, 13]]) {
    r(x, y, 1, 2, dark);
    r(x + 1, y + 1, 1, 1, light);
  }
};
const grass = (r) => speckle(r, '6fb544', '4f9638', '8ccc56');
tile('grass', grass);
tile('flowers', (r) => {
  grass(r);
  for (const [x, y, c] of [[4, 4, 'e8505b'], [11, 11, 'fff1c9']]) {
    r(x - 1, y, 3, 1, c); r(x, y - 1, 1, 3, c); r(x, y, 1, 1, 'f2b63d');
  }
});
tile('forest', (r) => speckle(r, '4c8f45', '37733a', '68a850'));
tile('tallGrass', (r) => {
  speckle(r, '4c8f45', '37733a', '68a850');
  for (const x of [1, 5, 9, 13]) { r(x, 6, 1, 8, '2c6334'); r(x + 1, 4, 1, 10, '7dbb58'); r(x + 2, 7, 1, 7, '37733a'); }
});
tile('path', (r) => {
  r(0, 0, 16, 16, 'e3bf7f');
  r(3, 4, 2, 1, 'c99e5f'); r(11, 9, 2, 1, 'c99e5f'); r(7, 13, 1, 1, 'f2d59b'); r(12, 2, 1, 1, 'f2d59b');
});
tile('sand', (r) => { r(0, 0, 16, 16, 'f0d9a0'); r(4, 5, 1, 1, 'd9ba78'); r(12, 11, 1, 1, 'd9ba78'); r(9, 3, 1, 1, 'fff0c4'); });
tile('water', (r) => {
  r(0, 0, 16, 16, '2f8fd0');
  r(2, 4, 5, 1, '7cc8ee'); r(9, 10, 5, 1, '7cc8ee'); r(11, 3, 2, 1, '55acdf'); r(3, 12, 3, 1, '55acdf');
});
tile('trunk', (r) => { r(5, 0, 6, 14, '6b4426'); r(6, 0, 2, 13, '8f6036'); r(4, 13, 8, 2, '4a2f1c'); });
tile('leaves', (r) => {
  r(2, 1, 12, 15, '1f5c35'); r(0, 4, 16, 9, '1f5c35');
  r(3, 2, 10, 11, '2f7d43'); r(1, 5, 13, 6, '2f7d43'); r(4, 3, 5, 3, '55a653'); r(9, 7, 3, 2, '55a653');
});
tile('fence', (r) => {
  for (const x of [1, 6, 11]) { r(x, 3, 3, 12, 'b98645'); r(x, 3, 1, 12, 'dfb46c'); }
  r(0, 6, 16, 2, '8a5c2e'); r(0, 11, 16, 2, '8a5c2e');
});
const wall = (r) => {
  r(0, 0, 16, 16, 'b98645');
  for (let x = 0; x < 16; x += 4) r(x, 0, 1, 16, '8a5c2e');
  r(0, 14, 16, 2, '5e3d20');
};
tile('wall', wall);
tile('window', (r) => { // capiz shell window
  wall(r); r(2, 2, 12, 10, '5e3d20');
  for (let y = 3; y < 11; y += 3) for (let x = 3; x < 13; x += 3) r(x, y, 2, 2, (x + y) % 2 ? 'e9f3ee' : 'bfe0dc');
});
tile('door', (r) => { wall(r); r(3, 1, 10, 13, '4a2f1c'); r(4, 2, 8, 12, '6b4426'); r(10, 8, 1, 1, 'f2d59b'); });
const roof = (r) => {
  r(0, 0, 16, 16, 'd6a04c');
  for (let y = 3; y < 16; y += 4) r(0, y, 16, 1, 'a87332');
  for (let x = 1; x < 16; x += 5) r(x, 0, 1, 16, 'e8bd6d');
};
tile('roof', roof);
tile('roofL', (r) => { roof(r); r(0, 0, 2, 16, '8a5c2e'); });
tile('roofR', (r) => { roof(r); r(14, 0, 2, 16, '8a5c2e'); });
tile('rice', (r) => {
  r(0, 0, 16, 16, '5a8f3a');
  for (let y = 1; y < 16; y += 5) for (let x = 1; x < 16; x += 4) { r(x, y, 1, 4, 'c9d458'); r(x + 1, y + 1, 1, 3, '8fbf3f'); }
});
tile('bridge', (r) => { r(0, 0, 16, 16, 'a87643'); for (let x = 3; x < 16; x += 4) r(x, 0, 1, 16, '6b4426'); });
tile('dock', (r) => { r(0, 0, 16, 16, 'a87643'); for (let x = 3; x < 16; x += 4) r(x, 0, 1, 16, '6b4426'); r(0, 0, 16, 1, '5e3d20'); r(0, 15, 16, 1, '5e3d20'); });
tile('counter', (r) => { r(0, 0, 16, 16, '8a5c2e'); r(0, 0, 16, 6, 'dfb46c'); r(0, 6, 16, 1, '5e3d20'); r(0, 11, 16, 1, '6b4426'); });
tile('goods', (r) => {
  r(0, 0, 16, 16, '8a5c2e'); r(0, 0, 16, 6, 'dfb46c'); r(0, 6, 16, 1, '5e3d20'); r(0, 11, 16, 1, '6b4426');
  r(2, 1, 3, 3, 'e8505b'); r(6, 2, 3, 3, 'f2b63d'); r(10, 1, 4, 3, '6fb544');
});
tile('awning', (r) => { for (let x = 0; x < 16; x += 8) { r(x, 0, 4, 14, 'd8393f'); r(x + 4, 0, 4, 14, 'f3ead6'); } r(0, 0, 16, 2, '8a2430'); r(0, 13, 16, 1, '8a2430'); });
tile('well', (r, c) => { c.oval(7.5, 9, 7, 6, '6d7480'); c.oval(7.5, 7, 6.5, 4.5, 'a6adb8'); c.oval(7.5, 7, 4.5, 3, '2f8fd0'); r(5, 6, 3, 1, '7cc8ee'); });
tile('palmTrunk', (r) => { r(6, 0, 4, 15, '9a6d3c'); for (let y = 1; y < 15; y += 3) r(6, y, 4, 1, '6b4426'); r(5, 13, 6, 2, '6b4426'); });
tile('mound', (r, c) => { c.oval(7.5, 13, 7.5, 9, '7a4e2c'); c.oval(6.5, 12, 5, 7, 'a06a3c'); r(6, 10, 4, 4, '2b1a14'); r(7, 11, 1, 1, 'f2d23d'); r(9, 11, 1, 1, 'f2d23d'); });
tile('sign', (r) => { r(7, 9, 2, 7, '5e3d20'); r(1, 2, 14, 8, '5e3d20'); r(2, 3, 12, 6, 'dfb46c'); r(4, 5, 8, 1, '6b4426'); r(4, 7, 5, 1, '6b4426'); });
tile('pot', (r, c) => { c.oval(7.5, 10, 6, 5.5, 'a8502f'); c.oval(6, 9, 3, 3.5, 'cf7245'); r(4, 3, 8, 3, '7d3820'); });
tile('bush', (r, c) => { c.oval(7.5, 9, 7.5, 6.5, '1f5c35'); c.oval(7, 8, 6, 5, '3f9a48'); r(4, 6, 2, 2, 'e8505b'); r(10, 8, 2, 2, 'e8505b'); r(7, 11, 2, 2, 'fff1c9'); });
tile('banana', (r, c) => {
  r(7, 7, 3, 9, '9cba5a');
  c.line(8, 8, 1, 3, 3, '3f9a48'); c.line(8, 8, 13, 2, 3, '55a653'); c.line(8, 8, 0, 11, 2, '2f7d43'); c.line(8, 7, 13, 10, 2, '3f9a48');
  r(9, 9, 2, 4, 'f2d23d');
});
tile('boatL', (r) => { r(1, 5, 15, 7, '6b4426'); r(3, 6, 13, 4, 'dfb46c'); r(0, 4, 3, 5, '6b4426'); r(9, 6, 2, 4, '8a5c2e'); });
tile('boatR', (r) => { r(0, 5, 15, 7, '6b4426'); r(0, 6, 13, 4, 'dfb46c'); r(13, 4, 3, 5, '6b4426'); r(5, 6, 2, 4, '8a5c2e'); });
tile('campfire', (r, c) => { c.oval(7.5, 12, 7, 3, '6d7480'); c.line(3, 12, 11, 10, 2, '6b4426'); c.oval(7.5, 7.5, 3.5, 5.5, 'e8752e'); c.oval(7.5, 9, 2, 3.5, 'f9dc5c'); });
tile('bamboo', (r) => { for (const x of [2, 7, 12]) { r(x, 0, 3, 16, '7fae3f'); r(x, 0, 1, 16, 'b4d466'); r(x, 5, 3, 1, '4f7a2c'); r(x, 12, 3, 1, '4f7a2c'); } });
tile('bambooTop', (r, c) => { for (const x of [2, 7, 12]) { r(x, 5, 3, 11, '7fae3f'); r(x, 5, 1, 11, 'b4d466'); } for (const [x, y] of [[0, 5], [6, 2], [11, 5], [3, 9]]) c.line(x, y, x + 4, y + 2, 2, '4f9638'); });
tile('caveFloor', (r) => { r(0, 0, 16, 16, '4b3a4e'); r(3, 4, 3, 1, '3c2d42'); r(10, 11, 3, 1, '3c2d42'); r(12, 3, 1, 1, '66506a'); r(5, 12, 1, 1, '66506a'); });
tile('caveWall', (r) => {
  r(0, 0, 16, 16, '3a3054'); r(0, 0, 16, 2, '6a5a8c');
  r(0, 8, 16, 1, '241c38'); r(7, 2, 1, 6, '241c38'); r(3, 9, 1, 6, '241c38'); r(12, 9, 1, 6, '241c38'); r(0, 15, 16, 1, '1a1428');
});
tile('caveTop', (r) => { r(0, 0, 16, 16, '1f1830'); r(4, 5, 2, 1, '2e2446'); r(11, 11, 2, 1, '2e2446'); });
tile('caveDoor', (r) => { r(0, 0, 16, 16, '0d0a14'); r(0, 13, 16, 3, '241c38'); });
tile('crystal', (r, c) => { c.line(7, 2, 5, 14, 4, '6b5ad6'); c.line(3, 7, 3, 14, 3, '8f7df0'); c.line(12, 6, 10, 14, 3, '8f7df0'); r(8, 3, 1, 8, 'd8d0ff'); });
tile('mural', (r) => {
  r(0, 0, 16, 16, '3a3054'); r(1, 1, 14, 13, '8d7a63'); r(0, 15, 16, 1, '1a1428');
  r(3, 4, 2, 7, '4f7a2c'); r(7, 4, 3, 3, 'f3ead6'); r(11, 8, 3, 3, 'a8502f'); r(12, 6, 1, 2, 'a8502f');
});
tile('rubble', (r) => { r(0, 0, 16, 16, '4b3a4e'); r(2, 9, 4, 3, '6a5a8c'); r(9, 4, 3, 3, '6a5a8c'); r(11, 11, 3, 2, '3a3054'); });
tile('rock', (r, c) => { c.oval(7.5, 9, 7, 6, '3a3054'); c.oval(6.5, 7.5, 5, 4, '6a5a8c'); });
// Palm crown: 3 tiles wide, 2 tiles tall.
{
  const order = ['palm1', 'palm2', 'palm3', 'palm4', 'palm5', 'palm6'];
  order.forEach((name, i) => tile(name, (_r, c) => {
    const ox = (i % 3) * 16, oy = Math.floor(i / 3) * 16;
    const leaf = (x, y, dark, light) => {
      c.line(23 - ox, 16 - oy, x - ox, y - oy, 5, dark);
      c.line(23 - ox, 16 - oy, x - ox, y - oy, 2, light);
    };
    for (const [x, y] of [[2, 8], [8, 1], [22, 0], [36, 1], [42, 8]]) leaf(x, y, '1f6b3a', '55a653');
    for (const [x, y] of [[1, 20], [10, 26], [34, 26], [42, 20]]) leaf(x, y, '2f7d43', '6fc05a');
    c.oval(21 - ox, 20 - oy, 3, 3, '6b4426'); c.oval(27 - ox, 20 - oy, 3, 3, '6b4426');
  }));
}
drawGround(tile);
sheet.save(out('tiles/placeholder.png'));
drawFringe(out('tiles/fringe.png'));
mkdirSync(out('sprites/props'), { recursive: true });
drawProps((name) => out(`sprites/props/${name}.png`));

// ---- People (3 frames x 4 directions, 24x32) ----
const EYES = '2b2336', SHOE = '5a3a24';
function person(file, { hair, skin = 'f0b98a', shirt, scarf, pants, hat, bun }) {
  const mix = (hex, k) => [0, 2, 4].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k + (k > 1 ? 14 : 0)))).toString(16).padStart(2, '0')).join('');
  const hairLight = mix(hair, 1.45), shirtDark = mix(shirt, 0.78), scarfDark = scarf && mix(scarf, 0.7);
  const img = canvas(72, 128);
  ['down', 'left', 'right', 'up'].forEach((dir, row) => {
    for (let f = 0; f < 3; f++) {
      const c = img.cell(f * 24, row * 32, 24, 32);
      const r = c.rect, bob = f ? 1 : 0;
      const b = (x, y, w, h, col) => r(x, y + bob, w, h, col);
      r(8, 24, 3, f === 1 ? 4 : 5, pants); r(13, 24, 3, f === 2 ? 4 : 5, pants);
      r(8, f === 1 ? 28 : 29, 3, 2, SHOE); r(13, f === 2 ? 28 : 29, 3, 2, SHOE);
      b(7, 17, 10, 7, shirt); b(7, 23, 10, 1, SHOE);
      b(5, 18, 2, 5, skin); b(17, 18, 2, 5, skin); b(5, 18, 2, 2, shirt); b(17, 18, 2, 2, shirt);
      b(4, 4, 16, 11, hair); b(6, 2, 12, 14, hair);
      if (bun) { b(9, 0, 6, 3, hair); b(10, 0, 3, 1, hairLight); }
      if (!bun && !hat) { b(5, 3, 2, 2, hair); b(9, 1, 3, 2, hair); b(15, 2, 4, 2, hair); b(3, 8, 1, 4, hair); b(20, 8, 1, 4, hair); }
      const cheek = 'e58f78', skinDark = 'd6946a';
      if (dir === 'down') {
        b(6, 8, 12, 8, skin); b(6, 15, 12, 1, skinDark);
        for (const x of [8, 14]) { b(x, 10, 2, 4, EYES); b(x, 10, 1, 2, 'ffffff'); }
        b(6, 13, 2, 1, cheek); b(16, 13, 2, 1, cheek); b(11, 14, 2, 1, skinDark);
        b(6, 7, 3, 3, hair); b(9, 7, 4, 2, hair); b(13, 7, 2, 1, hair); b(15, 7, 3, 3, hair); // fringe
      }
      if (dir === 'left') { b(5, 8, 9, 8, skin); b(5, 15, 9, 1, skinDark); b(7, 10, 2, 4, EYES); b(7, 10, 1, 2, 'ffffff'); b(6, 13, 1, 1, cheek); b(5, 7, 8, 2, hair); b(11, 8, 3, 3, hair); }
      if (dir === 'right') { b(10, 8, 9, 8, skin); b(10, 15, 9, 1, skinDark); b(15, 10, 2, 4, EYES); b(16, 10, 1, 2, 'ffffff'); b(17, 13, 1, 1, cheek); b(11, 7, 8, 2, hair); b(10, 8, 3, 3, hair); }
      b(8, 3, 5, 1, hairLight); b(6, 4, 3, 1, hairLight); b(7, 5, 1, 1, hairLight);
      if (dir === 'up') { b(8, 8, 1, 4, hairLight); b(14, 9, 1, 4, hairLight); }
      if (dir === 'down' || dir === 'up') { b(7, 21, 1, 2, shirtDark); b(16, 18, 1, 5, shirtDark); b(9, 22, 6, 1, shirtDark); }
      b(7, 23, 10, 1, SHOE); if (dir === 'down') b(11, 23, 2, 1, 'f2b63d');
      if (scarf) { b(7, 16, 10, 2, scarf); b(7, 17, 10, 1, scarfDark); if (dir === 'down') { b(11, 18, 3, 3, scarf); b(13, 19, 1, 2, scarfDark); } if (dir === 'up') b(9, 18, 2, 3, scarfDark); }
      if (hat) { b(1, 6, 22, 2, '9a6c34'); b(2, 6, 20, 1, 'c4924e'); b(4, 4, 16, 2, 'dfb46c'); b(7, 2, 10, 2, 'e8c486'); b(10, 1, 4, 1, 'f7dca0'); b(6, 5, 12, 1, 'b98645'); }
      c.outline('2a1d2b');
    }
  });
  img.save(out(`sprites/${file}.png`));
}
person('player', { hair: '3a2f4a', shirt: 'f3ead6', scarf: 'd8393f', pants: '34507c' });
person('aling-rosa', { hair: 'c9c6d2', shirt: '4f8a6a', scarf: 'e6d3a0', pants: '6b4a7c', bun: true });
person('mang-tomas', { hair: '4a3426', skin: 'd99b6c', shirt: '9cba5a', pants: '7a5a3a', hat: true });
person('aling-nena', { hair: '2f2530', shirt: 'e8752e', scarf: 'f2b63d', pants: '8a2430', bun: true });
person('totoy', { hair: '3a2a20', skin: 'e0a878', shirt: '3f8fd0', pants: 'a8502f' });

// ---- Things (16x16 frames in one row) ----
const things = canvas(16 * 12, 16);
const thing = (i, draw) => { const c = things.cell(i * 16, 0, 16, 16); draw(c.rect, c); };
const chest = (r) => { r(1, 5, 14, 10, '5e3d20'); r(2, 6, 12, 8, 'b9743a'); r(1, 9, 14, 1, 'f2b63d'); r(7, 8, 2, 4, 'f9dc5c'); };
thing(0, chest);
thing(1, (r) => { chest(r); r(1, 3, 14, 6, '5e3d20'); r(2, 5, 12, 4, '1a1428'); });
const torch = (r) => { r(5, 9, 6, 2, '8d93a0'); r(6, 11, 4, 3, '6d7480'); r(4, 14, 8, 2, '6d7480'); };
thing(2, torch);
thing(3, (r, c) => { torch(r); c.oval(7.5, 5, 3, 4.5, 'e8752e'); c.oval(7.5, 6, 1.5, 3, 'f9dc5c'); });
thing(4, (r, c) => { torch(r); c.oval(8, 4.5, 2.5, 4.5, 'e8752e'); c.oval(8, 6.5, 1.5, 2, 'f9dc5c'); });
thing(5, (r) => { for (const x of [1, 6, 11]) { r(x, 0, 4, 16, '4a4f5c'); r(x, 0, 1, 16, '9aa2b1'); } r(0, 4, 16, 2, '6d7480'); r(0, 11, 16, 2, '6d7480'); });
const heart = (left, right) => (r, c) => {
  const half = (x, col) => { r(x, 5, 4, 4, col); };
  half(4, left); half(8, right);
  r(5, 4, 2, 1, left); r(9, 4, 2, 1, right);
  r(5, 9, 3, 1, left); r(8, 9, 3, 1, right); r(6, 10, 2, 1, left); r(8, 10, 2, 1, right); r(7, 11, 1, 1, left); r(8, 11, 1, 1, right);
  if (left === 'e8505b') r(5, 5, 1, 2, 'ffc2c6');
  c.outline('1a1428');
};
thing(6, heart('e8505b', 'e8505b'));
thing(7, heart('e8505b', '4a4458'));
thing(8, heart('4a4458', '4a4458'));
thing(9, (r, c) => { c.oval(7.5, 7.5, 7, 6.5, '6a5a8c'); c.oval(6, 6, 4, 3.5, '9a8abf'); c.outline('1a1428'); });
thing(10, (r, c) => c.oval(7.5, 9, 7, 4, '14101c'));
thing(11, (r, c) => { for (let i = 0; i < 4; i++) c.line(3 + i * 2, 13 - i, 6 + i * 2, 2 + i, 1, 'f9dc5c'); });
things.save(out('sprites/things.png'));

// ---- Items (16x16 frames in one row, same order as src/data/items.ts) ----
const items = canvas(16 * 13, 16);
const item = (i, draw) => { const c = items.cell(i * 16, 0, 16, 16); draw(c.rect, c); c.shade(); c.outline('2a1d2b'); };
const bowl = (r, c, soup) => { c.oval(7.5, 9, 6.5, 5, 'a8502f'); c.oval(7.5, 7, 6.5, 3, 'cf7245'); c.oval(7.5, 7, 5, 2, soup); r(5, 13, 6, 1, '7d3820'); };
item(0, (r, c) => { c.line(3, 11, 10, 3, 3, '7fae3f'); c.line(3, 11, 10, 3, 1, 'b4d466'); r(6, 8, 3, 1, '4f7a2c'); });
item(1, (r, c) => { c.oval(7.5, 8, 6, 6, '6b4426'); c.oval(6, 6, 3, 3, '8f6036'); r(8, 5, 1, 1, '2a1d2b'); r(11, 5, 1, 1, '2a1d2b'); r(9, 8, 1, 1, '2a1d2b'); });
item(2, (r, c) => { r(7, 7, 1, 7, '2f7d43'); c.oval(4.5, 6, 3, 2, '55a653'); c.oval(10.5, 5, 3, 2, '6fc05a'); c.oval(7.5, 3, 2, 2, '55a653'); c.oval(10, 10, 2.5, 1.5, '3f9a48'); });
item(3, (r, c) => { c.line(3, 4, 6, 10, 4, '9a5a30'); c.line(6, 10, 11, 10, 3, '9a5a30'); r(4, 5, 1, 4, 'c98752'); r(8, 11, 3, 1, 'c98752'); });
item(4, (r, c) => { for (const x of [4, 7, 10]) { r(x, 5, 1, 9, '8fbf3f'); c.oval(x, 4, 1.5, 3, 'f2d23d'); } r(4, 10, 7, 2, 'b98645'); });
item(5, (r, c) => { c.oval(7.5, 9, 6.5, 4.5, 'c98a45'); c.oval(7, 7.5, 5, 2.5, 'e8bd6d'); r(4, 8, 8, 1, 'a87332'); });
item(6, (r, c) => { bowl(r, c, 'e0b45a'); r(4, 6, 2, 2, '3f9a48'); r(9, 6, 2, 1, 'e8505b'); r(7, 7, 2, 1, '6fc05a'); });
item(7, (r, c) => { c.line(2, 11, 8, 4, 3, '7a4aa0'); c.line(6, 12, 12, 5, 3, '9a62c4'); r(6, 6, 2, 2, 'fff6e0'); r(10, 7, 2, 2, 'fff6e0'); });
item(8, (r, c) => { c.oval(7.5, 9, 6.5, 5, '6d7480'); c.oval(6, 7, 4, 3, '9aa2b1'); r(9, 9, 3, 2, 'cf7245'); r(5, 10, 2, 2, 'cf7245'); });
item(9, (r, c) => { c.line(5, 10, 12, 3, 2, 'd5dce8'); c.line(3, 8, 7, 12, 2, 'f2b63d'); c.line(2, 13, 4, 11, 2, '6b4426'); });
item(10, (r, c) => { c.line(2, 13, 10, 5, 2, 'b4d466'); c.line(10, 5, 13, 2, 3, 'f3ead6'); r(8, 6, 3, 2, 'd8393f'); });
item(11, (r, c) => { c.line(6, 9, 11, 3, 4, 'aeb8c8'); c.line(8, 9, 13, 4, 2, 'eef3fa'); c.line(2, 13, 5, 10, 3, '6b4426'); });
item(12, (r, c) => { c.oval(7.5, 8, 5, 5.5, 'f2b63d'); c.oval(7, 7.5, 3, 3.5, 'f9dc5c'); r(7, 6, 1, 4, 'b9743a'); });
items.save(out('sprites/items.png'));

// ---- Sword slash (32x32, pointing right) ----
const slash = canvas(32, 32);
{
  const c = slash.cell(0, 0, 32, 32);
  for (let a = -65; a <= 65; a += 2) {
    const t = (a * Math.PI) / 180, w = 7 * Math.cos((a / 65) * 1.4);
    for (let d = 0; d < w; d += 0.5)
      c.dot(Math.round(12 + Math.cos(t) * (16 - d)), Math.round(16 + Math.sin(t) * (15 - d)), d < 2 ? 'ffffff' : 'bfe8f5');
  }
}
slash.save(out('sprites/slash.png'));

// ---- Creatures: frame 0 calm, 1 wind-up, 2 attack, 3 tired ----
function creature(file, size, draw) {
  const img = canvas(size * 4, size);
  for (let f = 0; f < 4; f++) {
    const c = img.cell(f * size, 0, size, size);
    draw(c, f);
    c.shade(1.25, 0.72);
    c.outline('1a1020');
  }
  img.save(out(`sprites/${file}.png`));
}
const angry = 'ff5a4a';
creature('aswang', 32, (c, f) => {
  const up = [0, -5, 4, 6][f], y = f === 3 ? 3 : 0;
  for (const s of [-1, 1]) {
    const X = (d) => Math.round(15 + s * d);
    for (let k = 0; k < 7; k++) c.line(X(4), 15 + y, X(14 - k), 9 + y + up + k * 2, 2, k % 3 === 2 ? '5c2340' : '8a3558');
    c.line(X(4), 14 + y, X(14), 8 + y + up, 1, 'c0607c');
    c.line(X(5), 6 + y, X(7), 1 + y, 2, '3a2a45');
  }
  c.oval(15.5, 21 + y, 5, 5.5, '6d5a80');
  c.oval(15.5, 11 + y, 7.5, 6.5, '3a2a45');
  c.oval(15.5, 13 + y, 6, 4.5, 'c9a8c0');
  const eye = f === 3 ? '3a2a45' : f ? angry : 'f2d23d';
  c.rect(11, 12 + y, 3, f === 3 ? 1 : 3, eye); c.rect(18, 12 + y, 3, f === 3 ? 1 : 3, eye);
  c.rect(13, 16 + y, 1, 2, 'ffffff'); c.rect(18, 16 + y, 1, 2, 'ffffff');
});
creature('tiyanak', 32, (c, f) => {
  if (f === 0) { // a baby wrapped in a blanket
    c.oval(15.5, 21, 9, 7, 'e6d3a0'); c.oval(15.5, 23, 7, 4, 'cdb67c');
    c.oval(15.5, 14, 6.5, 6, 'e6d3a0'); c.oval(15.5, 14.5, 5, 4.5, 'e0b090');
    c.rect(12, 14, 3, 1, '2b2336'); c.rect(17, 14, 3, 1, '2b2336'); c.rect(12, 15, 1, 3, '7cc8ee'); c.rect(19, 15, 1, 3, '7cc8ee');
    c.rect(15, 17, 2, 1, '8a2430');
    return;
  }
  const y = f === 3 ? 3 : f === 2 ? -2 : 0;
  for (const s of [-1, 1]) {
    c.line(Math.round(15 + s * 5), 20 + y, Math.round(15 + s * 10), (f === 2 ? 14 : 24) + y, 2, 'a9b58a');
    c.line(Math.round(15 + s * 3), 25 + y, Math.round(15 + s * 5), 28 + y, 2, 'a9b58a');
    c.line(Math.round(15 + s * 6), 11 + y, Math.round(15 + s * 11), 8 + y, 2, 'a9b58a');
  }
  c.oval(15.5, 22 + y, 5, 5, 'a9b58a'); c.oval(15.5, 25 + y, 5, 2.5, 'e6d3a0');
  c.oval(15.5, 12 + y, 8, 7, 'bcc79a');
  const eye = f === 3 ? '4a5236' : angry;
  c.rect(10, 10 + y, 4, f === 3 ? 1 : 3, eye); c.rect(18, 10 + y, 4, f === 3 ? 1 : 3, eye);
  c.rect(11, 15 + y, 10, 3, '4a1420'); for (let x = 11; x < 21; x += 3) c.rect(x, 15 + y, 1, 2, 'ffffff');
});
creature('tikbalang', 64, (c, f) => {
  const fur = '7a4a2c', dark = '4e2d1e', light = '9c6640', mane = '2a1a24';
  const lean = [0, -4, 6, 0][f], low = [0, 3, 4, 9][f];
  // Long legs with hooves.
  for (const [x, d] of [[24, f === 2 ? -8 : -2], [35, f === 2 ? 8 : 2]]) {
    c.line(x, 38 + low, x + d, 48, 5, dark); c.line(x + d, 48, x + Math.round(d / 2), 57, 4, fur); c.rect(x + Math.round(d / 2) - 1, 58, 7, 4, mane);
  }
  c.oval(31 + lean / 2, 31 + low, 10, 11, fur); c.oval(31 + lean / 2, 32 + low, 6, 7, light);
  // Arms.
  const reach = [14, 2, 6, 16][f];
  c.line(20 + lean, 25 + low, 13 + lean, 30 + reach - 6 + low, 5, dark); c.line(38 + lean, 25 + low, 45 + lean, 30 + reach - 6 + low, 5, dark);
  // Neck, mane and horse head facing right.
  const h = lean + (f === 2 ? 6 : 0), v = low + (f === 2 ? 6 : 0);
  c.line(29 + lean, 24 + low, 31 + h, 13 + v, 9, fur);
  c.line(25 + lean, 26 + low, 27 + h, 7 + v, 5, mane);
  c.oval(35 + h, 11 + v, 7, 6, fur); c.oval(43 + h, 14 + v, 7, 4.5, light); c.rect(47 + h, 13 + v, 2, 2, mane);
  c.line(31 + h, 6 + v, 30 + h, 1 + v, 3, fur); c.line(36 + h, 5 + v, 37 + h, 1 + v, 3, fur);
  c.rect(28 + h, 4 + v, 5, 4, mane);
  c.rect(36 + h, 9 + v, 4, f === 3 ? 1 : 3, f === 3 ? mane : f ? angry : 'f2d23d');
  c.rect(27 + h, 9 + v, 2, 8, 'f2d23d'); // the golden hairs in its mane
});
console.log('Art written.');
