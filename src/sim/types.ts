export type V3 = [number, number, number];
export interface Box { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number }
/** What a solid cell is made of. Zero is air. */
export const M = { AIR: 0, WHITE: 1, DARK: 2, GLASS: 3, LIGHT: 4, GRATE: 5, WARM: 6, TECH: 7 } as const;
export type Gadget = 'rec' | 'freeze' | 'swap' | 'slow' | 'track2';
/** A signal name, `!name` for its opposite, or a list that must all hold. */
export type Cond = string | string[];
export type EntityDef =
  | { t: 'plate'; id: string; p: V3; up?: 1 | -1 }
  | { t: 'button'; id: string; p: V3; time: number }
  | { t: 'door'; id: string; p: V3; axis: 'x' | 'z'; on: Cond; exit?: boolean }
  | { t: 'cube'; id: string; p: V3; prism?: boolean }
  | { t: 'laser'; id: string; p: V3; d: V3 }
  | { t: 'receiver'; id: string; p: V3; d: V3 }
  | { t: 'bridge'; id: string; p: V3; d: V3; on: Cond }
  | { t: 'lift'; id: string; p: V3; to: V3; speed: number; on: Cond }
  | { t: 'pad'; id: string; p: V3; v: V3 }
  | { t: 'flip'; id: string; p: V3; up: 1 | -1 }
  /** A cleaning field, w wide and h high. Echoes end in it and cubes go back to where they started. */
  | { t: 'field'; id: string; p: V3; axis: 'x' | 'z'; w: number; h: number };
export interface LevelDef {
  id: number; he: string; en: string;
  start: { p: V3; yaw: number };
  gadgets: Gadget[];
  entities: EntityDef[];
  goo: Box[];
  exit: Box;
  /** Light shafts, as boxes that start at a ceiling light. */
  shafts: Box[];
  talk: { he: string; en: string }[];
  hint: { he: string; en: string };
  /** Lines spoken when the player first gets somewhere. */
  say: { box: Box; he: string; en: string }[];
  /** Places the player comes back to after a fall. */
  checks: Box[];
  /** From this box on, the player is followed by a copy that does the same, `delay` seconds later. */
  shadow?: { delay: number; box: Box };
  /** In this box the copy does no harm: the two become one, and the signal 'merge' stays on. */
  merge?: Box;
  /** In this box the recorder does not work. */
  mute?: Box;
  /** Echoes that only stand and watch: x, y, z, yaw. */
  figures: [number, number, number, number][];
}
export class Grid {
  data: Uint8Array; nx: number; ny: number; nz: number; ox: number; oy: number; oz: number;
  constructor(nx: number, ny: number, nz: number, ox: number, oy: number, oz: number) {
    this.nx = nx; this.ny = ny; this.nz = nz; this.ox = ox; this.oy = oy; this.oz = oz;
    this.data = new Uint8Array(nx * ny * nz).fill(M.WHITE);
  }
  /** Takes world cells. Everything outside is solid. */
  get(x: number, y: number, z: number): number {
    x -= this.ox; y -= this.oy; z -= this.oz;
    if (x < 0 || y < 0 || z < 0 || x >= this.nx || y >= this.ny || z >= this.nz) return M.WHITE;
    return this.data[x + this.nx * (y + this.ny * z)];
  }
  set(x: number, y: number, z: number, m: number) {
    this.data[x - this.ox + this.nx * (y - this.oy + this.ny * (z - this.oz))] = m;
  }
}
export interface Input {
  f: number; s: number; yaw: number; pitch: number;
  jump?: boolean; use?: boolean; rec?: boolean; play?: boolean; freeze?: boolean; swap?: boolean; slow?: boolean; track?: boolean;
}
