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

  // Her lower half, left standing. The same cloth, waist and size as the upper half. Second frame: just hit.
  const LEGS = ['a8644e', 'e2a07c', 'ffcfa8'], CLOTH = ['5e1226', 'a02438', 'd84a50'], HEM = 'f0c04a';
  const legs = canvas(64, 40);
  for (let f = 0; f < 2; f++) {
    const c = legs.cell(f * 32, 0, 32, 40), r = c.rect, sway = f * 2;
    for (const x of [10, 17]) { r(x, 30, 4, 7, LEGS[1]); r(x, 30, 1, 7, LEGS[2]); r(x + 3, 30, 1, 7, LEGS[0]); r(x - 1, 36, 6, 2, LEGS[1]); r(x - 1, 37, 6, 1, LEGS[0]); }
    for (let y = 6; y < 32; y++) {
      const k = (y - 6) / 26, w = Math.round(6 + Math.sin(Math.min(1, k * 1.5) * Math.PI * 0.5) * 3.5), x = 16 - w + Math.round(sway * (1 - k));
      r(x, y, w * 2, 1, CLOTH[1]); r(x, y, 3, 1, CLOTH[2]); r(x + w * 2 - 5, y, 5, 1, CLOTH[0]); if (k > 0.2) r(x + w - 2, y, 1, 1, CLOTH[0]);
    }
    for (const y of [24, 29]) { r(7, y, 18, 1, HEM); for (let x = 8; x < 24; x += 3) r(x, y + 1, 1, 1, HEM); }
    c.oval(15.5 + sway, 6, 6.5, 2.4, 'f07a68'); c.oval(15.5 + sway, 6, 5.2, 1.5, '2a0a16'); r(10 + sway, 9, 12, 1, HEM); // open waist, dark inside
    if (f) for (const [x, y] of [[4, 4], [27, 3], [15, 1]]) r(x, y, 2, 2, HEM);
    c.outline('1a1020');
  }
  legs.save(out('manananggal-legs'));

  // A ball of ghost fire with a worried face.
  // ---- Santelmo: a skull made of fire, with angry eyes, a stitched mouth and small flames around it ----
  const FIRE = { // outside to inside
    calm: ['c2471f', 'ee8a2a', 'f7b638', 'ffd45e', 'ffe994'], hot: ['8e1f22', 'd63f24', 'f4742a', 'ffa63c', 'ffd766'],
    white: ['c2471f', 'f4742a', 'ffc044', 'ffe88a', 'fffbe0'], weak: ['5a2c34', '87443c', 'ab6446', 'c78a58', 'dcab74'],
  };
  const BURNT = '2a1420', SOCKET = '22344c';
  /** Fire made of flame tongues. Each tongue is a list of [x, y, half width]. Colors follow how deep a pixel is. */
  const blaze = (c, size, tongues, p) => {
    const mask = Array.from({ length: size }, () => new Uint8Array(size));
    for (const tongue of tongues) for (let i = 0; i < tongue.length - 1; i++) for (let s = 0; s <= 1; s += 0.04) {
      // A smooth curve through the points.
      const [a, b, d, e] = [tongue[i - 1] ?? tongue[i], tongue[i], tongue[i + 1], tongue[i + 2] ?? tongue[i + 1]];
      const [x, y, r] = [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (d[k] - a[k]) * s + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * s * s + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * s ** 3));
      const w = Math.max(0.45, r);
      for (let v = Math.floor(y - w); v <= y + w; v++) for (let u = Math.floor(x - w); u <= x + w; u++) if (mask[v]?.[u] !== undefined && (u - x) ** 2 + (v - y) ** 2 <= w * w) mask[v][u] = 1;
    }
    // Close holes of a single pixel.
    for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) if (!mask[y][x] && mask[y][x - 1] + mask[y][x + 1] + mask[y - 1][x] + mask[y + 1][x] > 2) mask[y][x] = 1;
    const clear = (x, y) => !mask[y]?.[x];
    mask.forEach((row, y) => row.forEach((on, x) => {
      if (!on) return;
      let deep = 0;
      while (deep < 7 && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => clear(x + u * (deep + 1), y + v * (deep + 1)))) deep++;
      const right = clear(x + 3, y + 1) || clear(x + 2, y + 3);
      c.dot(x, y, p[Math.max(0, Math.min(4, [0, 2, 3, 3, 3, 4, 4, 4][deep] - (right ? 1 : 0)))]);
    }));
  };
  const wisp = (x, y, k, lean) => [[x, y, 2.5 * k], [x + 1.2 * lean, y - 3 * k, 1.8 * k], [x - 0.6 * lean, y - 5.5 * k, 1 * k], [x + 1.4 * lean, y - 8 * k, 0.4]];
  creature('santelmo', 48, (c, f, step) => {
    const p = [FIRE.calm, FIRE.hot, FIRE.white, FIRE.weak][f], tired = f === TIRED;
    const y = tired ? 5 : 0, grow = [0, 1, 1.5, -1.5][f], sway = step ? 2 : 0, tall = tired ? 11 : f === ATTACK ? -1 : 0;
    blaze(c, 48, [
      [[23.5, 28 + y, 10.5 + grow], [23.5, 32 + y, 11 + grow], [23.5, 36 + y, 9 + grow]],
      [[23.5, 20 + y, 6.5], [26, 14 + y / 2 + tall / 2, 4], [21.5 + sway, 8.5 + tall, 2.4], [25.5 - sway, 2 + tall, 0.4]],
      [[29, 20 + y, 2.6], [32, 15 + y + tall / 3, 1.5], [32.5 + sway / 2, 10 + y + tall / 3, 0.4]],
      [[18, 20 + y, 2.6], [15.8, 15 + y + tall / 3, 1.6], [15.5 - sway / 2, 10 + y + tall / 3, 0.4]],
      [[14, 27 + y, 2], [11.8 - grow / 2, 22 + y, 1.6], [10.4 - sway / 2, 17 + y, 0.4]],
      [[33, 27 + y, 2], [35.2 + grow / 2, 22 + y, 1.6], [36.6 + sway / 2, 17 + y, 0.4]],
    ], p);
    if (tired) for (const x of [15, 26]) { c.rect(x, 33, 6, 2, BURNT); c.rect(x + 1, 35, 4, 1, BURNT); }
    else for (const s of [-1, 1]) { // slanted eyes, low in the middle
      const X = (d) => 23.5 + s * d;
      for (let d = 2; d <= 9; d++) { const top = 28 - Math.floor((d - 2) * 0.55), end = d < 3 ? 29 : d < 4 ? 31 : d < 8 ? 32 : 30; c.rect(Math.round(X(d) - 0.5), top, 1, end - top + 1, BURNT); if (d > 3 && d < 9) c.rect(Math.round(X(d) - 0.5), top + 2, 1, Math.max(1, end - top - 2), SOCKET); }
      if (f !== CALM) c.rect(Math.round(X(5) - 0.5), 29, 2, 2, f === ATTACK ? 'ffffff' : 'ffd766'); else c.dot(Math.round(X(5.5) - 0.5), 29, '6f9ab8');
    }
    if (f === ATTACK) { // the stitches tear open
      c.oval(23.5, 38, 6.5, 3.6, BURNT); c.oval(23.5, 38.4, 4.6, 2.2, 'f4742a'); c.oval(23.5, 38.8, 2.8, 1.2, 'ffe88a');
      for (const x of [19, 23, 27]) { c.rect(x, 34, 1, 3, BURNT); c.rect(x, 40, 1, 3, BURNT); }
    } else {
      const m = 37 + (tired ? 3 : 0);
      c.rect(16, m, 16, 1, BURNT);
      for (const x of [17, 20, 23, 26, 29]) c.rect(x, m - 2, 1, 5, BURNT);
    }
    if (!tired) for (const [x, wy, s, late] of [[4, 15, 1, 0], [43, 15, -1, 1], [4, 34, 1, 1], [43, 34, -1, 0]]) {
      const lift = (step ? 1 : 0) === late ? 2 : 0;
      blaze(c, 48, [wisp(x, wy - lift, 1, s)], f === CALM ? [FIRE.calm[0], FIRE.calm[1], FIRE.calm[1], FIRE.calm[2], FIRE.calm[3]] : p);
    }
  });
  const ember = canvas(16, 16); // one of the small flames, thrown at the player
  { const c = ember.cell(0, 0, 16, 16); blaze(c, 16, [wisp(7.3, 10.5, 1.25, 1)], FIRE.hot); c.oval(7.3, 10.8, 1.5, 1.5, 'fffbe0'); c.outline('4a1a1a'); }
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
