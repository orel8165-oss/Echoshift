import * as THREE from 'three';
import { surface, type Surface } from './shaders.ts';
import type { Models } from './assets.ts';

export interface Pose { x: number; y: number; z: number; yaw: number; pitch: number; up: number; grounded: boolean; vx: number; vy: number; vz: number; holding: boolean }
/** The figure seen in reflections and as an echo. The model faces -z and its joints are driven by what the body does. */
export class Android {
  root = new THREE.Group(); mat: Surface; phase = 0; private blend = 0; private air = 0; private flip = 1;
  private j: Record<string, THREE.Object3D> = {};
  constructor(models: Models, holo: boolean, glow: [number, number, number], seed = 0) {
    this.mat = surface({ holo, glow, seed, paint: holo ? [0.62, 0.66, 0.72] : [0.78, 0.78, 0.77] });
    const part = (name: string, model: string, parent: THREE.Object3D, x: number, y: number, z: number) => { const g = new THREE.Group(); g.position.set(x, y, z); const m = new THREE.Mesh(models[model], this.mat); m.frustumCulled = false; g.add(m); parent.add(g); this.j[name] = g; return g; };
    const pelvis = part('pelvis', 'pelvis', this.root, 0, 0.94, 0), torso = part('torso', 'torso', pelvis, 0, 0.06, 0); part('head', 'head', torso, 0, 0.53, 0.01);
    for (const [s, k] of [['l', -1], ['r', 1]] as const) {
      const u = part('ua' + s, 'uarm', torso, 0.215 * k, 0.4, 0.005), f = part('fa' + s, 'farm', u, 0, -0.28, 0); part('ha' + s, 'hand', f, 0, -0.235, 0); this.j['ha' + s].scale.x = k;
      const t = part('th' + s, 'thigh', pelvis, 0.095 * k, -0.04, 0), c = part('sh' + s, 'shin', t, 0, -0.43, 0); part('fo' + s, 'foot', c, 0, -0.395, 0);
    }
  }
  update(p: Pose, dt: number) {
    const sp = Math.hypot(p.vx, p.vz), fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), fwd = p.vx * fx + p.vz * fz, side = (p.vx * -fz + p.vz * fx) * p.up, dir = fwd < -0.5 ? -1 : 1, k = 1 - Math.exp(-dt * 12);
    this.blend += (Math.min(1, sp / 4.5) * (p.grounded ? 1 : 0) - this.blend) * k; this.air += ((p.grounded ? 0 : 1) - this.air) * k; this.flip += (p.up - this.flip) * k; this.phase += dt * sp * 2.15 * dir;
    const b = this.blend, a = this.air, s = Math.sin(this.phase), c = Math.cos(this.phase), q = this.j, breathe = Math.sin(performance.now() / 900) * 0.012;
    this.root.position.set(p.x, p.y - 0.9 * p.up, p.z); this.root.rotation.set(0, p.yaw, 0); if (this.flip < 0.99) { this.root.position.y = p.y - 0.9 * this.flip; this.root.rotation.set(0, p.yaw, Math.acos(Math.max(-1, Math.min(1, this.flip))), 'YXZ'); }
    const twist = Math.max(-0.7, Math.min(0.7, Math.atan2(side, Math.abs(fwd) + 0.01))) * b * dir;
    q.pelvis.position.y = 0.925 + Math.abs(c) * 0.035 * b - 0.02 * b; q.pelvis.rotation.set(-0.06 * b * dir, -twist * 0.8, s * 0.03 * b); q.torso.rotation.set(-0.09 * b * dir + p.pitch * 0.18 + breathe, twist * 0.8 + s * 0.1 * b, -s * 0.03 * b); q.head.rotation.set(p.pitch * 0.62, 0, 0);
    for (const [n, m] of [['l', 1], ['r', -1]] as const) {
      const sw = s * m, cw = c * m; q['th' + n].rotation.x = sw * 0.62 * b + 0.06 + a * (m > 0 ? 0.75 : 0.15); q['sh' + n].rotation.x = -(0.1 + b * (0.25 + Math.max(0, cw) * 0.95) + a * (m > 0 ? 1.1 : 0.6)); q['fo' + n].rotation.x = 0.04 - sw * 0.2 * b - Math.max(0, cw) * 0.3 * b * 0.5 - a * 0.35;
      const hold = p.holding ? 1 : 0, dev = m < 0 && !p.holding ? 1 : 0; q['ua' + n].rotation.set(-sw * 0.5 * b * (1 - hold) * (1 - dev * 0.8) + hold * (0.95 + p.pitch * 0.8) + dev * (0.35 + p.pitch * 0.4) + a * 0.25, 0, m * -(0.1 + a * 0.35) * (1 - hold * 0.6)); q['fa' + n].rotation.set(0.25 + b * 0.5 * (1 - hold) + hold * 0.55 + dev * 0.75, 0, hold * m * 0.25);
    }
  }
}
