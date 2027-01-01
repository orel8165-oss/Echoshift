// Sculpts every prop from distance fields, then stores dense meshes with baked edge, cavity and material masks.
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier } from 'meshoptimizer';

type F = (x: number, y: number, z: number) => number;
type Part = [F, number];
const SHELL = 10, GUN = 11, RUBBER = 12, GLOW = 13, STEEL = 14, PAINT = 15, VISOR = 16;
const { abs, max, min, hypot, cos, sin, PI, sqrt, atan2 } = Math;
const clamp = (x: number, a = 0, b = 1) => max(a, min(b, x));
const box = (cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, r = 0.01): F => (x, y, z) => { const a = abs(x - cx) - hx + r, b = abs(y - cy) - hy + r, c = abs(z - cz) - hz + r; return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r; };
const cyl = (ax: 0 | 1 | 2, cx: number, cy: number, cz: number, rad: number, h: number, r = 0.005): F => (x, y, z) => { const p = [x - cx, y - cy, z - cz], q = hypot(p[(ax + 1) % 3], p[(ax + 2) % 3]) - rad + r, k = abs(p[ax]) - h + r; return min(max(q, k), 0) + hypot(max(q, 0), max(k, 0)) - r; };
const torus = (ax: 0 | 1 | 2, cx: number, cy: number, cz: number, R: number, r: number): F => (x, y, z) => { const p = [x - cx, y - cy, z - cz]; return hypot(hypot(p[(ax + 1) % 3], p[(ax + 2) % 3]) - R, p[ax]) - r; };
const cone = (a: number[], b: number[], ra: number, rb: number): F => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return (x, y, z) => { const t = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l); return hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - (ra + (rb - ra) * t); }; };
const ell = (cx: number, cy: number, cz: number, rx: number, ry: number, rz: number): F => (x, y, z) => { const a = hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz), b = hypot((x - cx) / rx ** 2, (y - cy) / ry ** 2, (z - cz) / rz ** 2); return b < 1e-6 ? -min(rx, ry, rz) : (a * (a - 1)) / b; };
const smin = (k: number, ...f: F[]): F => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) { const e = f[i](x, y, z), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; } return d; };
const cut = (k: number, a: F, ...b: F[]): F => (x, y, z) => { let d = a(x, y, z); for (const f of b) { const e = -f(x, y, z), h = max(k - abs(d - e), 0) / k; d = max(d, e) + h * h * k * 0.25; } return d; };
const both = (k: number, a: F, b: F): F => (x, y, z) => { const d = a(x, y, z), e = b(x, y, z), h = max(k - abs(d - e), 0) / k; return max(d, e) + h * h * k * 0.25; };
/** A panel line: a narrow channel where `g` crosses zero. */
const line = (a: F, g: F, w = 0.0035, depth = 0.006): F => (x, y, z) => { const d = a(x, y, z); return max(d, min(w - abs(g(x, y, z)), d + depth)); };
const grow = (a: F, r: number): F => (x, y, z) => a(x, y, z) - r;
const mirX = (a: F): F => (x, y, z) => a(abs(x), y, z), mirZ = (a: F): F => (x, y, z) => a(x, y, abs(z));
const four = (a: F): F => (x, y, z) => a(abs(x), y, abs(z));
const spin = (ax: 0 | 1 | 2, n: number, a: F): F => (x, y, z) => { const p = [x, y, z], u = (ax + 1) % 3, v = (ax + 2) % 3, r = hypot(p[u], p[v]), s = (2 * PI) / n; let t = atan2(p[v], p[u]); t -= s * Math.round(t / s); p[u] = r * cos(t); p[v] = r * sin(t); return a(p[0], p[1], p[2]); };
const at = (dx: number, dy: number, dz: number, a: F): F => (x, y, z) => a(x - dx, y - dy, z - dz);
const turn = (ax: 0 | 1 | 2, t: number, a: F): F => { const c = cos(t), s = sin(t); return (x, y, z) => { const p = [x, y, z], u = (ax + 1) % 3, v = (ax + 2) % 3, q = [...p]; q[u] = p[u] * c + p[v] * s; q[v] = -p[u] * s + p[v] * c; return a(q[0], q[1], q[2]); }; };
const X: F = (x) => x, Y: F = (_x, y) => y, Z: F = (_x, _y, z) => z;
const off = (a: F, d: number): F => (x, y, z) => a(x, y, z) - d;

interface Model { parts: Part[]; lo: number[]; hi: number[]; cell: number; err?: number }
const models: Record<string, Model> = {};
const m = (name: string, lo: number[], hi: number[], cell: number, parts: Part[], err?: number) => { models[name] = { parts, lo, hi, cell, err }; };

// ---- the echo, in parts that hang from joints
const headShell = smin(0.05, ell(0, 0.12, 0.012, 0.088, 0.112, 0.104), ell(0, 0.055, -0.028, 0.06, 0.062, 0.066));
const visorCut = both(0.01, grow(headShell, 0.012), box(0, 0.115, -0.12, 0.074, 0.036, 0.1, 0.03));
m('head', [-0.13, -0.05, -0.14], [0.13, 0.25, 0.14], 0.0036, [
  [line(line(cut(0.006, headShell, visorCut, mirX(cyl(0, 0.1, 0.105, 0.02, 0.034, 0.022))), off(X, 0), 0.0025), both(0.004, off(Y, 0.172), off(Z, -0.02)), 0.0025), SHELL],
  [both(0.006, grow(headShell, -0.005), box(0, 0.115, -0.1, 0.07, 0.032, 0.09, 0.026)), VISOR],
  [both(0.003, grow(headShell, 0.001), box(0, 0.115, -0.1, 0.05, 0.0045, 0.09, 0.004)), GLOW],
  [mirX(cyl(0, 0.084, 0.105, 0.02, 0.03, 0.01, 0.004)), GUN], [mirX(torus(0, 0.094, 0.105, 0.02, 0.019, 0.003)), GLOW],
  [smin(0.01, cyl(1, 0, 0, 0.012, 0.042, 0.05, 0.006), torus(1, 0, 0.012, 0.012, 0.042, 0.006), torus(1, 0, -0.01, 0.012, 0.042, 0.006)), RUBBER]]);
const chest = smin(0.07, ell(0, 0.34, 0.005, 0.165, 0.13, 0.108), mirX(ell(0.085, 0.37, -0.02, 0.085, 0.085, 0.085)), ell(0, 0.22, 0.005, 0.12, 0.12, 0.088));
m('torso', [-0.24, -0.06, -0.17], [0.24, 0.52, 0.2], 0.0048, [
  [line(line(cut(0.008, chest, ell(0, 0.13, -0.04, 0.085, 0.12, 0.13), cyl(2, 0, 0.35, -0.12, 0.036, 0.04)), mirX(off(X, 0.07)), 0.003), off(Y, 0.29), 0.003), SHELL],
  [smin(0.02, ell(0, 0.13, 0.005, 0.092, 0.13, 0.072), cyl(1, 0, 0.05, 0.005, 0.075, 0.08, 0.02)), RUBBER],
  ...[0.03, 0.065, 0.1, 0.135].map((y): Part => [torus(1, 0, y, 0.005, 0.084 - abs(y - 0.1) * 0.1, 0.008), GUN]),
  [cut(0.003, cyl(2, 0, 0.35, -0.085, 0.033, 0.02, 0.004), cyl(2, 0, 0.35, -0.11, 0.024, 0.02)), GUN], [cyl(2, 0, 0.35, -0.083, 0.022, 0.012, 0.004), GLOW],
  [line(box(0, 0.32, 0.115, 0.085, 0.11, 0.035, 0.02), off(Y, 0.33), 0.003), GUN], [box(0, 0.32, 0.15, 0.012, 0.07, 0.006, 0.004), GLOW],
  [mirX(cyl(0, 0.17, 0.4, 0.005, 0.05, 0.03, 0.012)), GUN], [smin(0.02, cyl(1, 0, 0.47, 0.01, 0.05, 0.03, 0.01), torus(1, 0, 0.47, 0.01, 0.055, 0.012)), GUN]]);
m('pelvis', [-0.19, -0.14, -0.14], [0.19, 0.1, 0.14], 0.0048, [
  [line(cut(0.01, smin(0.05, ell(0, 0, 0.005, 0.128, 0.075, 0.095), ell(0, -0.055, 0, 0.06, 0.06, 0.075)), mirX(ell(0.115, -0.07, 0, 0.062, 0.07, 0.1))), off(X, 0), 0.003), SHELL],
  [mirX(cyl(0, 0.095, -0.03, 0, 0.05, 0.04, 0.012)), GUN], [cyl(1, 0, 0.055, 0.005, 0.082, 0.025, 0.01), RUBBER], [box(0, 0.01, -0.092, 0.03, 0.012, 0.008, 0.004), GLOW]]);
const limb = (a: number, ra: number, rb: number, bz = 0) => smin(0.03, cone([0, -a * 0.12, 0], [0, -a * 0.86, 0], ra, rb), ell(0, -a * 0.34, bz, ra * 1.12, a * 0.3, ra * 1.12));
const joint = (y: number, r: number, w: number): Part[] => [[cut(0.003, cyl(0, 0, y, 0, r, w, 0.006), cyl(0, w, y, 0, r * 0.6, 0.006), cyl(0, -w, y, 0, r * 0.6, 0.006)), GUN], [cyl(0, 0, y, 0, r * 0.42, w - 0.001, 0.002), GLOW]];
m('uarm', [-0.09, -0.32, -0.09], [0.09, 0.09, 0.09], 0.0042, [[line(cut(0.006, smin(0.02, ell(0, 0.0, 0, 0.068, 0.066, 0.068), cone([0, -0.02, 0], [0, -0.06, 0], 0.06, 0.05)), cyl(1, 0, -0.1, 0, 0.1, 0.035)), off(Y, 0.01), 0.0025), SHELL], [line(limb(0.27, 0.041, 0.034), off(Z, 0), 0.0025), SHELL], [cone([0, 0, 0], [0, -0.27, 0], 0.033, 0.03), RUBBER], ...joint(-0.28, 0.036, 0.04)]);
m('farm', [-0.08, -0.28, -0.08], [0.08, 0.06, 0.08], 0.004, [[line(cut(0.004, smin(0.02, cone([0, -0.045, 0], [0, -0.2, 0], 0.046, 0.034), ell(0, -0.09, 0.008, 0.05, 0.07, 0.052)), box(0, -0.13, -0.06, 0.016, 0.05, 0.03, 0.008)), off(Y, -0.17), 0.0025), SHELL], [box(0, -0.13, -0.034, 0.011, 0.044, 0.006, 0.004), GLOW], [cone([0, 0, 0], [0, -0.24, 0], 0.028, 0.024), RUBBER], [torus(1, 0, -0.225, 0, 0.027, 0.008), GUN]]);
const finger = (x: number, l: number): F => smin(0.006, cone([x, -0.085, 0], [x, -0.085 - l * 0.55, -0.012], 0.0105, 0.0095), cone([x, -0.085 - l * 0.55, -0.012], [x * 0.96, -0.085 - l, -0.036], 0.0095, 0.008));
m('hand', [-0.07, -0.2, -0.08], [0.07, 0.03, 0.05], 0.003, [[line(smin(0.012, ell(0, -0.045, 0, 0.041, 0.055, 0.022), box(0, -0.06, 0.002, 0.036, 0.03, 0.014, 0.012)), off(Y, -0.03), 0.002), SHELL], [smin(0.01, finger(-0.029, 0.062), finger(-0.01, 0.074), finger(0.01, 0.07), finger(0.028, 0.056), cone([0.036, -0.035, -0.004], [0.052, -0.075, -0.026], 0.0125, 0.009), cone([0, 0, 0], [0, -0.05, 0], 0.024, 0.026)), RUBBER]]);
m('thigh', [-0.12, -0.48, -0.12], [0.12, 0.09, 0.12], 0.0054, [[line(line(cut(0.008, smin(0.04, cone([0, -0.06, 0], [0, -0.36, 0], 0.075, 0.052), ell(0, -0.16, -0.008, 0.083, 0.15, 0.088)), box(0, -0.2, 0.11, 0.02, 0.1, 0.04, 0.01)), off(X, 0.045), 0.003), off(Y, -0.3), 0.003), SHELL], [box(0, -0.2, 0.068, 0.014, 0.09, 0.008, 0.005), GUN], [cone([0, 0, 0], [0, -0.42, 0], 0.055, 0.04), RUBBER], ...joint(-0.43, 0.05, 0.052)]);
m('shin', [-0.1, -0.44, -0.12], [0.1, 0.07, 0.12], 0.005, [[line(cut(0.006, smin(0.03, cone([0, -0.06, -0.006], [0, -0.33, 0], 0.056, 0.038), ell(0, -0.14, 0.022, 0.055, 0.11, 0.06), ell(0, -0.005, -0.046, 0.038, 0.05, 0.022)), mirX(box(0.06, -0.19, -0.005, 0.02, 0.07, 0.012, 0.006))), off(Y, -0.29), 0.003), SHELL], [mirX(box(0.041, -0.19, -0.005, 0.006, 0.062, 0.008, 0.003)), GLOW], [cone([0, 0, 0], [0, -0.4, 0], 0.036, 0.03), RUBBER], [cyl(0, 0, -0.395, 0, 0.034, 0.036, 0.008), GUN]]);
m('foot', [-0.08, -0.13, -0.2], [0.08, 0.05, 0.12], 0.0044, [[line(both(0.012, smin(0.04, ell(0, -0.035, -0.04, 0.05, 0.055, 0.12), ell(0, -0.025, 0.03, 0.045, 0.055, 0.055)), (_x, y) => -0.072 - y), off(Z, -0.1), 0.003), SHELL], [both(0.008, smin(0.04, ell(0, -0.06, -0.045, 0.054, 0.045, 0.125), ell(0, -0.06, 0.035, 0.048, 0.045, 0.058)), (_x, y) => max(-0.1 - y, y + 0.066)), RUBBER]]);

// ---- the recorder in the player's hand. It points to -z
const caseShape = smin(0.02, box(0, 0, 0, 0.062, 0.04, 0.115, 0.018), box(0, 0.012, 0.085, 0.05, 0.036, 0.06, 0.02));
const reels = (x: number, y: number, z: number) => cyl(1, 0, 0.05, 0.052, 0.036, 0.02)(x, y, z);
m('device', [-0.1, -0.2, -0.22], [0.1, 0.1, 0.17], 0.0028, [
  [line(line(cut(0.004, caseShape, (x, y, z) => min(reels(x, y, z), reels(x, y, z + 0.085)), box(0, 0.06, 0.112, 0.036, 0.03, 0.026, 0.004), mirX(box(0.066, 0.004, -0.02, 0.012, 0.01, 0.07, 0.005))), off(Y, -0.016), 0.0018, 0.004), off(Z, 0.098), 0.0018, 0.004), SHELL],
  [mirX(box(0.057, 0.004, -0.02, 0.004, 0.007, 0.066, 0.002)), GLOW],
  [smin(0.006, cyl(2, 0, 0.002, -0.125, 0.033, 0.018, 0.006), spin(2, 6, box(0.034, 0.002, -0.125, 0.006, 0.006, 0.014, 0.002))), GUN],
  [cut(0.003, cyl(2, 0, 0.002, -0.155, 0.027, 0.022, 0.005), cyl(2, 0, 0.002, -0.178, 0.019, 0.02, 0.002)), STEEL], [cyl(2, 0, 0.002, -0.157, 0.019, 0.006, 0.002), GLOW],
  [box(0, 0.038, 0.112, 0.034, 0.008, 0.024, 0.003), GUN],
  [smin(0.012, turn(0, 0.28, line(box(0, -0.085, 0.06, 0.018, 0.06, 0.025, 0.014), (_x, y) => ((y + 0.5) % 0.014) - 0.007, 0.0018, 0.003)), box(0, -0.04, 0.05, 0.016, 0.02, 0.03, 0.008)), RUBBER],
  [cut(0.002, torus(0, 0, -0.058, 0.012, 0.022, 0.005), box(0, -0.03, 0.012, 0.03, 0.012, 0.03)), STEEL], [mirX(cyl(0, 0.052, -0.022, 0.07, 0.006, 0.012, 0.002)), STEEL],
  [smin(0.004, box(0, 0.046, -0.095, 0.01, 0.009, 0.012, 0.003), cone([0, 0.05, -0.095], [0, 0.066, -0.07], 0.004, 0.003)), PAINT]]);
m('reel', [-0.04, -0.012, -0.04], [0.04, 0.016, 0.04], 0.0016, [
  [cut(0.002, cyl(1, 0, 0, 0, 0.033, 0.003, 0.0015), spin(1, 3, cyl(1, 0, 0, 0.0195, 0.0085, 0.02)), spin(1, 3, (x, y, z) => cyl(1, 0, 0, -0.0195, 0.0042, 0.02)(x, y, z))), STEEL], [cyl(1, 0, -0.005, 0, 0.026, 0.004, 0.001), GUN], [smin(0.002, cyl(1, 0, 0.004, 0, 0.006, 0.006, 0.0015), spin(1, 6, box(0, 0.004, 0.006, 0.0012, 0.006, 0.002, 0.0004))), GUN], [torus(1, 0, 0.003, 0, 0.0305, 0.0016), GLOW]]);
const gf = (x: number, z0: number, l: number): F => smin(0.006, cone([x - 0.008, -0.07, z0], [x + 0.03, -0.072, z0 - 0.022], 0.012, 0.011), cone([x + 0.03, -0.072, z0 - 0.022], [x + 0.03 - l, -0.074, z0 - 0.034], 0.011, 0.0095));
m('glove', [-0.09, -0.32, -0.04], [0.09, 0.0, 0.32], 0.0036, [
  [smin(0.014, turn(0, 0.28, box(0.034, -0.088, 0.072, 0.016, 0.046, 0.03, 0.015)), at(0, 0.012, 0.026, gf(0.018, 0.03, 0.05)), at(0, -0.01, 0.033, gf(0.018, 0.03, 0.052)), at(0, -0.032, 0.04, gf(0.018, 0.03, 0.05)), at(0, -0.052, 0.048, gf(0.016, 0.03, 0.044)), cone([0.03, -0.05, 0.085], [-0.022, -0.034, 0.06], 0.014, 0.011), cone([0.03, -0.1, 0.1], [0.036, -0.15, 0.16], 0.03, 0.031)), RUBBER],
  [line(line(smin(0.01, cone([0.036, -0.16, 0.168], [0.05, -0.27, 0.3], 0.041, 0.052), ell(0.042, -0.19, 0.2, 0.046, 0.05, 0.05)), (_x, y, z) => z - y - 0.41, 0.002), (_x, y, z) => z - y - 0.5, 0.002), SHELL], [turn(0, 0.28, box(0.0525, -0.085, 0.072, 0.004, 0.028, 0.02, 0.003)), SHELL]]);

// ---- cubes: 0.8 m, heavy corners around a softer core
const corner = four((x, y, z) => box(0.285, 0.285, 0.285, 0.115, 0.115, 0.115, 0.03)(x, abs(y), z));
const edges = (x: number, y: number, z: number) => { const a = abs(x), b = abs(y), c = abs(z); return min(box(0.325, 0.325, 0, 0.05, 0.05, 0.3, 0.012)(a, b, c), box(0.325, 0, 0.325, 0.05, 0.3, 0.05, 0.012)(a, b, c), box(0, 0.325, 0.325, 0.3, 0.05, 0.05, 0.012)(a, b, c)); };
const faces = (f: F): F => (x, y, z) => min(f(x, y, abs(z)), f(y, z, abs(x)), f(z, x, abs(y)));
const core = box(0, 0, 0, 0.335, 0.335, 0.335, 0.04), rivets = (x: number, y: number, z: number) => { const a = abs(x), b = abs(y), c = abs(z); return min(hypot(a - 0.345, b - 0.345, c - 0.398), hypot(a - 0.398, b - 0.345, c - 0.345), hypot(a - 0.345, b - 0.398, c - 0.345)) - 0.011; };
const cornerCut = (x: number, y: number, z: number) => { const a = abs(x), b = abs(y), c = abs(z); return (a + b + c - 1.115) / 1.732; };
const cubeFrame: Part[] = [[line(line(both(0.012, corner, cornerCut), (x, y, z) => max(abs(x), abs(y), abs(z)) - 0.375, 0.003, 0.005), (x, y, z) => abs(x) + abs(y) + abs(z) - 0.86, 0.004, 0.008), SHELL], [edges, GUN], [rivets, STEEL]];
m('cube', [-0.42, -0.42, -0.42], [0.42, 0.42, 0.42], 0.0078, [...cubeFrame, [cut(0.008, core, faces(cyl(2, 0, 0, 0.36, 0.15, 0.045, 0.006))), SHELL], [faces(torus(2, 0, 0, 0.33, 0.128, 0.016)), GLOW], [faces(cut(0.004, cyl(2, 0, 0, 0.315, 0.085, 0.03, 0.012), cyl(2, 0, 0, 0.35, 0.04, 0.02, 0.004))), GUN]], 0.0012);
m('prism', [-0.42, -0.42, -0.42], [0.42, 0.42, 0.42], 0.0078, [...cubeFrame, [cut(0.006, grow(core, -0.02), faces(cyl(2, 0, 0, 0.3, 0.2, 0.3, 0.004))), GUN], [faces(torus(2, 0, 0, 0.315, 0.208, 0.014)), STEEL]], 0.0012);
m('lens', [-0.3, -0.3, -0.3], [0.3, 0.3, 0.3], 0.008, [[(x, y, z) => { const a = abs(x), b = abs(y), c = abs(z); return max((a + b + c) / 1.732 - 0.2, max(a, b, c) - 0.265) - 0.01; }, VISOR]]);

// ---- chamber machinery, standing on y = 0
m('plateBase', [-0.95, -0.02, -0.95], [0.95, 0.15, 0.95], 0.011, [[line(cut(0.01, cyl(1, 0, 0.02, 0, 0.86, 0.07, 0.03), cyl(1, 0, 0.1, 0, 0.66, 0.12, 0.01)), spin(1, 8, (x, _y, z) => z), 0.005, 0.008), SHELL], [spin(1, 8, at(0.77, 0, 0, box(0, 0.085, 0, 0.035, 0.012, 0.07, 0.006))), GLOW], [cut(0.004, cyl(1, 0, 0, 0, 0.68, 0.03, 0.005), cyl(1, 0, 0.04, 0, 0.6, 0.03)), GUN]], 0.0015);
m('plateTop', [-0.68, -0.05, -0.68], [0.68, 0.12, 0.68], 0.0085, [[line(line(cyl(1, 0, 0.03, 0, 0.62, 0.05, 0.025), (x, _y, z) => hypot(x, z) - 0.5, 0.006, 0.01), (x, _y, z) => hypot(x, z) - 0.2, 0.006, 0.01), PAINT], [spin(1, 12, box(0, 0.078, 0.35, 0.012, 0.01, 0.11, 0.008)), RUBBER], [cyl(1, 0, 0.078, 0, 0.16, 0.008, 0.004), GUN]], 0.0015);
m('pedestal', [-0.26, -0.02, -0.26], [0.26, 1.16, 0.26], 0.0068, [
  [line(line(smin(0.05, cone([0, 0.06, 0], [0, 0.95, 0], 0.13, 0.085), cyl(1, 0, 0.98, 0, 0.13, 0.06, 0.03)), off(Y, 0.3), 0.004), off(Y, 0.72), 0.004), SHELL], [cut(0.008, cyl(1, 0, 0.03, 0, 0.22, 0.045, 0.02), spin(1, 6, cyl(1, 0, 0.1, 0.19, 0.014, 0.05))), GUN], [spin(1, 6, cyl(1, 0, 0.06, 0.19, 0.01, 0.012, 0.003)), STEEL], [torus(1, 0, 1.035, 0, 0.1, 0.014), GUN], [torus(1, 0, 0.915, 0, 0.118, 0.006), GLOW], [cyl(1, 0, 1.03, 0, 0.088, 0.01, 0.004), RUBBER]]);
m('cap', [-0.1, -0.05, -0.1], [0.1, 0.08, 0.1], 0.0034, [[smin(0.01, cyl(1, 0, 0, 0, 0.066, 0.035, 0.014), ell(0, 0.02, 0, 0.058, 0.03, 0.058)), GLOW], [torus(1, 0, -0.018, 0, 0.066, 0.008), STEEL]]);
// a door seen from -z and +z: opening 2 x 3, wall 1 thick. Leaves slide to the sides
const arch: F = cut(0.02, box(0, 1.6, 0, 1.32, 1.72, 0.56, 0.05), box(0, 1.4, 0, 1, 1.6, 1, 0.14), box(0, -0.25, 0, 2, 0.25, 1));
m('doorFrame', [-1.4, -0.03, -0.62], [1.4, 3.4, 0.62], 0.0165, [[line(line(line(arch, off(Y, 1), 0.007, 0.014), off(Y, 2.2), 0.007, 0.014), mirX(off(X, 0.5)), 0.007, 0.014), SHELL],
  [mirZ(cut(0.006, grow(both(0.01, box(0, 1.6, 0.56, 1.12, 1.52, 0.03, 0.06), (x, y, z) => -box(0, 1.4, 0, 1.03, 1.63, 2, 0.16)(x, y, z)), 0), box(0, -0.25, 0, 2, 0.25, 1))), GUN],
  [mirZ(mirX(box(1.2, 1.5, 0.57, 0.016, 0.9, 0.012, 0.006))), GLOW], [mirZ(mirX((x, y, z) => min(...[0.25, 1, 2.2, 2.95].map((h) => cyl(2, 1.24, h, 0.565, 0.028, 0.016, 0.006)(x, y, z))))), STEEL], [mirZ(box(0, 3.16, 0.565, 0.3, 0.05, 0.02, 0.01)), GUN]], 0.0012);
const leaf = box(0.5, 1.5, 0, 0.5, 1.5, 0.075, 0.016);
m('doorLeaf', [-0.03, -0.02, -0.14], [1.03, 3.03, 0.14], 0.0118, [
  [line(line(cut(0.014, leaf, mirZ(box(0.56, 2.05, 0.09, 0.3, 0.62, 0.035, 0.05)), mirZ(box(0.56, 0.72, 0.09, 0.3, 0.44, 0.035, 0.05)), mirZ(cyl(2, 0, 1.5, 0.09, 0.3, 0.04, 0.006))), off(Y, 1.27), 0.005, 0.01), off(X, 0.14), 0.005, 0.01), SHELL],
  [mirZ((x, y, z) => min(box(0.56, 2.05, 0.055, 0.24, 0.56, 0.008, 0.02)(x, y, z), box(0.56, 0.72, 0.055, 0.24, 0.38, 0.008, 0.02)(x, y, z))), GUN],
  [mirZ((x, y, z) => min(...[1.66, 1.92, 2.18, 2.44].map((h) => box(0.56, h, 0.065, 0.2, 0.03, 0.014, 0.01)(x, y, z)))), STEEL],
  [mirZ(both(0.004, cut(0.004, cyl(2, 0, 1.5, 0.068, 0.25, 0.018, 0.008), cyl(2, 0, 1.5, 0.09, 0.17, 0.03)), (x) => 0.006 - x)), GUN], [mirZ(both(0.003, torus(2, 0, 1.5, 0.07, 0.2, 0.012), (x) => 0.008 - x)), GLOW], [mirZ(both(0.004, cyl(2, 0, 1.5, 0.055, 0.13, 0.02, 0.01), (x) => 0.006 - x)), STEEL]], 0.0014);
// wall machines look along +z, with the wall at z = 0
const collar = (r: number): Part[] => [[line(cut(0.006, box(0, 0, 0.03, r, r, 0.05, 0.05), cyl(2, 0, 0, 0.1, r * 0.66, 0.06, 0.004)), (x, y) => abs(x) - abs(y), 0.004, 0.008), SHELL], [(x, y, z) => cyl(2, r * 0.8, r * 0.8, 0.078, 0.022, 0.012, 0.004)(abs(x), abs(y), z), STEEL], [cyl(2, 0, 0, 0.03, r * 0.68, 0.02, 0.004), GUN]];
m('emitter', [-0.38, -0.38, -0.02], [0.38, 0.38, 0.36], 0.0066, [...collar(0.34), [cut(0.006, smin(0.02, cyl(2, 0, 0, 0.12, 0.15, 0.11, 0.02), cyl(2, 0, 0, 0.24, 0.095, 0.07, 0.01)), cyl(2, 0, 0, 0.32, 0.055, 0.07, 0.004)), GUN], [cyl(2, 0, 0, 0.27, 0.05, 0.01, 0.003), GLOW], ...[0.1, 0.14, 0.18].map((z): Part => [torus(2, 0, 0, z, 0.15, 0.011), STEEL]), [spin(2, 3, cone([0.2, 0, 0.05], [0.09, 0, 0.26], 0.016, 0.012)), RUBBER]]);
m('receiver', [-0.38, -0.38, -0.02], [0.38, 0.38, 0.26], 0.0066, [...collar(0.34), [cut(0.008, cyl(2, 0, 0, 0.1, 0.2, 0.08, 0.02), ell(0, 0, 0.2, 0.15, 0.15, 0.12)), GUN], [torus(2, 0, 0, 0.18, 0.172, 0.011), GLOW], [ell(0, 0, 0.1, 0.06, 0.06, 0.05), GLOW], [spin(2, 6, box(0.11, 0, 0.13, 0.05, 0.006, 0.03, 0.003)), STEEL]]);
m('bridgeEnd', [-1.12, -0.2, -0.02], [1.12, 0.1, 0.16], 0.0098, [[line(cut(0.008, box(0, -0.06, 0.05, 1.08, 0.11, 0.07, 0.025), box(0, -0.05, 0.14, 1, 0.022, 0.06, 0.005)), mirX(off(X, 0.5)), 0.005, 0.01), SHELL], [box(0, -0.05, 0.07, 1, 0.018, 0.012, 0.003), GLOW], [mirX(cyl(2, 1.03, -0.12, 0.12, 0.018, 0.01, 0.003)), STEEL]]);
m('lift', [-1.02, -0.42, -1.02], [1.02, 0.06, 1.02], 0.0125, [[line(line(cut(0.01, box(0, -0.04, 0, 0.98, 0.08, 0.98, 0.03), box(0, 0.05, 0, 0.8, 0.02, 0.8, 0.02)), off(X, 0), 0.006, 0.01), off(Z, 0), 0.006, 0.01), SHELL], [(x, y, z) => box(0, 0.026, 0, 0.77, 0.008, 0.77, 0.006)(x, y, z) + (abs(((x + z + 4) % 0.14) - 0.07) < 0.012 ? 0.004 : 0), GUN], [four((x, y, z) => min(box(0.89, 0.036, 0, 0.018, 0.008, 0.6, 0.004)(x, y, z), box(0, 0.036, 0.89, 0.6, 0.008, 0.018, 0.004)(x, y, z))), GLOW], [smin(0.03, cyl(1, 0, -0.2, 0, 0.3, 0.1, 0.03), cyl(1, 0, -0.34, 0, 0.18, 0.06, 0.02)), GUN], [torus(1, 0, -0.2, 0, 0.3, 0.014), GLOW]], 0.0015);
m('pad', [-0.9, -0.02, -0.9], [0.9, 0.16, 0.9], 0.0105, [[line(cut(0.01, box(0, 0.02, 0, 0.86, 0.075, 0.86, 0.05), box(0, 0.11, 0, 0.66, 0.06, 0.66, 0.06)), (x, _y, z) => abs(x) - abs(z), 0.005, 0.01), SHELL], [box(0, 0.06, 0, 0.64, 0.016, 0.64, 0.05), GUN], ...[-0.34, 0, 0.34].map((o): Part => [(x, y, z) => box(0, 0.08, 0, 0.045, 0.01, 0.3, 0.008)((z - o + abs(x) * 0.8 - 0.14) * 0.78, y, x), GLOW]), [four(cyl(1, 0.76, 0.1, 0.76, 0.03, 0.01, 0.004)), STEEL]], 0.0015);
m('flip', [-0.9, -0.02, -0.9], [0.9, 0.16, 0.9], 0.0105, [[line(cut(0.01, cyl(1, 0, 0.02, 0, 0.84, 0.075, 0.035), cyl(1, 0, 0.11, 0, 0.66, 0.06, 0.02)), spin(1, 6, (x, _y, z) => z), 0.005, 0.01), SHELL], [cyl(1, 0, 0.05, 0, 0.65, 0.016, 0.006), GUN], [torus(1, 0, 0.066, 0, 0.56, 0.022), GLOW], [torus(1, 0, 0.066, 0, 0.36, 0.018), GLOW], [spin(1, 3, box(0, 0.07, 0.2, 0.03, 0.014, 0.1, 0.01)), GLOW], [spin(1, 6, cyl(1, 0, 0.1, 0.75, 0.026, 0.01, 0.004)), STEEL]], 0.0015);

// ---- dressing that nobody touches
m('camera', [-0.13, -0.16, -0.02], [0.13, 0.16, 0.2], 0.0046, [[line(box(0, 0, 0.012, 0.075, 0.1, 0.014, 0.01), off(Y, 0), 0.002, 0.004), SHELL], [smin(0.02, cyl(1, 0, 0.01, 0.07, 0.03, 0.045, 0.008), box(0, 0.01, 0.04, 0.022, 0.022, 0.04, 0.008)), GUN], [(x, y, z) => cyl(1, 0, 0.058, 0.07, 0.017, 0.006, 0.002)(x, abs(y - 0.01) + 0.01, z), STEEL]]);
m('camHead', [-0.1, -0.1, -0.15], [0.1, 0.1, 0.28], 0.0042, [[line(line(cut(0.006, smin(0.02, box(0, 0, 0.04, 0.056, 0.05, 0.11, 0.024), box(0, 0.046, 0.07, 0.06, 0.008, 0.13, 0.006)), cyl(2, 0, 0, 0.16, 0.036, 0.03)), off(Z, 0.02), 0.002, 0.004), off(Z, -0.03), 0.002, 0.004), SHELL], [cut(0.004, cyl(2, 0, 0, 0.145, 0.037, 0.03, 0.006), ell(0, 0, 0.18, 0.027, 0.027, 0.024)), GUN], [ell(0, 0, 0.14, 0.026, 0.026, 0.018), VISOR], [cyl(2, 0, 0, 0.157, 0.0075, 0.004, 0.002), GLOW], [cyl(2, 0.04, -0.034, 0.15, 0.005, 0.004, 0.001), GLOW], [cone([0, -0.02, -0.06], [0, -0.06, -0.13], 0.012, 0.01), RUBBER]]);
m('desk', [-0.85, -0.02, -0.42], [0.85, 0.8, 0.42], 0.0125, [[line(box(0, 0.73, 0, 0.8, 0.02, 0.36, 0.008), off(X, 0.5), 0.004, 0.006), SHELL], [mirX(box(0.74, 0.36, 0, 0.02, 0.36, 0.3, 0.006)), GUN], [box(0.45, 0.47, 0.02, 0.24, 0.22, 0.3, 0.01), GUN], [(x, y, z) => min(...[0.36, 0.5, 0.64].map((h) => box(0.45, h, 0.33, 0.06, 0.008, 0.012, 0.004)(x, y, z))), STEEL]], 0.002);
m('monitor', [-0.36, -0.02, -0.14], [0.36, 0.5, 0.14], 0.0066, [[cut(0.004, box(0, 0.3, 0, 0.31, 0.18, 0.018, 0.01), box(0, 0.305, -0.022, 0.295, 0.162, 0.012, 0.003)), GUN], [smin(0.02, cyl(1, 0, 0.01, 0.01, 0.1, 0.008, 0.004), cone([0, 0.01, 0.03], [0, 0.26, 0.03], 0.016, 0.014)), STEEL]], 0.002);
m('bracket', [-0.06, -0.3, -0.02], [0.06, 0.12, 0.24], 0.0052, [[smin(0.01, box(0, -0.09, 0.012, 0.022, 0.2, 0.012, 0.005), (x, y, z) => cut(0.003, torus(0, 0, 0, 0.13, 0.082, 0.012), box(0, 0, 0.3, 0.1, 0.03, 0.05))(x, y, z), torus(0, 0, -0.2, 0.09, 0.046, 0.01)), GUN], [(x, y, z) => min(cyl(2, 0, 0.1, 0.026, 0.009, 0.006, 0.002)(x, y, z), cyl(2, 0, -0.27, 0.026, 0.009, 0.006, 0.002)(x, y, z)), STEEL]]);

function mesh({ parts, lo, hi, cell }: Model) {
  const f = (x: number, y: number, z: number) => { let d = 1e9; for (const p of parts) { const e = p[0](x, y, z); if (e < d) d = e; } return d; };
  const n = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / cell) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), P = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[P(i, j, k)] = f(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
  const pos: number[] = [], idx: number[] = [], h = cell * 0.4, grad = (x: number, y: number, z: number) => { const a = f(x + h, y, z) - f(x - h, y, z), b = f(x, y + h, z) - f(x, y - h, z), c = f(x, y, z + h) - f(x, y, z - h), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let inside = 0; const c: number[] = []; for (let q = 0; q < 8; q++) { const v = V[P(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; c.push(v); if (v < 0) inside++; } if (!inside || inside === 8) continue;
    let x = 0, y = 0, z = 0, w = 0; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && c[a] < 0 !== c[a | b] < 0) { const t = c[a] / (c[a] - c[a | b]); x += (a & 1) + (b === 1 ? t : 0); y += ((a >> 1) & 1) + (b === 2 ? t : 0); z += (a >> 2) + (b === 4 ? t : 0); w++; }
    const p = [lo[0] + (i + x / w) * cell, lo[1] + (j + y / w) * cell, lo[2] + (k + z / w) * cell];
    for (let s = 0; s < 3; s++) { const d = f(p[0], p[1], p[2]), g = grad(p[0], p[1], p[2]), e = max(-cell * 0.5, min(cell * 0.5, d)) * 0.8; for (let q = 0; q < 3; q++) p[q] -= g[q] * e; }
    id[P(i, j, k)] = pos.length / 3; pos.push(...p);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const v = V[P(i, j, k)] < 0;
    if (v !== V[P(i + 1, j, k)] < 0) quad(id[P(i, j - 1, k - 1)], id[P(i, j, k - 1)], id[P(i, j, k)], id[P(i, j - 1, k)], !v);
    if (v !== V[P(i, j + 1, k)] < 0) quad(id[P(i - 1, j, k - 1)], id[P(i - 1, j, k)], id[P(i, j, k)], id[P(i, j, k - 1)], !v);
    if (v !== V[P(i, j, k + 1)] < 0) quad(id[P(i - 1, j - 1, k)], id[P(i, j - 1, k)], id[P(i, j, k)], id[P(i - 1, j, k)], !v);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), mask = new Uint8Array(N * 4), R = Math.max(cell * 1.6, 0.006), size = hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  for (let q = 0; q < N; q++) {
    const x = pos[q * 3], y = pos[q * 3 + 1], z = pos[q * 3 + 2], g = grad(x, y, z); nor.set(g, q * 3); const d = f(x, y, z);
    const lap = (f(x + R, y, z) + f(x - R, y, z) + f(x, y + R, z) + f(x, y - R, z) + f(x, y, z + R) + f(x, y, z - R)) / 6 - d; let ao = 0, w = 0;
    for (const s of [0.02, 0.045, 0.09, 0.16]) { const t = s * size * 0.7; ao += clamp((t - f(x + g[0] * t, y + g[1] * t, z + g[2] * t)) / t) / (s * 30 + 0.5); w += 1 / (s * 30 + 0.5); }
    let best = 1e9, mat = 0; for (const p of parts) { const e = p[0](x, y, z); if (e < best) { best = e; mat = p[1]; } }
    mask[q * 4] = clamp((lap / R) * 3.2) * 255; mask[q * 4 + 1] = clamp(ao / w + clamp((-lap / R) * 2.5) * 0.6) * 255; mask[q * 4 + 2] = mat; mask[q * 4 + 3] = 128;
  }
  return { pos: new Float32Array(pos), nor, mask, idx: new Uint32Array(idx), size };
}
await MeshoptSimplifier.ready;
const chunks: Buffer[] = [], head: Record<string, { v: number; i: number; lo: number[]; s: number; at: number }> = {}; let at0 = 0, total = 0;
const want = process.argv.slice(2);
for (const [name, mo] of Object.entries(models)) {
  const r = mesh(mo), N = r.pos.length / 3, attr = new Float32Array(N * 6); for (let q = 0; q < N; q++) { attr.set(r.nor.subarray(q * 3, q * 3 + 3), q * 6); attr[q * 6 + 3] = r.mask[q * 4] / 255; attr[q * 6 + 4] = r.mask[q * 4 + 1] / 255; attr[q * 6 + 5] = r.mask[q * 4 + 2]; }
  const [ix] = MeshoptSimplifier.simplifyWithAttributes(r.idx, r.pos, 3, attr, 6, [0.5, 0.5, 0.5, 0.12, 0.06, 3], null, 3000, mo.err ?? 0.0016, []);
  const use = new Int32Array(N).fill(-1); let c = 0; for (const i of ix) if (use[i] < 0) use[i] = c++;
  const P = new Uint16Array(c * 3), Q = new Int8Array(c * 3), K = new Uint8Array(c * 4), I = c > 65535 ? new Uint32Array(ix.length) : new Uint16Array(ix.length), s = Math.max(mo.hi[0] - mo.lo[0], mo.hi[1] - mo.lo[1], mo.hi[2] - mo.lo[2]);
  for (let q = 0; q < N; q++) if (use[q] >= 0) { const u = use[q]; for (let k = 0; k < 3; k++) { P[u * 3 + k] = Math.round(((r.pos[q * 3 + k] - mo.lo[k]) / s) * 65535); Q[u * 3 + k] = Math.round(r.nor[q * 3 + k] * 127); } K.set(r.mask.subarray(q * 4, q * 4 + 4), u * 4); }
  ix.forEach((i, k) => (I[k] = use[i])); head[name] = { v: c, i: ix.length, lo: mo.lo, s, at: at0 }; total += ix.length / 3;
  for (const a of [P, Q, K, I]) { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = Buffer.alloc((4 - (b.length % 4)) % 4); chunks.push(b, pad); at0 += b.length + pad.length; }
  console.log(name.padEnd(12), 'sculpt', r.idx.length / 3, '->', ix.length / 3, 'triangles');
}
const hj = Buffer.from(JSON.stringify(head)), hp = Buffer.alloc((4 - (hj.length % 4)) % 4, 32), len = Buffer.alloc(4); len.writeUInt32LE(hj.length + hp.length);
const z = gzipSync(Buffer.concat([len, hj, hp, ...chunks]), { level: 9 }); writeFileSync(new URL('../public/models.bin', import.meta.url), z); console.log('total', total, 'triangles,', (z.length / 1024).toFixed(0), 'KB'); void want; void sqrt;
