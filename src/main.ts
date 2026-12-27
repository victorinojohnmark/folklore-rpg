import * as Phaser from 'phaser';
import { DETAIL, VIEW } from './systems/screen';
import { StoryScene } from './scenes/StoryScene';
import { BattleScene } from './scenes/BattleScene';
import { ExplorationScene } from './scenes/ExplorationScene';
import { MainMenuScene } from './scenes/MainMenuScene';
import { PreloadScene } from './scenes/PreloadScene';
import { UIScene } from './scenes/UIScene';
import { audio } from './systems/audio';
import { installFirst, keepOffline, offerInstall } from './systems/install';
import { touch } from './systems/touch';

/** The biggest size that fits. The steps are whole for one unit of the game, so its pixels stay the same size. */
function bestZoom() {
  const dots = window.devicePixelRatio || 1;
  const fit = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h) * dots;
  return Math.max(1, Math.floor(fit)) / DETAIL / dots;
}

/** Starts the game. A phone that shows the install screen does not call this, so it stays quiet and cool. */
function play() {
  const game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    width: VIEW.w * DETAIL,
    height: VIEW.h * DETAIL,
    pixelArt: true,
    audio: { noAudio: true }, // all sound comes from systems/audio.ts; a second sound system would only disturb it on phones
    backgroundColor: '#14141f',
    scale: {
      mode: Phaser.Scale.NONE,
      zoom: bestZoom(),
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    // One movement step for each drawn frame. Fixed steps sometimes give none or two, which looks like shaking.
    physics: { default: 'arcade', arcade: { debug: false, fixedStep: false } },
    scene: [PreloadScene, MainMenuScene, ExplorationScene, BattleScene, UIScene, StoryScene],
  });

  const fit = () => game.scale.setZoom(bestZoom());
  window.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('resize', fit); // phones: turning, and the address bar
  // Going full screen and waking up: some phones tell the new size a little late.
  for (const name of ['fullscreenchange', 'visibilitychange']) document.addEventListener(name, () => { fit(); window.setTimeout(fit, 400); });
  touch.mount(document.getElementById('touch')!);
  offerInstall(document.querySelector<HTMLElement>('#touch .install')!);
  // Browsers allow sound only after a finished tap or a key press.
  for (const name of ['pointerup', 'touchend']) window.addEventListener(name, () => audio.unlock(), true);

  window.addEventListener('keydown', (event) => {
    audio.unlock();
    if (event.code === 'KeyM' && !event.repeat) audio.toggleMute();
  });

  // Lets us inspect the game from the browser console while developing.
  if (import.meta.env.DEV) Object.assign(window, { game, touch });
}

if (import.meta.env.PROD) keepOffline(); // while developing, old files would be confusing
// While developing, phones play right away too. Add ?gate to the address to see the install screen.
if (import.meta.env.PROD || new URLSearchParams(location.search).has('gate')) installFirst(document.getElementById('gate')!, play);
else play();
