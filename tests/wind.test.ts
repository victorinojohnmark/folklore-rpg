import { describe, expect, it } from 'vitest';
import { frameAt, push } from '../src/systems/wind';

describe('wind', () => {
  it('never moves the stiff part of a plant', () => {
    for (let f = 0; f < 12; f++) expect(push(f, 5, 5, 0, 2)).toBe(0);
  });
  it('moves the top both ways, and only a little', () => {
    const moves = Array.from({ length: 12 }, (_, f) => push(f, 20, 0, 1, 2.2));
    expect(Math.max(...moves)).toBeGreaterThan(0);
    expect(Math.min(...moves)).toBeLessThan(0);
    for (const move of moves) expect(Math.abs(move)).toBeLessThanOrEqual(3); // the room at the sides of each picture
  });
  it('always gives a picture that exists, one step at a time', () => {
    for (const [x, y] of [[0, 0], [3000, 1900], [-40, -100]]) {
      let last = frameAt(0, x, y);
      for (let t = 0; t < 8000; t += 70) {
        const frame = frameAt(t, x, y);
        expect(frame).toBeGreaterThanOrEqual(0);
        expect(frame).toBeLessThan(12);
        expect([0, 1]).toContain((frame - last + 12) % 12);
        last = frame;
      }
    }
  });
});
