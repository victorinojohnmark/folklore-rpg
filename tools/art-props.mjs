// Moving flames for campfires and torches.
import { canvas } from './canvas.mjs';

export function drawProps(out) {
  // Moving flames, 4 frames.
  const fire = canvas(16 * 4, 20);
  for (let f = 0; f < 4; f++) {
    const c = fire.cell(f * 16, 0, 16, 20), s = [0, 1, 0, -1][f], tall = [0, 1, 2, 1][f];
    c.oval(7.5, 14, 5, 5, 'd8482e'); c.oval(7.5 + s, 9 - tall / 2, 3.5, 6, 'd8482e');
    c.oval(7.5, 14.5, 3.8, 4, 'f58a35'); c.oval(7.5 + s, 10.5 - tall / 2, 2.4, 4.5, 'f58a35');
    c.oval(7.5, 15.5, 2.4, 2.8, 'ffe27a'); c.dot(4 - s, 4 + f, 'f58a35'); c.dot(11 + s, 2 + ((f * 2) % 5), 'ffd36a');
  }
  fire.save(out('fire'));
}
