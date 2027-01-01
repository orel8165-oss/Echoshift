import * as THREE from 'three';
import { M, type Grid, type LevelDef, type V3 } from '../sim/types.ts';
import type { World } from '../sim/world.ts';
import type { Models } from './assets.ts';
import { fx, surface, U } from './shaders.ts';

type Own = <T extends { dispose(): void }>(g: T) => T;
/** Things that are only looked at: cameras, pipes, desks behind the windows, stencils and hazard stripes. Nothing here can be touched or stood on. */
export function dress(models: Models, grid: Grid, def: LevelDef, index: number, own: Own, updaters: ((w: World, dt: number, t: number) => void)[]): THREE.Group {
  const root = new THREE.Group(), at = (x: number, y: number, z: number) => grid.get(Math.floor(x), Math.floor(y), Math.floor(z)), plain = (m: number) => m !== M.AIR && m !== M.GLASS && m !== M.LIGHT && m !== M.WARM;
  const part = (name: string, mat: THREE.Material, to: THREE.Object3D) => { const m = new THREE.Mesh(models[name], mat); to.add(m); return m; }, steel = surface({ seed: 2 }), shell = surface({ seed: 6, paint: [0.74, 0.745, 0.75], glow: [5, 0.3, 0.1] });
  const spots: V3[] = [...def.entities.map((e) => e.p as V3), ...def.entities.flatMap((e) => (e.t === 'lift' ? [e.to] : []))], busy = (x: number, y: number, z: number, r: number) => spots.some((p) => Math.abs(p[0] - x) < r && Math.abs(p[1] - y) < r && Math.abs(p[2] - z) < r);
  const mask = <G extends THREE.BufferGeometry>(g: G, id: number) => { g.setAttribute('aMask', new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count * 4).map((_v, k) => (k % 4 === 2 ? id : 0)), 4)); return own(g); };

  // cameras that follow you, over the way in and the way out
  const s = def.start.p, out = def.entities.find((e) => e.t === 'door' && e.exit), posts: [V3, V3][] = [[[s[0] + 1.5, s[1] + 3.5, s[2] - 3.5], [0, 0, -1]]];
  if (out?.t === 'door') for (const k of [1.5, -1.5]) posts.push(out.axis === 'z' ? [[out.p[0] + k, out.p[1] + 3.5, out.p[2] + 0.5], [0, 0, 1]] : [[out.p[0] - 0.5, out.p[1] + 3.5, out.p[2] + k], [-1, 0, 0]]);
  let n = 0; for (const [p, d] of posts) {
    if (n > 1 || !plain(at(p[0] - d[0] * 0.5, p[1], p[2] - d[2] * 0.5)) || at(p[0] + d[0] * 0.5, p[1], p[2] + d[2] * 0.5) !== M.AIR || busy(...p, 0.6)) continue; n++;
    const g = new THREE.Group(); g.position.set(...p); g.rotation.y = Math.atan2(d[0], d[2]); g.scale.setScalar(1.7); part('camera', shell, g); const head = new THREE.Group(); head.position.set(0, -0.09, 0.2); head.rotation.order = 'YXZ'; part('camHead', shell, head); g.add(head); root.add(g); const v = new THREE.Vector3();
    updaters.push((_w, dt) => { v.copy(U.uCam.value).sub(g.position).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -g.rotation.y); const k = 1 - Math.exp(-dt * 2.6), y = Math.max(-1.25, Math.min(1.25, Math.atan2(v.x, v.z))), x = Math.max(-0.2, Math.min(1, Math.atan2(-v.y, Math.hypot(v.x, v.z)))); head.rotation.y += (y - head.rotation.y) * k; head.rotation.x += (x - head.rotation.x) * k; });
  }

  // long walls that face along x
  type Run = { x: number; d: 1 | -1; y: number; z0: number; z1: number }; const runs: Run[] = [];
  for (let y = 1; y < grid.oy + grid.ny - 1; y++) for (let x = grid.ox; x < grid.ox + grid.nx; x++) for (const d of [1, -1] as const) for (let z = grid.oz, z0 = z; z <= grid.oz + grid.nz; z++) { const ok = z < grid.oz + grid.nz && plain(grid.get(x, y, z)) && grid.get(x + d, y, z) === M.AIR && grid.get(x + d * 2, y, z) === M.AIR; if (!ok) { if (z - z0 >= 4) runs.push({ x: d > 0 ? x + 1 : x, d, y, z0, z1: z }); z0 = z + 1; } }

  // pipes, on the highest long wall of each side
  const brackets: THREE.Matrix4[] = [], m4 = new THREE.Matrix4();
  for (const d of [1, -1] as const) {
    const r = runs.filter((q) => q.d === d && q.y >= 3 && q.z1 - q.z0 >= 6 && !spots.some((p) => Math.abs(p[0] - q.x) < 1 && Math.abs(p[1] - q.y - 0.5) < 1.6 && p[2] > q.z0 - 1 && p[2] < q.z1 + 1)).sort((a, b) => (b.z1 - b.z0) * 1.5 + b.y - (a.z1 - a.z0) * 1.5 - a.y)[0]; if (!r) continue;
    const len = r.z1 - r.z0, y = r.y + 0.55; for (const [rad, off, dy] of [[0.08, 0.13, 0], [0.044, 0.09, -0.2]]) { const p = new THREE.Mesh(mask(new THREE.CylinderGeometry(rad, rad, len, 24, 1), rad > 0.05 ? 10 : 14), surface({ seed: rad * 50, paint: [0.66, 0.67, 0.68] })); p.rotation.x = Math.PI / 2; p.position.set(r.x + d * off, y + dy, (r.z0 + r.z1) / 2); root.add(p); }
    for (let z = r.z0 + 1; z < r.z1; z += 2) brackets.push(new THREE.Matrix4().makeRotationY((d * Math.PI) / 2).setPosition(r.x, y, z));
  }
  for (const b of brackets) { const m = part('bracket', steel, root); m.matrixAutoUpdate = false; m.matrix.copy(b); } void m4;

  // the number of the chamber, stencilled on a wall you pass
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.font = '800 270px "Rubik Variable", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(index + 1).padStart(2, '0'), 256, 142); x.globalCompositeOperation = 'destination-out'; x.fillRect(0, 122, 512, 8); for (const k of [150, 362]) x.fillRect(k, 0, 8, 256);
  const white = (q: Run, z: number) => [1, 2].every((y) => [0, 1, 2, 3].every((k) => grid.get(q.d > 0 ? q.x - 1 : q.x, y, z + k) === M.WHITE && grid.get(q.d > 0 ? q.x : q.x - 1, y, z + k) === M.AIR)); let wall: { x: number; d: number; z: number } | null = null;
  for (const q of runs) if (q.y === 1) for (let z = q.z0; z + 4 <= q.z1; z++) if (white(q, z) && !busy(q.x, 1.5, z + 2, 2.4) && (!wall || Math.abs(z + 2 - (s[2] - 10)) < Math.abs(wall.z + 2 - (s[2] - 10)))) wall = { x: q.x, d: q.d, z };
  const decal = (geo: THREE.BufferGeometry, tex: THREE.Texture, color: [number, number, number], w: number, h: number, a: number) => { own(tex); const mat = fx('decal', { mode: 'blend', tex, color, side: THREE.FrontSide }); mat.uniforms.uP.value.set(w, h, 0, 0); mat.uniforms.uA.value = a; mat.polygonOffset = true; mat.polygonOffsetFactor = mat.polygonOffsetUnits = -2; const m = new THREE.Mesh(own(geo), mat); root.add(m); return m; };
  if (wall) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; const m = decal(new THREE.PlaneGeometry(3.4, 1.7), t, [0.13, 0.14, 0.15], 3.4, 1.7, 0.85); m.position.set(wall.x + wall.d * 0.02, 2, wall.z + 2); m.rotation.y = (wall.d * Math.PI) / 2; }

  // hazard stripes around the pits
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], W = 0.2;
  for (const b of def.goo) for (let z = b.z0; z < b.z1; z++) for (let X = b.x0; X < b.x1; X++) { if (grid.get(X, -1, z) !== M.AIR) continue; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!plain(grid.get(X + dx, -1, z + dz)) || grid.get(X + dx, 0, z + dz) !== M.AIR || grid.get(X, 0, z) !== M.AIR) continue;
    const a = dx ? [dx > 0 ? X + 1.03 : X - 0.03 - W, z] : [X, dz > 0 ? z + 1.03 : z - 0.03 - W], w = dx ? W : 1, h = dx ? 1 : W, q = [[a[0], a[1]], [a[0], a[1] + h], [a[0] + w, a[1] + h], [a[0] + w, a[1]]]; for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(q[i][0], 0.004, q[i][1]); nor.push(0, 1, 0); uv.push((q[i][0] + q[i][1]) * 2.5, 0.5); } } }
  if (pos.length) { const k = document.createElement('canvas'); k.width = 64; k.height = 4; const q = k.getContext('2d')!; q.fillStyle = '#16181a'; q.fillRect(0, 0, 64, 4); q.fillStyle = '#f0a81c'; q.fillRect(0, 0, 32, 4); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); decal(g, t, [0.8, 0.8, 0.8], 0.4, 1, 0.9).frustumCulled = false; }

  // desks behind the windows
  for (let y = grid.oy; y < grid.oy + grid.ny; y++) for (let X = grid.ox; X < grid.ox + grid.nx; X++) for (const d of [1, -1]) for (let z = grid.oz + 1, k = 0; z < grid.oz + grid.nz; z++) {
    if (grid.get(X, y, z) !== M.GLASS || grid.get(X, y - 1, z) === M.GLASS || grid.get(X + d * 2, y + 2, z) !== M.WARM) { k = 0; continue; } if (k++ % 2) continue;
    const g = new THREE.Group(); g.position.set(X + 0.5 + d * 1.15, y, z + 0.5); g.rotation.y = (-d * Math.PI) / 2; part('desk', steel, g); const mon = new THREE.Group(); mon.position.set(-0.25 + (k % 4 ? 0 : 0.2), 0.75, 0); mon.rotation.y = Math.PI + 0.35 * ((z % 3) - 1); part('monitor', shell, mon); const scr = new THREE.Mesh(own(new THREE.PlaneGeometry(0.58, 0.315)), fx('monitor', { mode: 'solid', color: z % 2 ? [0.35, 1.1, 2] : [2, 1, 0.3] })); (scr.material as THREE.ShaderMaterial).uniforms.uP.value.x = z * 1.7 + index; scr.position.set(0, 0.305, -0.011); scr.rotation.y = Math.PI; mon.add(scr); g.add(mon); root.add(g);
  }
  return root;
}
