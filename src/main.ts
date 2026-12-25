import * as Phaser from 'phaser';
import { EndingScene } from './scenes/EndingScene';
import { BattleScene } from './scenes/BattleScene';
import { ExplorationScene } from './scenes/ExplorationScene';
import { MainMenuScene } from './scenes/MainMenuScene';
import { PreloadScene } from './scenes/PreloadScene';
import { UIScene } from './scenes/UIScene';
import { audio } from './systems/audio';

/** The biggest size that fits, in whole steps of real screen pixels, so every art pixel has the same size. */
function bestZoom() {
  const dots = window.devicePixelRatio || 1;
  const fit = Math.min(window.innerWidth / 480, window.innerHeight / 270) * dots;
  return Math.max(1, Math.floor(fit)) / dots;
}

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: 480,
  height: 270,
  pixelArt: true,
  backgroundColor: '#14141f',
  scale: {
    mode: Phaser.Scale.NONE,
    zoom: bestZoom(),
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  // One movement step for each drawn frame. Fixed steps sometimes give none or two, which looks like shaking.
  physics: { default: 'arcade', arcade: { debug: false, fixedStep: false } },
  scene: [PreloadScene, MainMenuScene, ExplorationScene, BattleScene, UIScene, EndingScene],
});

window.addEventListener('resize', () => game.scale.setZoom(bestZoom()));

window.addEventListener('keydown', (event) => {
  audio.unlock();
  if (event.code === 'KeyM' && !event.repeat) audio.toggleMute();
});

// Lets us inspect the game from the browser console while developing.
if (import.meta.env.DEV) Object.assign(window, { game });
