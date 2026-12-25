import * as Phaser from 'phaser';
import { PLAYER_FRAME } from '../entities/Player';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    this.load.setPath('assets');
    this.load.image('tiles', 'tiles/placeholder.png');
    this.load.spritesheet('player', 'sprites/player.png', PLAYER_FRAME);
    this.load.tilemapTiledJSON('test', 'maps/test.tmj');
  }

  create() {
    this.scene.start('Exploration', { map: 'test' });
  }
}
