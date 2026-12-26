import * as Phaser from 'phaser';
import type { Note } from '../data/songs';
import type { Direction } from './movement';
import { touch, type TouchKey } from './touch';

type Key = Phaser.Input.Keyboard.Key;

/** The one place that reads the keyboard and the touch controls. */
export class InputController {
  private readonly held: Record<'up' | 'down' | 'left' | 'right', Key[]>;
  private readonly action: Key[];
  private readonly dodge: Key[];
  private readonly bag: Key[];
  private readonly map: Key[];
  private readonly escape: Key[];
  private readonly flute: Key[];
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
    this.escape = keys('ESC', 'P');
    this.flute = keys('F');
  }

  direction(): Direction {
    const on = (keys: Key[]) => Number(keys.some((key) => key.isDown));
    return {
      x: on(this.held.right) - on(this.held.left) || touch.direction.x,
      y: on(this.held.down) - on(this.held.up) || touch.direction.y,
    };
  }
  /** Talk, open, attack. True once per press. */
  actionPressed() {
    return pressed(this.action, 'action');
  }
  dodgePressed() {
    return pressed(this.dodge, 'dodge');
  }
  bagPressed() {
    return pressed(this.bag, 'bag');
  }
  mapPressed() {
    return pressed(this.map, 'map');
  }
  pausePressed() {
    return pressed(this.escape, 'pause');
  }
  /** Closes a menu. */
  cancelPressed() {
    return pressed([...this.escape, ...this.dodge, ...this.bag, ...this.map], 'escape');
  }
  /** Takes the flute out, and puts it away. */
  flutePressed() {
    return pressed(this.flute, 'flute');
  }
  /** One note for the flute. Every arrow is checked, so none is left waiting. */
  notePressed(): Note | null {
    return (['up', 'down', 'left', 'right'] as const).filter((way) => pressed(this.held[way], way))[0] ?? null;
  }
  /** Forgets held keys. Needed after a scene sleeps, because it misses key releases. */
  reset() {
    this.keyboard.resetKeys();
  }
  horizontalPressed() {
    return Number(pressed(this.held.right, 'right')) - Number(pressed(this.held.left, 'left'));
  }
  verticalPressed() {
    return Number(pressed(this.held.down, 'down')) - Number(pressed(this.held.up, 'up'));
  }
}

// Checks every key, so no old press is left waiting.
const pressed = (keys: Key[], button: TouchKey) => {
  const tapped = touch.take(button);
  return keys.filter((key) => Phaser.Input.Keyboard.JustDown(key)).length > 0 || tapped;
};
