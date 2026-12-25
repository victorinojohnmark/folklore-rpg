import * as Phaser from 'phaser';
import { ENDING } from '../data/text';
import { audio } from '../systems/audio';
import { InputController } from '../systems/InputController';
import { touch } from '../systems/touch';
import { addPanel, addText } from '../ui/text';

const LINE_MS = 550;

/** Pictures with a few words, then the credits. Space goes on. */
export class EndingScene extends Phaser.Scene {
  private controls!: InputController;
  private step = 0;
  private words!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private picture!: Phaser.GameObjects.Container;
  private readyAt = 0;

  constructor() {
    super('Ending');
  }

  create() {
    this.controls = new InputController(this);
    this.step = -1;
    this.add.rectangle(0, 0, 480, 270, 0x0c1230).setOrigin(0);
    this.picture = this.add.container(0, 0);
    addPanel(this, 20, 204, 440, 58).setDepth(5);
    this.words = addText(this, 36, 216, '').setDepth(6).setWordWrapWidth(408);
    this.hint = addText(this, 446, 248, '>', '#f9dc5c').setDepth(6).setOrigin(1, 0.5);
    this.tweens.add({ targets: this.hint, alpha: 0.2, duration: 500, yoyo: true, repeat: -1 });
    this.cameras.main.fadeIn(900);
    this.input.on('pointerup', () => touch.press('action'));
    audio.music('ending');
    this.next();
  }

  update(time: number) {
    if (this.controls.actionPressed() && time > this.readyAt) this.next();
  }

  private next() {
    this.step++;
    this.readyAt = this.time.now + LINE_MS;
    if (this.step > ENDING.length) return this.leave();
    if (this.step === ENDING.length) return this.showEnd();
    const { page, picture } = ENDING[this.step];
    this.words.setText(page);
    if (picture === ENDING[this.step - 1]?.picture) return;
    this.picture.removeAll(true);
    if (picture === 'sea') this.drawSea();
    else this.drawFeast();
    this.picture.setAlpha(0);
    this.tweens.add({ targets: this.picture, alpha: 1, duration: 800 });
  }

  private sky(low: number) {
    const stars = this.add.graphics();
    for (let i = 0; i < 70; i++) stars.fillStyle([0xffffff, 0xbcd0ff, 0xfff0c0][i % 3], 0.4 + (i % 5) * 0.12).fillRect((i * 137) % 480, (i * 61) % low, 1 + (i % 9 === 0 ? 1 : 0), 1 + (i % 9 === 0 ? 1 : 0));
    this.picture.add(stars);
  }

  /** The Bakunawa goes home with three small lights, under the full moon. */
  private drawSea() {
    this.sky(120);
    const moon = this.add.image(350, 96, 'big-moon');
    const halo = this.add.image(350, 96, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(3).setAlpha(0.5);
    const sea = this.add.graphics().fillStyle(0x12305c).fillRect(0, 134, 480, 136).fillStyle(0x1b4478).fillRect(0, 134, 480, 2);
    for (let i = 0; i < 60; i++) sea.fillStyle(i % 2 ? 0x2a5e98 : 0x1c477c).fillRect((i * 83) % 480, 138 + ((i * 29) % 66), 6 + (i % 5) * 3, 1);
    for (let i = 0; i < 16; i++) sea.fillStyle(0xfbf2cc, 0.75 - i * 0.03).fillRect(350 - 16 - ((i * 13) % 18), 138 + i * 4, 32 + ((i * 7) % 20), 1);
    const snake = this.add.sprite(130, 122, 'bakunawa', 0).setFlipX(true);
    const stones = [0, 1, 2].map((i) => this.add.image(150 + i * 16, 96 + (i % 2) * 8, 'moon-stone'));
    const waves = this.add.graphics().fillStyle(0x12305c).fillRect(60, 160, 150, 44).fillStyle(0x3a74b0);
    for (let i = 0; i < 9; i++) waves.fillRect(62 + i * 16, 160 + (i % 3) * 3, 12, 1);
    this.picture.add([moon, halo, sea, snake, ...stones, waves]);
    this.tweens.add({ targets: [snake, ...stones], y: '+=5', duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: [snake, ...stones], x: '-=36', duration: 16000 });
    this.time.addEvent({ delay: 420, loop: true, callback: () => snake.active && snake.setFrame(Number(snake.frame.name) ? 0 : 4) });
  }

  /** Everyone from the story eats together, people and spirits. */
  private drawFeast() {
    this.sky(100);
    const [moon, halo] = [this.add.image(240, 44, 'big-moon').setScale(0.75), this.add.image(240, 44, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(2.4).setAlpha(0.45)];
    const land = this.add.tileSprite(0, 124, 480, 146, 'tile', 0).setOrigin(0).setTint(0x7f94c4);
    const hills = this.add.graphics().fillStyle(0x16224a);
    for (const [x, r] of [[40, 90], [150, 70], [245, 60], [340, 80], [450, 95]]) hills.fillEllipse(x, 130, r * 2.4, r);
    this.picture.add([moon, halo, hills, land]);
    const put = (x: number, y: number, name: string, frame = 0, tint = 0xc4cdee) => {
      const image = this.add.sprite(x, y, name, frame).setOrigin(0.5, 1).setTint(tint);
      this.picture.add(image);
      return image;
    };
    put(76, 142, 'kubo'); put(410, 142, 'long-hut');
    const guests = [put(168, 160, 'kapre', 0), put(318, 158, 'tikbalang', 0).setFlipX(true)];
    const people = ['aling-nena', 'mang-tomas', 'apo-ines', 'aling-rosa', 'player', 'totoy', 'lolo-isko', 'dalisay', 'maya', 'white-lady'].filter((name) => this.textures.exists(name));
    const row = people.map((name, i) => put(44 + i * 43, 196 - (i % 2) * 7, name, 0, 0xffffff));
    const [fire, light] = [this.add.sprite(240, 146, 'fire').play('fire').setScale(1), this.add.image(240, 150, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb45c).setScale(3).setAlpha(0.6)];
    this.picture.add([fire, light]);
    [...guests, ...row].forEach((one, i) => this.tweens.add({ targets: one, y: one.y - 3, duration: 300 + (i % 3) * 60, delay: i * 90, yoyo: true, repeat: -1, repeatDelay: 400 + (i % 4) * 130 }));
  }

  private showEnd() {
    this.words.setText(touch.words('Thank you for playing!\nPress Space for the title.'));
    this.picture.removeAll(true);
    this.sky(200);
    this.picture.add([
      this.add.image(240, 72, 'big-moon'), this.add.image(240, 72, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(3).setAlpha(0.5),
      addText(this, 240, 146, 'THE END', '#f9dc5c', 24).setOrigin(0.5),
      addText(this, 240, 174, 'For everyone who still tells the old stories,', '#c9d3ea').setOrigin(0.5),
      addText(this, 240, 188, 'and everyone who still says "tabi-tabi po".', '#c9d3ea').setOrigin(0.5),
    ]);
    this.picture.setAlpha(0);
    this.tweens.add({ targets: this.picture, alpha: 1, duration: 1200 });
  }

  private leave() {
    this.readyAt = Infinity;
    this.cameras.main.fadeOut(700);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('MainMenu'));
  }
}
