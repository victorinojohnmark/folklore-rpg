import fontUrl from '@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2?url';
import * as Phaser from 'phaser';
import { AREAS } from '../data/areas';
import { VILLAGERS } from '../data/text';
import { PLAYER_FRAME } from '../entities/Player';
import { FONT } from '../ui/text';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    this.load.font(FONT, fontUrl, 'woff2');
    this.load.setPath('assets');
    this.load.image('tiles', 'tiles/placeholder.png');
    this.load.spritesheet('tile', 'tiles/placeholder.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('things', 'sprites/things.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('items', 'sprites/items.png', { frameWidth: 16, frameHeight: 16 });
    this.load.image('slash', 'sprites/slash.png');
    for (const person of ['player', ...Object.keys(VILLAGERS)]) {
      this.load.spritesheet(person, `sprites/${person}.png`, PLAYER_FRAME);
    }
    for (const [name, size] of [['aswang', 32], ['tiyanak', 32], ['tikbalang', 64]] as const) {
      this.load.spritesheet(name, `sprites/${name}.png`, { frameWidth: size, frameHeight: size });
    }
    for (const area of Object.keys(AREAS)) this.load.tilemapTiledJSON(area, `maps/${area}.tmj`);
  }

  create() {
    this.scene.start('MainMenu');
  }
}
