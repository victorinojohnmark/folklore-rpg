/** The painted places where fights happen. Each one is bigger than the screen. */
export type FightPlaceId = 'barrio' | 'path' | 'burrow' | 'coast' | 'marsh' | 'beach' | 'shrine' | 'balete' | 'palace' | 'river' | 'roots' | 'sky';

/** The colors when the floor breaks. `rubble`: pieces that fly up. `crack`: the hole, inside it, its broken side, its lit edge. */
interface Floor { rubble: number[]; crack: [string, string, string, string] }
const EARTH: Floor['crack'] = ['#1c1410', '#33241a', '#5a4028', '#c8b482'], CAVE: Floor['crack'] = ['#0c0812', '#1a1220', '#30243a', '#8a7490'], MUD: Floor['crack'] = ['#0e1614', '#1c2a24', '#33453a', '#6a8a70'];
const SOIL = [0x7a5838, 0x4e3824, 0xa08050, 0x5a7c34], WET = [0xe6fbff, 0x7cd0f0, 0x2f88c8];
export const FLOORS: Record<FightPlaceId, Floor> = {
  barrio: { rubble: SOIL, crack: EARTH },
  path: { rubble: [0x68645e, 0x3e3c46, 0xa09a82, 0x4f6654], crack: EARTH },
  burrow: { rubble: [0x6e4c48, 0x422c38, 0xa87c60], crack: CAVE },
  coast: { rubble: [0x947c68, 0x5c4c50, 0xd0b88c], crack: EARTH },
  marsh: { rubble: [0x5a4634, 0x3c2e26, 0x7c6448], crack: MUD },
  beach: { rubble: [0xb89c78, 0x7c6460, 0xecd8a4], crack: EARTH },
  shrine: { rubble: [0x6a6480, 0x4a4460, 0x8c86a0], crack: CAVE },
  balete: { rubble: [0x7a5440, 0x4a3030, 0xb48a5c], crack: ['#120806', '#1e0f0a', '#38200f', '#8a5630'] },
  palace: { rubble: [0x84aebc, 0x486898, 0xdcf4dc], crack: ['#0a1824', '#142a3a', '#244256', '#8cb4c8'] },
  river: { rubble: SOIL, crack: MUD },
  roots: { rubble: WET, crack: MUD },
  sky: { rubble: [0x8c98c0, 0x5a6490, 0xc4cce8], crack: ['#0e1230', '#1a2048', '#2c3468', '#a0acdc'] },
};
