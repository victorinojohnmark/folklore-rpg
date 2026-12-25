import * as Phaser from 'phaser';
import { Player } from '../entities/Player';
import { InputController } from '../systems/InputController';

/** Walks around any Tiled map. Village, forest and dungeon will all use this scene. */
export class ExplorationScene extends Phaser.Scene {
  private player!: Player;
  private controls!: InputController;

  constructor() {
    super('Exploration');
  }

  create({ map: mapKey }: { map: string }) {
    const map = this.make.tilemap({ key: mapKey });
    const tiles = map.addTilesetImage('placeholder', 'tiles');
    if (!tiles) throw new Error(`Map "${mapKey}" has no "placeholder" tileset`);

    const layer = (name: string, depth: number) => {
      const result = map.createLayer(name, tiles);
      if (!result) throw new Error(`Map "${mapKey}" has no "${name}" layer`);
      return result.setDepth(depth);
    };
    const ground = layer('ground', 0);
    const solid = layer('solid', 1);
    layer('above', 20); // treetops and roofs, drawn over the player

    const spawn = map.findObject('points', (o) => o.name === 'spawn');
    if (spawn?.x === undefined || spawn.y === undefined) {
      throw new Error(`Map "${mapKey}" has no "spawn" point`);
    }

    this.controls = new InputController(this);
    this.player = new Player(this, spawn.x, spawn.y);
    this.player.setDepth(10);

    for (const l of [ground, solid]) {
      l.setCollisionByProperty({ collides: true });
      this.physics.add.collider(this.player, l);
    }

    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main
      .setBounds(0, 0, map.widthInPixels, map.heightInPixels)
      .setRoundPixels(true)
      .startFollow(this.player, true);
  }

  update() {
    this.player.move(this.controls.direction());
  }
}
