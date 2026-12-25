import * as Phaser from 'phaser';
import { AREAS, type AreaId } from '../data/areas';
import { EVENTS, PLACES, VILLAGERS, type Speaker } from '../data/text';
import { Npc } from '../entities/Npc';
import { Player } from '../entities/Player';
import { InputController } from '../systems/InputController';
import { targetInFront } from '../systems/interaction';
import type { Direction } from '../systems/movement';
import { session } from '../systems/SaveManager';
import { addText } from '../ui/text';
import type { UIScene } from './UIScene';

/** Something the player can use by facing it and pressing the action key. */
interface Usable extends Direction {
  use: () => void;
}
/** An area on the floor that does something when stepped on. */
interface Trigger {
  area: Phaser.Geom.Rectangle;
  run: () => void;
}
type MapObject = Phaser.Types.Tilemaps.TiledObject;

const SAVE_EVERY_MS = 3000;

/** Runs any Tiled map: village, forest and dungeon rooms. Only the map and data change. */
export class ExplorationScene extends Phaser.Scene {
  private player!: Player;
  private controls!: InputController;
  private prompt!: Phaser.GameObjects.Text;
  private usables: Usable[] = [];
  private triggers: Trigger[] = [];
  private leaving = false;

  constructor() {
    super('Exploration');
  }

  private get ui() {
    return this.scene.get('UI') as UIScene;
  }

  /** `at` is the name of a point on the map. Without it, the saved position is used. */
  create({ at }: { at?: string } = {}) {
    const state = session.state;
    const area = state.data.area;
    this.usables = [];
    this.triggers = [];
    this.leaving = false;

    const map = this.make.tilemap({ key: area });
    const tiles = map.addTilesetImage('placeholder', 'tiles');
    if (!tiles) throw new Error(`Map "${area}" has no "placeholder" tileset`);
    const layer = (name: string, depth: number) => {
      const result = map.createLayer(name, tiles);
      if (!result) throw new Error(`Map "${area}" has no "${name}" layer`);
      return result.setDepth(depth);
    };
    const ground = layer('ground', 0);
    const solid = layer('solid', 1);
    layer('above', 20); // treetops and roofs, drawn over the player

    const objects = map.getObjectLayer('things')?.objects ?? [];
    const pointAt = (name: string) => {
      const point = objects.find((o) => o.type === 'point' && o.name === name);
      return point ? { x: point.x!, y: point.y! } : null;
    };
    const blocked = (p: Direction) =>
      [ground, solid].some((l) => l.getTileAtWorldXY(p.x, p.y, true)?.properties?.collides);
    const saved = state.data.position;
    const start = (at ? pointAt(at) : saved && !blocked(saved) ? saved : null)
      ?? pointAt('spawn') ?? objects.filter((o) => o.type === 'point').map((o) => ({ x: o.x!, y: o.y! }))[0];
    if (!start) throw new Error(`Map "${area}" has no starting point`);

    this.controls = new InputController(this);
    this.player = new Player(this, 0, 0);
    this.player.placeFeet(start);
    this.prompt = addText(this, 0, 0, 'Space', '#16213a').setOrigin(0.5, 1).setDepth(30)
      .setPadding(3, 3, 3, 2).setBackgroundColor('#f9dc5c').setVisible(false);

    for (const l of [ground, solid]) {
      l.setCollisionByProperty({ collides: true });
      this.physics.add.collider(this.player, l);
    }
    for (const object of objects) this.addObject(object);

    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    this.cameras.main
      .setBounds(0, 0, map.widthInPixels, map.heightInPixels)
      .setRoundPixels(true)
      .startFollow(this.player, true)
      .fadeIn(250);

    this.ui.showAreaName(AREAS[area].title);
    if (area === 'cave-entrance') state.set('found-cave');
    this.saveNow();
    this.time.addEvent({ delay: SAVE_EVERY_MS, loop: true, callback: () => this.saveNow() });
  }

  update() {
    if (this.leaving) return this.player.move({ x: 0, y: 0 });
    const action = this.controls.actionPressed();
    if (this.ui.talking) {
      this.player.move({ x: 0, y: 0 });
      this.prompt.setVisible(false);
      if (action) this.ui.advance();
      return;
    }

    this.player.move(this.controls.direction());
    const { x, y } = this.player.feet;
    const target = targetInFront({ x, y }, this.player.facing, this.usables);
    this.prompt.setVisible(!!target).setPosition(Math.round(this.player.x), Math.round(this.player.y) - 18);
    if (target && action) return target.use();
    this.triggers.find((trigger) => trigger.area.contains(x, y))?.run();
  }

  private addObject(object: MapObject) {
    const { type, name, x = 0, y = 0, width = 0, height = 0 } = object;
    const area = new Phaser.Geom.Rectangle(x, y, width, height);
    const prop = <T>(key: string) =>
      (object.properties as { name: string; value: T }[] | undefined)?.find((p) => p.name === key)?.value;

    if (type === 'exit') {
      this.triggers.push({ area, run: () => this.goTo(prop<AreaId>('to')!, prop<string>('at')!) });
    } else if (type === 'npc') {
      const npc = new Npc(this, x, y, name);
      this.physics.add.collider(this.player, npc);
      this.usables.push({
        x, y,
        use: () => {
          npc.lookAt(this.player.feet);
          this.talk(VILLAGERS[name], name);
        },
      });
    } else if (type === 'look') {
      this.usables.push({ x, y, use: () => this.usePlace(name) });
    } else if (type === 'event' && !session.state.has(name)) {
      this.addEventTrigger(name, area, { x: prop<number>('showX')!, y: prop<number>('showY')! });
    }
  }

  private talk(speaker: Speaker, portrait?: string) {
    const talk = session.state.pick(speaker.talks);
    this.ui.say(speaker.name, talk.pages, {
      portrait,
      onDone: () => {
        if (talk.sets) session.state.set(talk.sets);
        this.saveNow();
      },
    });
  }

  private usePlace(name: string) {
    const place = PLACES[name];
    const blessed = session.state.has('nuno-blessing');
    this.talk(place);
    if (place.effect === 'bless' && !blessed) {
      session.state.set('nuno-blessing');
      session.state.addHeart();
    } else if (place.effect) {
      session.state.heal();
    }
  }

  /** A creature appears for a moment, then fades away. Happens once. */
  private addEventTrigger(name: string, area: Phaser.Geom.Rectangle, show: Direction) {
    const event = EVENTS[name];
    const creature = this.add.sprite(show.x, show.y, event.sprite, 0).setDepth(10 + show.y * 0.001);
    creature.setFlipX(true);
    const trigger: Trigger = {
      area,
      run: () => {
        Phaser.Utils.Array.Remove(this.triggers, trigger);
        session.state.set(name);
        this.ui.say(event.name, event.pages, {
          onDone: () => this.tweens.add({ targets: creature, alpha: 0, duration: 700, onComplete: () => creature.destroy() }),
        });
      },
    };
    this.triggers.push(trigger);
  }

  private goTo(area: AreaId, at: string) {
    this.leaving = true;
    this.cameras.main.fadeOut(200);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      session.state.data.area = area;
      this.scene.restart({ at });
    });
  }

  private saveNow() {
    if (this.leaving) return;
    session.state.data.position = this.player.feet;
    session.save();
  }
}
