import { expect, it } from 'vitest';
import { hookLanding } from '../src/systems/HookLine';

const posts = [{ x: 8, y: 2 }], open = () => true, never = () => false;
it('the hook brings the player next to the post, in a straight line', () => {
  expect(hookLanding({ x: 2, y: 2 }, 'right', posts, never, open)).toEqual({ x: 7, y: 2 });
  expect(hookLanding({ x: 8, y: 7 }, 'up', posts, never, open)).toEqual({ x: 8, y: 3 });
  expect(hookLanding({ x: 2, y: 2 }, 'left', posts, never, open)).toBeNull();
  expect(hookLanding({ x: 2, y: 3 }, 'right', posts, never, open)).toBeNull();
});
it('the hook does not go through walls, too far, or into water', () => {
  expect(hookLanding({ x: 2, y: 2 }, 'right', posts, (t) => t.x === 5, open)).toBeNull();
  expect(hookLanding({ x: -1, y: 2 }, 'right', posts, never, open)).toBeNull();
  expect(hookLanding({ x: 2, y: 2 }, 'right', posts, never, (t) => t.x !== 7)).toBeNull();
  expect(hookLanding({ x: 7, y: 2 }, 'right', posts, never, open)).toBeNull(); // already there
});
