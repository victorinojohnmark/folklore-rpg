export interface Kind { box: [number, number, number]; shade: number; half?: number; sway?: number; light?: [number, number, number, string, number?][] }
export const KIND: Record<string, Kind>;
