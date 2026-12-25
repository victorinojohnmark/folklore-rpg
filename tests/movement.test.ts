import { describe, expect, it } from 'vitest';
import { facingFor, velocityFor } from '../src/systems/movement';

describe('velocityFor', () => {
  it('is zero when no key is held', () => {
    expect(velocityFor({ x: 0, y: 0 }, 80)).toEqual({ x: 0, y: 0 });
  });
  it('is the same speed straight and diagonally', () => {
    const straight = velocityFor({ x: 1, y: 0 }, 80);
    const diagonal = velocityFor({ x: 1, y: -1 }, 80);
    expect(Math.hypot(straight.x, straight.y)).toBeCloseTo(80);
    expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(80);
  });
});

describe('facingFor', () => {
  it('keeps the last facing when standing still', () => {
    expect(facingFor({ x: 0, y: 0 }, 'up')).toBe('up');
  });
  it('turns to the pressed direction', () => {
    expect(facingFor({ x: -1, y: 0 }, 'down')).toBe('left');
    expect(facingFor({ x: 0, y: 1 }, 'left')).toBe('down');
  });
  it('does not flip when a second key makes a diagonal', () => {
    expect(facingFor({ x: 1, y: 1 }, 'down')).toBe('down');
    expect(facingFor({ x: 1, y: 1 }, 'right')).toBe('right');
  });
});
