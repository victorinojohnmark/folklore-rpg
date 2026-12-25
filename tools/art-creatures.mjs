// Creatures. Five frames each: 0 calm, 1 warning, 2 attack, 3 tired, 4 calm (second pose).
import { canvas } from './canvas.mjs';

const RED = 'ff4d3d', GOLD = 'ffd84a', WHITE = 'fff8ea';
const [CALM, WARN, ATTACK, TIRED] = [0, 1, 2, 3];

export function drawCreatures(out) {
  const creature = (name, size, draw) => {
    const img = canvas(size * 5, size);
    for (let f = 0; f < 5; f++) {
      const c = img.cell(f * size, 0, size, size);
      draw(c, f === 4 ? CALM : f, f === 4 ? 1 : 0);
      c.outline('1a1020');
    }
    img.save(out(name));
  };

  /** A bat wing. `side` is -1 or 1, `lift` moves the tip up. */
  const wing = (c, x, y, side, span, lift, [bone, skin, light]) => {
    const p = (dx, dy) => [x + side * dx, y + dy];
    const tip = p(span, -lift), ends = [p(span * 1.02, 10 - lift * 0.4), p(span * 0.72, 15 - lift * 0.2), p(span * 0.38, 16)];
    const elbow = p(span * 0.5, -lift - 5);
    c.poly([p(0, 0), elbow, tip, ends[0], p(span * 0.84, 9 - lift * 0.3), ends[1], p(span * 0.53, 9), ends[2], p(span * 0.2, 10), p(0, 9)], skin);
    c.poly([p(0, 0), elbow, p(span * 0.8, 1 - lift * 0.6), p(span * 0.35, 4)], light);
    for (const end of ends) c.line(...elbow, ...end, 1, bone);
    c.line(...p(0, 0), ...elbow, 2, bone); c.line(...elbow, ...tip, 2, bone);
    c.rect(tip[0], tip[1] - 2, 1, 2, WHITE);
  };
  const eyes = (c, xs, y, f, w = 3, h = 4) => {
    for (const x of xs) {
      if (f === TIRED) { c.rect(x, y + 2, w, 1, '2a1626'); c.dot(x - 1, y + 1, '2a1626'); c.dot(x + w, y + 1, '2a1626'); continue; }
      c.rect(x, y, w, h, f === CALM ? GOLD : RED); c.rect(x + 1, y + 1, 1, h - 1, '2a1020'); c.dot(x, y, WHITE);
    }
  };
  const fangs = (c, x, y, w, open) => {
    c.rect(x, y, w, open ? 4 : 2, '4a1020'); if (open) c.rect(x + 2, y + 3, w - 4, 1, 'e0566a');
    c.rect(x + 1, y, 1, 2, WHITE); c.rect(x + w - 2, y, 1, 2, WHITE);
  };

  // Looks like a thin person with long hair, but moves on all fours and has claws and a long tongue.
  creature('aswang', 64, (c, f, step) => {
    const skin = ['56506e', '8b86a3', 'c0bcd0'], hair = ['0f0c16', '221c2e', '40364f'], cloth = ['3d2230', '65384a', '8f5866'];
    const y = [step, 5, -4, 7][f], M = 31.5;
    const claws = (x, cy, up) => { for (const d of [-3, -1, 1, 3]) c.line(x + d, cy, x + d * 1.5, cy + (up ? -5 : 4), 1, WHITE); };
    // Bent back legs.
    for (const s of [-1, 1]) {
      const kx = M + s * (f === ATTACK ? 12 : 15), ky = 36 + y;
      c.limb(M + s * 6, 42 + y, kx, ky, 4, 3, skin); c.limb(kx, ky, M + s * (f === ATTACK ? 9 : 13), f === ATTACK ? 54 : 54, 2.8, 2, skin);
      c.ball(M + s * (f === ATTACK ? 9 : 13), 55, 3.6, 2, skin);
    }
    c.ball(M, 38 + y, 9, 9, cloth); for (let i = 0; i < 6; i++) c.line(M - 7 + i * 2.8, 44 + y, M - 8 + i * 3, 49 + y + (i % 2) * 2, 2, cloth[i % 2]);
    // Long hair down the back.
    for (const s of [-1, 1]) for (const [dx, len] of [[10, 20], [6, 26]]) c.limb(M + s * dx, 18 + y, M + s * (dx + 3) + (step ? 1 : 0), 20 + len + y, 4, 1, hair);
    // Arms: on the ground, raised, or reaching.
    const [ex, ey, hx, hy] = [[13, 40, 9, 54], [17, 28, 20, 14], [17, 32, 22, 42], [14, 44, 17, 55]][f];
    for (const s of [-1, 1]) {
      const up = f === WARN, base = f === CALM || f === TIRED ? 0 : y;
      c.limb(M + s * 7, 31 + y, M + s * ex, ey + base, 3, 2.3, skin); c.limb(M + s * ex, ey + base, M + s * hx, hy + base, 2.3, 1.9, skin);
      c.ball(M + s * hx, hy + base, 2.8, 2.2, skin); claws(M + s * hx, hy + base, up);
    }
    // Head and messy hair.
    c.ball(M, 20 + y, 11.5, 11.5, hair); c.ball(M, 23 + y, 8, 9, skin);
    c.poly([[M - 11, 27 + y], [M - 11, 14 + y], [M - 4, 8 + y], [M + 5, 8 + y], [M + 11, 14 + y], [M + 11, 27 + y], [M + 7, 20 + y], [M + 5, 25 + y], [M + 2, 16 + y], [M - 1, 21 + y], [M - 4, 16 + y], [M - 7, 26 + y]], hair[1]);
    for (const [a, b, d, e] of [[-7, 15, -3, 10], [-3, 13, 2, 9], [4, 13, 7, 14]]) c.line(M + a, b + y, M + d, e + y, 1, hair[2]);
    for (const s of [-1, 1]) {
      const x = s < 0 ? M - 6 : M + 3;
      if (f === TIRED) { c.rect(x, 24 + y, 4, 1, hair[0]); continue; }
      c.oval(x + 1.5, 23.5 + y, 2.8, 2.4, '2a2236'); c.rect(x, 22 + y, 3, 3, f === CALM ? GOLD : RED); c.dot(x + 1, 23 + y, hair[0]); c.dot(x, 22 + y, WHITE);
    }
    const wide = f === ATTACK || f === WARN;
    c.rect(M - 4, 28 + y, 9, wide ? 4 : 2, '4a1020'); for (const x of [-4, -1, 1, 4]) c.rect(M + x, 28 + y, 1, 2, WHITE);
    if (wide) { c.limb(M, 31 + y, M + 3, 39 + y, 1.6, 1, ['8e1f3a', 'd84a68', 'ff8fa0']); } // long tongue
  });

  creature('tiyanak', 48, (c, f, step) => {
    const skin = ['71825a', 'a3b581', 'cfdba4'], cloth = ['a88a55', 'dcc48c', 'f7eac2'];
    if (f === CALM) { // a baby in a woven blanket
      const y = step;
      c.ball(23.5, 34, 13, 9, cloth); c.ball(23.5, 24 + y, 10, 9.5, cloth);
      for (let x = 13; x < 35; x += 4) { c.rect(x, 35, 2, 1, 'd8393f'); c.rect(x + 1, 37, 2, 1, '34507c'); }
      c.line(12, 32, 34, 39, 1, cloth[0]); c.line(13, 38, 33, 31, 1, cloth[0]);
      c.ball(23.5, 25 + y, 7, 7, ['c98f72', 'efbc98', 'ffdcc0']);
      c.rect(23, 17 + y, 2, 3, '3a2a30'); c.dot(25, 17 + y, '3a2a30');
      for (const x of [19, 26]) { c.line(x, 25 + y, x + 2, 25 + y, 1, '3a2230'); c.rect(x + (x < 22 ? 0 : 2), 26 + y, 1, 3 + step, '7cc8ee'); }
      c.oval(23.5, 29.5 + y, 2, 1.4 + step * 0.6, '8a2438');
      return;
    }
    const y = f === TIRED ? 5 : f === ATTACK ? -3 : 0;
    c.limb(20, 36 + y, 16, 42 + y, 2.6, 2.2, skin); c.limb(27, 36 + y, 31, 42 + y, 2.6, 2.2, skin);
    const [hx, hy] = f === ATTACK ? [17, 17] : f === WARN ? [16, 25] : [12, 41];
    for (const s of [-1, 1]) {
      c.limb(23.5 + s * 6, 29 + y, 23.5 + s * hx, hy + y, 2.4, 1.8, skin);
      for (const d of [-2, 0, 2]) c.rect(23.5 + s * hx + d, hy + y - (f === TIRED ? -2 : 4), 1, 2, WHITE);
      c.poly([[23.5 + s * 9, 18 + y], [23.5 + s * 20, 10 + y], [23.5 + s * 11, 24 + y]], skin[1]);
      c.poly([[23.5 + s * 10, 19 + y], [23.5 + s * 17, 13 + y], [23.5 + s * 11, 22 + y]], 'c98a7a');
    }
    c.ball(23.5, 32 + y, 8, 7, skin); c.ball(23.5, 36 + y, 8, 3.6, cloth); c.rect(17, 36 + y, 13, 1, 'd8393f');
    c.ball(23.5, 18 + y, 12.5, 10.5, skin);
    c.line(23, 7 + y, 21, 4 + y, 1, '3a2a30'); c.line(24, 7 + y, 26, 4 + y, 1, '3a2a30');
    eyes(c, [16, 27], 13 + y, f, 4, 5);
    c.rect(15, 21 + y, 17, f === TIRED ? 3 : 5, '4a1020'); for (let x = 16; x < 31; x += 3) { c.rect(x, 21 + y, 2, 2, WHITE); if (f !== TIRED) c.rect(x + 1, 25 + y, 1, 1, WHITE); }
  });

  const SKIN = ['a8705c', 'dba283', 'f8cfae'];
  // A woman with long hair, fangs and very wide bat wings. Her body ends at the waist.
  creature('manananggal', 96, (c, f, step) => {
    const hair = ['120c1a', '241a30', '43345a'], blouse = ['b3a58e', 'e9dec6', 'fffaf0'], M = 47.5;
    const y = [step * 2, -2, 6, 10][f];
    const lift = [step ? 4 : 14, 24, 2, -10][f];
    // Wings: a long arm, four fingers, and skin between them.
    for (const s of [-1, 1]) {
      const p = (dx, dy) => [M + s * dx, 38 + y + dy];
      const wrist = p(22, -lift - 4), tip = p(45, -lift * 0.7 + 2);
      const ends = [p(46, 16 - lift * 0.4), p(36, 25 - lift * 0.25), p(24, 27 - lift * 0.1), p(12, 22)];
      c.poly([p(3, 0), wrist, tip, ends[0], p(39, 15 - lift * 0.3), ends[1], p(29, 18 - lift * 0.2), ends[2], p(17, 16), ends[3], p(3, 12)], '6e1a2a');
      c.poly([p(4, 1), wrist, p(38, -lift * 0.7 + 3), p(33, 10 - lift * 0.3), p(22, 10 - lift * 0.1), p(10, 10)], '97283a');
      c.poly([p(6, 0), wrist, p(30, -lift * 0.8 + 2), p(18, 3 - lift * 0.3)], 'c04650');
      for (const end of [tip, ...ends]) c.line(...wrist, ...end, 1, '3d0f1c');
      c.line(...p(3, 1), ...wrist, 2, '4d1322'); c.line(...wrist, ...tip, 2, '4d1322');
      c.rect(wrist[0], wrist[1] - 3, 1, 3, WHITE);
    }
    // Long hair behind her, blown by the wind.
    const blow = f === ATTACK ? 5 : step * 2;
    for (const [x, len, out] of [[-7, 40, -7], [-5, 46, -4], [5, 46, 5], [7, 40, 8], [-3, 34, -2], [3, 34, 3]]) c.limb(M + x, 24 + y, M + x + out + blow, 20 + len + y, 3.4, 0.8, hair);
    c.ball(M, 23 + y, 9.5, 10, hair);
    // Below the waist there is nothing, only torn red ribbons.
    for (let i = 0; i < 7; i++) c.line(M - 5 + i * 1.7, 58 + y, M - 6 + i * 2 + step, 64 + y + ((i * 5) % 7), 1, i % 2 ? 'd8485a' : '8e1f33');
    c.limb(M, 43 + y, M, 57 + y, 6.4, 5, blouse); c.ball(M, 58 + y, 5.6, 1.8, ['6e1a2a', 'a82a3c', 'd8485a']);
    c.rect(M - 5, 53 + y, 11, 2, 'b93a42'); c.rect(M - 4, 53 + y, 2, 1, GOLD); c.rect(M + 1, 53 + y, 2, 1, GOLD);
    c.rect(M, 44 + y, 1, 8, blouse[0]);
    c.limb(M, 32 + y, M, 38 + y, 2.4, 2.8, SKIN); c.ball(M, 39.5 + y, 4, 1.8, SKIN);
    // Arms with long claws.
    const [ex, ey, hx, hy] = [[14, 48, 12, 57], [16, 38, 19, 28], [15, 47, 21, 55], [12, 50, 11, 60]][f];
    for (const s of [-1, 1]) {
      c.limb(M + s * 7, 41 + y, M + s * ex, ey + y, 2.4, 1.9, SKIN); c.limb(M + s * ex, ey + y, M + s * hx, hy + y, 1.9, 1.5, SKIN);
      for (const d of [-2, 0, 2]) c.line(M + s * hx + d, hy + y, M + s * hx + d * 1.6, hy + y + (f === WARN ? -5 : 5), 1, '8e1f33');
      c.ball(M + s * 7.5, 41 + y, 4.2, 4, blouse); // puffed sleeve
    }
    // Face.
    c.ball(M, 23.5 + y, 7, 8.4, SKIN); c.ball(M, 28 + y, 4.6, 4, SKIN);
    c.poly([[M - 9, 28 + y], [M - 9, 16 + y], [M - 4, 11 + y], [M + 4, 11 + y], [M + 9, 16 + y], [M + 9, 28 + y], [M + 6.5, 22 + y], [M + 4, 17 + y], [M, 15.5 + y], [M - 4, 17 + y], [M - 6.5, 22 + y]], hair[1]);
    c.line(M - 5, 14 + y, M + 1, 12 + y, 1, hair[2]); c.line(M - 7, 17 + y, M - 5, 14 + y, 1, hair[2]);
    for (const s of [-1, 1]) {
      const x = s < 0 ? M - 5 : M + 2;
      if (f === TIRED) { c.rect(x, 24 + y, 3, 1, '3a1626'); continue; }
      c.line(s < 0 ? x : x + 3, 20 + y, s < 0 ? x + 3 : x, 21.4 + y, 1, hair[0]); // angry brows
      c.rect(x, 22 + y, 3, 2, f === CALM ? GOLD : RED); c.dot(x + 1, 22 + y, '3a1020'); c.dot(x + 1, 23 + y, '3a1020');
    }
    c.dot(M, 26 + y, SKIN[0]);
    const open = f === ATTACK ? 4 : f === WARN ? 3 : 2;
    c.rect(M - 3, 28 + y, 6, open, '5e1226'); c.rect(M - 3, 28 + y, 6, 1, 'b32a3e');
    c.rect(M - 2, 29 + y, 1, 2, WHITE); c.rect(M + 1, 29 + y, 1, 2, WHITE);
    c.oval(M + 8, 16 + y, 1.8, 1.8, WHITE); c.dot(M + 8, 16 + y, GOLD); // sampaguita
  });

  // Her lower half, left standing on the ground. Two frames: normal, and just hit.
  const legs = canvas(64, 40);
  for (let f = 0; f < 2; f++) {
    const c = legs.cell(f * 32, 0, 32, 40), sway = f ? 2 : 0;
    c.limb(12, 28, 12, 36, 2.6, 2.2, SKIN); c.limb(19, 28, 19, 36, 2.6, 2.2, SKIN);
    c.poly([[9 + sway, 8], [22 + sway, 8], [27, 32], [4, 32]], '8a2430'); c.poly([[10 + sway, 8], [15 + sway, 8], [13, 32], [5, 32]], 'b93a42');
    for (const y of [22, 28]) for (let x = 7; x < 25; x += 4) { c.rect(x, y, 2, 2, GOLD); c.rect(x + 1, y + 1, 1, 1, '34507c'); }
    c.ball(15.5 + sway, 8, 6.5, 2.6, ['5a1420', 'c23a42', 'f08a7a']);
    if (f) for (const [x, y] of [[4, 4], [27, 3], [15, 0]]) c.rect(x, y, 2, 2, GOLD);
    c.outline('1a1020');
  }
  legs.save(out('manananggal-legs'));

  // A ball of ghost fire with a worried face.
  creature('santelmo', 48, (c, f, step) => {
    const y = f === TIRED ? 5 : step, big = [0, 2, -1, -3][f];
    const glow = f === TIRED ? ['1f5560', '2f7f86', '58b3ac'] : f === CALM ? ['1c7f8c', '37c4bd', '9ff5dc'] : ['a8421f', 'f07a2e', 'ffd05a'];
    for (const [x, h, r] of [[13, 13, 3], [19, 6, 4], [25, 1, 4], [31, 8, 4], [35, 15, 3]]) c.limb(23.5 + (x - 23.5) * 0.7, 26 + y, x + (step ? 1 : -1), h + y - big, r + 1, 1, glow);
    c.ball(23.5, 27 + y, 12 + big, 11.5 + big, glow);
    c.oval(23.5, 29 + y, 8 + big / 2, 7 + big / 2, glow[2]); c.oval(23.5, 31 + y, 6, 4.5, 'f4fff2');
    if (f === TIRED) { c.rect(17, 27 + y, 4, 1, '143840'); c.rect(26, 27 + y, 4, 1, '143840'); } else { c.oval(19, 27 + y, 1.6, 2.4, '143840'); c.oval(28, 27 + y, 1.6, 2.4, '143840'); c.dot(18, 26 + y, WHITE); c.dot(27, 26 + y, WHITE); }
    c.oval(23.5, 32.5 + y, f === ATTACK ? 3 : 1.5, f === ATTACK ? 2.5 : 1, '143840');
    for (const [x, sy] of [[9, 22], [38, 27], [13, 38]]) c.rect(x + step, sy - step * 3, 2, 2, glow[2]);
  });
  const ember = canvas(16, 16);
  { const c = ember.cell(0, 0, 16, 16); c.ball(7.5, 8, 6, 6, ['a8421f', 'f07a2e', 'ffd05a']); c.oval(7.5, 8.5, 2.6, 2.6, 'fffbe0'); c.outline('4a1a1a'); }
  ember.save(out('ember'));

  creature('tikbalang', 80, (c, f, step) => {
    const fur = ['4a2a1c', '7d4c2e', 'ab7446'], deep = ['331c16', '583322', '7d4c2e'], mane = ['17101c', '32243a', '54405c'], nose = ['7d5440', 'b5866a', 'd9b094'];
    const lean = [0, -5, 9, 1][f], low = [step, 4, 6, 12][f];
    const hoof = (x, y) => { c.poly([[x - 3, y], [x + 4, y], [x + 5, y + 5], [x - 4, y + 5]], mane[1]); c.rect(x - 3, y, 6, 1, mane[2]); };
    // Tail and long back-bent legs.
    c.limb(30, 44 + low, 17 - lean / 2, 56 + low / 2, 2.4, 3.4, mane);
    for (const [hip, knee, foot, pal] of [[43, f === ATTACK ? 56 : 48, f === ATTACK ? 50 : 45, deep], [33, f === ATTACK ? 25 : 31, f === ATTACK ? 17 : 31, fur]]) {
      c.limb(hip, 46 + low, knee, 58 + low / 3, 5.4, 3.4, pal); c.limb(knee, 58 + low / 3, foot, 70, 3, 2.3, pal);
      c.ball(foot, 70, 4, 3, mane); hoof(foot, 72);
    }
    // Far arm, chest, woven sash, near arm.
    const [ax, ay] = [[14, 56], [18, 30], [22, 46], [13, 66]][f];
    const hand = (x, y, pal) => { c.ball(x, y, 3.6, 3.4, pal); for (const d of [-3, 0, 3]) c.rect(x + d, y + 3, 1, 2, WHITE); };
    c.limb(47 + lean, 32 + low, 40 + lean + ax, ay, 4.4, 3, deep); hand(40 + lean + ax, ay, deep);
    c.limb(39, 47 + low, 39 + lean * 0.7, 34 + low, 9, 11, fur); c.ball(41 + lean * 0.7, 35 + low, 7, 7, ['7d4c2e', 'ab7446', 'cf9a66']);
    c.rect(41 + lean * 0.7, 32 + low, 1, 7, fur[0]);
    c.ball(39, 47 + low, 9.5, 4, ['7a1f2c', 'c23a42', 'ee7a68']); for (let x = 31; x < 48; x += 4) c.rect(x, 47 + low, 2, 2, GOLD);
    c.poly([[34, 49 + low], [42, 49 + low], [40, 58 + low], [35, 57 + low]], 'c23a42');
    const nx = f === WARN ? 14 : 38 + lean - ax;
    c.limb(30 + lean, 32 + low, nx, ay, 4.8, 3.2, fur); hand(nx, ay, fur);
    // Neck, flowing mane, and the horse head facing right.
    const hx = 40 + lean + (f === ATTACK ? 7 : 0), hy = 14 + low + (f === ATTACK ? 7 : f === TIRED ? 5 : 0);
    c.limb(38 + lean, 30 + low, hx, hy + 2, 8, 6, fur);
    for (const [dx, dy, len] of [[-3, -5, 9], [-5, 0, 12], [-6, 6, 13], [-6, 12, 12]]) c.limb(hx + dx, hy + dy, hx + dx - len + step * 2, hy + dy + (f === ATTACK ? 1 : 7), 4, 1, mane);
    c.poly([[hx - 3, hy - 5], [hx - 4, hy - 14], [hx + 2, hy - 7]], fur[1]); c.poly([[hx + 3, hy - 6], [hx + 5, hy - 14], [hx + 8, hy - 5]], fur[2]);
    c.limb(hx + 2, hy, hx + 14, hy + 6, 7, 4.6, fur); c.ball(hx + 15, hy + 7, 5, 4.4, nose);
    c.rect(hx + 17, hy + 5, 2, 2, mane[0]); c.line(hx + 11, hy + 10, hx + 18, hy + 10, 1, mane[0]);
    if (f === WARN || f === ATTACK) for (const x of [12, 15, 17]) c.rect(hx + x, hy + 10, 1, 2, WHITE);
    c.limb(hx, hy - 7, hx + 7, hy - 3, 3, 1.4, mane);
    if (f === TIRED) c.rect(hx + 4, hy, 4, 1, mane[0]); else { c.rect(hx + 4, hy - 1, 4, 3, f === CALM ? GOLD : RED); c.rect(hx + 6, hy - 1, 1, 3, mane[0]); }
    // The three golden hairs.
    for (const d of [0, 3, 6]) c.line(hx - 6 - d / 2, hy + d, hx - 15 - d / 3 + step * 2, hy + 8 + d, 1, GOLD);
  });
}
