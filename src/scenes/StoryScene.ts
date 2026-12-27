import * as Phaser from 'phaser';
import { fixCamera, shake, tapped } from '../systems/screen';
import { ENDING, OPENING, type Tale } from '../data/story';
import { audio } from '../systems/audio';
import { InputController } from '../systems/InputController';
import { touch } from '../systems/touch';
import { addPanel, addText } from '../ui/text';

const LINE_MS = 550;

/** Tells the opening or the ending with pictures and a few words. Space goes on. */
export class StoryScene extends Phaser.Scene {
  private controls!: InputController;
  private step = 0;
  private pages: Tale[] = [];
  private opening = false;
  private words!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private picture!: Phaser.GameObjects.Container;
  private readyAt = 0;

  constructor() {
    super('Story');
  }

  create({ opening = false }: { opening?: boolean } = {}) {
    this.opening = opening;
    this.pages = opening ? OPENING : ENDING;
    this.controls = new InputController(this);
    this.step = -1;
    fixCamera(this);
    this.add.rectangle(0, 0, 480, 270, 0x0c1230).setOrigin(0);
    this.picture = this.add.container(0, 0);
    addPanel(this, 20, 204, 440, 58).setDepth(5);
    this.words = addText(this, 36, 216, '').setDepth(6).setWordWrapWidth(408);
    this.hint = addText(this, 446, 248, '>', '#f9dc5c').setDepth(6).setOrigin(1, 0.5);
    this.tweens.add({ targets: this.hint, alpha: 0.2, duration: 500, yoyo: true, repeat: -1 });
    this.cameras.main.fadeIn(900);
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const { x, y } = tapped(pointer);
      touch.press(this.opening && x > 400 && y < 40 ? 'pause' : 'action');
    });
    audio.music(opening ? 'opening' : 'ending', () => true);
    audio.ambience('');
    if (opening) addText(this, 470, 8, touch.on ? 'Skip >' : 'Esc: skip', '#8fa0c8').setOrigin(1, 0).setDepth(6);
    this.next();
  }

  update(time: number) {
    if (this.opening && this.controls.pausePressed()) return this.leave();
    if (this.controls.actionPressed() && time > this.readyAt) this.next();
  }

  private next() {
    this.step++;
    this.readyAt = this.time.now + LINE_MS;
    if (this.step > this.pages.length || (this.opening && this.step === this.pages.length)) return this.leave();
    if (this.step === this.pages.length) return this.showEnd();
    const { page, picture } = this.pages[this.step];
    this.words.setText(page);
    if (picture === this.pages[this.step - 1]?.picture) return;
    this.picture.removeAll(true);
    ({ moons: () => this.drawMoons(), fall: () => this.drawFall(), dawn: () => this.drawDawn(), sea: () => this.drawSea(), feast: () => this.drawFeast() })[picture]();
    this.picture.setAlpha(0);
    this.tweens.add({ targets: this.picture, alpha: 1, duration: 800 });
  }

  private sky(low: number) {
    const stars = this.add.graphics();
    for (let i = 0; i < 70; i++) stars.fillStyle([0xffffff, 0xbcd0ff, 0xfff0c0][i % 3], 0.4 + (i % 5) * 0.12).fillRect((i * 137) % 480, (i * 61) % low, 1 + (i % 9 === 0 ? 1 : 0), 1 + (i % 9 === 0 ? 1 : 0));
    this.picture.add(stars);
  }

  private water(color = 0x12305c) {
    const sea = this.add.graphics().fillStyle(color).fillRect(0, 150, 480, 120);
    for (let i = 0; i < 60; i++) sea.fillStyle(0x5a8cc8, i % 2 ? 0.35 : 0.18).fillRect((i * 83) % 480, 153 + ((i * 29) % 50), 6 + (i % 5) * 3, 1);
    return sea;
  }

  /** Six small moons and the last one, over a quiet sea. */
  private drawMoons() {
    this.sky(140);
    for (const [i, [x, y, size]] of [[240, 66, 1], [88, 52, 0.5], [146, 104, 0.5], [40, 112, 0.5], [336, 104, 0.5], [394, 50, 0.5], [442, 110, 0.5]].entries()) {
      const halo = this.add.image(x, y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(size * 2.2).setAlpha(0.5), moon = this.add.image(x, y, 'big-moon').setScale(size);
      this.picture.add([halo, moon]);
      if (i) this.tweens.add({ targets: [moon, halo], y: y - 4, duration: 1500 + i * 130, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    this.picture.add(this.water());
  }

  /** Something huge in the dark: two eyes, and coils in the sea. The Bakunawa itself stays a surprise for the last fight. */
  private drawFall() {
    this.sky(120);
    const [mx, my] = [342, 78];
    const halo = this.add.image(mx, my, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xff4a4a).setScale(3.4).setAlpha(0.8), moon = this.add.image(mx, my, 'big-moon').setTint(0xd86a70);
    const crack = this.add.graphics();
    for (const [width, color] of [[4, 0x5a2030], [1, 0xffffff]]) crack.lineStyle(width, color).strokePoints([[12, -46], [2, -26], [14, -12], [-2, 6], [8, 22], [0, 46]].map(([x, y]) => new Phaser.Math.Vector2(mx + x, my + y)));
    const sea = this.add.graphics().fillStyle(0x0c1024).fillRect(0, 142, 480, 128);
    for (let i = 0; i < 46; i++) sea.fillStyle(0xc85060, Math.max(0.08, 0.55 - Math.abs(((i * 83) % 480) - mx) / 260)).fillRect((i * 83) % 480, 145 + ((i * 17) % 48), 5 + (i % 5) * 4, 1);
    // Coils: a red edge from the moon, then the dark body with spikes.
    const coil = (x: number, r: number, thick: number) => {
      const g = this.add.graphics();
      for (const [color, shift] of [[0x8a2c40, 1.5], [0x05060f, 0]]) {
        g.fillStyle(color);
        for (let a = 200; a <= 340; a += 20) {
          const at = (deg: number, out: number) => [x + shift + Math.cos(Phaser.Math.DegToRad(deg)) * (r + out), 152 - shift + Math.sin(Phaser.Math.DegToRad(deg)) * (r + out)] as const;
          g.fillTriangle(...at(a - 7, thick / 2 - 1), ...at(a - 14, thick / 2 + thick * 0.55), ...at(a + 6, thick / 2 - 1));
        }
        g.lineStyle(thick, color).beginPath().arc(x + shift, 152 - shift, r, Math.PI, 2 * Math.PI).strokePath();
      }
      return g;
    };
    const coils = [coil(58, 40, 24), coil(158, 30, 19), coil(232, 21, 14), coil(284, 13, 9)];
    const front = this.add.graphics().fillStyle(0x0c1024).fillRect(0, 153, 480, 50);
    for (const [x, w] of [[58, 104], [158, 80], [232, 56], [284, 36]]) for (const [k, y] of [[1, 153], [0.7, 156], [0.4, 159]]) front.fillStyle(0xa84a5c, k * 0.6).fillRect(x - (w * k) / 2, y, w * k, 1);
    // The eyes, high above the sea.
    const eyes = [-1, 1].map((side) => {
      const x = 128 + side * 30, eye = this.add.graphics({ x, y: 58 });
      const shape = (k: number, color: number) => eye.fillStyle(color).fillPoints([[-17, -9], [4, -4], [15, 5], [2, 8], [-9, 3]].map(([a, b]) => new Phaser.Math.Vector2(-side * a * k, b * k)), true);
      shape(1.15, 0x4a0c18); shape(1, 0xff4a24); shape(0.62, 0xffb43c);
      eye.fillStyle(0x1a0408).fillRect(-1, -4, 3, 9);
      return eye;
    });
    const lights = eyes.map((eye) => this.add.image(eye.x, eye.y, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xff3a20).setScale(0.9).setAlpha(0.55));
    const ground = this.add.graphics().fillStyle(0x070a18).fillRect(0, 190, 480, 80), hero = this.add.sprite(410, 197, 'player', 15).setOrigin(0.5, 1); // seen from behind, looking up
    this.picture.add([halo, moon, crack, sea, ...coils, front, ...lights, ...eyes, ground, hero]);
    coils.forEach((one, i) => this.tweens.add({ targets: one, y: 7, duration: 1500, delay: i * 260, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
    this.tweens.add({ targets: eyes, scaleY: 0.1, duration: 110, delay: 1600, yoyo: true, repeat: -1, repeatDelay: 2600 });
    this.tweens.add({ targets: lights, alpha: 0.25, duration: 1300, yoyo: true, repeat: -1 });
    shake(this, 700, 0.006);
    audio.sfx.crash();
  }

  /** The village, early in the morning. */
  private drawDawn() {
    const sky = this.add.graphics();
    for (const [i, color] of [0x3a4a86, 0x6a66a0, 0xb07a9a, 0xe89a86, 0xf8c890].entries()) sky.fillStyle(color).fillRect(0, i * 28, 480, 28);
    const sun = this.add.image(120, 128, 'glow').setBlendMode(Phaser.BlendModes.ADD).setScale(3.4), hills = this.add.graphics().fillStyle(0x4a5a7a);
    for (const [x, r] of [[60, 80], [210, 60], [360, 84], [460, 60]]) hills.fillEllipse(x, 140, r * 2.6, r);
    const land = this.add.tileSprite(0, 138, 480, 132, 'tile', 0).setOrigin(0).setTint(0xffe0c0);
    const put = (x: number, y: number, name: string) => this.add.image(x, y, name).setOrigin(0.5, 1).setTint(0xffe6cc);
    const hero = this.add.sprite(262, 190, 'player', 0).setOrigin(0.5, 1), light = this.add.image(262, 178, 'glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xdce8ff).setScale(0.6);
    this.picture.add([sky, sun, hills, land, put(190, 168, 'kubo'), put(376, 162, 'long-hut'), put(70, 178, 'big-palm'), put(316, 186, 'fern'), hero, light]);
    this.tweens.add({ targets: light, scale: 0.9, alpha: 0.5, duration: 900, yoyo: true, repeat: -1 });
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
    if (this.readyAt === Infinity) return; // already leaving
    this.readyAt = Infinity;
    this.cameras.main.fadeOut(700);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (!this.opening) return this.scene.start('MainMenu');
      this.scene.launch('UI');
      this.scene.start('Exploration');
    });
  }
}
