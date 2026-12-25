import type { AreaId } from './areas';

/** Small caves of one room, hidden in the forest. Each is in its own kind of land, so it moves with the forest. */
export type BurrowId = 'lungga-bamboo' | 'lungga-cogon' | 'lungga-palms' | 'lungga-deep';
export const BURROWS: { area: BurrowId & AreaId; land: 'bamboo' | 'cogon' | 'palms' | 'deep'; rumor: string }[] = [
  { area: 'lungga-bamboo', land: 'bamboo', rumor: 'in the singing bamboo' },
  { area: 'lungga-cogon', land: 'cogon', rumor: 'in the tall cogon' },
  { area: 'lungga-palms', land: 'palms', rumor: 'in the coconut grove' },
  { area: 'lungga-deep', land: 'deep', rumor: 'in the deep woods' },
];
export const RUMOR = 'A hunter saw burrows in the forest: in the bamboo, the cogon, the coconut grove and the deep woods.';
