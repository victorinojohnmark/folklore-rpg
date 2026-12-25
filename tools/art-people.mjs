// Large portraits for the dialogue box (56x56), chests and torch stands.
import { canvas, seeded } from './canvas.mjs';

const INK = '1f1524', WHITE = 'ffffff', EYE = '2a1c30';
const SKIN = ['bf7d58', 'eab48a', 'ffd7b0'], TAN = ['94603f', 'c98d62', 'e8b588'], PALE = ['a9aecb', 'dfe2f2', 'ffffff'];

const PEOPLE = {
  player: {
    skin: SKIN, hair: ['1d1a30', '332f4f', '5b5683'], top: ['b7ab98', 'efe6d3', 'fffdf5'], legs: ['22334f', '35507c', '5273a5'],
    scarf: ['8e1f2b', 'd8393f', 'f5736a'], belt: '6b4426', style: 'messy',
  },
  'aling-rosa': {
    skin: SKIN, hair: ['8683a0', 'bdbace', 'ebe9f4'], top: ['2c5e4a', '45876a', '6fb48f'], skirt: ['4b325e', '6f4d8a', '9673b0'],
    shawl: ['b39f74', 'e8d9ae', 'fff6d8'], style: 'bun', old: true,
  },
  'mang-tomas': {
    skin: TAN, hair: ['2a1c18', '45301f', '6b4c30'], top: ['5d7a38', '88a850', 'b5cf78'], legs: ['5a4028', '80603c', 'a58258'],
    scarf: ['b9b9c6', 'ebebf2', WHITE], belt: '4a3018', style: 'hat', beard: true,
  },
  'aling-nena': {
    skin: SKIN, hair: ['1f1626', '3a2a3f', '64496a'], top: ['a84a1e', 'e8752e', 'ffa65c'], skirt: ['6e1f2c', '9c3040', 'c75560'],
    apron: ['cdbf9f', 'f6edd6', WHITE], band: 'ffd05a', style: 'tail',
  },
  totoy: {
    skin: TAN, hair: ['2c1c14', '4d3220', '7a5335'], top: ['26619c', '3f8fd0', '7dbdf0'], legs: ['7a3a22', 'a8502f', 'd07a4c'],
    belt: '7a3a22', style: 'messy', child: true, bare: true,
  },
  engkantada: {
    skin: ['cf9a7c', 'f6d0b0', 'fff0dc'], hair: ['8a5a1e', 'd9a441', 'ffe9a0'], top: ['1f5e42', '4fae78', 'b8f0c8'], style: 'long', crown: true,
  },
  'white-lady': {
    skin: PALE, hair: ['0f0d18', '201c30', '3f3a58'], top: ['a3aed0', 'e2e9fb', WHITE], skirt: ['a3aed0', 'e2e9fb', WHITE], style: 'long', ghost: true,
  },
};

function drawPortrait(c, name, o) {
  const X = 27.5, rand = seeded(name.length * 7 + 3);
  c.rect(0, 0, 56, 56, o.ghost ? '24424c' : '35507c'); c.oval(X, 34, 30, 26, o.ghost ? '35636a' : '4f74a8'); c.oval(X, 40, 22, 22, o.ghost ? '4d8a88' : '74a0cc');
  if (o.style === 'long') { c.ball(X, 32, 19, 27, o.hair); c.limb(11, 24, 8, 54, 6, 5, o.hair); c.limb(44, 24, 47, 54, 6, 5, o.hair); }
  if (o.style === 'tail') c.limb(43, 26, 47, 50, 6, 3, o.hair);
  if (o.style === 'bun') { c.ball(X, 6, 9, 7, o.hair); c.rect(X - 6, 11, 13, 2, 'd8393f'); }
  // Shoulders and neck.
  c.ball(X, 60, 22, 15, o.bare ? o.skin : o.top); if (o.bare) c.poly([[16, 46], [21, 44], [34, 44], [39, 46], [41, 56], [14, 56]], o.top[1]);
  c.limb(X, 40, X, 48, 5, 5.5, o.skin); c.oval(X, 43, 5, 2, o.skin[0]);
  if (o.shawl) { c.poly([[8, 48], [20, 44], [28, 55], [36, 44], [48, 48], [46, 56], [10, 56]], o.shawl[1]); c.line(20, 45, 27, 55, 1, o.shawl[0]); c.line(35, 45, 29, 55, 1, o.shawl[0]); c.line(11, 49, 19, 46, 1, o.shawl[2]); }
  if (o.scarf) { c.ball(X, 47, 13, 5, o.scarf); c.line(18, 46, 34, 49, 1, o.scarf[0]); }
  if (o.apron) { c.line(18, 46, 16, 56, 3, o.apron[1]); c.line(35, 46, 37, 56, 3, o.apron[1]); }
  // Head.
  c.ball(X, 24, 18, 18, o.hair);
  for (const s of [-1, 1]) if (o.style !== 'long') c.ball(X + s * 15, 29, 3, 4, o.skin);
  c.ball(X, 28, 14.5, 14, o.skin); c.oval(X, 30, 13, 10, o.skin[1]); c.oval(X - 5, 24, 6, 5, o.skin[2]); c.oval(X, 40, 6, 1.5, o.skin[0]);
  // Eyes.
  for (const s of [-1, 1]) {
    const x = X + s * 6.5;
    c.oval(x, 29, 3, o.old ? 3 : 4, WHITE); c.oval(x, 29.5, 2.4, o.old ? 2.4 : 3.4, o.ghost ? '4a5f8c' : '5a3a2c'); c.oval(x, 29.8, 1.4, 2, '160e1a'); c.rect(x - 1, 27, 1, 2, WHITE);
    c.line(x - 3, 25, x + 3, 25, 1, EYE); c.line(x - 3.5, 21 + (s < 0 ? 1 : 0), x + 3, 21 + (s < 0 ? 0 : 1), o.style === 'hat' ? 2 : 1, o.hair[o.old ? 0 : 1]);
    c.oval(X + s * 10, 34, 2.6, 1.4, o.ghost ? 'c6bfe0' : 'f2a088');
    if (o.old) { c.line(x + s * 4, 31, x + s * 5, 33, 1, o.skin[0]); c.line(X + s * 5, 35, X + s * 6, 38, 1, o.skin[0]); }
    if (o.ghost) c.line(x, 33, x, 36, 1, '9fdcf0');
  }
  c.line(X, 32, X + 1, 33, 1, o.skin[0]);
  if (o.beard) { c.oval(X, 39, 6, 3, o.hair[1]); c.oval(X, 36.5, 5, 1.5, o.hair[1]); c.rect(X - 2, 37, 5, 1, 'e08a78'); }
  else if (o.ghost) c.line(X - 2, 37, X + 2, 37, 1, '8f7fa8');
  else { c.line(X - 3, 36, X - 1, 37, 1, 'a04a40'); c.line(X - 1, 37, X + 2, 37, 1, 'a04a40'); c.line(X + 2, 37, X + 4, 36, 1, 'a04a40'); if (o.child) c.rect(X, 38, 2, 1, WHITE); }
  // Hair in front.
  const [dark, mid, light] = o.hair;
  if (o.style === 'messy') {
    c.poly([[9, 27], [10, 14], [18, 6], [28, 4], [38, 6], [45, 14], [47, 28], [42, 21], [39, 25], [35, 17], [31, 23], [27, 16], [22, 24], [19, 18], [14, 26], [13, 21]], mid);
    c.poly([[14, 10], [8, 5], [20, 6]], mid); c.poly([[22, 6], [22, 0], [30, 5]], mid); c.poly([[33, 5], [40, 0], [41, 9]], mid); c.poly([[42, 12], [49, 10], [46, 19]], mid);
    for (const [a, b, d, e] of [[15, 16, 21, 9], [19, 17, 26, 8], [28, 14, 33, 8], [36, 15, 40, 11]]) c.line(a, b, d, e, 1, light);
  } else if (o.style !== 'hat') {
    c.poly([[10, 30], [10, 16], [18, 7], [28, 5], [38, 7], [45, 16], [45, 30], [41, 21], [35, 15], [26, 13], [18, 17], [14, 22]], mid);
    for (let i = 0; i < 7; i++) c.line(13 + i * 4, 17 - Math.min(i, 6 - i) * 1.5 + rand(), 19 + i * 3, 9 - Math.min(i, 6 - i), 1, i % 3 === 1 ? light : dark);
    c.line(16, 14, 24, 8, 1, light); c.line(17, 15, 26, 9, 1, light);
  }
  if (o.band) { c.poly([[10, 18], [18, 9], [28, 6], [38, 9], [45, 18], [44, 21], [36, 13], [28, 11], [19, 13], [11, 21]], o.band); c.line(13, 16, 21, 10, 1, 'fff0b8'); }
  if (o.style === 'long') for (const s of [-1, 1]) c.limb(X + s * 14, 18, X + s * 16, 52, 4, 3.4, o.hair);
  if (o.crown) { c.poly([[15, 13], [16, 3], [21, 9], [28, -1], [35, 9], [40, 3], [41, 13], [28, 9]], 'f2c14e'); c.line(16, 12, 40, 12, 2, 'b87d28'); c.oval(28, 7, 2, 2, 'e8505b'); }
  if (o.style === 'hat') {
    c.poly([[0, 20], [28, -4], [56, 20], [46, 24], [10, 24]], 'cf9f52'); c.poly([[3, 20], [28, -2], [26, 20]], 'eac47c'); c.poly([[56, 20], [28, -4], [40, 21]], 'a87838');
    c.oval(X, 22, 19, 3, '8a5c2a'); for (let x = 6; x < 52; x += 5) c.line(28, -2, x, 20, 1, 'b98645'); c.line(10, 13, 46, 13, 1, 'a87838');
  }
}

function drawSpirits(out) {
  const img = canvas(56, 56), c = img.cell(0, 0, 56, 56); // the Nuno: a tiny old man in his mound
  c.rect(0, 0, 56, 56, '1f3a34'); c.oval(27, 40, 28, 24, '2f5a48');
  c.ball(27.5, 50, 27, 24, ['4a2f20', '7d5434', 'a9774a']);
  c.oval(27.5, 34, 16, 17, '1a0f14');
  c.ball(27.5, 34, 11, 11, ['7a5238', 'b07e58', 'd6a67c']); c.ball(27.5, 24, 12, 4, ['6e2a24', 'a8402f', 'd66a4c']); c.poly([[17, 24], [29, 6], [38, 24]], 'a8402f'); c.line(21, 22, 28, 9, 1, 'd66a4c');
  for (const s of [-1, 1]) { c.oval(27.5 + s * 5, 32, 3, 3, 'ffe88a'); c.oval(27.5 + s * 5, 32.5, 1.2, 1.8, '1a0f14'); c.line(27.5 + s * 8, 29, 27.5 + s * 3, 28, 2, 'e8e4ee'); c.ball(27.5 + s * 12, 33, 3, 4, ['7a5238', 'b07e58', 'd6a67c']); }
  c.ball(27.5, 36, 3, 2.6, ['8a4a38', 'c98062', 'eaa888']);
  c.poly([[17, 38], [27, 40], [38, 38], [35, 50], [27, 56], [20, 50]], 'e8e4ee'); for (const x of [22, 27, 32]) c.line(x, 41, x, 50, 1, 'b9b4c8'); c.line(24, 41, 31, 41, 1, '6e2a24');
  img.save(out('portraits/nuno'));

  const horse = canvas(56, 56), h = horse.cell(0, 0, 56, 56);
  const fur = ['4a2a1c', '7d4c2e', 'ab7446'], mane = ['17101c', '32243a', '54405c'];
  h.rect(0, 0, 56, 56, '2b2145'); h.oval(30, 36, 30, 26, '44366a');
  h.limb(18, 60, 22, 30, 15, 11, fur); for (const [y, l] of [[8, 14], [18, 17], [28, 18], [38, 17], [48, 14]]) h.limb(18, y, 18 - l, y + 12, 7, 2, mane);
  h.poly([[16, 14], [15, -1], [24, 10]], fur[1]); h.poly([[25, 11], [30, -1], [33, 13]], fur[2]);
  h.limb(24, 20, 43, 36, 12, 8, fur); h.ball(45, 38, 9, 8, ['7d5440', 'b5866a', 'd9b094']); h.oval(49, 35, 2, 1.5, mane[0]); h.line(37, 43, 50, 43, 1, mane[0]);
  h.limb(20, 9, 32, 17, 5, 2, mane); h.oval(31, 22, 4, 3.4, 'ffd84a'); h.oval(32, 22, 1.4, 2.8, mane[0]); h.line(26, 18, 35, 19, 2, mane[0]);
  for (const d of [0, 5, 10]) h.line(12 - d / 3, 14 + d * 2, 3, 28 + d * 2, 1, 'ffd84a');
  horse.save(out('portraits/tikbalang'));
}

export function drawPeople(out) {
  for (const [name, look] of Object.entries(PEOPLE)) {
    const big = canvas(56, 56);
    drawPortrait(big.cell(0, 0, 56, 56), name, look);
    big.save(out(`portraits/${name}`));
  }
  drawSpirits(out);

  // Chest (closed, open) and stone torch stand, 24x24 each.
  const wood = ['5a351c', '8f5a30', 'c08548'], gold = ['a8741e', 'f2b63d', 'ffe58a'];
  const box = canvas(24 * 3, 24);
  for (let f = 0; f < 2; f++) {
    const c = box.cell(f * 24, 0, 24, 24);
    c.rect(2, 11, 20, 11, wood[1]); c.rect(2, 11, 20, 1, wood[2]); c.rect(2, 20, 20, 2, wood[0]); for (const x of [7, 12, 17]) c.rect(x, 12, 1, 8, wood[0]);
    if (f === 0) { c.ball(11.5, 10, 10, 6.5, wood); c.rect(2, 10, 20, 2, gold[1]); c.rect(2, 11, 20, 1, gold[0]); c.rect(9, 9, 6, 6, gold[1]); c.rect(9, 9, 6, 1, gold[2]); c.rect(11, 11, 2, 3, '3a2212'); }
    else { c.rect(2, 2, 20, 8, wood[0]); c.rect(3, 3, 18, 6, '2a1812'); c.rect(2, 2, 20, 2, gold[1]); c.rect(3, 9, 18, 3, '1a0f14'); c.rect(2, 12, 20, 1, gold[1]); c.oval(11, 10.5, 5, 1.6, 'ffe58a'); }
    for (const x of [2, 20]) c.rect(x, f ? 12 : 6, 2, f ? 10 : 16, gold[f ? 0 : 1]);
    c.outline(INK);
  }
  const c = box.cell(48, 0, 24, 24);
  c.ball(11.5, 21, 7, 2.4, ['3a3a4c', '62647c', '9094ac']); c.limb(11.5, 13, 11.5, 20, 2.4, 3.2, ['3a3a4c', '62647c', '9094ac']); c.ball(11.5, 11, 6.5, 3, ['3a3a4c', '62647c', '9094ac']); c.oval(11.5, 10, 4.5, 1.5, '1d1622');
  c.outline(INK);
  box.save(out('furniture'));
}
