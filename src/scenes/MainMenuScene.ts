import * as Phaser from 'phaser';
import { audio } from '../systems/audio';
import { GameState } from '../systems/GameState';
import { addAir } from '../systems/effects';
import { InputController } from '../systems/InputController';
import { load, session } from '../systems/SaveManager';
import { addScenery } from '../systems/scenery';
import { addPanel, addText } from '../ui/text';
import { setView } from '../ui/view';

export class MainMenuScene extends Phaser.Scene {
  private controls!: InputController;
  private options: { label: string; run: () => void }[] = [];
  private rows: Phaser.GameObjects.Text[] = [];
  private selected = 0;

  constructor() {
    super('MainMenu');
  }

  create() {
    setView(this);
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
    this.add.rectangle(0, 0, 480, 270, 0x14141f, 0.35).setOrigin(0).setDepth(40);
    addAir(this, 'village');
    addText(this, 240, 58, 'Filipino Folklore', '#f9dc5c', 24).setDepth(50).setOrigin(0.5).setStroke('#2a1d2b', 6);
    addText(this, 240, 88, 'SURVIVAL RPG', '#ffffff', 16).setDepth(50).setOrigin(0.5).setStroke('#2a1d2b', 6);
    addText(this, 240, 110, '(working title)', '#c9d3ea').setDepth(50).setOrigin(0.5);

    addPanel(this, 120, 136, 240, 24 + this.options.length * 18).setDepth(49);
    this.rows = this.options.map((_, i) => addText(this, 136, 150 + i * 18, '').setDepth(50));
    addText(this, 240, 228, 'Move: arrows / WASD    Talk, attack: Space', '#c9d3ea').setDepth(50).setOrigin(0.5);
    addText(this, 240, 246, 'Dodge: Shift    Bag: B    Sound on/off: M', '#c9d3ea').setDepth(50).setOrigin(0.5);
  }

  update() {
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
