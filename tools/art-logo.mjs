// The title logo. Every letter is an original drawing made of thick strokes, like carved wood.
import { canvas, seeded } from './canvas.mjs';

/** Brush strokes for each letter: [x, y, thickness], 44 units tall. Ends are sharp, like a blade. `w` is how far the next letter moves. */
const BOWL = [[23, 21, 1.4], [14, 17.5, 2.5], [6, 23, 3.7], [6, 33, 3.9], [13, 38, 2.9], [20, 33, 1.8], [23.5, 25, 1.4]];
const LETTERS = {
  H: { w: 41, s: [[[-1, 9, 0.5], [5, 5, 3], [8, 14, 4.3], [7.5, 27, 4.3], [7, 37, 3], [0, 43, 0.3]], [[23, 9, 0.5], [29, 5, 3], [31, 14, 4.3], [30.5, 27, 4.3], [32, 36, 3.1], [39, 42, 0.3]], [[1, 25, 0.4], [13, 21, 2.4], [24, 23, 2.5], [38, 18, 0.3]]] },
  i: { w: 16, s: [[[-1, 21, 0.5], [5, 18, 2.8], [6.5, 26, 3.9], [7, 34, 3.4], [13, 41, 0.3]], [[2, 11, 0.4], [6, 7, 3.6], [12, 1, 0.3]]] },
  w: { w: 40, s: [[[-1, 20, 0.5], [5, 18, 3], [8, 28, 3.9], [12, 38, 2.2]], [[12, 38, 2.2], [17, 30, 2.6], [20, 21, 1.6]], [[16, 19, 0.4], [21, 20, 2.8], [24, 30, 3.8], [28, 38, 2.2]], [[28, 38, 2.2], [34, 29, 3.2], [35, 20, 2.5], [30, 12, 0.3]]] },
  a: { w: 32, s: [BOWL, [[18, 18, 0.5], [24, 18.5, 2.9], [25, 28, 3.9], [26, 35, 3.2], [33, 41, 0.3]]] },
  g: { w: 31, s: [BOWL, [[18, 18, 0.5], [24, 18.5, 2.9], [25, 30, 3.9], [24, 41, 3.4], [16, 48, 2.5], [3, 45, 0.3]]] },
};
/** A smooth curve through all points, thickness too. */
const smooth = (points) => points.slice(1).flatMap((_, i) => Array.from({ length: 8 }, (_, n) => {
  const t = n / 8, [a, b, c, d] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
  return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3));
})).concat([points.at(-1)]);
/** Thin capitals for the ribbon, 7 x 10. */
const SMALL = {
  T: [[[0, 0], [6, 0]], [[3, 0], [3, 9]]], H: [[[0, 0], [0, 9]], [[6, 0], [6, 9]], [[0, 5], [6, 5]]], E: [[[6, 0], [0, 0], [0, 9], [6, 9]], [[0, 5], [4, 5]]],
  M: [[[0, 9], [0, 0], [3, 4], [6, 0], [6, 9]]], O: [[[1, 0], [5, 0], [6, 1], [6, 8], [5, 9], [1, 9], [0, 8], [0, 1], [1, 0]]], N: [[[0, 9], [0, 0], [6, 9], [6, 0]]], C: [[[6, 1], [5, 0], [1, 0], [0, 1], [0, 8], [1, 9], [5, 9], [6, 8]]],
  S: [[[6, 1], [5, 0], [1, 0], [0, 1], [0, 3], [1, 4], [5, 5], [6, 6], [6, 8], [5, 9], [1, 9], [0, 8]]], U: [[[0, 0], [0, 8], [1, 9], [5, 9], [6, 8], [6, 0]]],
  R: [[[0, 9], [0, 0], [5, 0], [6, 1], [6, 4], [5, 5], [0, 5]], [[3, 5], [6, 9]]], V: [[[0, 0], [3, 9], [6, 0]]], I: [[[3, 0], [3, 9]]], A: [[[0, 9], [3, 0], [6, 9]], [[1, 6], [5, 6]]],
  L: [[[0, 0], [0, 9], [6, 9]]], P: [[[0, 9], [0, 0], [5, 0], [6, 1], [6, 4], [5, 5], [0, 5]]], G: [[[6, 1], [5, 0], [1, 0], [0, 1], [0, 8], [1, 9], [5, 9], [6, 8], [6, 5], [4, 5]]],
};
/** How deep a point is inside a stroke that gets thicker or thinner from a to b. */
const inside = (x, y, [ax, ay, ar], [bx, by, br]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return ar + (br - ar) * t - Math.hypot(x - ax - dx * t, y - ay - dy * t); };

/** A cold, bright moon that breaks apart. Light comes out of the crack. Returns where the crack is on each line. */
export function drawMoon(c, cx, cy, r) {
  const k = r / 43, rand = seeded(5);
  // The crack, from top to bottom. The right part has slipped a little.
  const crack = [[5, -44], [-2, -31], [7, -20], [-5, -7], [4, 5], [-4, 17], [5, 30], [-1, 44]].map(([x, y]) => [x * k, y * k]);
  const crackAt = (y) => { const n = Math.max(1, crack.findIndex((p) => p[1] >= y)), [a, b] = [crack[n - 1], crack[n] ?? crack.at(-1)]; return a[0] + (b[0] - a[0]) * Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1] || 1))); };
  const craters = [[-22, -14, 9], [-10, 14, 7], [-28, 10, 5], [20, -20, 6], [25, 4, 9], [14, 22, 6], [-14, -31, 4], [30, -9, 3], [-20, 27, 4], [13, -4, 3]].map((p) => p.map((v) => v * k));
  const SHADES = ['3b4c86', '5a70ae', '8099d0', 'a9c0ea', 'd0e0fb', 'f3f9ff'];
  for (const [grow, color] of [[8, '141c44'], [5, '1f2c62'], [2, '3a52a0']]) c.oval(cx, cy, r + grow * k, r + grow * k, color);
  for (let y = -r - 4; y <= r + 4; y++) for (let x = -r - 6; x <= r + 6; x++) {
    const gap = x - crackAt(y), right = gap > 0, [mx, my] = right ? [x - 3 * k, y - 2 * k] : [x + k, y]; // each half moved away
    if (Math.hypot(mx, my) > r) continue;
    if (Math.abs(gap) < 2.6 * k) { c.dot(cx + x, cy + y, Math.abs(gap) < 1.3 * k ? 'ffffff' : '9ff0ff'); continue; }
    let v = 3.9 - ((mx * 0.55 + my * 0.75) / r) * 1.7 + (rand() - 0.5) * 0.5;
    for (const [px, py, pr] of craters) {
      const d = Math.hypot(mx - px, my - py), lit = (mx - px + my - py) / (pr * 1.5);
      if (d < pr) v += d > pr - 1.6 * k ? lit * 1.4 : -1.3 + lit * 0.5; // dark floor, and a rim that catches light
      else if (d < pr + 1.2 * k) v -= lit * 0.8;
    }
    if (Math.abs(gap) < 5 * k) v += 0.9; // lit by the crack
    c.dot(cx + x, cy + y, SHADES[Math.max(0, Math.min(5, Math.floor(v)))]);
  }
  // Pieces that float away at the top.
  for (const [x, y, w] of [[14, -47, 3], [20, -43, 2], [-6, -50, 2], [9, -53, 2]]) { c.rect(Math.round(cx + x * k), Math.round(cy + y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round((w - 1) * k)), 'd0e0fb');   return crackAt;
}
}

/** Old gold, from the dark at the bottom to the light at the top. */
const GOLD = ['3a1626', '74301e', 'b0622a', 'dd9a3c', 'f8d070', 'fff6cc'];

export function drawLogo(out) {
  const W = 268, H = 146, img = canvas(W, H), c = img.cell(0, 0, W, H), rand = seeded(12);
  const letters = [];
  const word = (text, x, y, k, wave) => [...text].forEach((ch, i) => {
    const { w, s } = LETTERS[ch], dy = y + wave[i % wave.length];
    letters.push({ top: dy, tall: 44 * k, lines: s.map((line) => smooth(line).map(([a, b, r]) => [x + a * k, dy + b * k, Math.max(0.3, r) * k * 1.06])) });
    x += w * k;
  });
  word('Hiwaga', 24, 57, 1.16, [0, 1, -1, 1, 0, 1]);

  const MOON = { x: 134, y: 51, r: 41 }, crackAt = drawMoon(c, MOON.x, MOON.y, MOON.r);
  // Santelmo: small spirit fires.
  for (const [x, y, k] of [[62, 34, 1], [36, 44, 0.7], [222, 42, 1], [240, 58, 0.7], [84, 16, 0.6]]) {
    for (const [grow, color] of [[1.6, '0e2a4a'], [0, '1f9fc0'], [-1.6, '6ff0e0'], [-3, 'f0fff4']]) {
      const w = 5 * k + grow;
      if (w <= 0) continue;
      c.oval(x, y, w, w, color); c.poly([[x - w * 0.95, y], [x - w * 0.9, y - w * 1.7], [x - w * 0.2, y - w * 0.9], [x + w * 0.5, y - w * 2.5], [x + w * 0.6, y - w * 1.1], [x + w * 1.15, y - w * 1.4], [x + w * 0.95, y]], color);
    }
  }

  // How deep each pixel is inside its nearest letter (below zero: outside).
  const depth = new Float32Array(W * H).fill(-99), owner = new Int16Array(W * H).fill(-1);
  letters.forEach((l, n) => l.lines.forEach((line) => line.slice(1).forEach((b, i) => {
    const a = line[i], pad = 14;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - pad)); y < Math.min(H, Math.max(a[1], b[1]) + pad); y++)
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0]) - pad)); x < Math.min(W, Math.max(a[0], b[0]) + pad); x++) {
        const d = inside(x, y, a, b), k = y * W + x;
        if (d > depth[k]) { depth[k] = d; owner[k] = n; }
      }
  })));
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -99 : depth[y * W + x]);

  // Dark board behind the letters, with a thicker lower edge.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (at(x, y) > -5 || at(x, y - 2) > -5) c.dot(x, y, '120d1c');
    if (at(x, y) > -4) c.dot(x, y, '26203a');
    if (at(x, y) > -2 || at(x, y - 2) > -1) c.dot(x, y, '1a1020');
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = at(x, y);
    if (d <= 0) continue;
    const l = letters[owner[y * W + x]], low = (y - l.top) / l.tall;
    let v = 5.4 - low * 3.6 + (rand() - 0.5) * 0.5;
    if (at(x - 1, y - 1) <= 0 || at(x, y - 1) <= 0) v = 5; // lit upper edge
    else if (at(x, y + 1) <= 0) v = 0; else if (at(x, y + 2) <= 0 || at(x + 1, y + 1) <= 0) v = 1; else if (at(x, y + 3) <= 0) v = Math.min(v, 2);
    c.dot(x, y, GOLD[Math.max(0, Math.min(5, Math.floor(v)))]);
  }
  // Small carved scratches.
  for (let i = 0; i < 90; i++) { const x = Math.floor(rand() * W), y = Math.floor(rand() * H); if (at(x, y) > 2.4 && at(x + 2, y) > 2.4) c.rect(x, y, 2, 1, GOLD[1]); }

  // Ribbon with the second line.
  const text = 'THE LAST MOON', tw = [...text].reduce((n, ch) => n + (ch === ' ' ? 7 : 10), -3), rw = tw + 34, rx = Math.round((W - rw) / 2), ry = 121;
  c.rect(rx - 1, ry - 1, rw + 2, 24, '120d1c');
  for (const [x, s] of [[rx, -1], [rx + rw - 1, 1]]) for (let i = 0; i < 9; i++) { const cut = Math.abs(i - 4) < 4 ? 4 - Math.abs(i - 4) : 0; c.line(x, ry + 6 + i * 2, x + s * (12 - cut), ry + 6 + i * 2, 1, '0e0a1c'); c.line(x, ry + 7 + i * 2, x + s * (12 - cut), ry + 7 + i * 2, 1, '0e0a1c'); }
  c.rect(rx, ry, rw, 22, '1c1430'); c.rect(rx, ry, rw, 1, '5a4a80'); c.rect(rx, ry + 20, rw, 2, '0e0a1c');
  c.rect(rx, ry + 2, rw, 1, 'a8742c'); c.rect(rx, ry + 18, rw, 1, 'a8742c');
  let x = rx + 17;
  for (const ch of text) {
    if (ch === ' ') { x += 7; continue; }
    for (const [off, color] of [[1, '1a0a30'], [0, 'f0dca8']]) for (const line of SMALL[ch]) line.slice(1).forEach((b, i) => c.line(x + line[i][0], ry + 6 + off + line[i][1], x + b[0], ry + 6 + off + b[1], 1, color));
    for (const line of SMALL[ch]) line.slice(1).forEach((b, i) => { if (Math.abs(b[1] - line[i][1]) > 1) c.line(x + line[i][0] + 1, ry + 6 + line[i][1], x + b[0] + 1, ry + 6 + b[1], 1, 'f0dca8'); });
    x += 10;
  }
  img.save(out('logo'), 48);

  // Light that is added on top of the moon: 8 steps down the crack, then 8 steps of a gleam. Never on the letters.
  const LIGHT = ['0c2c3c', '1e6478', '5cc4d8', 'd8ffff'], w = 96, h = 100, left = MOON.x - w / 2, shine = canvas(w * 16, h);
  for (let f = 0; f < 16; f++) {
    const s = shine.cell(f * w, 0, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const mx = x + left - MOON.x, my = y - MOON.y;
      if (at(x + left, y) > -5 || at(x + left, y - 2) > -5 || Math.hypot(mx, my) > MOON.r) continue;
      const gap = Math.abs(mx - crackAt(my)), front = -MOON.r + ((f + 1) / 6) * MOON.r * 1.7, behind = front - my;
      let v = -1;
      if (f >= 8) v = 3 - gap / 2 - (f - 8) * 0.3; else if (behind > 0) v = 3.4 - gap / (behind < 12 ? 3 : 1.6);
      if (f >= 8) v = Math.max(v, 2.6 - Math.abs(mx + my * 0.5 - (-60 + (f - 8) * 17)) / 5);
      if (v >= 0) s.dot(x, y, LIGHT[Math.min(3, Math.floor(v))]);
    }
  }
  shine.save(out('logo-shine'));
}
