import { describe, expect, it } from 'vitest';
import { stickDirection, touch, touchWords } from '../src/systems/touch';

describe('touch controls', () => {
  it('turns the stick into eight ways, with a quiet middle', () => {
    expect(stickDirection(5, 5)).toEqual({ x: 0, y: 0 });
    expect(stickDirection(40, 4)).toEqual({ x: 1, y: 0 });
    expect(stickDirection(-30, 28)).toEqual({ x: -1, y: 1 });
    expect(stickDirection(3, -90)).toEqual({ x: 0, y: -1 });
    expect(stickDirection(-40, -2)).toEqual({ x: -1, y: 0 });
  });
  it('gives each tap once', () => {
    touch.press('action');
    expect(touch.take('dodge')).toBe(false);
    expect(touch.take('action')).toBe(true);
    expect(touch.take('action')).toBe(false);
  });
  it('names buttons instead of keys', () => {
    expect(touchWords('SPACE swings your sword. SHIFT dodges.')).toBe('A swings your sword. B dodges.');
    expect(touchWords('Press B to see your bag.')).toBe('Tap BAG to see your bag.');
    expect(touchWords('Your map (TAB). Then press SPACE.')).toBe('Your map (MAP). Then tap A.');
  });
});
