/** Tile numbers the game needs to know. The full list is in tools/tiles.mjs. */
export const TILE = {
  grass: 1, flowers: 2, path: 3, water: 4, trunk: 5, leaves: 6, fence: 7, wall: 8, roof: 9, rice: 10, bridge: 11, door: 12,
  counter: 13, awning: 14, well: 15, sand: 16, palmTrunk: 17, window: 18, mound: 19, sign: 20, pot: 21, dock: 22,
  bush: 23, banana: 24, palm1: 25, palm2: 26, palm3: 27, roofL: 28, roofR: 29, boatL: 30, boatR: 31,
  campfire: 32, palm4: 33, palm5: 34, palm6: 35, goods: 36, forest: 37, tallGrass: 38, bamboo: 39,
  bambooTop: 40, caveFloor: 41, caveWall: 42, caveTop: 43, caveDoor: 44, crystal: 45, mural: 46, rubble: 47, rock: 48,
  water2: 49, water3: 50, grass2: 51, path2: 52, forest2: 53, cave2: 54, forestFlowers: 55,
  mud: 57, mud2: 58, bog: 59, bog2: 60, bog3: 61, lily: 62, reeds: 63, mangrove: 64,
  marble: 65, marble2: 66, garden: 67, silverTree: 68, balete: 69, palace: 70, lamp: 71, feast: 72,
  woodFloor: 73, woodFloor2: 74, barkWall: 75, barkTop: 76, leafFloor: 77, sky: 78, terrace: 79, stairs: 80,
  // `sea` looks like water, but boats and rafts can be on it.
  sea: 81, sea2: 82, sea3: 83, wetSand: 84, coralFloor: 85, coralFloor2: 86, coralWall: 87, coralTop: 88, dryMud: 89, shallow: 90, moonFloor: 91, moonFloor2: 92, moonWall: 93, moonTop: 94, cloud: 95, pine: 96,
} as const;
