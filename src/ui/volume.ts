import type { MenuItem } from '../scenes/UIScene';
import { audio } from '../systems/audio';
import { touch } from '../systems/touch';

export type Volume = 'music' | 'sounds';
export const MAX_LEVEL = 10;
const NAMES: Record<Volume, string> = { music: 'Music', sounds: 'Sounds' };

/** "Music   < ======---- >" */
export function volumeText(kind: Volume) {
  const level = audio.levels[kind];
  return `${NAMES[kind].padEnd(7)}< ${'='.repeat(level)}${'-'.repeat(MAX_LEVEL - level)} >`;
}

/** Changes the level and plays a short sound, so the player hears the new level. */
export function changeVolume(kind: Volume, step: number) {
  audio.setLevel(kind, Math.max(0, Math.min(MAX_LEVEL, audio.levels[kind] + step)));
  if (kind === 'sounds') audio.sfx.pick();
}

/** The two volume rows of a menu. */
export function volumeRows(): MenuItem[] {
  const how = touch.on ? 'Tap the left side for less, the right side for more.' : 'Press left or right to change it.';
  const row = (kind: Volume, what: string): MenuItem => ({ label: volumeText(kind), about: `${what} ${how}`, run: () => changeVolume(kind, 1), adjust: (step) => changeVolume(kind, step) });
  return [row('music', 'The songs.'), row('sounds', 'Fights and nature.')];
}
