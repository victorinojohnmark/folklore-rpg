import * as Phaser from 'phaser';
import { DETAIL, fixCamera, tapped } from '../systems/screen';
import { audio } from '../systems/audio';
import { GameState } from '../systems/GameState';
import { artKey } from '../systems/art';
import { calm } from '../systems/calm';
import { updates } from '../systems/install';
import { InputController } from '../systems/InputController';
import { load, session } from '../systems/SaveManager';
import { touch } from '../systems/touch';
import { GOLD, INK, PALE, pieces, Sheet, WHITE, wide } from '../ui/brush';
import { changeVolume, VOLUME_NAMES, type Volume } from '../ui/volume';

interface Option {
  label: string;
  run: () => void;
  adjust?: (step: number) => void;
  /** Shows ten blocks, this many of them full. */
  level?: number;
}
/** Places on the screen, in dots. The sheet with the menu starts at TOP. */
const TOP = 300;
const UPDATE = { x: 208, y: 474, w: 544, h: 62 };
const LIST = { y: 316, row: 36, least: 360, level: 170 };

export class MainMenuScene extends Phaser.Scene {
  private controls!: InputController;
  private options: Option[] = [];
  private selected = 0;
  private sheet!: Sheet;
  private updating = false;
  private layers: Phaser.GameObjects.Image[] = [];

  constructor() {
    super('MainMenu');
  }

  preload() {
    this.load.setPath('assets/art/story');
    for (const name of ['sea-back', 'sea-front']) if (!this.textures.exists(artKey(name))) this.load.image(artKey(name), `${name}.png`);
  }

  create() {
    fixCamera(this);
    this.controls = new InputController(this);
    const saved = load(localStorage);
    const start = (state: GameState) => {
      session.state = state;
      if (!state.data.chapter) return this.scene.start('Story', { opening: true }); // also for saves from before there was an opening
      this.scene.launch('UI');
      this.scene.start('Exploration');
    };
    const begin = () => start(new GameState());
    audio.music('title');
    audio.ambience('village', 'night');
    this.selected = 0;
    this.options = [{ label: 'New Game', run: begin }];
    if (saved) {
      this.options.unshift({ label: 'Continue', run: () => start(new GameState(saved)) });
      // Never erase a save on a single press.
      this.options[1].run = () => {
        this.options[1] = { label: 'Erase save and start over?', run: begin };
      };
    }

    const main = this.options;
    const row = (kind: Volume): Option => ({ label: VOLUME_NAMES[kind], get level() { return audio.levels[kind]; }, run: () => changeVolume(kind, 1), adjust: (step) => changeVolume(kind, step) });
    const settings: Option[] = [row('music'), row('sounds'), { label: 'Back', run: () => show(main) }];
    const show = (options: Option[]) => {
      this.options = options;
      this.selected = 0;
    };
    main.push({ label: 'Settings', run: () => show(settings) });

    this.layers = ['sea-back', 'sea-front'].map((name) => this.add.image(-32, 0, artKey(name)).setOrigin(0));
    this.add.image(240, 73, 'logo').setDepth(50);
    this.shineMoon();
    this.sheet = new Sheet(this, 'title', 0, TOP, 960, 540 - TOP);
    this.sheet.image.setDepth(52);
    this.updating = false;
    updates.look();
    this.input.keyboard?.on('keydown-U', () => { if (this.updating) location.reload(); });
    touch.setMode('title');
    this.events.once('shutdown', () => touch.setMode('none'));
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const at = tapped(pointer), [x, y] = [at.x * DETAIL, at.y * DETAIL], { left, w } = this.frame();
      if (this.updating && x > UPDATE.x && x < UPDATE.x + UPDATE.w && y > UPDATE.y) return location.reload(); // nothing to lose here: the game is saved
      const row = Math.floor((y - LIST.y - 24) / LIST.row);
      if (x < left || x > left + w || !this.options[row]) return;
      this.selected = row;
      const { run, adjust } = this.options[row];
      if (adjust) adjust(x < left + LIST.level + 130 ? -1 : 1);
      else run();
    });
  }

  update() {
    if (updates.ready && !this.updating) { // only on the title, so it never interrupts someone who is playing
      this.updating = true;
      audio.sfx.pick();
    }
    const count = this.options.length, now = this.time.now / 1000;
    this.selected = (this.selected + this.controls.verticalPressed() + count) % count;
    if (!calm()) this.layers.forEach((layer, i) => layer.setX(-32 + (Math.round(Math.sin(now * 0.12) * 14) * (i ? 1 : 0.4)) / DETAIL));
    this.draw(calm() ? 0 : Math.round(Math.sin(now * 7) * 2));
    const side = this.controls.horizontalPressed();
    if (side) this.options[this.selected].adjust?.(side);
    if (this.controls.actionPressed()) this.options[this.selected].run();
  }

  /** The menu is as wide as its longest row. */
  private frame() {
    const w = Math.max(LIST.least, ...this.options.map(({ label, level }) => (level === undefined ? wide(label) + 96 : LIST.level + 300)));
    return { left: 480 - w / 2, w };
  }
  private draw(bob: number) {
    const { left, w } = this.frame(), { options, selected, updating } = this, help = touch.on
      ? ['Tap to choose', 'Stick: move    A: talk, attack    B: dodge'] : ['Move: arrows / WASD    Talk, attack: Space', 'Dodge: Shift   Bag: B   Map: Tab   Pause: Esc'];
    this.sheet.paint(JSON.stringify([options.map((o) => [o.label, o.level]), selected, updating, help, bob]), (b) => {
      const top = LIST.y - TOP;
      b.frame(left, top, w, options.length * LIST.row + 48);
      options.forEach(({ label, level }, i) => {
        const on = i === selected, y = top + 24 + i * LIST.row;
        if (on) { b.chosen(left + 24, y, w - 48, LIST.row - 2); b.put(pieces.point[0], left + 40 + bob, y + LIST.row / 2 - 1); }
        if (level === undefined) return b.text(label, 480, y + 10, on ? GOLD : WHITE, { align: 'center' });
        b.text(label, left + 58, y + 10, on ? GOLD : WHITE); b.level(left + LIST.level, y + 7, level);
      });
      if (!updating) return help.forEach((line, i) => b.text(line, 480, 486 - TOP + i * 26, PALE, { align: 'center' }));
      b.box(UPDATE.x + 4, UPDATE.y - TOP + 6, UPDATE.w, UPDATE.h - 6, INK); b.plank(UPDATE.x, UPDATE.y - TOP, UPDATE.w, UPDATE.h, 1);
      ['New version ready!', touch.on ? 'Tap here to update' : 'Click here or press U'].forEach((line, i) => b.text(line, 480, UPDATE.y - TOP + 12 + i * 24, GOLD, { align: 'center' }));
    });
  }

  /** Again and again: light runs down the crack, a gleam crosses the moon, and the spirit fires light up one by one. */
  private shineMoon() {
    const glow = (x: number, y: number, tint: number, scale: number) => this.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(tint).setScale(scale);
    const halo = glow(240, 50, 0x7fa8ff, 3.4).setAlpha(0.6);
    const light = this.add.sprite(240, 49, 'logo-shine', 0).setBlendMode(Phaser.BlendModes.ADD).setDepth(51).setVisible(false);
    const fires = [[190, 15], [168, 33], [142, 43], [328, 41], [346, 57]].map(([x, y]) => glow(x, y, 0x5ff0e0, 0.15).setDepth(51).setAlpha(0));
    const shine = () => {
      const time = { frame: 0 };
      this.tweens.add({
        targets: time, frame: 15.99, duration: 1900, onStart: () => light.setVisible(true),
        onUpdate: () => light.setFrame(Math.floor(time.frame)), onComplete: () => light.setVisible(false),
      });
      this.tweens.add({ targets: halo, alpha: 1, scale: 4, delay: 700, duration: 900, yoyo: true, ease: 'Sine.easeInOut' });
      fires.forEach((fire, i) => this.tweens.add({ targets: fire, alpha: 0.9, scale: 0.35, delay: 1700 + i * 200, duration: 260, yoyo: true, hold: 120 }));
    };
    this.time.delayedCall(500, shine);
    this.time.addEvent({ delay: 5200, loop: true, callback: shine });
  }
}
