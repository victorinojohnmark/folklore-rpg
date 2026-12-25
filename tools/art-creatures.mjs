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
