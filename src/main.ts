import * as Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene';
import { ExplorationScene } from './scenes/ExplorationScene';
import { MainMenuScene } from './scenes/MainMenuScene';
import { PreloadScene } from './scenes/PreloadScene';
import { UIScene } from './scenes/UIScene';
import { audio } from './systems/audio';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 480,
  height: 270,
  pixelArt: true,
  backgroundColor: '#14141f',
  scale: {
    // Whole-number zoom only, so every pixel stays the same size.
    mode: Phaser.Scale.NONE,
    zoom: Phaser.Scale.MAX_ZOOM,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: { default: 'arcade', arcade: { debug: false } },
  scene: [PreloadScene, MainMenuScene, ExplorationScene, BattleScene, UIScene],
});

window.addEventListener('resize', () => game.scale.setMaxZoom());

window.addEventListener('keydown', (event) => {
  audio.unlock();
  if (event.code === 'KeyM' && !event.repeat) audio.toggleMute();
});

// Lets us inspect the game from the browser console while developing.
if (import.meta.env.DEV) Object.assign(window, { game });
