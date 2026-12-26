// Tile numbers shared by the art script and the map script.
export const COLS = 8;
export const ROWS = 12;
const names = [
  'grass', 'flowers', 'path', 'water', 'trunk', 'leaves', 'fence', 'wall',
  'roof', 'rice', 'bridge', 'door', 'counter', 'awning', 'well', 'sand',
  'palmTrunk', 'window', 'mound', 'sign', 'pot', 'dock', 'bush', 'banana',
  'palm1', 'palm2', 'palm3', 'roofL', 'roofR', 'boatL', 'boatR', 'campfire',
  'palm4', 'palm5', 'palm6', 'goods', 'forest', 'tallGrass', 'bamboo', 'bambooTop',
  'caveFloor', 'caveWall', 'caveTop', 'caveDoor', 'crystal', 'mural', 'rubble', 'rock',
  'water2', 'water3', 'grass2', 'path2', 'forest2', 'cave2', 'forestFlowers', 'riceEdge',
  'mud', 'mud2', 'bog', 'bog2', 'bog3', 'lily', 'reeds', 'mangrove',
  'marble', 'marble2', 'garden', 'silverTree', 'balete', 'palace', 'lamp', 'feast',
  'woodFloor', 'woodFloor2', 'barkWall', 'barkTop', 'leafFloor', 'sky', 'terrace', 'stairs',
  'sea', 'sea2', 'sea3', 'wetSand', 'coralFloor', 'coralFloor2', 'coralWall', 'coralTop',
  'dryMud', 'shallow', 'moonFloor', 'moonFloor2', 'moonWall', 'moonTop', // shallow: swamp water the player can walk in
  'cloud', 'pine', // the sheet is full now: add a row before adding more
];
export const T = Object.fromEntries(names.map((name, i) => [name, i + 1]));
export const SOLID = [
  'water', 'trunk', 'fence', 'wall', 'roof', 'door', 'counter', 'awning', 'well', 'palmTrunk',
  'window', 'mound', 'sign', 'pot', 'bush', 'banana', 'roofL', 'roofR', 'boatL', 'boatR',
  'campfire', 'goods', 'bamboo', 'caveWall', 'caveTop', 'crystal', 'mural', 'rock',
  'water2', 'water3', 'bog', 'bog2', 'bog3', 'mangrove',
  'silverTree', 'balete', 'palace', 'lamp', 'feast', 'barkWall', 'barkTop', 'sky', 'terrace', 'coralWall', 'coralTop', 'moonWall', 'moonTop', 'cloud', 'pine',
].map((name) => T[name]);
