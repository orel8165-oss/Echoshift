// Turns the cells of a level into bevelled panels. Shared by the game and by the light baking tool, so both agree on the light map layout.
import { Grid, M } from '../sim/types.ts';

export const LM_DENSITY = 6, LM_WIDTH = 1024;
/** One flat rectangle of wall, floor or ceiling, with its place in the light map. */
export interface Chart { n: number; s: 1 | -1; u: number; v: number; d: number; u0: number; v0: number; w: number; h: number; lx: number; ly: number; lw: number; lh: number }
export const faceKey = (g: Grid, x: number, y: number, z: number, n: number, s: number) => ((x - g.ox) + g.nx * ((y - g.oy) + g.ny * (z - g.oz))) * 6 + n * 2 + (s > 0 ? 1 : 0);

/** Faces between a solid cell and air (or glass), merged to large rectangles. `map` leads from a face to its chart. */
export function charts(g: Grid): { list: Chart[]; map: Int32Array; height: number } {
  const list: Chart[] = [], map = new Int32Array(g.data.length * 6).fill(-1), o = [g.ox, g.oy, g.oz], size = [g.nx, g.ny, g.nz];
  const open = (m: number) => m === M.AIR || m === M.GLASS, at = (c: number[]) => g.get(c[0], c[1], c[2]);
  for (let n = 0; n < 3; n++) for (const s of [1, -1] as const) {
    const u = (n + 1) % 3, v = (n + 2) % 3;
    for (let d = o[n]; d < o[n] + size[n]; d++) {
      const done = new Set<number>(), face = (a: number, b: number) => {
        if (a >= o[u] + size[u] || b >= o[v] + size[v]) return false; const c = [0, 0, 0]; c[n] = d; c[u] = a; c[v] = b; const m = at(c); if (open(m)) return false; c[n] += s; return open(at(c)) && !done.has(a * 4096 + b);
      };
      for (let b = o[v]; b < o[v] + size[v]; b++) for (let a = o[u]; a < o[u] + size[u]; a++) if (face(a, b)) {
        let w = 1, h = 1; while (w < 40 && face(a + w, b)) w++;
        grow: while (h < 40) { for (let i = 0; i < w; i++) if (!face(a + i, b + h)) break grow; h++; }
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { done.add((a + i) * 4096 + b + j); const c = [0, 0, 0]; c[n] = d; c[u] = a + i; c[v] = b + j; map[faceKey(g, c[0], c[1], c[2], n, s)] = list.length; }
        list.push({ n, s, u, v, d: s > 0 ? d + 1 : d, u0: a, v0: b, w, h, lx: 0, ly: 0, lw: w * LM_DENSITY + 1, lh: h * LM_DENSITY + 1 });
      }
    }
  }
  const order = [...list].sort((a, b) => b.lh - a.lh); let x = 0, y = 0, row = 0;
  for (const c of order) { if (x + c.lw > LM_WIDTH) { x = 0; y += row; row = 0; } c.lx = x; c.ly = y; x += c.lw; row = Math.max(row, c.lh); }
  return { list, map, height: y + row };
}

/** Surface kinds known to the shader. */
export const S = { WALL: 0, FLOOR: 1, DARK: 2, LIGHT: 3, TRIM: 4, GRATE: 5, WARM: 6, RUBBER: 7, TECH: 8 } as const;
export interface PanelMesh { pos: Float32Array; nor: Int8Array; lm: Float32Array; mask: Uint8Array; index: Uint32Array }

/** `coarse` gives the same panels with fewer corners, for reflections and weak phones. */
export function panelMesh(g: Grid, coarse = false): PanelMesh & { height: number } {
  const { list, height } = charts(g), pos: number[] = [], nor: number[] = [], lm: number[] = [], mask: number[] = [], idx: number[] = [];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const c of list) {
    const N = [0, 0, 0], ax = [0, 0, 0]; N[c.n] = c.s;
    // (a, b) run along the plane and k is the height above it
    const vert = (a: number, b: number, k: number, na: number, nb: number, nk: number, edge: number, cav: number, mat: number, r: number) => {
      ax[c.u] = a; ax[c.v] = b; ax[c.n] = c.d + k * c.s; pos.push(ax[0], ax[1], ax[2]);
      const l = Math.hypot(na, nb, nk) || 1, t = [0, 0, 0]; t[c.u] = na / l; t[c.v] = nb / l; t[c.n] = (nk / l) * c.s; nor.push(t[0] * 127, t[1] * 127, t[2] * 127, 0);
      const fx = Math.max(0, Math.min(c.w, a - c.u0)), fy = Math.max(0, Math.min(c.h, b - c.v0));
      lm.push((c.lx + 0.5 + fx * LM_DENSITY) / LM_WIDTH, (c.ly + 0.5 + fy * LM_DENSITY) / height); mask.push(edge * 255, cav * 255, mat, r * 255); return pos.length / 3 - 1;
    };
    const quad = (a: number, b: number, d: number, e: number) => { if (c.s > 0) idx.push(a, b, d, a, d, e); else idx.push(a, d, b, a, e, d); };
    /** A rounded slab made of rings: each profile step is [inset, height, tilt, edge, cavity, material]. */
    type Step = [number, number, number, number, number, number];
    const slab = (a0: number, b0: number, a1: number, b1: number, rad: number, prof: Step[], r: number, cap = true) => {
      const seg = coarse ? 1 : 3; let prev: number[] | null = null; if (coarse && prof.length > 6) prof = prof.filter((_p, i) => i === 0 || i === prof.length - 1 || i % 2 === 1);
      for (const [ins, k, tilt, edge, cav, mat] of prof) {
        const ring: number[] = [], R = Math.max(0.002, rad - ins * 0.5), corners = [[a1 - ins - R, b1 - ins - R, 0], [a0 + ins + R, b1 - ins - R, 1], [a0 + ins + R, b0 + ins + R, 2], [a1 - ins - R, b0 + ins + R, 3]];
        const sharp = ins === 0;
        for (const [ca, cb, q] of corners) for (let i = 0; i <= seg; i++) {
          const t = (q + i / seg) * Math.PI / 2, x = Math.cos(t), y = Math.sin(t);
          if (sharp) ring.push(vert(q === 0 || q === 3 ? a1 : a0, q < 2 ? b1 : b0, k, x * tilt, y * tilt, 1 - tilt * 0.9, edge, cav, mat, r)); else ring.push(vert(ca + x * R, cb + y * R, k, x * tilt, y * tilt, 1 - tilt * 0.9, edge, cav, mat, r));
        }
        if (prev) for (let i = 0; i < ring.length; i++) { const j = (i + 1) % ring.length; quad(prev[i], prev[j], ring[j], ring[i]); }
        prev = ring;
      }
      if (cap && prev) { const last = prof[prof.length - 1], m = vert((a0 + a1) / 2, (b0 + b1) / 2, last[1], 0, 0, 1, 0, 0, last[5], r); for (let i = 0; i < prev.length; i++) { const j = (i + 1) % prev.length; if (c.s > 0) idx.push(m, prev[i], prev[j]); else idx.push(m, prev[j], prev[i]); } }
    };
    const plain = (m: number): Step[] => [[0, -0.05, 0.9, 0, 1, m], [0.008, -0.03, 1, 0.2, 0.8, m], [0.011, -0.012, 0.9, 1, 0.25, m], [0.018, -0.003, 0.5, 1, 0, m], [0.03, 0, 0.08, 0.75, 0, m], [0.075, 0, 0, 0.25, 0, m], [0.2, 0, 0, 0, 0, m]];
    const bolt = (a: number, b: number, rr: number, m: number, r: number) => coarse ? undefined : slab(a - rr, b - rr, a + rr, b + rr, rr * 0.99, [[0.001, 0, 1, 0, 1, m], [0.002, rr * 0.35, 0.8, 1, 0, m], [rr * 0.25, rr * 0.5, 0.3, 0.8, 0, m], [rr * 0.5, rr * 0.5, 0, 0.3, 0, m], [rr * 0.52, rr * 0.3, 0.5, 0, 0.9, m]], r);
    const cell = (a: number, b: number) => { const q = [0, 0, 0]; q[c.n] = c.s > 0 ? c.d - 1 : c.d; q[c.u] = a; q[c.v] = b; return g.get(q[0], q[1], q[2]); };
    const used = new Uint8Array(c.w * c.h);
    for (let b = c.v0; b < c.v0 + c.h; b++) for (let a = c.u0; a < c.u0 + c.w; a++) {
      const at = (i: number, j: number) => (i - c.u0) + (j - c.v0) * c.w; if (used[at(a, b)]) continue; const m = cell(a, b);
      // panels are two cells wide where the level allows it, lined up with the world so that neighbouring walls match
      const free = (i: number, j: number) => i < c.u0 + c.w && j < c.v0 + c.h && !used[at(i, j)] && cell(i, j) === m, even = (q: number) => ((q % 2) + 2) % 2 === 0;
      const w = even(a) && free(a + 1, b) ? 2 : 1, h = even(b) && free(a, b + 1) && (w === 1 || free(a + 1, b + 1)) ? 2 : 1;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) used[at(a + i, b + j)] = 1;
      const r = rnd(), q = rnd(), a1 = a + w, b1 = b + h, floor = c.n === 1 && c.s > 0, mat = m === M.DARK ? S.DARK : m === M.GRATE ? S.GRATE : floor ? S.FLOOR : S.WALL;
      if (m === M.LIGHT || m === M.WARM) {
        const e = m === M.LIGHT ? S.LIGHT : S.WARM;
        slab(a, b, a1, b1, 0.04, [[0, -0.05, 0.9, 0, 1, S.DARK], [0.012, -0.012, 0.9, 1, 0.2, S.DARK], [0.03, 0, 0.2, 0.8, 0, S.DARK], [0.1, 0, 0, 0.7, 0, S.DARK], [0.108, -0.008, 0.8, 1, 0.2, S.DARK], [0.115, -0.05, 0.9, 0, 0.9, S.DARK], [0.12, -0.05, 0, 0, 0, e], [0.3, -0.045, 0, 0, 0, e]], r); continue;
      }
      if (mat === S.WALL && w * h === 4 && q < 0.16) { // split in two
        if (q < 0.08) { slab(a, b, a + 1, b1, 0.03, plain(mat), r); slab(a + 1, b, a1, b1, 0.03, plain(mat), q * 9); } else { slab(a, b, a1, b + 1, 0.03, plain(mat), r); slab(a, b + 1, a1, b1, 0.03, plain(mat), q * 5); } continue;
      }
      if (mat === S.DARK && !floor) {
        const p = plain(mat); p.pop();
        if (w * h === 4 && q < 0.3) { // a vent with slats
          slab(a, b, a1, b1, 0.05, [...p, [0.24, 0, 0, 0.7, 0, mat], [0.25, -0.01, 0.8, 1, 0.3, mat], [0.26, -0.05, 0.9, 0, 1, mat], [0.3, -0.05, 0, 0, 1, mat]], r);
          for (let i = 0; i < 9; i++) { const y = b + 0.32 + i * 0.155; slab(a + 0.3, y, a1 - 0.3, y + 0.11, 0.02, [[0.001, -0.05, 1, 0, 1, mat], [0.006, -0.006, 0.9, 0.9, 0.2, mat], [0.02, 0.006, 0.4, 1, 0, mat], [0.04, 0.008, 0, 0.3, 0, mat]], r); }
        } else if (q < 0.72) { // a raised inner plate
          const i0 = w * h === 4 ? 0.26 : 0.18; slab(a, b, a1, b1, 0.05, [...p, [i0 - 0.02, 0, 0, 0.1, 0.5, mat], [i0, 0.002, 0.9, 0.3, 0.7, mat], [i0 + 0.008, 0.018, 0.8, 1, 0, mat], [i0 + 0.03, 0.024, 0.2, 0.8, 0, mat], [i0 + 0.08, 0.024, 0, 0.2, 0, mat], [i0 + 0.15, 0.024, 0, 0, 0, mat]], r);
        } else slab(a, b, a1, b1, 0.05, plain(mat), r);
        for (const [x, y] of [[a + 0.12, b + 0.12], [a1 - 0.12, b + 0.12], [a + 0.12, b1 - 0.12], [a1 - 0.12, b1 - 0.12]]) bolt(x, y, 0.028, S.TRIM, r);
        continue;
      }
      slab(a, b, a1, b1, 0.04, plain(mat), r);
      if (mat === S.WALL && w * h === 4 && q > 0.93) for (const [x, y] of [[a + 0.14, b + 0.14], [a1 - 0.14, b + 0.14], [a + 0.14, b1 - 0.14], [a1 - 0.14, b1 - 0.14]]) bolt(x, y, 0.022, S.TRIM, r);
    }
    // metal trim along outward corners, added once for each pair of faces
    for (const [e, f, along] of [[c.u, c.v, c.h], [c.v, c.u, c.w]] as [number, number, number][]) for (const side of [-1, 1]) {
      if (c.n > e) continue;
      const fixed = e === c.u ? (side > 0 ? c.u0 + c.w : c.u0) : (side > 0 ? c.v0 + c.h : c.v0), from = f === c.v ? c.v0 : c.u0;
      let run = -1;
      for (let i = 0; i <= along; i++) {
        let out = false; if (i < along) { const q = [0, 0, 0]; q[c.n] = c.s > 0 ? c.d - 1 : c.d; q[e] = side > 0 ? fixed : fixed - 1; q[f] = from + i; out = g.get(q[0], q[1], q[2]) === M.AIR; q[c.n] += c.s; out = out && g.get(q[0], q[1], q[2]) === M.AIR; }
        if (out && run < 0) run = i;
        if (!out && run >= 0) {
          // a quarter-round bar
          const len0 = from + run, len1 = from + i, prof = [[-0.07, 0.0], [-0.066, 0.01], [-0.02, 0.012], [-0.004, 0.009], [0.006, 0.003], [0.011, -0.006], [0.012, -0.02], [0.01, -0.066], [0, -0.07]], tilt = [[-1, 1], [-0.3, 1], [0, 1], [0.3, 1], [1, 1], [1, 0.3], [1, 0], [1, -0.3], [1, -1]];
          const cuts = Math.max(1, Math.round((len1 - len0) / 2));
          for (let k = 0; k < cuts; k++) {
            const p0 = len0 + ((len1 - len0) * k) / cuts + 0.004, p1 = len0 + ((len1 - len0) * (k + 1)) / cuts - 0.004, r = rnd(); let pv: number[] | null = null;
            prof.forEach(([o, kk], j) => {
              const ed = j > 1 && j < 7 ? 1 : 0.5, mk = (q: number) => { const a = e === c.u ? fixed + o * side : q, b = e === c.u ? q : fixed + o * side, t = tilt[j]; return vert(a, b, kk, e === c.u ? t[0] * side : 0, e === c.u ? 0 : t[0] * side, t[1], ed, 0, S.TRIM, r); };
              const cur = [mk(p0), mk(p1)]; if (pv) { const flip = (e === c.u) === side > 0; if (flip) quad(pv[0], cur[0], cur[1], pv[1]); else quad(pv[0], pv[1], cur[1], cur[0]); } pv = cur;
            });
          }
          run = -1;
        }
      }
    }
  }
  return { pos: new Float32Array(pos), nor: new Int8Array(nor), lm: new Float32Array(lm), mask: new Uint8Array(mask), index: new Uint32Array(idx), height };
}
