// The title logo. Every letter is an original drawing made of thick strokes, like carved wood.
import { canvas, seeded } from './canvas.mjs';

const arc = (x, y, rx, ry, from, to) => Array.from({ length: 25 }, (_, i) => { const a = ((from + ((to - from) * i) / 24) * Math.PI) / 180; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
/** Strokes for each letter, 44 units tall with small letters starting at 15. `w` is how far the next letter moves, `thin` makes some strokes thinner. */
const LETTERS = {
  F: { w: 29, s: [[[6, 5], [6, 39]], [[6, 5], [24, 4]], [[6, 21], [20, 20]]] },
  i: { w: 14, s: [[[6, 19], [6, 39]], [[6, 6], [6, 6.1]]] },
  l: { w: 14, s: [[[6, 4], [6, 39]]] },
  p: { w: 32, s: [[[6, 19], [6, 49]], arc(16, 29, 10, 10, 0, 360)] },
  n: { w: 31, s: [[[6, 19], [6, 39]], [...arc(15.5, 28, 9.5, 9, 180, 360), [25, 39]]] },
  o: { w: 33, s: [arc(16, 29, 10.5, 10, 0, 360)] },
  k: { w: 28, s: [[[6, 4], [6, 39]], [[20, 19], [8, 30]], [[12, 27], [22, 39]]] },
  r: { w: 23, s: [[[6, 19], [6, 39]], arc(15, 28, 9, 9, 180, 300)] },
  e: { w: 31, s: [[[7, 29], [26, 28.5]], arc(16, 29, 11, 11, -2, -302)], thin: [0.5, 0.78] },
};
/** Thin capitals for the ribbon, 7 x 10. */
const SMALL = {
  S: [[[6, 1], [5, 0], [1, 0], [0, 1], [0, 3], [1, 4], [5, 5], [6, 6], [6, 8], [5, 9], [1, 9], [0, 8]]], U: [[[0, 0], [0, 8], [1, 9], [5, 9], [6, 8], [6, 0]]],
  R: [[[0, 9], [0, 0], [5, 0], [6, 1], [6, 4], [5, 5], [0, 5]], [[3, 5], [6, 9]]], V: [[[0, 0], [3, 9], [6, 0]]], I: [[[3, 0], [3, 9]]], A: [[[0, 9], [3, 0], [6, 9]], [[1, 6], [5, 6]]],
  L: [[[0, 0], [0, 9], [6, 9]]], P: [[[0, 9], [0, 0], [5, 0], [6, 1], [6, 4], [5, 5], [0, 5]]], G: [[[6, 1], [5, 0], [1, 0], [0, 1], [0, 8], [1, 9], [5, 9], [6, 8], [6, 5], [4, 5]]],
};
const toLine = (x, y, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };

export function drawLogo(out) {
  const W = 268, H = 140, img = canvas(W, H), c = img.cell(0, 0, W, H), rand = seeded(12);
  const letters = [];
  const word = (text, x, y, k, r, wave) => [...text].forEach((ch, i) => {
    const { w, s, thin = [] } = LETTERS[ch], dy = y + wave[i % wave.length];
    letters.push({ r: s.map((_, n) => r * (thin[n] ?? 1)), top: dy, tall: 44 * k, gold: text === 'Filipino' && i === 7, lines: s.map((line) => line.map(([a, b]) => [x + a * k, dy + b * k])) });
    x += w * k;
  });
  word('Filipino', 9, 6, 1.14, 5.9, [0, 1, -1, 0, 1, -1, 1, 0]);
  word('Folklore', 53, 62, 1, 5.2, [0, 1, 0, -1, 0, 1, 0, 1]);

  // How deep each pixel is inside its nearest letter (below zero: outside).
  const depth = new Float32Array(W * H).fill(-99), owner = new Int16Array(W * H).fill(-1);
  letters.forEach((l, n) => l.lines.forEach((line, m) => line.slice(1).forEach((b, i) => {
    const a = line[i], pad = l.r[m] + 9;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1]) - pad)); y < Math.min(H, Math.max(a[1], b[1]) + pad); y++)
      for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0]) - pad)); x < Math.min(W, Math.max(a[0], b[0]) + pad); x++) {
        const d = l.r[m] - toLine(x, y, a, b), k = y * W + x;
        if (d > depth[k]) { depth[k] = d; owner[k] = n; }
      }
  })));
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -99 : depth[y * W + x]);

  const leaf = (x0, y0, dx, dy, wide) => { // jungle leaves behind the words
    const len = Math.hypot(dx, dy), draw = (grow, color) => { for (let i = 0; i <= len * 2; i++) { const s = i / (len * 2), w = wide * Math.sin(Math.PI * Math.min(1, s * 0.88 + 0.1)) + grow; for (let k = -w; k <= w; k += 0.5) c.dot(x0 + dx * s - (dy / len) * k, y0 + dy * s + (dx / len) * k, color(k, i)); } };
    draw(1.4, () => '0f2c2e');
    draw(0, (k, i) => (Math.abs(k) < 0.6 ? 'c6ea78' : i % 6 === 0 ? '27764a' : k * (dx > 0 ? 1 : -1) < 0 ? '6fbd4c' : '3a9447'));
  };
  for (const [x, y, dx, dy, w] of [[34, 92, -24, -16, 5], [34, 96, -30, 2, 5], [36, 100, -22, 18, 5], [224, 40, 24, -20, 5], [226, 44, 32, -4, 5], [226, 48, 24, 12, 4.5]]) leaf(x, y, dx, dy, w);

  // Dark board behind the letters, with a thicker lower edge.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (at(x, y) > -5 || at(x, y - 2) > -5) c.dot(x, y, '120d1c');
    if (at(x, y) > -4) c.dot(x, y, '26203a');
    if (at(x, y) > -2 || at(x, y - 2) > -1) c.dot(x, y, '1a1020');
  }
  const CREAM = ['8a4526', 'c97a3a', 'eeb562', 'fbdc98', 'fff1c8', 'fffdf0'], GOLD = ['7a2430', 'b8402f', 'e87a35', 'f9b23c', 'ffdc6a', 'fff6c0'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = at(x, y);
    if (d <= 0) continue;
    const l = letters[owner[y * W + x]], low = (y - l.top) / l.tall;
    let v = 4.4 - low * 1.5 + (rand() - 0.5) * 0.5;
    if (at(x - 1, y - 1) <= 0 || at(x, y - 1) <= 0) v = 5; // lit upper edge
    else if (at(x, y + 1) <= 0) v = 0; else if (at(x, y + 2) <= 0 || at(x + 1, y + 1) <= 0) v = 1; else if (at(x, y + 3) <= 0) v = Math.min(v, 2);
    c.dot(x, y, (l.gold ? GOLD : CREAM)[Math.max(0, Math.min(5, Math.floor(v)))]);
  }
  // Small carved scratches.
  for (let i = 0; i < 90; i++) { const x = Math.floor(rand() * W), y = Math.floor(rand() * H); if (at(x, y) > 2.4 && at(x + 2, y) > 2.4) c.rect(x, y, 2, 1, letters[owner[y * W + x]].gold ? 'e87a35' : 'eeb562'); }

  // A gumamela flower.
  const flower = (x, y, s) => {
    const petal = (a, r, color) => c.oval(x + Math.cos(a) * s, y + Math.sin(a) * s, r, r, color);
    const turns = [0, 1, 2, 3, 4].map((i) => (i * 2 * Math.PI) / 5 - Math.PI / 2);
    for (const a of turns) petal(a, s * 0.78 + 1.2, '4a1426');
    for (const a of turns) { petal(a, s * 0.78, 'c93a48'); c.oval(x + Math.cos(a) * s - 0.7, y + Math.sin(a) * s - 0.9, s * 0.56, s * 0.56, 'f2685f'); c.oval(x + Math.cos(a) * s - 1.4, y + Math.sin(a) * s - 1.6, s * 0.24, s * 0.24, 'ffb09c'); }
    for (const a of turns) c.line(x, y, x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.8, 1, '9c2438');
    c.oval(x, y, s * 0.32, s * 0.32, 'f9b23c'); c.line(x, y, x + s * 0.7, y - s * 0.8, 1, 'ffdc6a'); c.rect(Math.round(x + s * 0.7), Math.round(y - s * 0.9), 2, 2, 'fff6c0');
  };
  flower(34, 95, 7); flower(229, 44, 6);

  // Ribbon with the second line.
  const text = 'SURVIVAL RPG', tw = [...text].reduce((n, ch) => n + (ch === ' ' ? 7 : 10), -3), rx = 84, ry = 113, rw = tw + 26;
  c.rect(rx - 1, ry - 1, rw + 2, 24, '120d1c');
  for (const [x, s] of [[rx, -1], [rx + rw - 1, 1]]) for (let i = 0; i < 9; i++) { const cut = Math.abs(i - 4) < 4 ? 4 - Math.abs(i - 4) : 0; c.line(x, ry + 6 + i * 2, x + s * (12 - cut), ry + 6 + i * 2, 1, '7c1f30'); c.line(x, ry + 7 + i * 2, x + s * (12 - cut), ry + 7 + i * 2, 1, '7c1f30'); }
  c.rect(rx, ry, rw, 22, 'b43240'); c.rect(rx, ry, rw, 1, 'f58a72'); c.rect(rx, ry + 20, rw, 2, '7c1f30');
  c.rect(rx, ry + 2, rw, 1, 'e6c37c'); c.rect(rx, ry + 18, rw, 1, 'e6c37c');
  let x = rx + 13;
  for (const ch of text) {
    if (ch === ' ') { x += 7; continue; }
    for (const [off, color] of [[1, '4a1426'], [0, 'fff6d6']]) for (const line of SMALL[ch]) line.slice(1).forEach((b, i) => c.line(x + line[i][0], ry + 6 + off + line[i][1], x + b[0], ry + 6 + off + b[1], 1, color));
    for (const line of SMALL[ch]) line.slice(1).forEach((b, i) => { if (Math.abs(b[1] - line[i][1]) > 1) c.line(x + line[i][0] + 1, ry + 6 + line[i][1], x + b[0] + 1, ry + 6 + b[1], 1, 'fff6d6'); });
    x += 10;
  }
  img.save(out('logo'), 48);
}
