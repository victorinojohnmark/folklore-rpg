// Paints the villagers. node bake.mjs [names]. Rows: front (looks right), back. Columns: idle 8, walk 8, act 8. Two dots are one game pixel, like the hero.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { canvas } from '../../../tools/canvas.mjs';
import { CLIPS, PEOPLE, draw } from './people.mjs';
import { WORK } from './brush.mjs';
export const CELL = 160, FOOT = [80, 140], SCALE = 100 / 175, FLOOR = [160, 218];
const frames = Object.entries(CLIPS).flatMap(([clip, n]) => Array.from({ length: n }, (_, i) => [clip, i / n]));
function small(px) {
  const out = Buffer.alloc(CELL * CELL * 4), n = 4; for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { let r = 0, g = 0, b = 0, a = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const U = Math.floor(FLOOR[0] + (x + (i + 0.5) / n - FOOT[0]) / SCALE), V = Math.floor(FLOOR[1] + (y + (j + 0.5) / n - FOOT[1]) / SCALE); if (U < 0 || V < 0 || U >= WORK || V >= WORK) continue; const k = (V * WORK + U) * 4, q = px[k + 3]; r += px[k] * q; g += px[k + 1] * q; b += px[k + 2] * q; a += q; } if (a / 16 < 0.5) continue; const even = (v) => Math.max(0, Math.min(255, Math.round(((v / a - 128) * 1.06 + 129) / 6) * 6)); out.set([even(r), even(g), even(b), 255], (y * CELL + x) * 4); } return out;
}
if (isMainThread) {
  const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(PEOPLE), W = CELL * frames.length;
  const queue = names.slice(); let edge = 0;
  await Promise.all([1, 2, 3, 4].map(async () => { for (let id = queue.shift(); id; id = queue.shift()) { const sheet = canvas(W, CELL * 2); await new Promise((done, fail) => { const w = new Worker(new URL(import.meta.url), { workerData: id }); w.on('message', ([col, row, cell]) => { const c = Buffer.from(cell); for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) if (c[(y * CELL + x) * 4 + 3] && (!x || !y || x === CELL - 1 || y === CELL - 1)) edge++; for (let y = 0; y < CELL; y++) c.copy(sheet.px, ((row * CELL + y) * W + col * CELL) * 4, y * CELL * 4, (y + 1) * CELL * 4); }); w.on('error', fail); w.on('exit', done); }); sheet.save(new URL(`./${id}.png`, import.meta.url).pathname); } }));
  console.log('painted', names.join(', '), '| pixels on an edge:', edge);
} else frames.forEach(([clip, t], col) => ['front', 'back'].forEach((view, row) => parentPort.postMessage([col, row, small(draw(workerData, clip, t, view))])));
