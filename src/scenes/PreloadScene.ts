import fontUrl from '@fontsource/press-start-2p/files/press-start-2p-latin-400-normal.woff2?url';
import * as Phaser from 'phaser';
import { AREAS } from '../data/areas';
import { addLightTextures } from '../systems/effects';
import { loadPieces, preparePieces } from '../ui/brush';
import { FONT } from '../ui/text';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    this.load.font(FONT, fontUrl, 'woff2');
    this.load.setPath('assets');
    this.load.image('tiles', 'tiles/ground.png');
    this.load.image('logo', 'sprites/logo.png');
    this.load.spritesheet('logo-shine', 'sprites/logo-shine.png', { frameWidth: 96, frameHeight: 100 });
    this.load.spritesheet('manananggal-legs', 'sprites/manananggal-legs.png', { frameWidth: 32, frameHeight: 40 });
    this.load.spritesheet('furniture', 'sprites/furniture.png', { frameWidth: 24, frameHeight: 24 });
    this.load.spritesheet('spark', 'sprites/spark.png', { frameWidth: 32, frameHeight: 32 });
    for (const name of ['ember', 'drop']) this.load.image(name, `sprites/${name}.png`);
    for (const name of ['big-moon', 'moon-stone', 'omen-bird', 'loom-light', 'mangrove1', 'mangrove2']) this.load.image(name, `sprites/props/${name}.png`);
    loadPieces(this);
    // The forest is made by code on every trip (systems/worldgen.ts).
    for (const area of Object.keys(AREAS)) if (area !== 'forest') this.load.tilemapTiledJSON(area, `maps/${area}.tmj`);
  }

  create() {
    preparePieces(this);
    addLightTextures(this);
    this.anims.create({ key: 'spark', frames: this.anims.generateFrameNumbers('spark', { start: 0, end: 2 }), frameRate: 20 });
    this.scene.start('MainMenu');
  }
}
