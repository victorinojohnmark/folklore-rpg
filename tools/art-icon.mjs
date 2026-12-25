// The app icon: the hero under the big moon.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { canvas } from './canvas.mjs';
import { hex } from './concept.mjs';

/** Reads a PNG that canvas.mjs saved (RGBA, no filters). */
function readOwn(path) {
  const file = readFileSync(path), w = file.readUInt32BE(16), h = file.readUInt32BE(20), parts = [];
  for (let at = 8; at < file.length;) {
    const size = file.readUInt32BE(at);
    if (file.toString('latin1', at + 4, at + 8) === 'IDAT') parts.push(file.subarray(at + 8, at + 8 + size));
    at += size + 12;
  }
  const raw = inflateSync(Buffer.concat(parts));
  return { w, h, at: (x, y) => { const i = y * (w * 4 + 1) + 1 + x * 4; return [...raw.subarray(i, i + 4)]; } };
}

const SIZE = 64;
export function drawIcons(out) {
  const art = canvas(SIZE, SIZE), c = art.cell(0, 0, SIZE, SIZE);
  c.rect(0, 0, SIZE, SIZE, '14204a');
  c.rect(0, 0, SIZE, 20, '0e1738');
  for (const [x, y] of [[5, 8], [12, 20], [56, 11], [60, 26], [50, 4], [8, 34], [20, 5], [58, 40]]) c.dot(x, y, 'dfe8ff');
  c.oval(32, 27, 25, 25, '2c3c78');
  c.oval(32, 27, 22, 22, 'f3dc94');
  c.oval(31, 26, 20, 20, 'fff3c4');
  for (const [x, y, r] of [[20, 18, 3], [43, 17, 4], [46, 30, 2.5], [17, 30, 2]]) c.oval(x, y, r, r, 'ead08a');
  for (const [x, r] of [[2, 12], [14, 9], [50, 9], [63, 12]]) { c.oval(x, 62, r + 1, r + 1, '0b1a24'); c.oval(x, 62, r, r, '1d5a3c'); c.oval(x - 2, 59, r * 0.6, r * 0.5, '2f7d4a'); }
  const head = readOwn(out('sprites/hud-head.png')), left = Math.round((SIZE - head.w) / 2), top = SIZE - 7 - head.h;
  for (let y = 0; y < head.h; y++) for (let x = 0; x < head.w; x++) {
    const [r, g, b, a] = head.at(x, y);
    if (a > 127) c.dot(left + x, top + y, hex([r, g, b]));
  }
  c.rect(0, SIZE - 7, SIZE, 7, '16402e'); c.rect(0, SIZE - 7, SIZE, 1, '2f7d4a');
  /** `cut` leaves out the edge, so the size is a whole number of art pixels. */
  const save = (name, scale, cut = 0) => {
    const n = SIZE - cut * 2, big = canvas(n * scale, n * scale), k = big.cell(0, 0, n * scale, n * scale);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = ((y + cut) * SIZE + x + cut) * 4;
      k.rect(x * scale, y * scale, scale, scale, hex([...art.px.subarray(i, i + 3)]));
    }
    big.save(out(`icons/${name}.png`));
  };
  save('icon-512', 8); save('icon-192', 3); save('apple-180', 3, 2);
}
