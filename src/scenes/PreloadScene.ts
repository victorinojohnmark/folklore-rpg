import fontUrl from '@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2?url';
import * as Phaser from 'phaser';
import { AREAS } from '../data/areas';
import { VILLAGERS } from '../data/text';
import { WEAPONS } from '../data/weapons';
import { FIGHTER_FRAME, TRAIL_FRAME } from '../entities/Fighter';
import { PLAYER_FRAME } from '../entities/Player';
import { addLightTextures } from '../systems/effects';
import { SCENERY_IMAGES } from '../systems/scenery';
import { prepareWind } from '../systems/wind';
import { FONT } from '../ui/text';

const PEOPLE = Object.keys(VILLAGERS).filter((name) => !VILLAGERS[name].look);
const PORTRAITS = [...PEOPLE, 'nuno', 'tikbalang', 'kapre', 'siyokoy', 'buwaya', 'bakunawa'];

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    this.load.font(FONT, fontUrl, 'woff2');
    this.load.setPath('assets');
    this.load.image('tiles', 'tiles/ground.png');
    this.load.spritesheet('tile', 'tiles/ground.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('things', 'sprites/things.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('items', 'sprites/items.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('items-big', 'sprites/items-big.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('clock', 'sprites/clock.png', { frameWidth: 24, frameHeight: 24 });
    this.load.spritesheet('cliff', 'sprites/cliff.png', { frameWidth: 16, frameHeight: 16 });
    this.load.image('logo', 'sprites/logo.png');
    this.load.spritesheet('logo-shine', 'sprites/logo-shine.png', { frameWidth: 96, frameHeight: 100 });
    this.load.image('hud-head', 'sprites/hud-head.png');
    this.load.spritesheet('fringe', 'tiles/fringe.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('fire', 'sprites/props/fire.png', { frameWidth: 16, frameHeight: 20 });
    for (const name of SCENERY_IMAGES) this.load.image(name, `sprites/props/${name}.png`);
    this.load.spritesheet('manananggal-legs', 'sprites/manananggal-legs.png', { frameWidth: 32, frameHeight: 40 });
    this.load.spritesheet('decor', 'sprites/props/decor.png', { frameWidth: 24, frameHeight: 20 });
    this.load.spritesheet('dog', 'sprites/dog.png', { frameWidth: 32, frameHeight: 32 });
    this.load.image('ember', 'sprites/ember.png');
    this.load.image('drop', 'sprites/drop.png');
    this.load.spritesheet('furniture', 'sprites/furniture.png', { frameWidth: 24, frameHeight: 24 });
    for (const name of PORTRAITS) this.load.image(`portrait-${name}`, `sprites/portraits/${name}.png`);
    this.load.spritesheet('slash', 'sprites/slash.png', TRAIL_FRAME);
    this.load.spritesheet('spark', 'sprites/spark.png', { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet('hero-walk', 'sprites/hero-walk.png', FIGHTER_FRAME);
    for (const weapon of Object.keys(WEAPONS)) this.load.spritesheet(`hero-${weapon}`, `sprites/hero-${weapon}.png`, FIGHTER_FRAME);
    for (const person of ['player', ...PEOPLE]) {
      this.load.spritesheet(person, `sprites/${person}.png`, PLAYER_FRAME);
    }
    for (const [name, size] of [['aswang', 80], ['sigbin', 64], ['kapre', 96], ['alimango', 64], ['siyokoy', 96], ['buwaya', 96], ['berberoka', 96], ['bakunawa', 128], ['santelmo', 48], ['tiyanak', 40], ['manananggal', 96], ['tikbalang', 80]] as const) {
      this.load.spritesheet(name, `sprites/${name}.png`, { frameWidth: size, frameHeight: size });
    }
    // The forest is made by code on every trip (systems/worldgen.ts).
    for (const area of Object.keys(AREAS)) if (area !== 'forest') this.load.tilemapTiledJSON(area, `maps/${area}.tmj`);
  }

  create() {
    addLightTextures(this);
    prepareWind(this);
    this.anims.create({ key: 'dog', frames: this.anims.generateFrameNumbers('dog', { start: 0, end: 1 }), frameRate: 2, repeat: -1 });
    this.anims.create({ key: 'fire', frames: this.anims.generateFrameNumbers('fire', { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
    this.anims.create({ key: 'spark', frames: this.anims.generateFrameNumbers('spark', { start: 0, end: 2 }), frameRate: 20 });
    this.scene.start('MainMenu');
  }
}
