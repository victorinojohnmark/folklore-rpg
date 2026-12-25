import * as Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene';
import { ExplorationScene } from './scenes/ExplorationScene';
import { MainMenuScene } from './scenes/MainMenuScene';
import { PreloadScene } from './scenes/PreloadScene';
import { UIScene } from './scenes/UIScene';
import { audio } from './systems/audio';
import { DETAIL, VIEW } from './ui/view';

/** The biggest size that fits, in half steps of real screen pixels, so the art stays sharp. */
function bestZoom() {
  const dots = window.devicePixelRatio || 1;
  const fit = Math.min(window.innerWidth / (VIEW.w * DETAIL), window.innerHeight / (VIEW.h * DETAIL)) * dots;
  return Math.max(0.5, Math.floor(fit * 2) / 2) / dots;
}

const game = new Phaser.Game({
  type: Phaser.WEBGL,
  parent: 'game',
  width: VIEW.w * DETAIL,
  height: VIEW.h * DETAIL,
  pixelArt: true,
  backgroundColor: '#14141f',
  scale: {
    mode: Phaser.Scale.NONE,
    zoom: bestZoom(),
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: { default: 'arcade', arcade: { debug: false } },
  scene: [PreloadScene, MainMenuScene, ExplorationScene, BattleScene, UIScene],
});

window.addEventListener('resize', () => game.scale.setZoom(bestZoom()));

window.addEventListener('keydown', (event) => {
  audio.unlock();
  if (event.code === 'KeyM' && !event.repeat) audio.toggleMute();
});

// Lets us inspect the game from the browser console while developing.
if (import.meta.env.DEV) Object.assign(window, { game });
