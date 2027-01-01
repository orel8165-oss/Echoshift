import * as THREE from 'three';
import { M, type Grid, type V3 } from '../sim/types.ts';
import { fx } from './shaders.ts';

/** Indicator lights along the walls from a switch to what it controls, found over the surfaces of the chamber. */
export function conduit(g: Grid, from: V3, fromUp: V3, to: V3): { mesh: THREE.InstancedMesh; mat: THREE.ShaderMaterial } | null {
  type Face = { c: V3; n: V3 }; const key = (f: Face) => f.c.join() + '|' + f.n.join(), solid = (c: V3) => { const m = g.get(c[0], c[1], c[2]); return m !== M.AIR; }, add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mid = (f: Face): V3 => [f.c[0] + 0.5 + f.n[0] * 0.5, f.c[1] + 0.5 + f.n[1] * 0.5, f.c[2] + 0.5 + f.n[2] * 0.5];
  const cellOf = add(from, fromUp, -0.5).map(Math.floor) as V3, start: Face = { c: cellOf, n: fromUp }; if (!solid(start.c)) return null;
  const inside = (c: V3) => c[0] >= g.ox && c[1] >= g.oy && c[2] >= g.oz && c[0] < g.ox + g.nx && c[1] < g.oy + g.ny && c[2] < g.oz + g.nz;
  const cost = new Map<string, number>([[key(start), 0]]), prev = new Map<string, Face>(), open: [number, Face][] = [[0, start]], done = new Set<string>(); let end: Face | null = null;
  while (open.length && done.size < 9000) {
    let b = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[b][0]) b = i; const [d, f] = open.splice(b, 1)[0], k = key(f); if (done.has(k)) continue; done.add(k);
    const p = mid(f); if (d > 0 && Math.hypot(p[0] - to[0], p[1] - to[1], p[2] - to[2]) < 1.05 && !f.n[1]) { end = f; break; }
    for (let a = 0; a < 3; a++) if (!f.n[a]) for (const s of [1, -1]) {
      const t: V3 = [0, 0, 0]; t[a] = s; const up = add(add(f.c, f.n), t), flat = add(f.c, t); let n: Face;
      if (solid(up)) n = { c: up, n: [-t[0], -t[1], -t[2]] }; else if (solid(flat)) n = { c: flat, n: f.n }; else n = { c: f.c, n: t };
      if (!inside(n.c)) continue; const m = g.get(...n.c); if (m === M.LIGHT || m === M.GLASS || m === M.WARM) continue;
      const q = mid(n), w = (n.n[1] > 0 ? 2.2 : n.n[1] < 0 ? 4 : q[1] < 0 ? 6 : Math.abs(q[1] - 0.5) < 0.1 ? 1 : 1.6) + (key(n) !== k && n.n.join() !== f.n.join() ? 0.4 : 0), nk = key(n); if (d + w < (cost.get(nk) ?? 1e9)) { cost.set(nk, d + w); prev.set(nk, f); open.push([d + w, n]); }
    }
  }
  if (!end) return null; const path: Face[] = [end]; while (prev.has(key(path[0])) && path.length < 200) path.unshift(prev.get(key(path[0]))!);
  const pts: { p: V3; n: V3; t: V3 }[] = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1], A = mid(a), B = mid(b), same = a.n.join() === b.n.join(); // in a corner the line runs to the shared edge and turns there
    const E: V3 = same ? [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2] : [0, 1, 2].map((k) => (a.n[k] ? A[k] : b.n[k] ? B[k] : A[k])) as V3;
    for (const [P, Q, n, off] of [[A, E, a.n, 0.125], [E, B, b.n, 0.125]] as [V3, V3, V3, number][]) { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]), t: V3 = [(Q[0] - P[0]) / l, (Q[1] - P[1]) / l, (Q[2] - P[2]) / l]; for (let s = off; s < l; s += 0.25) pts.push({ p: add(P, t, s), n, t }); }
  }
  const use = pts.slice(4); if (!use.length) return null; const mat = fx('chip', { mode: 'solid', data: true }), geo = new THREE.PlaneGeometry(0.15, 0.062), mesh = new THREE.InstancedMesh(geo, mat, use.length), m = new THREE.Matrix4(), data = new Float32Array(use.length * 4);
  use.forEach((q, i) => { const n = new THREE.Vector3(...q.n), t = new THREE.Vector3(...q.t), b = n.clone().cross(t); m.makeBasis(t, b, n).setPosition(q.p[0] + q.n[0] * 0.004, q.p[1] + q.n[1] * 0.004, q.p[2] + q.n[2] * 0.004); mesh.setMatrixAt(i, m); data[i * 4] = i; data[i * 4 + 1] = (i + 0.5) / use.length; });
  geo.setAttribute('aData', new THREE.InstancedBufferAttribute(data, 4)); mesh.frustumCulled = false; mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2; mat.uniforms.uA.value = 0; return { mesh, mat };
}

/** The glowing number panel beside the entrance. */
export function signTexture(n: number, total: number, part: number, icons: string[]): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 512; c.height = 768; const x = c.getContext('2d')!; x.fillStyle = '#f2f6f8'; x.fillRect(0, 0, 512, 768); x.fillStyle = '#1b2126'; x.font = '800 300px system-ui, sans-serif'; x.textBaseline = 'alphabetic'; x.fillText(String(n).padStart(2, '0'), 36, 300); x.font = '600 40px system-ui, sans-serif'; x.fillText(`${n}/${total}`, 44, 372);
  const at = (n - 1) % part; for (let i = 0; i < part; i++) { x.fillStyle = i <= at ? '#1b2126' : '#c3ccd1'; x.fillRect(44 + (i * 424) / part, 400, 424 / part - 6, 18); }
  const draw: Record<string, () => void> = {
    rec: () => { x.beginPath(); x.arc(0, 0, 26, 0, 7); x.fill(); x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 40, 0, 7); x.stroke(); }, freeze: () => { x.lineWidth = 9; for (let i = 0; i < 3; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, -42); x.lineTo(0, 42); x.stroke(); } },
    swap: () => { x.lineWidth = 9; x.beginPath(); x.moveTo(-38, -16); x.lineTo(34, -16); x.lineTo(16, -34); x.moveTo(38, 16); x.lineTo(-34, 16); x.lineTo(-16, 34); x.stroke(); }, slow: () => { x.lineWidth = 8; x.beginPath(); x.arc(0, 0, 38, 0, 7); x.moveTo(0, -24); x.lineTo(0, 0); x.lineTo(18, 12); x.stroke(); }, track2: () => { x.lineWidth = 8; for (const o of [-16, 16]) { x.beginPath(); x.arc(o, -18, 15, 0, 7); x.stroke(); x.beginPath(); x.arc(o, 36, 28, Math.PI, 0); x.stroke(); } },
  };
  ['rec', 'freeze', 'swap', 'slow', 'track2'].forEach((k, i) => { const on = icons.includes(k), X = 100 + (i % 3) * 156, Y = 510 + Math.floor(i / 3) * 150; x.strokeStyle = x.fillStyle = on ? '#1b2126' : '#d3dadd'; x.lineWidth = 5; x.strokeRect(X - 62, Y - 62, 124, 124); x.save(); x.translate(X, Y); x.lineCap = x.lineJoin = 'round'; draw[k](); x.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
}

/** Sparks, all in one draw call. */
export class Sparks {
  N: number; pos: Float32Array; vel: Float32Array; col: Float32Array; size: Float32Array; life: Float32Array; max: Float32Array; s0: Float32Array; grav: Float32Array; geo = new THREE.BufferGeometry(); next = 0;
  constructor(n: number) { this.N = n; this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.size = new Float32Array(n); this.life = new Float32Array(n); this.max = new Float32Array(n).fill(1); this.s0 = new Float32Array(n); this.grav = new Float32Array(n); this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute('aC', new THREE.BufferAttribute(this.col, 4)); this.geo.setAttribute('aS', new THREE.BufferAttribute(this.size, 1)); }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, c: number[], size: number, life: number, grav = 0) { const i = this.next; this.next = (i + 1) % this.N; this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3); this.col.set([c[0], c[1], c[2], 1], i * 4); this.s0[i] = size; this.life[i] = this.max[i] = life; this.grav[i] = grav; }
  burst(p: number[], n: number, speed: number, c: number[], size: number, life: number, grav = 0, spread = 0.1) { for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, t = Math.random() * 6.283, s = Math.sqrt(1 - u * u), v = speed * (0.3 + Math.random() * 0.7); this.add(p[0] + (Math.random() - 0.5) * spread, p[1] + (Math.random() - 0.5) * spread, p[2] + (Math.random() - 0.5) * spread, s * Math.cos(t) * v, u * v, s * Math.sin(t) * v, c, size * (0.5 + Math.random()), life * (0.5 + Math.random() * 0.5), grav); } }
  step(dt: number) { for (let i = 0; i < this.N; i++) { if (this.life[i] <= 0) { this.size[i] = 0; continue; } this.life[i] -= dt; const k = Math.max(0, this.life[i] / this.max[i]); this.vel[i * 3 + 1] -= this.grav[i] * dt; const d = Math.exp(-dt * 1.2); for (let j = 0; j < 3; j++) { this.vel[i * 3 + j] *= d; this.pos[i * 3 + j] += this.vel[i * 3 + j] * dt; } this.size[i] = this.s0[i] * (0.3 + 0.7 * k); this.col[i * 4 + 3] = k * k; } for (const a of ['position', 'aC', 'aS']) this.geo.attributes[a].needsUpdate = true; }
}
