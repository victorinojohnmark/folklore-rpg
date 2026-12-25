// Draws the placeholder art and the first test map.
// The map is only written if it is missing, so edits made in Tiled are safe.
import { existsSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const out = (path) => new URL(`../public/assets/${path}`, import.meta.url);

function canvas(w, h) {
  const px = Buffer.alloc(w * h * 4);
  return {
    rect(x, y, rw, rh, hex) {
      for (let j = Math.max(0, y); j < Math.min(h, y + rh); j++)
        for (let i = Math.max(0, x); i < Math.min(w, x + rw); i++)
          px.writeUInt32BE(((parseInt(hex, 16) << 8) | 255) >>> 0, (j * w + i) * 4);
    },
    save(path) {
      const raw = Buffer.alloc((w * 4 + 1) * h);
      for (let y = 0; y < h; y++) px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
      const chunk = (type, data) => {
        const body = Buffer.concat([Buffer.from(type), data]);
        const len = Buffer.alloc(4), crc = Buffer.alloc(4);
        len.writeUInt32BE(data.length);
        crc.writeUInt32BE(crc32(body));
        return Buffer.concat([len, body, crc]);
      };
      const head = Buffer.alloc(13);
      head.writeUInt32BE(w, 0);
      head.writeUInt32BE(h, 4);
      head.set([8, 6, 0, 0, 0], 8);
      writeFileSync(out(path), Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
      ]));
    },
  };
}

// ---- Tiles (8 columns x 2 rows, 16x16) ----
const T = { grass: 1, flowers: 2, path: 3, water: 4, trunk: 5, leaves: 6, fence: 7, wall: 8,
  roof: 9, rice: 10, bridge: 11, door: 12 };
const SOLID = [T.water, T.trunk, T.fence, T.wall, T.roof, T.door];

const sheet = canvas(128, 32);
const tile = (id, draw) => {
  const ox = ((id - 1) % 8) * 16, oy = Math.floor((id - 1) / 8) * 16;
  draw((x, y, w, h, c) => sheet.rect(ox + x, oy + y, w, h, c));
};
const grass = (r) => {
  r(0, 0, 16, 16, '6fb544');
  for (const [x, y] of [[2, 3], [10, 1], [6, 8], [13, 10], [3, 13]]) {
    r(x, y, 1, 2, '4f9638');
    r(x + 1, y + 1, 1, 1, '8ccc56');
  }
};
tile(T.grass, grass);
tile(T.flowers, (r) => {
  grass(r);
  for (const [x, y, c] of [[4, 4, 'e8505b'], [11, 11, 'fff1c9']]) {
    r(x - 1, y, 3, 1, c); r(x, y - 1, 1, 3, c); r(x, y, 1, 1, 'f2b63d');
  }
});
tile(T.path, (r) => {
  r(0, 0, 16, 16, 'e3bf7f');
  r(3, 4, 2, 1, 'c99e5f'); r(11, 9, 2, 1, 'c99e5f'); r(7, 13, 1, 1, 'f2d59b'); r(12, 2, 1, 1, 'f2d59b');
});
tile(T.water, (r) => {
  r(0, 0, 16, 16, '2f8fd0');
  r(2, 4, 5, 1, '7cc8ee'); r(9, 10, 5, 1, '7cc8ee'); r(11, 3, 2, 1, '55acdf'); r(3, 12, 3, 1, '55acdf');
});
tile(T.trunk, (r) => { r(5, 0, 6, 14, '6b4426'); r(6, 0, 2, 13, '8f6036'); r(4, 13, 8, 2, '4a2f1c'); });
tile(T.leaves, (r) => {
  r(2, 1, 12, 15, '1f5c35'); r(0, 4, 16, 9, '1f5c35');
  r(3, 2, 10, 11, '2f7d43'); r(1, 5, 13, 6, '2f7d43'); r(4, 3, 5, 3, '55a653'); r(9, 7, 3, 2, '55a653');
});
tile(T.fence, (r) => {
  for (const x of [1, 6, 11]) { r(x, 3, 3, 12, 'b98645'); r(x, 3, 1, 12, 'dfb46c'); }
  r(0, 6, 16, 2, '8a5c2e'); r(0, 11, 16, 2, '8a5c2e');
});
const wall = (r) => { r(0, 0, 16, 16, 'b98645'); for (let x = 0; x < 16; x += 4) r(x, 0, 1, 16, '8a5c2e'); r(0, 14, 16, 2, '5e3d20'); };
tile(T.wall, wall);
tile(T.roof, (r) => {
  r(0, 0, 16, 16, 'd6a04c');
  for (let y = 3; y < 16; y += 4) r(0, y, 16, 1, 'a87332');
  for (let x = 1; x < 16; x += 5) r(x, 0, 1, 16, 'e8bd6d');
});
tile(T.rice, (r) => {
  r(0, 0, 16, 16, '5a8f3a');
  for (let y = 1; y < 16; y += 5) for (let x = 1; x < 16; x += 4) { r(x, y, 1, 4, 'c9d458'); r(x + 1, y + 1, 1, 3, '8fbf3f'); }
});
tile(T.bridge, (r) => { r(0, 0, 16, 16, 'a87643'); for (let x = 3; x < 16; x += 4) r(x, 0, 1, 16, '6b4426'); });
tile(T.door, (r) => { wall(r); r(3, 1, 10, 13, '4a2f1c'); r(4, 2, 8, 12, '6b4426'); r(10, 8, 1, 1, 'f2d59b'); });
sheet.save('tiles/placeholder.png');

// ---- Player (3 frames x 4 directions, 24x32) ----
const hero = canvas(72, 128);
const HAIR = '2b2336', SKIN = 'f0b98a', SHIRT = 'f3ead6', SCARF = 'd8393f', PANTS = '34507c', SHOE = '5a3a24';
['down', 'left', 'right', 'up'].forEach((dir, row) => {
  for (let f = 0; f < 3; f++) {
    const bob = f ? 1 : 0;
    const r = (x, y, w, h, c) => hero.rect(f * 24 + x, row * 32 + y, w, h, c);
    // Legs: one lifts on each step frame.
    r(8, 24, 3, f === 1 ? 4 : 5, PANTS); r(13, 24, 3, f === 2 ? 4 : 5, PANTS);
    r(8, f === 1 ? 28 : 29, 3, 2, SHOE); r(13, f === 2 ? 28 : 29, 3, 2, SHOE);
    const b = (x, y, w, h, c) => r(x, y + bob, w, h, c);
    b(6, 17, 12, 8, HAIR); b(7, 17, 10, 7, SHIRT); b(7, 23, 10, 1, SHOE); // body
    b(6, 19, 2, 4, SKIN); b(16, 19, 2, 4, SKIN); // arms
    b(4, 3, 16, 13, HAIR); b(6, 1, 12, 16, HAIR); // head
    b(8, 0, 2, 1, HAIR); b(13, 0, 3, 1, HAIR);
    if (dir === 'down') { b(6, 9, 12, 7, SKIN); b(8, 10, 2, 3, HAIR); b(14, 10, 2, 3, HAIR); b(9, 8, 3, 2, HAIR); }
    if (dir === 'left') { b(5, 9, 9, 7, SKIN); b(7, 10, 2, 3, HAIR); }
    if (dir === 'right') { b(10, 9, 9, 7, SKIN); b(15, 10, 2, 3, HAIR); }
    b(7, 16, 10, 2, SCARF);
    if (dir === 'down') b(11, 18, 3, 2, SCARF);
  }
});
hero.save('sprites/player.png');

// ---- Test map (40x30 tiles) ----
if (existsSync(out('maps/test.tmj'))) {
  console.log('Kept the existing maps/test.tmj');
} else {
  const W = 40, H = 30;
  const blank = () => Array(W * H).fill(0);
  const ground = blank().fill(T.grass), solid = blank(), above = blank();
  const fill = (layer, x, y, w, h, id) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) layer[j * W + i] = id;
  };
  const tree = (x, y) => { fill(solid, x, y, 1, 1, T.trunk); if (y > 0) fill(above, x, y - 1, 1, 1, T.leaves); };

  for (let i = 0; i < W * H; i++) if ((i * 7919) % 23 === 0) ground[i] = T.flowers;
  fill(ground, 26, 0, 3, H, T.water);
  fill(ground, 2, 15, 36, 2, T.path);
  fill(ground, 9, 9, 2, 6, T.path);
  fill(ground, 26, 15, 3, 2, T.bridge);
  fill(ground, 31, 20, 6, 6, T.rice);

  // Hut: the top roof row is drawn over the player, so you can walk behind it.
  fill(above, 7, 5, 6, 1, T.roof);
  fill(solid, 7, 6, 6, 2, T.roof);
  fill(solid, 7, 8, 6, 1, T.wall);
  fill(solid, 9, 8, 1, 1, T.door);

  fill(solid, 4, 12, 5, 1, T.fence);
  fill(solid, 11, 12, 5, 1, T.fence);
  for (let x = 0; x < W; x++) if (x < 26 || x > 28) { tree(x, 1); tree(x, H - 1); }
  for (let y = 2; y < H - 1; y++) { tree(0, y); tree(W - 1, y); }
  for (const [x, y] of [[5, 20], [8, 23], [12, 20], [15, 25], [19, 21], [22, 24], [18, 6], [21, 10],
    [31, 5], [34, 8], [36, 4], [32, 11], [37, 12], [30, 26]]) tree(x, y);

  const layer = (id, name, data) => ({ id, name, type: 'tilelayer', x: 0, y: 0, width: W, height: H, opacity: 1, visible: true, data });
  writeFileSync(out('maps/test.tmj'), JSON.stringify({
    type: 'map', version: '1.10', tiledversion: '1.11.0', orientation: 'orthogonal', renderorder: 'right-down',
    infinite: false, compressionlevel: -1, width: W, height: H, tilewidth: 16, tileheight: 16,
    nextlayerid: 5, nextobjectid: 2,
    layers: [layer(1, 'ground', ground), layer(2, 'solid', solid), layer(3, 'above', above), {
      id: 4, name: 'points', type: 'objectgroup', draworder: 'topdown', x: 0, y: 0, opacity: 1, visible: true,
      objects: [{ id: 1, name: 'spawn', type: '', point: true, x: 160, y: 200, width: 0, height: 0, rotation: 0, visible: true }],
    }],
    tilesets: [{
      firstgid: 1, name: 'placeholder', image: '../tiles/placeholder.png', imagewidth: 128, imageheight: 32,
      tilewidth: 16, tileheight: 16, columns: 8, tilecount: 16, margin: 0, spacing: 0,
      tiles: SOLID.map((id) => ({ id: id - 1, properties: [{ name: 'collides', type: 'bool', value: true }] })),
    }],
  }));
}
