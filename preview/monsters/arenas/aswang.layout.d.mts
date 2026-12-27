export interface Thing { kind: string; x: number; y: number; seed: number; solid: [number, number] | null; pass: number }
export const WORLD: { w: number; h: number }, BOUNDS: { left: number; top: number; right: number; bottom: number }, THINGS: Thing[], PASSES: number;
export const SIZE: Record<string, [number, number, number]>, PATHS: number[][][], YARDS: number[][], LAMPS: { x: number; y: number; r: number; color: number; power: number }[];
