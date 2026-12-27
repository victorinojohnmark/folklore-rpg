/** How the villagers behave while nobody talks to them. Their sheets are in assets/art/people. */
export interface PersonLook {
  /** Looks left at first. */
  flip?: boolean;
  /** Keeps working or playing while the player talks to them. */
  busy?: boolean;
  /** Never turns around, for people behind a table or in the water. */
  still?: boolean;
  /** A child: smaller, with quicker steps. */
  small?: boolean;
  /** Hangs in the air. */
  float?: boolean;
  /** How far they walk around, in pixels. */
  roam?: number;
  /** How fast they work. */
  tempo?: number;
}
export const PEOPLE: Record<string, PersonLook> = {
  'aling-rosa': { flip: true, busy: true, tempo: 0.7, roam: 16 },
  'aling-nena': {},
  'mang-tomas': { flip: true },
  'mang-berting': { busy: true },
  totoy: { busy: true, small: true, roam: 48 },
  'lolo-isko': {},
  maya: { busy: true, small: true, roam: 44 },
  sirena: { still: true, tempo: 0.4 },
  'white-lady': { tempo: 0.4, float: true },
  'apo-ines': {},
  dalisay: { busy: true, small: true, roam: 40 },
  'lola-sinag': { still: true },
  banog: {},
  tala: { busy: true, small: true, roam: 40 },
  engkantada: { still: true },
  ambo: { still: true, small: true },
  lira: { still: true },
};
