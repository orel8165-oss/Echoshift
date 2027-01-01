import { Grid, M, type Box, type Cond, type EntityDef, type Gadget, type LevelDef, type V3 } from './types.ts';

// Forward is -z. A floor at y = 0 means that the cell below it, y = -1, is solid.
type Op = [Box, number];
export class Build {
  ops: Op[] = []; paints: Op[] = []; ents: EntityDef[] = []; goos: Box[] = []; shafts: Box[] = []; exitBox!: Box; start!: { p: V3; yaw: number };
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Box { return { x0, x1, y0, y1, z0, z1 }; }
  air(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) { this.ops.push([this.box(x0, x1, y0, y1, z0, z1), M.AIR]); return this; }
  fill(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: number = M.WHITE) { this.ops.push([this.box(x0, x1, y0, y1, z0, z1), m]); return this; }
  /** Changes the material of solid cells only. */
  paint(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: number) { this.paints.push([this.box(x0, x1, y0, y1, z0, z1), m]); return this; }
  /** A pit with goo, 4 deep. */
  pit(x0: number, x1: number, z0: number, z1: number) {
    this.air(x0, x1, -4, 0, z0, z1); this.paint(x0 - 1, x1 + 1, -5, -1, z0 - 1, z1 + 1, M.DARK);
    this.goos.push(this.box(x0, x1, -4, -3, z0, z1)); return this;
  }
  /** A ceiling light with a shaft of dusty light below it. */
  light(x0: number, x1: number, z0: number, z1: number, ceil: number, floor = 0) {
    this.paint(x0, x1, ceil, ceil + 1, z0, z1, M.LIGHT); this.shafts.push(this.box(x0, x1, floor, ceil, z0, z1)); return this;
  }
  /** A vertical light strip set in a wall. */
  strip(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m: number = M.LIGHT) { return this.paint(x0, x1, y0, y1, z0, z1, m); }
  /** A plain chamber: w wide, h high, d deep, with its lights, its dark bands, and the way in at x. Entities and pits come on top. */
  hall(w: number, h: number, d: number, o: { ent?: number; win?: 'e' | 'w' | ''; at?: [number, number]; style?: number; lights?: boolean } = {}) {
    this.air(0, w, 0, h, 0, d).entry(o.ent ?? Math.round(w / 2), d); const n = Math.max(1, Math.round(d / 9)), st = o.style ?? 0;
    if (o.lights !== false) for (let i = 0; i < n; i++) { const z = Math.round(((i + 0.5) * d) / n); if (w >= 12) this.light(Math.round(w / 4) - 1, Math.round(w / 4) + 1, z - 2, z + 2, h).light(Math.round((w * 3) / 4) - 1, Math.round((w * 3) / 4) + 1, z - 2, z + 2, h); else this.light(Math.round(w / 2) - 2, Math.round(w / 2) + 2, z - 1, z + 1, h); }
    if (st !== 2) this.paint(-1, 0, 0, 1, 0, d, M.DARK).paint(w, w + 1, 0, 1, 0, d, M.DARK);
    if (st === 1 || st === 2) for (let z = 4; z < d - 2; z += 7) this.paint(-1, 0, 0, h, z, z + 1, M.DARK).paint(w, w + 1, 0, h, z, z + 1, M.DARK);
    if (st === 3) this.paint(-1, 0, h - 2, h, 0, d, M.DARK).paint(w, w + 1, h - 2, h, 0, d, M.DARK).paint(0, w, h - 1, h, -1, 0, M.DARK);
    if (st === 4) this.paint(-1, 0, 2, 3, 0, d, M.LIGHT).paint(w, w + 1, 2, 3, 0, d, M.LIGHT).paint(-1, 0, 3, h, 0, d, M.DARK).paint(w, w + 1, 3, h, 0, d, M.DARK);
    if (o.win) { const [a, c] = o.at ?? [Math.max(1, Math.round(d / 2) - 3), Math.round(d / 2) + 3]; this.office(o.win, o.win === 'e' ? w : 0, Math.min(h - 3, Math.max(3, h - 5)), a, c); }
    return this;
  }
  /** A side room behind a door in the wall that faces x. The opening is centred on z. */
  side(x: number, dir: 1 | -1, z: number, len: number, half: number, id: string, on: Cond) {
    const a = dir > 0 ? x + 1 : x - 1 - len, c = a + len, g = dir > 0 ? x : x - 1; this.air(a, c, 0, 4, z - half, z + half).air(g, g + 1, 0, 3, z - 1, z + 1).paint(a - 1, c + 1, 0, 5, z - half - 1, z + half + 1, M.DARK);
    const m = Math.floor((a + c) / 2); this.paint(m - 1, m + 1, 4, 5, z - 1, z + 1, M.LIGHT); return this.add({ t: 'door', id, p: [g + 0.5, 0, z], axis: 'x', on });
  }
  say: { box: Box; he: string; en: string }[] = []; checks: Box[] = []; shadow?: { delay: number; box: Box }; mute?: Box; merge?: Box; figures: [number, number, number, number][] = [];
  add(e: EntityDef) { this.ents.push(e); return this; }
  /** The arrival room, behind the south wall whose inner face is at z. */
  entry(x: number, z: number, y = 0) {
    this.air(x - 2, x + 2, y, y + 4, z + 1, z + 6).air(x - 1, x + 1, y, y + 3, z, z + 1);
    this.paint(x - 3, x + 3, y, y + 5, z + 1, z + 7, M.DARK).paint(x - 1, x + 1, y + 4, y + 5, z + 2, z + 4, M.LIGHT);
    this.start = { p: [x, y, z + 3.5], yaw: 0 }; return this;
  }
  /** The exit door and the room behind it, in the wall at (x, z) facing `side`. */
  exit(side: 'n' | 'e', x: number, z: number, y: number, on: Cond) {
    if (side === 'n') {
      this.air(x - 1, x + 1, y, y + 3, z - 1, z).air(x - 2, x + 2, y, y + 4, z - 6, z - 1).paint(x - 3, x + 3, y, y + 5, z - 7, z - 1, M.DARK).paint(x - 1, x + 1, y + 4, y + 5, z - 5, z - 3, M.LIGHT);
      this.ents.push({ t: 'door', id: 'exit', p: [x, y, z - 0.5], axis: 'z', on, exit: true }); this.exitBox = this.box(x - 2, x + 2, y, y + 4, z - 6, z - 2.6);
    } else {
      this.air(x, x + 1, y, y + 3, z - 1, z + 1).air(x + 1, x + 6, y, y + 4, z - 2, z + 2).paint(x + 1, x + 7, y, y + 5, z - 3, z + 3, M.DARK).paint(x + 3, x + 5, y + 4, y + 5, z - 1, z + 1, M.LIGHT);
      this.ents.push({ t: 'door', id: 'exit', p: [x + 0.5, y, z], axis: 'x', on, exit: true }); this.exitBox = this.box(x + 2.6, x + 6, y, y + 4, z - 2, z + 2);
    }
    return this;
  }
  /** An observation window high in a wall: glass, and a lit office behind it. Gives x-side windows only. */
  office(side: 'e' | 'w', x: number, y: number, z0: number, z1: number) {
    const a = side === 'e' ? x + 1 : x - 4, b = side === 'e' ? x + 4 : x - 1, g = side === 'e' ? x : x - 1;
    this.air(a, b, y, y + 2, z0, z1).fill(g, g + 1, y, y + 2, z0, z1, M.GLASS).paint(a - 1, b + 1, y - 1, y + 3, z0 - 1, z1 + 1, M.DARK);
    this.paint(a, b, y + 2, y + 3, z0 + 1, z1 - 1, M.WARM); return this;
  }
  /** Darker lower band and corner posts that break up the white walls. */
  grid(): Grid {
    let b = { x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9 };
    for (const [o, m] of this.ops) if (m === M.AIR) b = { x0: Math.min(b.x0, o.x0), y0: Math.min(b.y0, o.y0), z0: Math.min(b.z0, o.z0), x1: Math.max(b.x1, o.x1), y1: Math.max(b.y1, o.y1), z1: Math.max(b.z1, o.z1) };
    const g = new Grid(b.x1 - b.x0 + 2, b.y1 - b.y0 + 2, b.z1 - b.z0 + 2, b.x0 - 1, b.y0 - 1, b.z0 - 1);
    const each = (o: Box, f: (x: number, y: number, z: number) => void) => {
      for (let z = Math.max(o.z0, g.oz); z < Math.min(o.z1, g.oz + g.nz); z++) for (let y = Math.max(o.y0, g.oy); y < Math.min(o.y1, g.oy + g.ny); y++) for (let x = Math.max(o.x0, g.ox); x < Math.min(o.x1, g.ox + g.nx); x++) f(x, y, z);
    };
    for (const [o, m] of this.ops) each(o, (x, y, z) => g.set(x, y, z, m));
    for (const [o, m] of this.paints) each(o, (x, y, z) => { const c = g.get(x, y, z); if (c !== M.AIR && c !== M.GLASS) g.set(x, y, z, m); });
    return g;
  }
}

export interface Meta { he: string; en: string; gadgets: Gadget[]; talk: [string, string][]; hint: [string, string] }
const metas: Meta[] = [], makers: ((b: Build) => void)[] = [];
/** Registers chamber number n, counted from 1. */
export const level = (n: number, meta: Meta, make: (b: Build) => void) => { metas[n - 1] = meta; makers[n - 1] = make; };
export const G1: Gadget[] = ['rec'], GF: Gadget[] = ['rec', 'freeze'], GS: Gadget[] = ['rec', 'freeze', 'swap'], GT: Gadget[] = ['rec', 'freeze', 'swap', 'slow'], GA: Gadget[] = ['rec', 'freeze', 'swap', 'slow', 'track2'];
export const registry = { metas, makers };
