import * as Phaser from 'phaser';
import type { Direction } from './movement';

type Key = Phaser.Input.Keyboard.Key;

/** The one place that reads the keyboard. */
export class InputController {
  private readonly held: Record<'up' | 'down' | 'left' | 'right', Key[]>;
  private readonly action: Key[];
  private readonly dodge: Key[];
  private readonly bag: Key[];
  private readonly map: Key[];
  private readonly escape: Key[];
  private readonly keyboard: Phaser.Input.Keyboard.KeyboardPlugin;

  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard;
    if (!keyboard) throw new Error('Keyboard input is not available');
    this.keyboard = keyboard;
    const keys = (...names: string[]) => names.map((name) => keyboard.addKey(name));
    this.held = {
      up: keys('UP', 'W'), down: keys('DOWN', 'S'), left: keys('LEFT', 'A'), right: keys('RIGHT', 'D'),
    };
    this.action = keys('SPACE', 'E', 'J', 'ENTER');
    this.dodge = keys('SHIFT', 'K');
    this.bag = keys('B', 'I');
    this.map = keys('TAB');
    this.escape = keys('ESC');
  }

  direction(): Direction {
    const on = (keys: Key[]) => Number(keys.some((key) => key.isDown));
    return {
      x: on(this.held.right) - on(this.held.left),
      y: on(this.held.down) - on(this.held.up),
    };
  }
  /** Talk, open, attack. True once per press. */
  actionPressed() {
    return pressed(this.action);
  }
  dodgePressed() {
    return pressed(this.dodge);
  }
  bagPressed() {
    return pressed(this.bag);
  }
  mapPressed() {
    return pressed(this.map);
  }
  /** Closes a menu. */
  cancelPressed() {
    return pressed([...this.escape, ...this.dodge, ...this.bag, ...this.map]);
  }
  /** Forgets held keys. Needed after a scene sleeps, because it misses key releases. */
  reset() {
    this.keyboard.resetKeys();
  }
  horizontalPressed() {
    return Number(pressed(this.held.right)) - Number(pressed(this.held.left));
  }
  verticalPressed() {
    return Number(pressed(this.held.down)) - Number(pressed(this.held.up));
  }
}

// Checks every key, so no old press is left waiting.
const pressed = (keys: Key[]) => keys.filter((key) => Phaser.Input.Keyboard.JustDown(key)).length > 0;
