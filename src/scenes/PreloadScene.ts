import fontUrl from '@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2?url';
import * as Phaser from 'phaser';
import { AREAS } from '../data/areas';
import { VILLAGERS } from '../data/text';
import { PLAYER_FRAME } from '../entities/Player';
import { addLightTextures } from '../systems/effects';
import { SCENERY_IMAGES } from '../systems/scenery';
import { FONT } from '../ui/text';
import { useDetail } from '../ui/view';

const PORTRAITS = [...Object.keys(VILLAGERS), 'nuno', 'tikbalang'];

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  /** Sizes here are in real pixels: twice the size used in the game. */
  preload() {
    this.load.font(FONT, fontUrl, 'woff2');
    this.load.setPath('assets');
    this.load.image('tiles', 'tiles/ground.png');
    this.load.spritesheet('tile', 'tiles/ground.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('things', 'sprites/things.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('items', 'sprites/items.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('fringe', 'tiles/fringe.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('fire', 'sprites/props/fire.png', { frameWidth: 32, frameHeight: 40 });
    for (const name of SCENERY_IMAGES) this.load.image(name, `sprites/props/${name}.png`);
    this.load.spritesheet('manananggal-legs', 'sprites/manananggal-legs.png', { frameWidth: 64, frameHeight: 80 });
    this.load.spritesheet('decor', 'sprites/props/decor.png', { frameWidth: 48, frameHeight: 40 });
    this.load.spritesheet('dog', 'sprites/dog.png', { frameWidth: 64, frameHeight: 64 });
    this.load.image('ember', 'sprites/ember.png');
    this.load.spritesheet('furniture', 'sprites/furniture.png', { frameWidth: 48, frameHeight: 48 });
    for (const name of PORTRAITS) this.load.image(`portrait-${name}`, `sprites/portraits/${name}.png`);
    this.load.image('slash', 'sprites/slash.png');
    for (const person of ['player', ...Object.keys(VILLAGERS)]) {
      this.load.spritesheet(person, `sprites/${person}.png`, PLAYER_FRAME);
    }
    for (const [name, size] of [['aswang', 128], ['santelmo', 96], ['tiyanak', 96], ['manananggal', 192], ['tikbalang', 160]] as const) {
      this.load.spritesheet(name, `sprites/${name}.png`, { frameWidth: size, frameHeight: size });
    }
    for (const area of Object.keys(AREAS)) this.load.tilemapTiledJSON(area, `maps/${area}.tmj`);
  }

  create() {
    useDetail(this); // before any other picture is made
    addLightTextures(this);
    this.anims.create({ key: 'dog', frames: this.anims.generateFrameNumbers('dog', { start: 0, end: 1 }), frameRate: 2, repeat: -1 });
    this.anims.create({ key: 'fire', frames: this.anims.generateFrameNumbers('fire', { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
    this.scene.start('MainMenu');
  }
}
