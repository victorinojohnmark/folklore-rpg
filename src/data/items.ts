export type ItemId =
  | 'bamboo' | 'coconut' | 'herbs' | 'tamarind' | 'rice' | 'iron' | 'capiz' | 'crab'
  | 'abaca' | 'star-iron' | 'wild-honey' | 'kalamay'
  | 'crab-gata' | 'pandesal' | 'sinigang' | 'puto-bumbong';

export interface ItemConfig {
  name: string;
  /** Picture number in sprites/items.png. */
  icon: number;
  about: string;
  /** Only food has this. */
  food?: {
    /** In half hearts. */
    heal: number;
    /** The sword hits twice as hard in the next fight. */
    strong?: boolean;
  };
}

export const ITEMS: Record<ItemId, ItemConfig> = {
  bamboo: { name: 'Bamboo', icon: 0, about: 'Light and strong. Rice can be steamed in it.' },
  coconut: { name: 'Coconut', icon: 1, about: 'Fresh from the tree.' },
  herbs: { name: 'Herbs', icon: 2, about: 'Green leaves for soup.' },
  tamarind: { name: 'Tamarind', icon: 3, about: 'Sampalok. Very sour!' },
  rice: { name: 'Rice', icon: 4, about: 'A handful of fresh grains.' },
  iron: { name: 'Iron Ore', icon: 8, about: 'Heavy stone from the cave. Good for blades.' },
  capiz: { name: 'Capiz Shell', icon: 13, about: 'Thin and shiny. Used for windows and fine handles.' },
  crab: { name: 'Mud Crab', icon: 14, about: 'Alimango from the bakawan. Mind the claws!' },
  abaca: { name: 'Abaca', icon: 27, about: 'Strong thread from a plant like the banana. Lola Sinag weaves with it.' },
  'star-iron': { name: 'Star Iron', icon: 24, about: 'A piece of a fallen star. Still a little warm. Mang Berting would love to see this.' },
  'wild-honey': { name: 'Wild Honey', icon: 25, about: 'Pukyutan. From small, quiet bees that live under the ground.' },
  'crab-gata': { name: 'Crab in Gata', icon: 15, about: 'Crab in coconut milk. Heals 5 hearts.', food: { heal: 10 } },
  kalamay: { name: 'Honey Kalamay', icon: 26, about: 'Heals 6 hearts. Next fight: double sword power.', food: { heal: 12, strong: true } },
  pandesal: { name: 'Pandesal', icon: 5, about: 'Soft bread. Heals 1 heart.', food: { heal: 2 } },
  sinigang: { name: 'Sinigang', icon: 6, about: 'Warm sour soup. Heals 3 hearts.', food: { heal: 6 } },
  'puto-bumbong': {
    name: 'Puto Bumbong', icon: 7, about: 'Heals 2 hearts. Next fight: double sword power.',
    food: { heal: 4, strong: true },
  },
};

export interface Recipe {
  makes: ItemId;
  needs: Partial<Record<ItemId, number>>;
}
export const RECIPES: Recipe[] = [
  { makes: 'sinigang', needs: { tamarind: 1, herbs: 2 } },
  { makes: 'crab-gata', needs: { crab: 1, coconut: 1, herbs: 1 } },
  { makes: 'kalamay', needs: { 'wild-honey': 1, rice: 1, coconut: 1 } },
  { makes: 'puto-bumbong', needs: { rice: 2, bamboo: 1, coconut: 1 } },
];
