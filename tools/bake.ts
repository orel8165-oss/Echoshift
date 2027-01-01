// Bakes the light of every chamber: a light map for the panels and a grid of light probes for everything that moves.
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { Worker, isMainThread, workerData } from 'node:worker_threads';
import { buildLevel, LEVEL_COUNT } from '../src/sim/levels.ts';
import { MOODS } from '../src/sim/moods.ts';
import { Grid, M } from '../src/sim/types.ts';
import { charts, faceKey, LM_DENSITY, LM_WIDTH, type Chart } from '../src/render/panels.ts';

const RANGE = 8, GOO = 200, OUT = new URL('../public/bake/', import.meta.url);
function bake(i: number, rays: number) {
  const { def, grid: src } = buildLevel(i), mood = MOODS[i], { list, map, height } = charts(src);
  const g = new Grid(src.nx, src.ny, src.nz, src.ox, src.oy, src.oz); g.data.set(src.data);
  for (const b of def.goo) for (let z = b.z0; z < b.z1; z++) for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) if (!g.get(x, y, z)) g.set(x, y, z, GOO);
  const emit = (m: number): number[] => m === M.LIGHT ? mood.light.map((c) => c * 6) : m === M.WARM ? [5, 3.1, 1.4] : m === GOO ? [0.06, 0.11, 0.02] : [0, 0, 0];
  const albedo = (m: number): number[] => m === M.WHITE ? [0.66, 0.66, 0.64] : m === M.DARK ? [0.13, 0.135, 0.145] : m === GOO ? [0.03, 0.05, 0.02] : [0.3, 0.3, 0.3];
  const E = [0, 1, 2, 3, 4, 5, 6, 7, 200].reduce((a, m) => (a[m] = emit(m), a), [] as number[][]), A = [0, 1, 2, 3, 4, 5, 6, 7, 200].reduce((a, m) => (a[m] = albedo(m), a), [] as number[][]);
  const W = LM_WIDTH; let prev = new Float32Array(W * height * 3), cur = new Float32Array(W * height * 3); const out = [0, 0, 0];
  const trace = (px: number, py: number, pz: number, dx: number, dy: number, dz: number) => {
    let x = Math.floor(px), y = Math.floor(py), z = Math.floor(pz); const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1, ix = Math.abs(1 / (dx || 1e-9)), iy = Math.abs(1 / (dy || 1e-9)), iz = Math.abs(1 / (dz || 1e-9));
    let tx = (sx > 0 ? x + 1 - px : px - x) * ix, ty = (sy > 0 ? y + 1 - py : py - y) * iy, tz = (sz > 0 ? z + 1 - pz : pz - z) * iz, t = 0, n = 0, tint = 1;
    for (let k = 0; k < 160; k++) {
      if (tx < ty && tx < tz) { t = tx; tx += ix; x += sx; n = 0; } else if (ty < tz) { t = ty; ty += iy; y += sy; n = 1; } else { t = tz; tz += iz; z += sz; n = 2; }
      const m = g.get(x, y, z); if (m === M.AIR) continue; if (m === M.GLASS) { tint *= 0.9; continue; }
      const e = E[m]; out[0] = e[0] * tint; out[1] = e[1] * tint; out[2] = e[2] * tint; if (m === GOO || m === M.LIGHT || m === M.WARM) return;
      const s = n === 0 ? -sx : n === 1 ? -sy : -sz; if (x < g.ox || y < g.oy || z < g.oz || x >= g.ox + g.nx || y >= g.oy + g.ny || z >= g.oz + g.nz) return;
      const c = list[map[faceKey(g, x, y, z, n, s)]]; if (!c) return; const h = [px + dx * t, py + dy * t, pz + dz * t];
      const a = Math.max(0, Math.min(c.lw - 1, Math.round((h[c.u] - c.u0) * LM_DENSITY))), b = Math.max(0, Math.min(c.lh - 1, Math.round((h[c.v] - c.v0) * LM_DENSITY))), q = (c.lx + a + (c.ly + b) * W) * 3, al = A[m];
      for (let j = 0; j < 3; j++) out[j] += al[j] * prev[q + j] * tint * 0.3183; return;
    }
    out[0] = out[1] = out[2] = 0;
  };
  const texel = (c: Chart, a: number, b: number, N: number, into: Float32Array) => {
    const p = [0, 0, 0], ins = 0.07; p[c.n] = c.d + c.s * 0.02; p[c.u] = c.u0 + Math.max(ins, Math.min(c.w - ins, a / LM_DENSITY)); p[c.v] = c.v0 + Math.max(ins, Math.min(c.h - ins, b / LM_DENSITY));
    const q = (c.lx + a + (c.ly + b) * W) * 3; let r = 0, gg = 0, bl = 0; const rot = Math.random(), rot2 = Math.random(), d = [0, 0, 0];
    for (let k = 0; k < N; k++) { const u = (k + rot) / N, v = (k * 0.618034 + rot2) % 1, rr = Math.sqrt(u), ph = v * 6.28318; d[c.u] = rr * Math.cos(ph); d[c.v] = rr * Math.sin(ph); d[c.n] = Math.sqrt(1 - u) * c.s; trace(p[0], p[1], p[2], d[0], d[1], d[2]); r += out[0]; gg += out[1]; bl += out[2]; }
    into[q] = (r / N) * Math.PI; into[q + 1] = (gg / N) * Math.PI; into[q + 2] = (bl / N) * Math.PI;
  };
  for (const N of [rays >> 3, rays >> 3, rays >> 2, rays >> 2, rays]) { for (const c of list) for (let b = 0; b < c.lh; b++) for (let a = 0; a < c.lw; a++) texel(c, a, b, N, cur); [prev, cur] = [cur, prev]; }
  // soften the noise inside each chart
  cur.set(prev); for (const c of list) for (let b = 0; b < c.lh; b++) for (let a = 0; a < c.lw; a++) for (let j = 0; j < 3; j++) { let s = 0, w = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const aa = a + x, bb = b + y; if (aa < 0 || bb < 0 || aa >= c.lw || bb >= c.lh) continue; const k = (x ? 1 : 2) * (y ? 1 : 2); s += prev[(c.lx + aa + (c.ly + bb) * W) * 3 + j] * k; w += k; } cur[(c.lx + a + (c.ly + b) * W) * 3 + j] = s / w; }
  // the brightness of the floor decides the exposure of the whole chamber
  const fl: number[] = []; for (const c of list) if (c.n === 1 && c.s > 0 && c.d >= 0) for (let b = 0; b < c.lh; b += 2) for (let a = 0; a < c.lw; a += 2) fl.push(cur[(c.lx + a + (c.ly + b) * W) * 3 + 1]); fl.sort((a, b) => a - b); const scale = (1.5 * mood.level) / fl[fl.length >> 1];
  const enc = (x: number) => Math.round(Math.sqrt(Math.min(1, Math.max(0, x / RANGE))) * 255), lm = new Uint8Array(W * height * 3); for (let k = 0; k < lm.length; k++) lm[k] = enc(cur[k] * scale);
  // probes, one in the middle of each cell: average light, and the direction it mostly comes from
  const n = g.data.length, L0 = new Float32Array(n * 3), L1 = new Float32Array(n * 3), have = new Uint8Array(n), N = rays >> 1;
  for (let k = 0; k < n; k++) if (src.data[k] === M.AIR) {
    const x = g.ox + (k % g.nx) + 0.5, y = g.oy + (Math.floor(k / g.nx) % g.ny) + 0.5, z = g.oz + Math.floor(k / (g.nx * g.ny)) + 0.5; let r = 0, gg = 0, b = 0, ax = 0, ay = 0, az = 0;
    for (let q = 0; q < N; q++) { const u = 1 - (2 * (q + 0.5)) / N, ph = q * 2.399963, s = Math.sqrt(1 - u * u), dx = s * Math.cos(ph), dz = s * Math.sin(ph); trace(x, y, z, dx, u, dz); r += out[0]; gg += out[1]; b += out[2]; const l = out[0] * 0.3 + out[1] * 0.6 + out[2] * 0.1; ax += dx * l; ay += u * l; az += dz * l; }
    const lum = r * 0.3 + gg * 0.6 + b * 0.1 + 1e-6, f = (Math.PI * scale) / N; L0.set([r * f, gg * f, b * f], k * 3); L1.set([ax / lum, ay / lum, az / lum], k * 3); have[k] = 1;
  }
  for (let pass = 0; pass < 2; pass++) { const was = have.slice(); for (let k = 0; k < n; k++) if (!was[k]) { let c = 0; const s = [0, 0, 0, 0, 0, 0]; for (const o of [1, -1, g.nx, -g.nx, g.nx * g.ny, -g.nx * g.ny]) { const q = k + o; if (q < 0 || q >= n || !was[q]) continue; c++; for (let j = 0; j < 3; j++) { s[j] += L0[q * 3 + j]; s[3 + j] += L1[q * 3 + j]; } } if (c) { for (let j = 0; j < 3; j++) { L0[k * 3 + j] = s[j] / c; L1[k * 3 + j] = s[3 + j] / c; } have[k] = 1; } } }
  const pa = new Uint8Array(n * 3), pb = new Uint8Array(n * 3); for (let k = 0; k < n * 3; k++) { pa[k] = enc(L0[k]); pb[k] = Math.round((L1[k] * 0.5 + 0.5) * 255); }
  const head = new Uint32Array([W, height, g.nx, g.ny, g.nz]); const file = Buffer.concat([Buffer.from(head.buffer), lm, pa, pb]), z = gzipSync(file, { level: 9 });
  mkdirSync(OUT, { recursive: true }); writeFileSync(new URL(`${i + 1}.bin`, OUT), z); console.log(`level ${i + 1}: ${list.length} charts, ${W}x${height}, ${(z.length / 1024).toFixed(0)} KB, scale ${scale.toFixed(2)}`);
}
if (isMainThread) {
  const args = process.argv.slice(2), rays = Number(args.find((a) => a.startsWith('--rays='))?.slice(7) ?? 768), want = args.filter((a) => /^\d+$/.test(a)).map((a) => +a - 1), q = want.length ? want : [...Array(LEVEL_COUNT).keys()].reverse();
  const next = () => { const i = q.shift(); if (i !== undefined) new Worker(new URL(import.meta.url), { workerData: { i, rays } }).on('exit', next); }; for (let k = 0; k < 4; k++) next();
} else bake(workerData.i, workerData.rays);
