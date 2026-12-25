import * as Phaser from 'phaser';
import type { Direction } from './movement';

type MoveKeys = Record<
  'up' | 'down' | 'left' | 'right' | 'w' | 'a' | 's' | 'd',
  Phaser.Input.Keyboard.Key
>;

/** The one place that reads the keyboard: arrow keys and WASD. */
export class InputController {
  private keys: MoveKeys;

  constructor(scene: Phaser.Scene) {
    if (!scene.input.keyboard) throw new Error('Keyboard input is not available');
    this.keys = scene.input.keyboard.addKeys({
      up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT',
      w: 'W', a: 'A', s: 'S', d: 'D',
    }) as MoveKeys;
  }

  direction(): Direction {
    const k = this.keys;
    const held = (...keys: Phaser.Input.Keyboard.Key[]) => Number(keys.some((key) => key.isDown));
    return {
      x: held(k.right, k.d) - held(k.left, k.a),
      y: held(k.down, k.s) - held(k.up, k.w),
    };
  }
}
