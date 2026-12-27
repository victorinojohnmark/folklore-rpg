// Draws all the art. Run with: npm run art
import { copyFileSync, mkdirSync } from 'node:fs';
import { drawCreatures } from './art-creatures.mjs';
import { drawHdProps } from './art-hd-props.mjs';
import { drawHdFringe, drawHdGround } from './art-hd-tiles.mjs';
import { drawFromConcept } from './concept.mjs';
import { ITEM_ART } from './art-items.mjs';
import { drawIcons } from './art-icon.mjs';
import { drawLogo } from './art-logo.mjs';
import { drawClock } from './art-clock.mjs';
import { drawMangroves } from './concept-mangroves.mjs';
import { drawScenery } from './art-scenery.mjs';
import { drawScenes } from './concept-scenes.mjs';
import { drawFighter } from './art-fighter.mjs';
import { drawFurniture } from './art-furniture.mjs';
import { drawMonsters } from './art-monsters.mjs';
import { drawProps } from './art-props.mjs';
import { drawGround } from './art-tiles.mjs';
import { canvas } from './canvas.mjs';
import { COLS, ROWS, T } from './tiles.mjs';

/** The game now has new art (tools/new-art.mjs). The old pictures are kept in preview/old-game, and the game only takes the few it still uses. */
const STILL_USED = ['logo', 'logo-shine', 'furniture', 'spark', 'ember', 'drop', 'manananggal-legs', 'props/big-moon', 'props/moon-stone', 'props/omen-bird', 'props/loom-light', 'props/mangrove1', 'props/mangrove2'];
const out = (path) => new URL(`../${path.startsWith('sprites/') || path === 'tiles/fringe.png' ? 'preview/old-game' : 'public/assets'}/${path}`, import.meta.url);
mkdirSync(out('tiles/fringe.png').pathname.replace('fringe.png', ''), { recursive: true });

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
tile('cloud', (r) => { r(0, 0, 16, 16, 'dfe8f6'); r(2, 4, 8, 2, 'ffffff'); r(7, 11, 7, 2, 'ffffff'); });
tile('pine', (r) => { r(7, 10, 2, 6, '6b4426'); for (let i = 0; i < 10; i++) r(7 - (i >> 1), i, 2 + (i >> 1) * 2, 1, '1c6350'); });
// Simple marks for the hidden city; the game shows large pictures instead.
for (const [name, color] of [['marble', 'e6def2'], ['marble2', 'd8cdea'], ['garden', '3a5f78'], ['silverTree', 'c9b8e6'], ['balete', '1f5e42'], ['palace', 'f2c14e'], ['lamp', 'ffe9ae'], ['feast', '8e1f2b']]) {
  tile(name, (r) => { r(0, 0, 16, 16, color); r(2, 2, 12, 1, 'ffffff'); });
}
sheet.save(out('tiles/placeholder.png')); // kept for editing the maps in Tiled
const hdSheet = sheet.doubled();
drawHdGround(hdSheet);
hdSheet.save(out('tiles/ground.png'), 96);
drawHdFringe(out('tiles/fringe.png'));
mkdirSync(out('sprites/props'), { recursive: true });
drawProps((name) => out(`sprites/props/${name}.png`));
drawHdProps((name) => out(`sprites/props/${name}.png`));

mkdirSync(out('sprites/portraits'), { recursive: true });
drawFurniture((name) => out(`sprites/${name}.png`));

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
thing(11, (r, c) => { const wood = ['33251f', '5a4334', '8a6a4e']; c.limb(1, 14, 14, 3, 2.4, 1.6, wood); c.limb(1, 3, 14, 13, 2, 2.4, wood); c.limb(7, 0, 8, 15, 1.6, 2, wood); r(4, 5, 2, 2, '5ba56c'); r(11, 9, 2, 2, '5ba56c'); }); // living roots
things.save(out('sprites/things.png'));

// ---- Items (16x16 frames in one row, same order as src/data/items.ts) ----
const items = canvas(16 * 32, 16);
const item = (i, draw) => { const c = items.cell(i * 16, 0, 16, 16); draw(c.rect, c); c.shade(); c.outline('2a1d2b'); };
const bowl = (r, c, soup) => { c.oval(7.5, 9, 6.5, 5, 'a8502f'); c.oval(7.5, 7, 6.5, 3, 'cf7245'); c.oval(7.5, 7, 5, 2, soup); r(5, 13, 6, 1, '7d3820'); };
item(2, (r, c) => { r(7, 7, 1, 7, '2f7d43'); c.oval(4.5, 6, 3, 2, '55a653'); c.oval(10.5, 5, 3, 2, '6fc05a'); c.oval(7.5, 3, 2, 2, '55a653'); c.oval(10, 10, 2.5, 1.5, '3f9a48'); });
item(3, (r, c) => { c.line(3, 4, 6, 10, 4, '9a5a30'); c.line(6, 10, 11, 10, 3, '9a5a30'); r(4, 5, 1, 4, 'c98752'); r(8, 11, 3, 1, 'c98752'); });
item(4, (r, c) => { for (const x of [4, 7, 10]) { r(x, 5, 1, 9, '8fbf3f'); c.oval(x, 4, 1.5, 3, 'f2d23d'); } r(4, 10, 7, 2, 'b98645'); });
item(7, (r, c) => { c.line(2, 11, 8, 4, 3, '7a4aa0'); c.line(6, 12, 12, 5, 3, '9a62c4'); r(6, 6, 2, 2, 'fff6e0'); r(10, 7, 2, 2, 'fff6e0'); });
item(9, (r, c) => { c.line(5, 10, 12, 3, 2, 'd5dce8'); c.line(3, 8, 7, 12, 2, 'f2b63d'); c.line(2, 13, 4, 11, 2, '6b4426'); });
item(10, (r, c) => { c.line(2, 13, 10, 5, 2, 'b4d466'); c.line(10, 5, 13, 2, 3, 'f3ead6'); r(8, 6, 3, 2, 'd8393f'); });
item(11, (r, c) => { c.line(6, 9, 11, 3, 4, 'aeb8c8'); c.line(8, 9, 13, 4, 2, 'eef3fa'); c.line(2, 13, 5, 10, 3, '6b4426'); });
item(12, (r, c) => { c.oval(7.5, 8, 5, 5.5, 'f2b63d'); c.oval(7, 7.5, 3, 3.5, 'f9dc5c'); r(7, 6, 1, 4, 'b9743a'); });
item(13, (r, c) => { c.ball(7.5, 8, 6, 5.5, ['b9a7c9', 'e6def0', 'ffffff']); for (const x of [4, 7, 10]) c.line(7, 13, x, 4, 1, 'c9b8dc'); });
item(14, (r, c) => { const red = ['8a2a1c', 'd9552f', 'f59a5c']; c.ball(7.5, 9, 5, 3.6, red); c.ball(2.5, 5, 2.2, 2, red); c.ball(12.5, 5, 2.2, 2, red); for (const x of [3, 5, 10, 12]) r(x, 12, 1, 2, red[1]); r(6, 5, 1, 2, '2a1d2b'); r(9, 5, 1, 2, '2a1d2b'); });
item(15, (r, c) => { bowl(r, c, 'f7e3b0'); r(5, 5, 5, 2, 'e8653a'); r(4, 7, 2, 1, '55a653'); r(10, 7, 2, 1, '55a653'); });
item(16, (r, c) => { c.poly([[4, 10], [11, 1], [15, 2], [14, 5], [6, 12]], 'c3ccda'); c.line(5, 10, 12, 2, 1, 'ffffff'); c.line(1, 14, 4, 11, 2, '6b4426'); r(3, 9, 5, 2, 'f2b63d'); });
item(17, (r, c) => { c.line(3, 1, 7, 6, 1, 'c9a24a'); c.line(12, 1, 8, 6, 1, 'c9a24a'); c.ball(7.5, 9.5, 5, 5, ['9a6a1e', 'e0a93a', 'ffe58a']); c.poly([[7.5, 6], [11, 12], [4, 12]], '8a2a1c'); r(7, 9, 1, 2, 'ffe58a'); });
item(18, (r, c) => { r(3, 2, 10, 12, '7a3a2c'); r(4, 2, 9, 11, '9c5238'); r(4, 12, 9, 1, 'f7ecd0'); r(3, 2, 1, 12, '5a2820'); c.oval(8.5, 7, 3, 3, 'f3dc94'); c.oval(9.7, 6.2, 2.4, 2.4, '9c5238'); }); // journal

drawCreatures((name) => out(`sprites/${name}.png`));
// Last, so the designs from the concept image replace the simpler ones.
drawFromConcept((name) => out(`sprites/${name}.png`));
drawClock((name) => out(`sprites/${name}.png`));
drawMangroves((name) => out(`sprites/${name}.png`));
drawScenery((name) => out(`sprites/${name}.png`));
drawFighter((name) => out(`sprites/${name}.png`));
drawMonsters((name) => out(`sprites/${name}.png`));
drawLogo((name) => out(`sprites/${name}.png`));
drawScenes((name) => out(`sprites/${name}.png`));
const hdItems = items.doubled();
['bamboo', 'coconut', , , , 'pandesal', 'sinigang', , 'iron', , , , , , , , , , , 'tagabulag', 'tagaliwas', 'kabal', 'bayong', 'fireflyMap', 'starIron', 'wildHoney', 'kalamay', 'abaca', 'binakol', 'cloudCloth', 'terraceCloth', 'fluteItem'].forEach((name, i) => {
  const c = hdItems.cell(i * 32, 0, 32, 32);
  c.clear();
  ITEM_ART[name](c);
});
canvas(hdItems.w, hdItems.h, { px: Buffer.from(hdItems.px) }).save(out('sprites/items-big.png'), 64); // for the bag and menus
hdItems.save(out('sprites/items.png'), 64);
mkdirSync(out('icons'), { recursive: true });
drawIcons(out); // after the hero's head was saved
console.log('Art written.');
for (const name of STILL_USED) copyFileSync(out(`sprites/${name}.png`), new URL(`../public/assets/sprites/${name}.png`, import.meta.url));
