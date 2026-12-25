// The clock: a sun by day and a moon by night. Both get smaller in eighths as time passes.
// Row 0 is the sun, row 1 the moon. Column 0 has 1/8 left, column 7 is full.
import { canvas } from './canvas.mjs';

const SIZE = 24;

export function drawClock(out) {
  const img = canvas(SIZE * 8, SIZE * 2);
  for (let left = 1; left <= 8; left++) {
    const sun = img.cell((left - 1) * SIZE, 0, SIZE, SIZE), moon = img.cell((left - 1) * SIZE, SIZE, SIZE, SIZE);
    // Eighths are used up clockwise from the top.
    const gone = (x, y) => ((Math.atan2(x, -y) / (Math.PI * 2) + 1) % 1) * 8 < 8 - left;
    for (let y = -11.5; y < 12; y++) for (let x = -11.5; x < 12; x++) {
      const d = Math.hypot(x, y), px = x + 11.5, py = y + 11.5;
      if (d <= 6.6) sun.dot(px, py, gone(x, y) ? '655a7c' : d > 5.6 ? 'f0a030' : x + y < -4 ? 'fff3b0' : 'ffd34a');
      if (d <= 8.6) {
        const lit = x <= Math.sqrt(8.6 ** 2 - y ** 2) * (left / 4 - 1);
        const crater = [[-3, -3, 1.8], [2, 3, 2.2], [3, -4, 1.3], [-4, 3, 1.2]].some(([a, b, r]) => Math.hypot(x - a, y - b) < r);
        moon.dot(px, py, lit ? (crater ? 'b4c0e2' : d > 7.6 ? 'd0daf2' : 'f4f6ff') : '33426c');
      }
    }
    for (let i = 0; i < 8; i++) { // one ray for each eighth
      const a = ((i + 0.5) / 8) * Math.PI * 2, x = Math.sin(a), y = -Math.cos(a), color = i < 8 - left ? '655a7c' : 'ffb93c';
      for (const r of [8.6, 9.6, 10.6]) sun.dot(Math.round(11.5 + x * r), Math.round(11.5 + y * r), color);
    }
  }
  img.save(out('clock'));
}
