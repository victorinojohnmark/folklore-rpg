import type { ItemId } from './items';

/** Woven by Lola Sinag in the cloud village. One is worn at a time, together with a charm. */
export type ClothId = 'binakol' | 'cloud' | 'terrace';
export const CLOTHS: Record<ClothId, { name: string; icon: number; about: string; coins: number; needs: Partial<Record<ItemId, number>> }> = {
  terrace: { name: 'Terrace Cloth', icon: 30, about: 'Smells of home. Food heals one more heart.', coins: 90, needs: { abaca: 2, herbs: 2 } },
  binakol: { name: 'Binakol', icon: 28, about: 'A dizzy pattern. Monsters wait longer to attack.', coins: 150, needs: { abaca: 3 } },
  cloud: { name: 'Cloud Cloth', icon: 29, about: 'Every fight you win heals one more heart.', coins: 200, needs: { abaca: 4 } },
};
/** The dizzy pattern makes the time between attacks this much longer. */
export const DIZZY = 1.4;
/** In half hearts, for the terrace and the cloud cloth. */
export const CLOTH_HEAL = 2;
