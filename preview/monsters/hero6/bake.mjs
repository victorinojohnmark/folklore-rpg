// Draws the sheet of the hero from the picture: node hero6/bake.mjs [weapon]. The weapons are sword, bamboo-spear, iron-bolo and kampilan. Rows: down, left, right, up. Two sheet pixels are one arena pixel.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { canvas } from '../../../tools/canvas.mjs';
import { CLIPS, pose } from './moves.mjs';
import { FLOOR, WORK, draw } from './puppet.mjs';
export const CELL = 176, FOOT = [88, 120], SCALE = 100 / 175;
const frames = Object.entries(CLIPS).flatMap(([clip, n]) => Array.from({ length: n }, (_, i) => [clip, clip === 'ready' || clip === 'run' ? i / n : i / (n - 1)]));
/** Makes the picture small: each new pixel is the mean of what it covers, with a hard edge and few colors, like a 16-bit sprite. */
function small(px, turn = 0) {
  const out = Buffer.alloc(CELL * CELL * 4), n = 4, co = Math.cos(turn), si = Math.sin(turn), mid = [FLOOR[0] + 8, FLOOR[1] - 41];
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let u = FLOOR[0] + (x + (i + 0.5) / n - FOOT[0]) / SCALE, v = FLOOR[1] + (y + (j + 0.5) / n - FOOT[1]) / SCALE; if (turn) { const dx = u - mid[0], dy = v - mid[1]; u = mid[0] + dx * co + dy * si; v = mid[1] - dx * si + dy * co; } const U = Math.floor(u), V = Math.floor(v); if (U < 0 || V < 0 || U >= WORK || V >= WORK) continue; const k = (V * WORK + U) * 4, q = px[k + 3]; r += px[k] * q; g += px[k + 1] * q; b += px[k + 2] * q; a += q; }
    if (a / (n * n) < 0.5) continue; const even = (v) => Math.max(0, Math.min(255, Math.round(((v / a - 128) * 1.08 + 130) / 6) * 6)); out.set([even(r), even(g), even(b), 255], (y * CELL + x) * 4);
  }
  return out;
}
if (isMainThread) {
  const sheet = canvas(CELL * frames.length, CELL * 4), W = CELL * frames.length, weapon = process.argv[2] ?? 'sword', file = new URL(weapon === 'sword' ? './hero.png' : `./hero-${weapon}.png`, import.meta.url).pathname; let edge = 0;
  const paste = (cell, col, row, flip) => { for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const k = (y * CELL + x) * 4; if (!cell[k + 3]) continue; if (!x || !y || x === CELL - 1 || y === CELL - 1) edge++; Buffer.from(cell.buffer, cell.byteOffset + k, 4).copy(sheet.px, ((row * CELL + y) * W + col * CELL + (flip ? CELL - 1 - x : x)) * 4); } };
  await Promise.all([0, 1, 2, 3].map((n) => new Promise((done, fail) => { const w = new Worker(new URL(import.meta.url), { workerData: [n, weapon] }); w.on('message', ([col, view, cell]) => { const c = Buffer.from(cell); if (view === 'right') { paste(c, col, 2); paste(c, col, 1, true); } else paste(c, col, view === 'front' ? 0 : 3, view === 'back'); }); w.on('error', fail); w.on('exit', done); })));
  sheet.save(file); console.log(`painted ${frames.length * 4} pictures; pixels on an edge: ${edge}`);
} else frames.forEach(([clip, t], col) => { if (col % 4 === workerData[0]) for (const view of ['front', 'right', 'back']) { const p = pose(view, clip, t, workerData[1]); parentPort.postMessage([col, view, small(draw(p, view), p.turn ?? 0)]); } });
