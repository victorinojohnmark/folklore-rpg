import * as Phaser from 'phaser';
import { AREAS, type AreaId } from '../data/areas';
import { BATTLES } from '../data/battles';
import {
  AFTER_BATTLE, CHESTS, EVENTS, GATES, PLACES, TORCHES, TORCH_TEXT, VILLAGERS, type Speaker,
} from '../data/text';
import { Npc } from '../entities/Npc';
import { Player } from '../entities/Player';
import { audio } from '../systems/audio';
import { EncounterTracker } from '../systems/EncounterTracker';
import { InputController } from '../systems/InputController';
import { targetInFront } from '../systems/interaction';
import type { Direction } from '../systems/movement';
import { session } from '../systems/SaveManager';
import { TorchPuzzle } from '../systems/TorchPuzzle';
import { addText } from '../ui/text';
import type { BattleResult } from './BattleScene';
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
interface Gate {
  name: string;
  bars: Phaser.Physics.Arcade.StaticGroup;
  collider: Phaser.Physics.Arcade.Collider;
  usable: Usable;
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
  private gates: Gate[] = [];
  /** Fixed fights that are still to be won, by battle id. */
  private fights = new Map<string, Trigger>();
  private torches = new Map<string, Phaser.GameObjects.Sprite>();
  private puzzle!: TorchPuzzle;
  private lastFeet: Direction = { x: 0, y: 0 };
  /** Kept when changing areas, so walking in and out does not reset the safe steps. */
  private readonly encounters = new EncounterTracker();
  /** True while the scene is changing: no walking, saving or using things. */
  private leaving = false;

  constructor() {
    super('Exploration');
  }

  private get ui() {
    return this.scene.get('UI') as UIScene;
  }

  /** `at` is the name of a point on the map. Without it, the saved position is used. */
  create({ at, fainted }: { at?: string; fainted?: boolean } = {}) {
    const state = session.state;
    const area = state.data.area;
    this.usables = [];
    this.triggers = [];
    this.gates = [];
    this.fights.clear();
    this.torches.clear();
    this.puzzle = new TorchPuzzle(Object.keys(TORCHES).sort((a, b) => TORCHES[a].order - TORCHES[b].order));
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
    this.lastFeet = start;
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

    this.events.off('wake', this.onBattleEnd, this).on('wake', this.onBattleEnd, this);

    audio.music(AREAS[area].music);
    if (fainted) {
      this.ui.say('Home', ['You wake up at home. Someone carried you back.', 'You feel rested, and you still have everything you found.']);
    } else {
      this.ui.showAreaName(AREAS[area].title);
    }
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
    const trigger = this.triggers.find((t) => t.area.contains(x, y));
    const walked = Math.hypot(x - this.lastFeet.x, y - this.lastFeet.y);
    this.lastFeet = { x, y };
    if (trigger) return trigger.run();

    const danger = AREAS[session.state.data.area].encounters;
    const battle = danger && this.encounters.walk(walked, danger);
    if (battle) this.startBattle(battle);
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
    } else if (type === 'fight') {
      this.addFight(name, area);
    } else if (type === 'gate') {
      this.addGate(name, area);
    } else if (type === 'torch') {
      this.addTorch(name, x, y);
    } else if (type === 'chest') {
      this.addChest(name, x, y);
    } else if (type === 'event' && !session.state.has(name) && !session.state.has('won-tikbalang')) {
      this.addEventTrigger(name, area, { x: prop<number>('showX')!, y: prop<number>('showY')! });
    }
  }

  private talk(speaker: Speaker, portrait?: string) {
    const talk = session.state.pick(speaker.talks);
    this.ui.say(speaker.name, talk.pages, {
      portrait,
      onDone: () => {
        if (talk.sets === 'quest-done') audio.sfx.find();
        if (talk.sets) session.state.set(talk.sets);
        this.saveNow();
      },
    });
  }

  private usePlace(name: string) {
    const place = PLACES[name];
    const blessed = session.state.has('nuno-blessing');
    this.talk(place);
    if (place.effect) audio.sfx.rest();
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

  // ---- Dungeon parts ----

  private addSolid(x: number, y: number, frame: number) {
    const sprite = this.physics.add.staticSprite(x, y, 'things', frame).setDepth(10 + y * 0.001);
    this.physics.add.collider(this.player, sprite);
    return sprite;
  }

  private addChest(name: string, x: number, y: number) {
    const flag = `opened-${name}`;
    const chest = this.addSolid(x, y, session.state.has(flag) ? 1 : 0);
    this.usables.push({
      x, y,
      use: () => {
        if (session.state.has(flag)) return this.ui.say('Chest', ['It is empty now.']);
        chest.setFrame(1);
        audio.sfx.find();
        session.state.set(flag);
        session.state.set(CHESTS[name].gives);
        this.ui.say('Chest', CHESTS[name].pages);
      },
    });
  }

  private addTorch(name: string, x: number, y: number) {
    const solved = session.state.has('torches-lit');
    const torch = this.addSolid(x, y, solved ? 3 : 2);
    this.torches.set(name, torch);
    addText(this, x, y - 16, TORCHES[name].mark, '#c9b8e6').setOrigin(0.5).setDepth(5);
    if (solved) return;
    this.usables.push({ x, y, use: () => this.lightTorch(name) });
  }

  private lightTorch(name: string) {
    if (session.state.has('torches-lit')) return;
    const result = this.puzzle.light(name);
    this.torches.forEach((torch, key) => torch.setFrame(this.puzzle.lit.includes(key) ? 3 : 2));
    if (result === 'wrong') {
      audio.sfx.wrong();
      this.ui.say('Torch', [TORCH_TEXT.wrong]);
    } else if (result !== 'already') {
      audio.sfx.flame();
    }
    if (result === 'solved') {
      session.state.set('torches-lit');
      audio.sfx.gate();
      this.ui.say('Torch', [TORCH_TEXT.solved]);
    }
  }

  private addGate(name: string, area: Phaser.Geom.Rectangle) {
    const { needs, key, locked, opened } = GATES[name];
    if (session.state.has(needs)) return;
    const bars = this.physics.add.staticGroup();
    for (let x = area.left; x < area.right; x += 16) {
      for (let y = area.top; y < area.bottom; y += 16) bars.create(x + 8, y + 8, 'things', 5).setDepth(5);
    }
    const collider = this.physics.add.collider(this.player, bars);
    const usable: Usable = {
      x: area.centerX, y: area.centerY,
      use: () => {
        if (!key || !session.state.has(key)) return this.ui.say('Gate', [locked]);
        session.state.set(needs);
        this.openGates();
        this.ui.say('Gate', [opened]);
      },
    };
    this.usables.push(usable);
    this.gates.push({ name, bars, collider, usable });
  }

  /** Opens every gate in this room whose flag is now set. */
  private openGates() {
    for (const gate of this.gates.filter((g) => session.state.has(GATES[g.name].needs))) {
      Phaser.Utils.Array.Remove(this.gates, gate);
      Phaser.Utils.Array.Remove(this.usables, gate.usable);
      gate.collider.destroy(); // first, or it keeps checking bars that are gone
      gate.bars.destroy(true);
      audio.sfx.gate();
    }
  }

  // ---- Fights ----

  private addFight(id: string, area: Phaser.Geom.Rectangle) {
    if (session.state.has(`won-${id}`)) return;
    const { waiting } = BATTLES[id];
    if (waiting) this.add.sprite(area.centerX, area.top - 45, waiting, 0).setDepth(5).setName(`waiting-${id}`);
    const trigger = { area, run: () => this.startBattle(id) };
    this.triggers.push(trigger);
    this.fights.set(id, trigger);
  }

  /** This scene only sleeps during a fight, so the player's place and the world stay the same. */
  private startBattle(id: string) {
    this.leaving = true;
    this.prompt.setVisible(false);
    this.player.move({ x: 0, y: 0 });
    audio.music('');
    audio.sfx.encounter();
    this.cameras.main.flash(180, 255, 255, 255);
    this.time.delayedCall(260, () => this.cameras.main.flash(180, 255, 255, 255));
    this.time.delayedCall(560, () => {
      this.scene.launch('Battle', { id });
      this.scene.bringToTop('UI');
      this.scene.sleep();
    });
  }

  private onBattleEnd(_systems: unknown, { id, outcome }: BattleResult) {
    this.controls.reset();
    this.encounters.reset();
    if (outcome === 'faint') {
      session.state.heal();
      session.state.data.area = 'village';
      session.state.data.position = null;
      session.save();
      this.scene.restart({ at: 'home', fainted: true });
      return;
    }
    this.leaving = false;
    this.cameras.main.fadeIn(250);
    audio.music(AREAS[session.state.data.area].music);
    const fight = this.fights.get(id);
    if (outcome === 'win' && fight) {
      this.fights.delete(id);
      Phaser.Utils.Array.Remove(this.triggers, fight);
      session.state.set(`won-${id}`);
      this.children.getByName(`waiting-${id}`)?.destroy();
      this.openGates();
      if (AFTER_BATTLE[id]) this.talk(AFTER_BATTLE[id]);
    }
    this.saveNow();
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
