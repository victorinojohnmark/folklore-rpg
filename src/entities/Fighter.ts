import * as Phaser from 'phaser';
import { WEAPONS, type WeaponId } from '../data/weapons';
import { fightPose, POSE, POSES_PER_ROW, SWING, swingStep, type FightMoment } from '../systems/fightPose';
import type { Facing } from '../systems/movement';
import { PERSON_ROWS, type Player } from './Player';

export const FIGHTER_FRAME = { frameWidth: 80, frameHeight: 80 };
export const TRAIL_FRAME = { frameWidth: 112, frameHeight: 112 };
const ANGLE: Record<Facing, number> = { right: 0, down: 90, left: 180, up: 270 };
/** The spear is held beside the body, so its trail moves with it. */
const SPEAR_SHIFT: Record<Facing, [number, number]> = { right: [0, 4], left: [0, 4], down: [-4, 0], up: [11, 0] };
const GHOST_EVERY_MS = 45;

/** How the hero looks in a fight. The Player still moves and gets hit; this only draws on top of it. */
export class Fighter extends Phaser.GameObjects.Sprite {
  private readonly trail: Phaser.GameObjects.Image;
  private shift: [number, number] = [0, 0];
  private ghostAt = -Infinity;
  /** How high the hero is in the air. */
  private lift = 0;

  constructor(scene: Phaser.Scene, private readonly player: Player, tint?: number) {
    super(scene, player.x, player.y, 'hero-sword', 0);
    scene.add.existing(this);
    player.setVisible(false);
    this.trail = scene.add.image(0, 0, 'slash', 0).setDepth(15).setVisible(false);
    if (tint !== undefined) this.trail.setTint(tint);
    scene.events.on('postupdate', this.follow, this);
    this.once('destroy', () => scene.events.off('postupdate', this.follow, this));
  }

  /** Runs after movement, so the picture is never one frame late. */
  private follow() {
    this.setPosition(Math.round(this.player.x), Math.round(this.player.y - this.lift)).setDepth(this.player.depth);
    this.trail.setPosition(this.x + this.shift[0], this.y + 4 + this.shift[1]);
  }

  show(moment: FightMoment, weapon: WeaponId, facing: Facing) {
    this.setTexture(`hero-${weapon}`, PERSON_ROWS.indexOf(facing) * POSES_PER_ROW + fightPose(moment));
    const step = swingStep(moment.now, moment.swingAt);
    this.trail.setVisible(step >= 0 && moment.now < moment.swingAt + SWING.ms && !moment.dodging && !moment.outcome);
    if (this.trail.visible) {
      this.shift = weapon === 'bamboo-spear' ? SPEAR_SHIFT[facing] : [0, 0];
      // The left pictures are mirrored, not turned, so the trail has to be flipped there.
      const flip = (moment.swings % 2 === 0) !== (facing === 'left');
      this.trail.setFrame(Object.keys(WEAPONS).indexOf(weapon) * 3 + step).setAngle(ANGLE[facing]).setFlipY(flip);
    }
    if (moment.dodging && moment.now >= this.ghostAt + GHOST_EVERY_MS) this.leaveGhost(moment.now);
  }

  /** A trick after a win: a backflip, a toss of the weapon, or a spin. `landed` runs at the end of it. */
  celebrate(weapon: WeaponId, trick: number, landed: () => void) {
    const { scene } = this;
    const pose = (column: number, facing: Facing = 'down') => this.setTexture(`hero-${weapon}`, PERSON_ROWS.indexOf(facing) * POSES_PER_ROW + column);
    const end = () => {
      this.lift = 0;
      this.setAngle(0);
      pose(POSE.win);
      landed();
    };
    const run = (duration: number, step: (t: number) => void, delay = 0, onComplete?: () => void) => {
      const time = { t: 0 };
      scene.tweens.add({ targets: time, t: 1, duration, delay, onUpdate: () => step(time.t), onComplete });
    };
    pose(POSE.crouch);
    if (trick === 0) run(520, (t) => {
      pose(POSE.tuck);
      this.lift = Math.sin(t * Math.PI) * 34;
      this.setAngle(-360 * t);
    }, 160, end);
    else if (trick === 1) {
      const tossed = scene.add.image(this.x, this.y, `hero-${weapon}`, POSE.weapon).setDepth(this.depth + 0.001).setVisible(false);
      run(640, (t) => {
        pose(POSE.handsUp);
        tossed.setVisible(true).setPosition(this.x - 14, this.y - 8 - Math.sin(t * Math.PI) * 46).setAngle(-14 + 1080 * t);
      }, 160, () => {
        tossed.destroy();
        end();
      });
    } else {
      const around: Facing[] = ['left', 'up', 'right', 'down'];
      run(560, (t) => {
        const turn = Math.min(7, Math.floor(t * 8));
        pose(POSE.swing + 1, around[turn % 4]);
        this.lift = Math.sin(t * Math.PI) * 10;
      }, 160, end);
    }
  }

  /** A fading copy, to show speed. */
  private leaveGhost(now: number) {
    this.ghostAt = now;
    const ghost = this.scene.add.image(this.x, this.y, this.texture.key, this.frame.name)
      .setDepth(this.depth - 0.001).setAlpha(0.45).setTint(0x6fb8f0).setTintMode(Phaser.TintModes.FILL);
    this.scene.tweens.add({ targets: ghost, alpha: 0, duration: 220, onComplete: () => ghost.destroy() });
  }
}
