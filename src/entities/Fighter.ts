import * as Phaser from 'phaser';
import type { WeaponId } from '../data/weapons';
import { artKey } from '../systems/art';
import { fightPose, swingPart, trailStep, type FightMoment } from '../systems/fightPose';
import type { Facing } from '../systems/movement';
import { HERO_CELL, heroFrame, heroSheet, PEOPLE_SCALE, type Clip } from './heroArt';
import { FEET, type Player } from './Player';

/** Trails and loose weapons. */
export const WEAPON_SHEET = 'weapons';
const ANGLE: Record<Facing, number> = { right: 0, down: 90, left: 180, up: 270 };
/** How high over the feet the trail is, and the middle of his body when he turns in the air. */
const HAND = 17, MIDDLE = 24;
const GHOST_EVERY_MS = 45;

/** How the hero looks in a fight. The Player still moves and gets hit; this only draws on top of it. */
export class Fighter extends Phaser.GameObjects.Sprite {
  private readonly trail: Phaser.GameObjects.Image;
  private readonly shade: Phaser.GameObjects.Image;
  private ghostAt = -Infinity;
  /** How high the hero is in the air. */
  private lift = 0;

  constructor(scene: Phaser.Scene, private readonly player: Player, tint?: number) {
    super(scene, player.x, player.y, player.texture.key, player.frame.name);
    scene.add.existing(this);
    // He turns around the middle of his body.
    this.setScale(PEOPLE_SCALE).setOrigin(HERO_CELL.x / HERO_CELL.size, (HERO_CELL.y - MIDDLE / PEOPLE_SCALE) / HERO_CELL.size);
    player.setVisible(false);
    this.shade = scene.add.image(0, 0, 'soft-shadow').setDepth(9);
    this.trail = scene.add.image(0, 0, artKey(WEAPON_SHEET), 'sword-1').setScale(PEOPLE_SCALE).setVisible(false);
    if (tint !== undefined) this.trail.setTint(tint);
    scene.events.on('postupdate', this.follow, this);
    this.once('destroy', () => scene.events.off('postupdate', this.follow, this));
  }

  /** Runs after movement, so the picture is never one frame late. */
  private follow() {
    const [x, y] = [this.player.x, this.player.y + FEET].map((v) => Math.round(v * 2) / 2);
    this.setPosition(x, y - MIDDLE - this.lift).setDepth(this.player.depth);
    this.shade.setPosition(x, y).setScale(1 - Math.min(0.5, this.lift / 80));
    this.trail.setPosition(x, y - HAND);
  }

  private pose(weapon: WeaponId, facing: Facing, clip: Clip, part: number) {
    const { frame, flip } = heroFrame(facing, clip, part);
    this.setTexture(heroSheet(weapon), frame).setFlipX(flip);
  }

  show(moment: FightMoment, weapon: WeaponId, facing: Facing) {
    const { clip, part } = fightPose(moment), step = clip === 'swing' || clip === 'back' ? trailStep(swingPart(moment.now, moment.swingAt)) : null;
    this.pose(weapon, facing, clip, part);
    this.setAngle(0);
    if (moment.outcome === 'faint') this.setAngle(facing === 'left' ? 84 : -84);
    this.lift = moment.outcome === 'faint' ? -12 : 0;
    this.trail.setVisible(step !== null);
    if (step !== null) {
      // The left pictures are mirrored, not turned, so the trail has to be flipped there.
      const flip = (clip === 'back') !== (facing === 'left' || facing === 'up');
      this.trail.setFrame(`${weapon}-${step}`).setAngle(ANGLE[facing]).setFlipY(flip).setAlpha(step === 3 ? 0.5 : 0.85)
        .setDepth(this.player.depth + (facing === 'up' ? -0.0002 : 0.0002));
    }
    if (moment.roll !== null && !moment.outcome && moment.now >= this.ghostAt + GHOST_EVERY_MS) this.leaveGhost(moment.now);
  }

  /** A trick after a win: a flip in the air, a toss of the weapon, or a spin. `landed` runs at the end of it. */
  celebrate(weapon: WeaponId, trick: number, landed: () => void) {
    const { scene } = this;
    const end = () => {
      this.lift = 0;
      this.setAngle(0);
      this.pose(weapon, 'down', 'ready', 0);
      landed();
    };
    const run = (duration: number, step: (t: number) => void, delay = 0, onComplete?: () => void) => {
      const time = { t: 0 };
      scene.tweens.add({ targets: time, t: 1, duration, delay, onUpdate: () => step(time.t), onComplete });
    };
    this.pose(weapon, 'down', 'roll', 0); // bends his knees
    if (trick === 1 && weapon === 'sword') trick = 2; // the old sword has no loose picture
    if (trick === 0) run(560, (t) => {
      this.pose(weapon, 'right', 'roll', t);
      this.lift = Math.sin(t * Math.PI) * 34;
    }, 160, end);
    else if (trick === 1) {
      const tossed = scene.add.image(this.x, this.y, artKey(WEAPON_SHEET), weapon).setScale(PEOPLE_SCALE).setDepth(this.depth + 0.001).setVisible(false);
      run(640, (t) => {
        this.pose(weapon, 'down', 'swing', 0.12);
        tossed.setVisible(true).setPosition(this.x - 14, this.y - 14 - Math.sin(t * Math.PI) * 46).setAngle(-14 + 1080 * t);
      }, 160, () => {
        tossed.destroy();
        end();
      });
    } else {
      const around: Facing[] = ['left', 'up', 'right', 'down'];
      run(560, (t) => {
        this.pose(weapon, around[Math.min(7, Math.floor(t * 8)) % 4], 'swing', 0.5);
        this.lift = Math.sin(t * Math.PI) * 10;
      }, 160, end);
    }
  }

  /** A fading copy, to show speed. */
  private leaveGhost(now: number) {
    this.ghostAt = now;
    const ghost = this.scene.add.image(this.x, this.y, this.texture.key, this.frame.name)
      .setScale(PEOPLE_SCALE).setOrigin(this.originX, this.originY).setFlipX(this.flipX)
      .setDepth(this.depth - 0.001).setAlpha(0.3).setTint(0x6fb8f0).setTintMode(Phaser.TintModes.FILL);
    this.scene.tweens.add({ targets: ghost, alpha: 0, duration: 220, onComplete: () => ghost.destroy() });
  }
}
