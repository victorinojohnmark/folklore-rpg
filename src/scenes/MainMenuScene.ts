import * as Phaser from 'phaser';
import { fixCamera, tapped } from '../systems/screen';
import { audio } from '../systems/audio';
import { GameState } from '../systems/GameState';
import { addAir } from '../systems/effects';
import { updates } from '../systems/install';
import { InputController } from '../systems/InputController';
import { load, session } from '../systems/SaveManager';
import { addScenery } from '../systems/scenery';
import { touch } from '../systems/touch';
import { changeVolume, volumeText, type Volume } from '../ui/volume';
import { addPanel, addText } from '../ui/text';

interface Option {
  label: string;
  run: () => void;
  adjust?: (step: number) => void;
}
/** The first row of the menu, and the space for each row. */
const UPDATE = { x: 104, y: 226, w: 272, h: 34 };
const LIST = { x: 120, y: 146, w: 240, row: 18 };

export class MainMenuScene extends Phaser.Scene {
  private controls!: InputController;
  private options: Option[] = [];
  private rows: Phaser.GameObjects.Text[] = [];
  private selected = 0;
  private help: Phaser.GameObjects.Text[] = [];
  private updateButton: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('MainMenu');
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
    const row = (kind: Volume): Option => ({ get label() { return volumeText(kind); }, run: () => changeVolume(kind, 1), adjust: (step) => changeVolume(kind, step) });
    const settings: Option[] = [row('music'), row('sounds'), { label: 'Back', run: () => show(main) }];
    const show = (options: Option[]) => {
      this.options = options;
      this.selected = 0;
    };
    main.push({ label: 'Settings', run: () => show(settings) });

    this.drawBackground();
    this.add.rectangle(0, 0, 480, 270, 0x5a68b8).setOrigin(0).setDepth(40).setBlendMode(Phaser.BlendModes.MULTIPLY); // night
    this.add.rectangle(0, 0, 480, 270, 0x070b1e, 0.5).setOrigin(0).setDepth(40);
    addAir(this, 'village');
    this.add.image(240, 72, 'logo').setDepth(50);
    this.shineMoon();
    addPanel(this, LIST.x, LIST.y, LIST.w, 24 + 3 * LIST.row, { inner: false }).setDepth(49);
    this.rows = [0, 1, 2].map((i) => addText(this, LIST.x + 16, LIST.y + 14 + i * LIST.row, '').setDepth(50));
    this.add.rectangle(0, 224, 480, 38, 0x0b1020, 0.75).setOrigin(0).setDepth(48);
    this.help = [234, 252].map((y) => addText(this, 240, y, '', '#c9d3ea').setDepth(50).setOrigin(0.5));
    this.updateButton = null;
    updates.look();
    this.input.keyboard?.on('keydown-U', () => { if (this.updateButton) location.reload(); });
    touch.setMode('title');
    this.events.once('shutdown', () => touch.setMode('none'));
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const { x, y } = tapped(pointer);
      if (this.updateButton && x > UPDATE.x && x < UPDATE.x + UPDATE.w && y > UPDATE.y) return location.reload(); // nothing to lose here: the game is saved
      const row = Math.floor((y - LIST.y - 9) / LIST.row);
      if (x < LIST.x || x > LIST.x + LIST.w || !this.options[row]) return;
      this.selected = row;
      const { run, adjust } = this.options[row];
      if (adjust) adjust(x < LIST.x + LIST.w / 2 ? -1 : 1);
      else run();
    });
  }

  update() {
    if (updates.ready && !this.updateButton) this.showUpdate();
    const lines = touch.on ? ['Tap to choose', 'Stick: move    A: talk, attack    B: dodge'] : ['Move: arrows / WASD    Talk, attack: Space', 'Dodge: Shift   Bag: B   Map: Tab   Pause: Esc'];
    this.help.forEach((line, i) => line.setText(lines[i]));
    const count = this.options.length;
    this.selected = (this.selected + this.controls.verticalPressed() + count) % count;
    this.rows.forEach((row, i) => {
      const on = i === this.selected;
      const option = this.options[i];
      row.setText(option ? `${on ? '>' : ' '} ${option.label}` : '').setColor(on ? '#f9dc5c' : '#ffffff');
    });
    const side = this.controls.horizontalPressed();
    if (side) this.options[this.selected].adjust?.(side);
    if (this.controls.actionPressed()) this.options[this.selected].run();
  }

  /** Only on the title, so it never interrupts someone who is playing. */
  private showUpdate() {
    const { x, y, w, h } = UPDATE, g = this.add.graphics();
    g.fillStyle(0x0b1020).fillRect(x + 2, y, w - 4, h).fillRect(x, y + 2, w, h - 4);
    g.fillStyle(0xf2b63d).fillRect(x + 2, y + 2, w - 4, h - 4).fillStyle(0xffe08a).fillRect(x + 2, y + 2, w - 4, 2).fillStyle(0xa8701e).fillRect(x + 2, y + h - 5, w - 4, 3);
    const lines = ['New version ready!', touch.on ? 'Tap here to update' : 'Click here or press U'].map((text, i) => addText(this, 240, y + 11 + i * 13, text, '#2a1810').setOrigin(0.5));
    this.updateButton = this.add.container(0, 0, [g, ...lines]).setDepth(52).setAlpha(0);
    for (const line of this.help) line.setVisible(false);
    this.tweens.add({ targets: this.updateButton, alpha: 1, duration: 300 });
    audio.sfx.pick();
  }

  /** Again and again: light runs down the crack, a gleam crosses the moon, and the spirit fires light up one by one. */
  private shineMoon() {
    const glow = (x: number, y: number, tint: number, scale: number) => this.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(tint).setScale(scale);
    const halo = glow(240, 50, 0x7fa8ff, 3.4).setDepth(41).setAlpha(0.6);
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

  private drawBackground() {
    const map = this.make.tilemap({ key: 'village' });
    const tiles = map.addTilesetImage('placeholder', 'tiles')!;
    // Move the map, so the huts and the sea are behind the title.
    const [x, y] = [-40, -100];
    const [ground, solid, above] = ['ground', 'solid', 'above'].map((name) => map.createLayer(name, tiles, x, y) as Phaser.Tilemaps.TilemapLayer);
    addScenery(this, ground, solid, above, x, y);
  }
}
