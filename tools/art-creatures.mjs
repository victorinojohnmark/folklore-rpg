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

  creature('aswang', 48, (c, f, step) => {
    const fur = ['2c2038', '4a3659', '6f5482'], skin = ['a57e9c', 'cfaac4', 'ecd0e0'], w = ['4a1a38', '8f3358', 'c2577a'];
    const y = f === TIRED ? 5 : f === ATTACK ? 2 : step;
    const lift = [step ? -2 : 7, 14, -4, -9][f];
    wing(c, 19, 22 + y, -1, 18, lift, w); wing(c, 28, 22 + y, 1, 18, lift, w);
    c.limb(20, 35 + y, 18, 40 + y, 2, 1.5, fur); c.limb(27, 35 + y, 29, 40 + y, 2, 1.5, fur);
    for (const x of [16, 19, 28, 31]) c.rect(x, 41 + y, 1, 2, WHITE);
    c.ball(23.5, 31 + y, 7.5, 7.5, fur); c.ball(23.5, 32 + y, 4.5, 5, skin);
    c.limb(17, 28 + y, f === ATTACK ? 13 : 16, 34 + y, 2, 1.5, fur); c.limb(30, 28 + y, f === ATTACK ? 34 : 31, 34 + y, 2, 1.5, fur);
    for (const s of [-1, 1]) { // ears
      c.poly([[23.5 + s * 4, 13 + y], [23.5 + s * 13, 3 + y], [23.5 + s * 11, 17 + y]], fur[1]);
      c.poly([[23.5 + s * 6, 13 + y], [23.5 + s * 11.5, 6 + y], [23.5 + s * 10, 15 + y]], w[2]);
    }
    c.ball(23.5, 17 + y, 11, 9.5, fur); c.ball(23.5, 19 + y, 8.5, 7, skin);
    c.poly([[17, 9 + y], [23, 16 + y], [24, 16 + y], [31, 9 + y]], fur[1]); // hair point
    eyes(c, [18, 26], 16 + y, f); c.rect(23, 21 + y, 2, 1, skin[0]);
    fangs(c, 20, 23 + y, 8, f === ATTACK);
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
  creature('manananggal', 64, (c, f, step) => {
    const hair = ['150f1e', '2b2138', '4b3c60'], w = ['5a1420', 'a52c36', 'd8584e'], cloth = ['b9a98f', 'ece0c6', 'fffaf0'];
    const y = f === TIRED ? 8 : f === ATTACK ? 3 : step * 2;
    const lift = [step ? -2 : 9, 17, -5, -10][f];
    wing(c, 26, 28 + y, -1, 25, lift, w); wing(c, 37, 28 + y, 1, 25, lift, w);
    c.ball(31.5, 22 + y, 11.5, 11, hair); // long hair behind
    for (const [x, len] of [[21, 20], [24, 25], [39, 25], [42, 20]]) c.limb(x, 22 + y, x + (x < 32 ? -2 : 2) * (1 + step), 20 + len + y, 2.6, 1, hair);
    // She has no legs: her blouse ends in ragged threads.
    c.ball(31.5, 37 + y, 7.5, 8, cloth); c.rect(25, 38 + y, 14, 2, 'd8393f');
    for (let i = 0; i < 6; i++) c.line(26 + i * 2, 43 + y, 25 + i * 2 + step, 48 + y + (i % 3) * 2, 1, i % 2 ? w[2] : cloth[1]);
    const [ax, ay] = [[10, 42], [14, 26], [9, 50], [9, 47]][f];
    for (const s of [-1, 1]) {
      c.limb(31.5 + s * 7, 33 + y, 31.5 + s * (ax + 1), ay + y, 2.6, 1.8, SKIN); c.ball(31.5 + s * 7, 32 + y, 4, 3.4, cloth);
      for (const d of [-2, 0, 2]) c.rect(31.5 + s * (ax + 1) + d, ay + y + (f === WARN ? -4 : 2), 1, 3, w[2]);
    }
    c.ball(31.5, 22 + y, 9, 8.5, SKIN);
    c.poly([[21, 21 + y], [23, 12 + y], [31, 9 + y], [41, 12 + y], [43, 21 + y], [38, 16 + y], [32, 14 + y], [26, 16 + y]], hair[1]);
    c.line(27, 12 + y, 32, 10 + y, 1, hair[2]);
    eyes(c, [26, 34], 20 + y, f); fangs(c, 28, 27 + y, 8, f === ATTACK || f === WARN);
    c.oval(40, 14 + y, 2, 2, 'fff6e0'); c.dot(40, 14 + y, GOLD); // sampaguita in her hair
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
