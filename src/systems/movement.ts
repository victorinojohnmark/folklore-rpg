export type Facing = 'down' | 'left' | 'right' | 'up';
export interface Direction {
  x: number;
  y: number;
}

/** Scales a direction to `speed`, so walking diagonally is not faster. */
export function velocityFor(dir: Direction, speed: number): Direction {
  const length = Math.hypot(dir.x, dir.y);
  if (length === 0) return { x: 0, y: 0 };
  return { x: (dir.x / length) * speed, y: (dir.y / length) * speed };
}

/** Which way to look. On a diagonal, keeps the current facing if it still fits. */
export function facingFor(dir: Direction, current: Facing): Facing {
  const horizontal = dir.x < 0 ? 'left' : dir.x > 0 ? 'right' : null;
  const vertical = dir.y < 0 ? 'up' : dir.y > 0 ? 'down' : null;
  if (current === horizontal || current === vertical) return current;
  return horizontal ?? vertical ?? current;
}
