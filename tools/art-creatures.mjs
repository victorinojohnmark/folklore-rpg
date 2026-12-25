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

  const eyes = (c, xs, y, f, w = 3, h = 4) => {
    for (const x of xs) {
      if (f === TIRED) { c.rect(x, y + 2, w, 1, '2a1626'); c.dot(x - 1, y + 1, '2a1626'); c.dot(x + w, y + 1, '2a1626'); continue; }
      c.rect(x, y, w, h, f === CALM ? GOLD : RED); c.rect(x + 1, y + 1, 1, h - 1, '2a1020'); c.dot(x, y, WHITE);
    }
  };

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
  const drop = canvas(16, 16), d = drop.cell(0, 0, 16, 16); // water, thrown by the Siyokoy
  d.ball(7.5, 8, 5.4, 5.4, ['1c6cb8', '34a4e4', 'a8e8fc']); d.oval(5.6, 5.8, 1.6, 1.2, 'ffffff'); d.outline('12305c');
  drop.save(out('drop'));
}
