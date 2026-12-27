declare module 'place' {
  export interface Person { name: string; about: string; lines: string[]; night: string[]; face: number; at?: [number, number]; flip?: number; busy?: number; still?: number; float?: number; small?: number; roam?: number; tempo?: number }
  export type Folk = Record<string, Person>; export type Pet = [string, number, number, number, number, number];
  export interface Tide { zones: ['low' | 'high', number, number, number, number][]; shell: number[]; safe: number[] }
  export interface Thing { kind: string; x: number; y: number; seed: number; pass: number }
  export const PEOPLE: Folk, PETS: Pet[], START: number[], SPOTS: [string, number, number][], SMOKE: number[][], SPARKS: number[][], AIR: number[], GULLS: number, RIPPLES: number[][], DRY: number[][], GLINTS: number[], GHOSTS: number[][], FALLS: number[][], CLOUDS: number[][], ROAD: number[][], DARK: boolean, BOAT: boolean, FOG: number, KEEP: string | null, SHORE: number[][], TIDE: Tide | null;
  export const PASSES: number, WORLD: { w: number; h: number }, SET: Record<string, Set<number>>, MAPS: Record<'day' | 'night', { things: Thing[]; slots: Record<string, [number, number]> }>, BLOCKED: string[], OBJECTS: [string, string, number, number, number?, number?][];
  export function inside(set: Set<number>, x: number, y: number): number;
}
