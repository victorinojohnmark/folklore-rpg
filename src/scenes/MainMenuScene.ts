import * as Phaser from 'phaser';
import { audio } from '../systems/audio';
import { GameState } from '../systems/GameState';
import { addAir } from '../systems/effects';
import { InputController } from '../systems/InputController';
import { load, session } from '../systems/SaveManager';
import { addScenery } from '../systems/scenery';
import { touch } from '../systems/touch';
import { addPanel, addText } from '../ui/text';

export class MainMenuScene extends Phaser.Scene {
  private controls!: InputController;
  private options: { label: string; run: () => void }[] = [];
  private rows: Phaser.GameObjects.Text[] = [];
  private selected = 0;
  private help: Phaser.GameObjects.Text[] = [];

  constructor() {
    super('MainMenu');
  }

  create() {
    this.controls = new InputController(this);
    const saved = load(localStorage);
    const start = (state: GameState) => {
      session.state = state;
      this.scene.launch('UI');
      this.scene.start('Exploration');
    };
    audio.music('village');
    this.selected = 0;
    this.options = [{ label: 'New Game', run: () => start(new GameState()) }];
    if (saved) {
      this.options.unshift({ label: 'Continue', run: () => start(new GameState(saved)) });
      // Never erase a save on a single press.
      this.options[1].run = () => {
        this.options[1] = { label: 'Erase save and start over?', run: () => start(new GameState()) };
      };
    }

    this.drawBackground();
    this.add.rectangle(0, 0, 480, 270, 0x0b1020, 0.3).setOrigin(0).setDepth(40);
    addAir(this, 'village');
    this.add.image(240, 78, 'logo').setDepth(50);
    addPanel(this, 120, 158, 240, 24 + this.options.length * 18, { inner: false }).setDepth(49);
    this.rows = this.options.map((_, i) => addText(this, 136, 172 + i * 18, '').setDepth(50));
    this.add.rectangle(0, 224, 480, 38, 0x0b1020, 0.75).setOrigin(0).setDepth(48);
    this.help = [234, 252].map((y) => addText(this, 240, y, '', '#c9d3ea').setDepth(50).setOrigin(0.5));
    touch.setMode('title');
    this.events.once('shutdown', () => touch.setMode('none'));
    this.input.on('pointerup', ({ x, y }: Phaser.Input.Pointer) => {
      const row = Math.floor((y - 167) / 18);
      if (x < 120 || x > 360 || !this.options[row]) return;
      this.selected = row;
      this.options[row].run();
    });
  }

  update() {
    const lines = touch.on ? ['Tap to choose', 'Stick: move    A: talk, attack    B: dodge'] : ['Move: arrows / WASD    Talk, attack: Space', 'Dodge: Shift   Bag: B   Map: Tab   Sound: M'];
    this.help.forEach((line, i) => line.setText(lines[i]));
    const count = this.options.length;
    this.selected = (this.selected + this.controls.verticalPressed() + count) % count;
    this.rows.forEach((row, i) => {
      const on = i === this.selected;
      row.setText(`${on ? '>' : ' '} ${this.options[i].label}`).setColor(on ? '#f9dc5c' : '#ffffff');
    });
    if (this.controls.actionPressed()) this.options[this.selected].run();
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
