import { Grid, M, type Box, type Cond, type Input, type LevelDef, type V3 } from './types.ts';

export const DT = 1 / 60, GRAV = 18, SPEED = 4.5, JUMP = Math.sqrt(2 * GRAV * 1.32), MAX_REC = 20 * 60, EYE = 0.72, REACH = 2.7, CUBE = 0.4;
const SLOW_SCALE = 0.3; export const SLOW_TIME = 6, SLOW_COOL = 8;
const EPS = 1e-4;

/** Anything that bodies collide with besides the cells of the level. */
export interface Solid { kind: 'door' | 'lift' | 'bridge' | 'cube' | 'echo' | 'post' | 'player'; id: string; b: Box; dx: number; dy: number; dz: number; on: boolean }
export interface Body { x: number; y: number; z: number; hx: number; hy: number; hz: number; vx: number; vy: number; vz: number; up: 1 | -1; grounded: boolean; ground: Solid | null; flying: boolean; solid: Solid }
export interface Plate { id: string; p: V3; up: 1 | -1; down: boolean; a: number }
export interface Button { id: string; p: V3; time: number; left: number }
export interface Door { id: string; p: V3; axis: 'x' | 'z'; on: Cond; exit: boolean; open: number; want: boolean; solid: Solid }
export interface Cube extends Body { id: string; home: V3; yaw: number; prism: boolean; heldBy: 'player' | Echo | null; lit: boolean; fade: number; far: number }
export interface Laser { id: string; p: V3; d: V3; path: V3[]; end: V3; hit: boolean }
export interface Receiver { id: string; p: V3; d: V3; lit: boolean; a: number }
export interface Bridge { id: string; p: V3; d: V3; on: Cond; active: boolean; len: number; a: number; solid: Solid }
export interface Lift { id: string; a: V3; b: V3; speed: number; on: Cond; t: number; len: number; p: V3; moving: boolean; solid: Solid }
export interface Pad { id: string; p: V3; v: V3; fired: number }
export interface Field { id: string; p: V3; axis: 'x' | 'z'; w: number; h: number; box: Box; fired: number }
/** The copy that follows the player in the last chamber. */
export interface Shadow { x: number; y: number; z: number; yaw: number; pitch: number; up: 1 | -1; grounded: boolean; vx: number; vy: number; vz: number }
export interface Flip { id: string; p: V3; up: 1 | -1; fired: number }
/** One recording: x, y, z, yaw, pitch, up, grounded for every tick, and the ticks at which "use" was pressed. */
export interface Recording { data: number[]; uses: number[]; n: number }
export const STRIDE = 7;
export interface Echo { track: 0 | 1; rec: Recording; t: number; frozen: boolean; x: number; y: number; z: number; yaw: number; pitch: number; up: 1 | -1; grounded: boolean; vx: number; vy: number; vz: number; solid: Solid; usedTo: number; born: number }
export type SimEvent =
  | { e: 'step' | 'land' | 'jump' | 'die' | 'win' | 'recStart' | 'recStop' | 'recFull' | 'freeze' | 'unfreeze' | 'slowOn' | 'slowOff' | 'grab' | 'drop' | 'deny' | 'track'; p?: V3 }
  | { e: 'plateDown' | 'plateUp' | 'button' | 'buttonEnd' | 'doorOpen' | 'doorClose' | 'pad' | 'flip' | 'lit' | 'unlit' | 'bridgeOn' | 'bridgeOff' | 'cubeLost'; id: string; p: V3 }
  | { e: 'say'; he: string; en: string } | { e: 'check' | 'mute' | 'caught' | 'shadow' | 'merge'; p: V3 }
  | { e: 'play' | 'echoEnd' | 'desync' | 'swap'; track: 0 | 1; p: V3; yaw: number; from?: V3 };

const hit = (a: Box, b: Box) => a.x0 < b.x1 - EPS && a.x1 > b.x0 + EPS && a.y0 < b.y1 - EPS && a.y1 > b.y0 + EPS && a.z0 < b.z1 - EPS && a.z1 > b.z0 + EPS;
const solid = (kind: Solid['kind'], id: string, b: Box, on = true): Solid => ({ kind, id, b, dx: 0, dy: 0, dz: 0, on });
const around = (x: number, y: number, z: number, hx: number, hy: number, hz: number): Box => ({ x0: x - hx, x1: x + hx, y0: y - hy, y1: y + hy, z0: z - hz, z1: z + hz });
const setBox = (b: Box, x: number, y: number, z: number, hx: number, hy: number, hz: number) => { b.x0 = x - hx; b.x1 = x + hx; b.y0 = y - hy; b.y1 = y + hy; b.z0 = z - hz; b.z1 = z + hz; };

export class World {
  grid: Grid; def: LevelDef;
  player: Body; yaw = 0; pitch = 0; held: Cube | null = null;
  plates: Plate[] = []; buttons: Button[] = []; doors: Door[] = []; cubes: Cube[] = []; lasers: Laser[] = []; receivers: Receiver[] = []; bridges: Bridge[] = []; lifts: Lift[] = []; pads: Pad[] = []; flips: Flip[] = []; fields: Field[] = []; shadow: Shadow | null = null; muted = false; private trail: number[] = []; private trailUses: number[] = []; private stalking = false; private said = new Set<number>(); private checked = -1;
  solids: Solid[] = [];
  recs: (Recording | null)[] = [null, null]; echoes: (Echo | null)[] = [null, null];
  track: 0 | 1 = 0; recording: Recording | null = null;
  slowLeft = 0; slowCool = 0; time = 0; ticks = 0; won = false; deaths = 0;
  respawn: V3; events: SimEvent[] = []; stepDist = 0; signals = new Map<string, boolean>();

  constructor(def: LevelDef, grid: Grid) {
    this.def = def; this.grid = grid;
    const [x, y, z] = def.start.p; this.respawn = [x, y + 0.9, z]; this.yaw = def.start.yaw;
    this.player = this.body('player', 'player', x, y + 0.9, z, 0.3, 0.9, 0.3);
    for (const e of def.entities) {
      if (e.t === 'plate') this.plates.push({ id: e.id, p: e.p, up: e.up ?? 1, down: false, a: 0 });
      else if (e.t === 'button') { this.buttons.push({ id: e.id, p: e.p, time: e.time, left: 0 }); this.solids.push(solid('post', e.id, around(e.p[0], e.p[1] + 0.55, e.p[2], 0.16, 0.55, 0.16))); }
      else if (e.t === 'door') {
        const s = solid('door', e.id, around(e.p[0], e.p[1] + 1.5, e.p[2], e.axis === 'x' ? 0.15 : 1, 1.5, e.axis === 'x' ? 1 : 0.15));
        this.doors.push({ id: e.id, p: e.p, axis: e.axis, on: e.on, exit: !!e.exit, open: 0, want: false, solid: s }); this.solids.push(s);
      } else if (e.t === 'cube') {
        const c = { ...this.body('cube', e.id, e.p[0], e.p[1], e.p[2], CUBE, CUBE, CUBE), id: e.id, home: e.p, yaw: 0, prism: !!e.prism, heldBy: null, lit: false, fade: 1, far: 0 } as Cube;
        this.cubes.push(c); this.solids.push(c.solid);
      } else if (e.t === 'laser') this.lasers.push({ id: e.id, p: e.p, d: e.d, path: [], end: e.p, hit: false });
      else if (e.t === 'receiver') this.receivers.push({ id: e.id, p: e.p, d: e.d, lit: false, a: 0 });
      else if (e.t === 'bridge') {
        let n = 0; while (n < 60 && !grid.get(Math.floor(e.p[0] + e.d[0] * (n + 0.5)), Math.floor(e.p[1] - 0.5), Math.floor(e.p[2] + e.d[2] * (n + 0.5)))) n++;
        const ex = e.p[0] + e.d[0] * n, ez = e.p[2] + e.d[2] * n, wx = e.d[2] ? 1 : 0, wz = e.d[0] ? 1 : 0;
        const s = solid('bridge', e.id, { x0: Math.min(e.p[0], ex) - wx, x1: Math.max(e.p[0], ex) + wx, z0: Math.min(e.p[2], ez) - wz, z1: Math.max(e.p[2], ez) + wz, y0: e.p[1] - 0.1, y1: e.p[1] }, false);
        this.bridges.push({ id: e.id, p: e.p, d: e.d, on: e.on, active: false, len: n, a: 0, solid: s }); this.solids.push(s);
      } else if (e.t === 'lift') {
        const s = solid('lift', e.id, around(e.p[0], e.p[1] - 0.1, e.p[2], 0.98, 0.14, 0.98));
        const len = Math.hypot(e.to[0] - e.p[0], e.to[1] - e.p[1], e.to[2] - e.p[2]);
        this.lifts.push({ id: e.id, a: e.p, b: e.to, speed: e.speed, on: e.on, t: 0, len, p: [...e.p], moving: false, solid: s }); this.solids.push(s);
      } else if (e.t === 'pad') this.pads.push({ id: e.id, p: e.p, v: e.v, fired: 0 });
      else if (e.t === 'flip') this.flips.push({ id: e.id, p: e.p, up: e.up, fired: 0 });
      else this.fields.push({ id: e.id, p: e.p, axis: e.axis, w: e.w, h: e.h, fired: 0, box: around(e.p[0], e.p[1] + e.h / 2, e.p[2], e.axis === 'x' ? 0.06 : e.w / 2, e.h / 2, e.axis === 'x' ? e.w / 2 : 0.06) });
    }
    for (const t of [0, 1] as const) { const s = solid('echo', 'echo' + t, around(0, -99, 0, 0.3, 0.9, 0.3), false); this.solids.push(s); this.echoSolid.push(s); }
    this.logic(0);
  }
  echoSolid: Solid[] = [];
  private body(kind: Solid['kind'], id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number): Body {
    return { x, y, z, hx, hy, hz, vx: 0, vy: 0, vz: 0, up: 1, grounded: false, ground: null, flying: false, solid: solid(kind, id, around(x, y, z, hx, hy, hz)) };
  }
  has(g: string) { return (this.def.gadgets as string[]).includes(g); }
  get slowing() { return this.slowLeft > 0; }
  holds(c: Cond): boolean { return (Array.isArray(c) ? c : [c]).every((s) => (s[0] === '!' ? !this.signals.get(s.slice(1)) : !!this.signals.get(s))); }

  // ---------- collision
  private cells(b: Box): boolean {
    for (let z = Math.floor(b.z0 + EPS); z <= Math.floor(b.z1 - EPS); z++) for (let y = Math.floor(b.y0 + EPS); y <= Math.floor(b.y1 - EPS); y++) for (let x = Math.floor(b.x0 + EPS); x <= Math.floor(b.x1 - EPS); x++) if (this.grid.get(x, y, z)) return true;
    return false;
  }
  private tmp: Box = around(0, 0, 0, 0, 0, 0);
  /** Moves a body along one axis and returns what stopped it: a solid, 'cell', or null. */
  private axis(o: Body, ax: 0 | 1 | 2, d: number, list: Solid[]): Solid | 'cell' | null {
    if (!d) return null;
    const k = (['x', 'y', 'z'] as const)[ax], h = ax === 0 ? o.hx : ax === 1 ? o.hy : o.hz, k0 = (k + '0') as keyof Box, k1 = (k + '1') as keyof Box, t = this.tmp;
    let pos = o[k] + d, by: Solid | 'cell' | null = null;
    o[k] = pos; setBox(t, o.x, o.y, o.z, o.hx, o.hy, o.hz);
    if (this.cells(t)) { pos = d > 0 ? Math.floor(t[k1] - EPS) - h : Math.ceil(t[k0] + EPS) + h; by = 'cell'; o[k] = pos; setBox(t, o.x, o.y, o.z, o.hx, o.hy, o.hz); }
    for (const s of list) if (hit(t, s.b)) { pos = d > 0 ? s.b[k0] - h : s.b[k1] + h; by = s; o[k] = pos; setBox(t, o.x, o.y, o.z, o.hx, o.hy, o.hz); }
    return by;
  }
  private near(o: Body, skip: (s: Solid) => boolean): Solid[] {
    const b = around(o.x, o.y, o.z, o.hx, o.hy, o.hz);
    return this.solids.filter((s) => s.on && s !== o.solid && !skip(s) && !hit(b, s.b));
  }
  private move(o: Body, dx: number, dy: number, dz: number, skip: (s: Solid) => boolean, climb: boolean) {
    const list = this.near(o, skip), was = o.grounded;
    for (const [ax, d] of [[0, dx], [2, dz]] as [0 | 2, number][]) {
      const x = o.x, y = o.y, z = o.z, by = this.axis(o, ax, d, list);
      if (by && climb && was) { // a low step
        const bx = o.x, bz = o.z; o.x = x; o.z = z; this.axis(o, 1, 0.3 * o.up, list); const moved = this.axis(o, ax, d, list); this.axis(o, 1, -0.3 * o.up, list);
        if (moved) { o.x = bx; o.y = y; o.z = bz; if (ax) o.vz = 0; else o.vx = 0; }
      } else if (by) { if (ax) o.vz = 0; else o.vx = 0; }
    }
    const by = this.axis(o, 1, dy, list); o.grounded = false; o.ground = null;
    if (by) { if (dy * o.up <= 0) { o.grounded = true; o.ground = by === 'cell' ? null : by; } o.vy = 0; }
  }
  private ride(o: Body, skip: (s: Solid) => boolean) {
    const g = o.ground; if (!g || !g.on || !(g.dx || g.dy || g.dz)) return;
    const list = this.near(o, (s) => s === g || skip(s));
    this.axis(o, 0, g.dx, list); this.axis(o, 2, g.dz, list); this.axis(o, 1, g.dy, list);
  }
  /** Distance along a ray to a level cell, glass included only when asked. */
  ray(p: V3, d: V3, max: number, glass: boolean): number {
    let x = Math.floor(p[0]), y = Math.floor(p[1]), z = Math.floor(p[2]), t = 0;
    const sx = Math.sign(d[0]), sy = Math.sign(d[1]), sz = Math.sign(d[2]), f = (q: number, c: number, s: number, v: number) => (s ? (s > 0 ? c + 1 - q : q - c) / Math.abs(v) : 1e9);
    let tx = f(p[0], x, sx, d[0]), ty = f(p[1], y, sy, d[1]), tz = f(p[2], z, sz, d[2]); const ix = sx ? 1 / Math.abs(d[0]) : 1e9, iy = sy ? 1 / Math.abs(d[1]) : 1e9, iz = sz ? 1 / Math.abs(d[2]) : 1e9;
    for (let i = 0; i < 200; i++) {
      const m = this.grid.get(x, y, z); if (m && (glass || m !== M.GLASS)) return Math.min(t, max);
      if (t > max) return max;
      if (tx < ty && tx < tz) { t = tx; tx += ix; x += sx; } else if (ty < tz) { t = ty; ty += iy; y += sy; } else { t = tz; tz += iz; z += sz; }
    }
    return max;
  }
  private rayBox(p: V3, d: V3, b: Box): number {
    let t0 = 0, t1 = 1e9; const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-9) { if (p[i] < lo[i] || p[i] > hi[i]) return -1; continue; }
      const a = (lo[i] - p[i]) / d[i], c = (hi[i] - p[i]) / d[i]; t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
    }
    return t1 >= t0 ? t0 : -1;
  }

  // ---------- using things
  private aim(yaw: number, pitch: number): V3 { const c = Math.cos(pitch); return [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c]; }
  /** What "use" would act on from this pose: a button or a cube. */
  target(x: number, y: number, z: number, yaw: number, pitch: number, up: number): Button | Cube | null {
    const e: V3 = [x, y + EYE * up, z], a = this.aim(yaw, pitch); let best: Button | Cube | null = null, score = 0.72;
    const test = (o: Button | Cube, px: number, py: number, pz: number) => {
      const d: V3 = [px - e[0], py - e[1], pz - e[2]], l = Math.hypot(...d); if (l > REACH || l < 1e-3) return;
      const n: V3 = [d[0] / l, d[1] / l, d[2] / l], dot = n[0] * a[0] + n[1] * a[1] + n[2] * a[2]; if (dot < score || this.ray(e, n, l, true) < l - 0.3) return;
      for (const s of this.doors) if (s.solid.on) { const t = this.rayBox(e, n, s.solid.b); if (t >= 0 && t < l - 0.3) return; }
      score = dot; best = o;
    };
    for (const b of this.buttons) test(b, b.p[0], b.p[1] + 1.1, b.p[2]);
    for (const c of this.cubes) if (!c.heldBy && c.fade >= 1) test(c, c.x, c.y, c.z);
    return best;
  }
  private use(who: 'player' | Echo): boolean {
    const held = this.cubes.find((c) => c.heldBy === who);
    if (held) { this.release(held); return true; }
    const e = who === 'player' ? { ...this.player, yaw: this.yaw, pitch: this.pitch } : who, t = this.target(e.x, e.y, e.z, e.yaw, e.pitch, e.up);
    if (!t) return false;
    if ('time' in t) { t.left = t.time; this.events.push({ e: 'button', id: t.id, p: t.p }); } else { t.heldBy = who; t.grounded = false; this.events.push({ e: 'grab', p: [t.x, t.y, t.z] }); }
    return true;
  }
  private release(c: Cube) {
    c.heldBy = null; c.vx = c.vz = 0; c.vy = 0; this.events.push({ e: 'drop', p: [c.x, c.y, c.z] });
    if (!c.prism) return;
    for (const l of this.lasers) for (let k = 0; k + 1 < l.path.length; k++) { // a prism put down beside a beam slides into it
      const a = l.path[k], b = l.path[k + 1], dx = b[0] - a[0], dz = b[2] - a[2], q = dx * dx + dz * dz; if (q < 1) continue;
      const len = Math.sqrt(q), n: V3 = [dx / len, 0, dz / len], reach = this.ray([a[0] + n[0] * 0.02, a[1], a[2] + n[2] * 0.02], n, 80, false), t = (c.x - a[0]) * n[0] + (c.z - a[2]) * n[2], x = a[0] + n[0] * t, z = a[2] + n[2] * t, off = Math.hypot(x - c.x, z - c.z);
      if (t > 0.5 && t < reach - 0.5 && off < 0.85 && off > 1e-3) { const o = [c.x, c.z]; c.x = x; c.z = z; if (this.cells(around(x, c.y, z, CUBE, CUBE, CUBE)) || this.solids.some((s) => s.on && s !== c.solid && s.kind !== 'echo' && hit(around(x, c.y, z, CUBE, CUBE, CUBE), s.b))) { [c.x, c.z] = o; } k = 99; }
    }
    // A small nudge, so that a beam aimed near a receiver meets it. Touch screens are not precise.
    let best = 0.3; const want = c.yaw;
    for (const r of [...this.receivers, ...this.cubes.filter((q) => q.prism && q !== c && !q.heldBy).map((q) => ({ p: [q.x, q.y, q.z] as V3 }))]) {
      const dx = r.p[0] - c.x, dz = r.p[2] - c.z, y = Math.atan2(-dx, -dz), off = Math.abs(Math.atan2(Math.sin(y - want), Math.cos(y - want))), l = Math.hypot(dx, dz);
      if (off < best && this.ray([c.x, r.p[1], c.z], [dx / l, 0, dz / l], l, false) > l - 0.4) { best = off; c.yaw = y; }
    }
  }
  private lose(c: Cube) { this.events.push({ e: 'cubeLost', id: c.id, p: [c.x, c.y, c.z] }); c.heldBy = null; [c.x, c.y, c.z] = c.home; c.vx = c.vy = c.vz = 0; c.fade = 0; c.ground = null; }

  // ---------- recording
  startRec() {
    const e = this.echoes[this.track]; if (e) this.endEcho(e, 'echoEnd');
    this.recording = { data: [], uses: [], n: 0 }; this.recs[this.track] = null; this.events.push({ e: 'recStart' });
  }
  stopRec(full = false) { if (!this.recording) return; if (this.recording.n > 5) this.recs[this.track] = this.recording; this.recording = null; this.events.push({ e: full ? 'recFull' : 'recStop' }); }
  private endEcho(e: Echo, how: 'echoEnd' | 'desync') {
    for (const c of this.cubes) if (c.heldBy === e) this.release(c);
    this.echoes[e.track] = null; e.solid.on = false; this.events.push({ e: how, track: e.track, p: [e.x, e.y, e.z], yaw: e.yaw });
  }
  private playEcho() {
    const r = this.recs[this.track]; if (this.recording || !r) { this.events.push({ e: 'deny' }); return; }
    const old = this.echoes[this.track]; if (old) this.endEcho(old, 'echoEnd');
    const s = this.echoSolid[this.track]; s.on = true;
    const e: Echo = { track: this.track, rec: r, t: 0, frozen: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, up: 1, grounded: true, vx: 0, vy: 0, vz: 0, solid: s, usedTo: -1, born: this.ticks };
    this.pose(e); e.vx = e.vy = e.vz = 0; s.dx = s.dy = s.dz = 0; this.echoes[this.track] = e; this.events.push({ e: 'play', track: this.track, p: [e.x, e.y, e.z], yaw: e.yaw });
  }
  private pose(e: Echo) {
    const d = e.rec.data, i = Math.min(Math.floor(e.t), e.rec.n - 1), j = Math.min(i + 1, e.rec.n - 1), f = e.t - i, a = i * STRIDE, b = j * STRIDE, ox = e.x, oy = e.y, oz = e.z;
    const jump = Math.abs(d[b] - d[a]) + Math.abs(d[b + 1] - d[a + 1]) + Math.abs(d[b + 2] - d[a + 2]) > 1.5 ? 0 : f; // no gliding across a teleport
    e.x = d[a] + (d[b] - d[a]) * jump; e.y = d[a + 1] + (d[b + 1] - d[a + 1]) * jump; e.z = d[a + 2] + (d[b + 2] - d[a + 2]) * jump;
    e.yaw = d[a + 3] + Math.atan2(Math.sin(d[b + 3] - d[a + 3]), Math.cos(d[b + 3] - d[a + 3])) * f; e.pitch = d[a + 4] + (d[b + 4] - d[a + 4]) * f; e.up = d[a + 5] as 1 | -1; e.grounded = d[a + 6] > 0;
    const s = e.solid; s.dx = e.x - ox; s.dy = e.y - oy; s.dz = e.z - oz; setBox(s.b, e.x, e.y, e.z, 0.3, 0.9, 0.3);
  }
  private stepEcho(e: Echo, ts: number) {
    const s = e.solid;
    if (e.frozen) { s.dx = s.dy = s.dz = 0; e.vx = e.vy = e.vz = 0; return; }
    e.t += ts; if (e.t >= e.rec.n - 1) { this.endEcho(e, 'echoEnd'); return; }
    this.pose(e); e.vx = s.dx / DT; e.vy = s.dy / DT; e.vz = s.dz / DT;
    const core = around(e.x, e.y, e.z, 0.14, 0.72, 0.14);
    for (const o of this.solids) if (o.on && (o.kind === 'door' || o.kind === 'lift') && hit(core, o.b)) { this.endEcho(e, 'desync'); return; }
    for (const u of e.rec.uses) if (u > e.usedTo && u <= e.t) { this.use(e); e.usedTo = u; }
  }
  /** What the player may do now with each gadget, for the buttons on the screen. */
  state() { const e = this.echoes[this.track]; return { rec: !!this.recording, n: this.recording?.n ?? 0, hasRec: !!this.recs[this.track], playing: !!e, frozen: !!e?.frozen, t: e ? e.t / e.rec.n : 0 }; }

  // ---------- one tick
  step(i: Input) {
    if (this.won) return;
    if (this.muted) i = { ...i, rec: false, play: false, freeze: false, swap: false, slow: false, track: false };
    this.ticks++; this.time += DT; this.yaw = i.yaw; this.pitch = i.pitch;
    const P = this.player, ev = this.events;
    if (i.track && this.has('track2') && !this.recording) { this.track = this.track ? 0 : 1; ev.push({ e: 'track' }); }
    if (i.slow && this.has('slow')) { if (this.slowLeft > 0) { this.slowLeft = 0; this.slowCool = SLOW_COOL; ev.push({ e: 'slowOff' }); } else if (this.slowCool <= 0) { this.slowLeft = SLOW_TIME; ev.push({ e: 'slowOn' }); } else ev.push({ e: 'deny' }); }
    if (this.slowLeft > 0) { this.slowLeft -= DT; if (this.slowLeft <= 0) { this.slowCool = SLOW_COOL; ev.push({ e: 'slowOff' }); } } else if (this.slowCool > 0) this.slowCool -= DT;
    const ts = this.slowLeft > 0 ? SLOW_SCALE : 1;
    if (i.rec) { if (this.recording) this.stopRec(); else this.startRec(); }
    if (i.play) { if (this.recording) this.stopRec(); this.playEcho(); }
    const cur = this.echoes[this.track];
    if (i.freeze && this.has('freeze')) { if (cur) { cur.frozen = !cur.frozen; ev.push({ e: cur.frozen ? 'freeze' : 'unfreeze', p: [cur.x, cur.y, cur.z] }); } else ev.push({ e: 'deny' }); }
    if (i.swap && this.has('swap')) {
      if (cur && !this.recording) {
        const from: V3 = [P.x, P.y, P.z]; P.x = cur.x; P.y = cur.y; P.z = cur.z; P.up = cur.up; P.vx = cur.vx; P.vy = cur.vy; P.vz = cur.vz; P.flying = !cur.frozen && Math.hypot(cur.vx, cur.vz) > SPEED + 1; P.grounded = false; P.ground = null;
        this.endEcho(cur, 'echoEnd'); ev.pop(); ev.push({ e: 'swap', track: cur.track, p: [P.x, P.y, P.z], yaw: this.yaw, from });
      } else ev.push({ e: 'deny' });
    }
    if (this.recording) { // what the player does in this tick belongs to the frame stored at its end
      if (i.use) this.recording.uses.push(this.recording.n);
    }
    // moving parts
    for (const b of this.buttons) if (b.left > 0) { b.left -= DT * ts; if (b.left <= 0) { b.left = 0; ev.push({ e: 'buttonEnd', id: b.id, p: b.p }); } }
    for (const l of this.lifts) {
      const want = this.holds(l.on) ? 1 : 0, old = l.t, x = l.p[0], y = l.p[1], z = l.p[2], st = (l.speed / l.len) * DT * ts;
      l.t += Math.max(-st, Math.min(st, want - l.t)); l.moving = l.t !== old;
      if (l.t < old) { // never comes down on someone standing below
        const b = { ...l.solid.b, y0: l.solid.b.y0 - 0.06 }; b.y1 = b.y0 + 0.08; if (hit(b, P.solid.b) || this.cubes.some((c) => !c.heldBy && hit(b, c.solid.b))) { l.t = old; l.moving = false; }
      }
      for (let k = 0; k < 3; k++) l.p[k] = l.a[k] + (l.b[k] - l.a[k]) * l.t;
      const s = l.solid; s.dx = l.p[0] - x; s.dy = l.p[1] - y; s.dz = l.p[2] - z; s.b.x0 += s.dx; s.b.x1 += s.dx; s.b.y0 += s.dy; s.b.y1 += s.dy; s.b.z0 += s.dz; s.b.z1 += s.dz;
    }
    for (const e of this.echoes) if (e) this.stepEcho(e, ts);
    // player
    const noHeld = (s: Solid) => !!this.held && s === this.held.solid;
    this.ride(P, noHeld);
    const sin = Math.sin(i.yaw), cos = Math.cos(i.yaw), m = Math.max(1, Math.hypot(i.f, i.s)), f = i.f / m, s = (i.s / m) * P.up, wx = (-sin * f + cos * s) * SPEED, wz = (-cos * f - sin * s) * SPEED;
    if (!P.flying) { const k = P.grounded ? 0.28 : 0.09; P.vx += (wx - P.vx) * k; P.vz += (wz - P.vz) * k; } else { P.vx += wx * 0.004; P.vz += wz * 0.004; }
    if (i.jump && P.grounded) { P.vy = JUMP * P.up; P.grounded = false; ev.push({ e: 'jump' }); }
    P.vy -= GRAV * P.up * DT; const wasG = P.grounded, fall = -P.vy * P.up;
    this.move(P, P.vx * DT, P.vy * DT, P.vz * DT, noHeld, true);
    if (P.grounded) { if (fall > 4) ev.push({ e: 'land' }); P.flying = false; this.stepDist += Math.hypot(P.vx, P.vz) * DT; if (this.stepDist > 1.9) { this.stepDist = 0; ev.push({ e: 'step' }); } } else if (wasG) this.stepDist = 1.2;
    setBox(P.solid.b, P.x, P.y, P.z, P.hx, P.hy, P.hz);
    if (i.use && !this.use('player')) ev.push({ e: 'deny' });
    this.held = this.cubes.find((c) => c.heldBy === 'player') ?? null;
    // cubes
    for (const c of [...this.cubes].sort((a, b) => a.y - b.y)) {
      if (c.fade < 1) c.fade = Math.min(1, c.fade + DT * 1.5);
      const ox = c.x, oy = c.y, oz = c.z, h = c.heldBy;
      if (h) {
        const o = h === 'player' ? { x: P.x, y: P.y, z: P.z, yaw: this.yaw, pitch: this.pitch, up: P.up } : h, a = this.aim(o.yaw, Math.max(-0.75, Math.min(0.5, o.pitch)));
        const tx = o.x + a[0] * 1.35, ty = o.y + EYE * o.up + a[1] * 1.35 - 0.25 * o.up, tz = o.z + a[2] * 1.35, me = h === 'player' ? null : h.solid, k = 0.35;
        c.yaw = o.yaw; c.grounded = false;
        this.move(c, (tx - c.x) * k, (ty - c.y) * k, (tz - c.z) * k, (q) => q === me || q.kind === 'player' || (h === 'player' ? false : q.kind === 'echo'), false); c.vx = c.vy = c.vz = 0;
        c.far = Math.hypot(tx - c.x, ty - c.y, tz - c.z) > 0.9 ? c.far + DT : 0; if (c.far > 0.45) { c.far = 0; this.release(c); }
      } else {
        this.ride(c, () => false); c.vy -= GRAV * DT * ts; if (c.grounded) { c.vx *= 0.8; c.vz *= 0.8; }
        this.move(c, c.vx * DT * ts, c.vy * DT * ts, c.vz * DT * ts, () => false, false);
      }
      setBox(c.solid.b, c.x, c.y, c.z, CUBE, CUBE, CUBE); c.solid.dx = c.x - ox; c.solid.dy = c.y - oy; c.solid.dz = c.z - oz;
      for (const g of this.def.goo) if (c.x > g.x0 && c.x < g.x1 && c.z > g.z0 && c.z < g.z1 && c.y < g.y1 + 0.2 && c.y > g.y0 - 1) this.lose(c);
    }
    // pads and flip pads
    for (const p of this.pads) {
      p.fired = Math.max(0, p.fired - DT); const on = (o: Body, r = 0.75) => Math.hypot(o.x - p.p[0], o.z - p.p[2]) < r && Math.abs(o.y - o.hy - p.p[1]) < 0.12 && o.up === 1;
      if (on(P)) { [P.vx, P.vy, P.vz] = p.v; P.x = p.p[0]; P.z = p.p[2]; P.flying = true; P.grounded = false; p.fired = 0.5; ev.push({ e: 'pad', id: p.id, p: p.p }); }
      for (const c of this.cubes) if (!c.heldBy && on(c, 0.95)) { [c.vx, c.vy, c.vz] = p.v; c.grounded = false; p.fired = 0.5; ev.push({ e: 'pad', id: p.id, p: p.p }); }
    }
    for (const p of this.flips) {
      p.fired = Math.max(0, p.fired - DT);
      if (P.up === p.up && Math.hypot(P.x - p.p[0], P.z - p.p[2]) < 0.75 && Math.abs(P.y - P.hy * P.up - p.p[1]) < 0.12) { P.up = -P.up as 1 | -1; P.grounded = false; P.vy = -P.up * 1; p.fired = 0.6; ev.push({ e: 'flip', id: p.id, p: p.p }); }
    }
    // cleaning fields
    for (const f of this.fields) {
      f.fired = Math.max(0, f.fired - DT);
      for (const e of this.echoes) if (e && hit(e.solid.b, f.box)) { this.endEcho(e, 'desync'); f.fired = 0.6; }
      for (const c of this.cubes) if (c.fade > 0.2 && hit(c.solid.b, f.box)) { this.lose(c); f.fired = 0.6; }
    }
    this.held = this.cubes.find((c) => c.heldBy === 'player') ?? null;
    this.places(i);
    this.logic(ts);
    if (this.recording) {
      const r = this.recording; r.data.push(P.x, P.y, P.z, this.yaw, this.pitch, P.up, P.grounded ? 1 : 0); r.n++;
      if (r.n >= MAX_REC) this.stopRec(true);
    }
    for (const g of this.def.goo) if (P.x > g.x0 && P.x < g.x1 && P.z > g.z0 && P.z < g.z1 && P.y - 0.9 < g.y1 && P.y > g.y0 - 2) { this.die(); break; }
    const b = this.def.exit; if (P.x > b.x0 && P.x < b.x1 && P.y > b.y0 && P.y < b.y1 && P.z > b.z0 && P.z < b.z1) { this.won = true; if (this.recording) this.stopRec(); ev.push({ e: 'win' }); }
  }
  private inside(b: Box) { const P = this.player; return P.x > b.x0 && P.x < b.x1 && P.y > b.y0 && P.y < b.y1 && P.z > b.z0 && P.z < b.z1; }
  /** What depends on where the player is: spoken lines, checkpoints, the dead zone of the recorder, and the shadow. */
  private places(i: Input) {
    const P = this.player, d = this.def, ev = this.events;
    d.say.forEach((s, k) => { if (!this.said.has(k) && this.inside(s.box)) { this.said.add(k); ev.push({ e: 'say', he: s.he, en: s.en }); } });
    d.checks.forEach((c, k) => { if (k > this.checked && P.grounded && this.inside(c)) { this.checked = k; this.respawn = [(c.x0 + c.x1) / 2, c.y0 + 0.9, (c.z0 + c.z1) / 2]; ev.push({ e: 'check', p: this.respawn }); } });
    if (d.mute && !this.muted && this.inside(d.mute)) { this.muted = true; this.stopRec(); for (const e of this.echoes) if (e) this.endEcho(e, 'desync'); this.slowLeft = 0; ev.push({ e: 'mute', p: [P.x, P.y, P.z] }); }
    if (!d.shadow) return; if (!this.stalking && this.inside(d.shadow.box)) this.stalking = true; if (!this.stalking || this.signals.get('merge')) return;
    if (!this.trail.length && Math.hypot(P.x - this.respawn[0], P.z - this.respawn[2]) < 0.8) return; // it starts once the player moves on
    if (i.use) this.trailUses.push(this.trail.length / STRIDE); this.trail.push(P.x, P.y, P.z, this.yaw, this.pitch, P.up, P.grounded ? 1 : 0);
    const n = this.trail.length / STRIDE - 1 - Math.round(d.shadow.delay * 60); if (n < 0) return; const a = n * STRIDE, t = this.trail, o = this.shadow;
    const s: Shadow = { x: t[a], y: t[a + 1], z: t[a + 2], yaw: t[a + 3], pitch: t[a + 4], up: t[a + 5] as 1 | -1, grounded: t[a + 6] > 0, vx: o ? (t[a] - o.x) / DT : 0, vy: o ? (t[a + 1] - o.y) / DT : 0, vz: o ? (t[a + 2] - o.z) / DT : 0 };
    if (!o) ev.push({ e: 'shadow', p: [s.x, s.y, s.z] }); this.shadow = s; setBox(this.ghost.b, s.x, s.y, s.z, 0.3, 0.9, 0.3);
    if (this.trailUses[0] <= n) { this.trailUses.shift(); const b = this.target(s.x, s.y, s.z, s.yaw, s.pitch, s.up); if (b && 'time' in b) { b.left = b.time; ev.push({ e: 'button', id: b.id, p: b.p }); } }
    if (Math.hypot(s.x - P.x, s.z - P.z) < 0.5 && Math.abs(s.y - P.y) < 1.5) {
      if (d.merge && this.inside(d.merge)) { this.shadow = null; this.signals.set('merge', true); ev.push({ e: 'merge', p: [P.x, P.y, P.z] }); return; }
      ev.push({ e: 'caught', p: [P.x, P.y, P.z] }); this.die(); }
  }
  private die() {
    this.trail = []; this.trailUses = []; this.shadow = null;
    const P = this.player; this.events.push({ e: 'die', p: [P.x, P.y, P.z] }); this.deaths++; if (this.recording) this.stopRec();
    if (this.held) { this.release(this.held); this.held = null; }
    [P.x, P.y, P.z] = this.respawn; P.vx = P.vy = P.vz = 0; P.up = 1; P.flying = false; P.ground = null;
  }
  /** What the copy blocks: only light. */
  private ghost = solid('echo', 'shadow', around(0, -99, 0, 0.3, 0.9, 0.3));
  private trace(l: Laser) {
    let p: V3 = [l.p[0] + l.d[0] * 0.02, l.p[1], l.p[2] + l.d[2] * 0.02], d = l.d, from: Solid | null = null; l.path = [[...l.p]]; l.hit = false; const seen = new Set<string>();
    for (let n = 0; n < 8; n++) {
      let t = this.ray(p, d, 80, false), by: Solid | null = null;
      for (const s of [...this.solids, this.player.solid, ...(this.shadow ? [this.ghost] : [])]) if (s.on && s !== from && s.kind !== 'bridge') { const q = this.rayBox(p, d, s.b); if (q >= 0 && q < t) { t = q; by = s; } }
      const e: V3 = [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t], c = by?.kind === 'cube' ? this.cubes.find((q) => q.solid === by) : null;
      if (c?.prism && !seen.has(c.id)) { seen.add(c.id); c.lit = true; p = [c.x, c.y, c.z]; l.path.push([...p]); d = this.aim(c.yaw, 0); from = by; continue; }
      l.path.push(e); l.end = e;
      if (!by) for (const r of this.receivers) if (Math.hypot(e[0] - r.p[0], e[1] - r.p[1], e[2] - r.p[2]) < 0.45) { r.lit = true; l.hit = true; }
      break;
    }
  }
  private logic(ts: number) {
    const ev = this.events, P = this.player;
    for (const c of this.cubes) c.lit = false;
    const was = this.receivers.map((r) => r.lit); for (const r of this.receivers) r.lit = false;
    for (const l of this.lasers) this.trace(l);
    this.receivers.forEach((r, k) => { if (r.lit !== was[k]) ev.push({ e: r.lit ? 'lit' : 'unlit', id: r.id, p: r.p }); this.signals.set(r.id, r.lit); r.a += ((r.lit ? 1 : 0) - r.a) * 0.15; });
    for (const p of this.plates) {
      const on = (x: number, feet: number, z: number, up: number, r: number) => up === p.up && Math.abs(feet - p.p[1]) < 0.15 && Math.hypot(x - p.p[0], z - p.p[2]) < r;
      const h = this.shadow, d = on(P.x, P.y - 0.9 * P.up, P.z, P.up, 0.85) || (!!h && on(h.x, h.y - 0.9 * h.up, h.z, h.up, 0.85)) || this.echoes.some((e) => e && on(e.x, e.y - 0.9 * e.up, e.z, e.up, 0.85)) || this.cubes.some((c) => !c.heldBy && on(c.x, c.y - CUBE, c.z, 1, 0.95));
      if (d !== p.down) { p.down = d; if (ts) ev.push({ e: d ? 'plateDown' : 'plateUp', id: p.id, p: p.p }); } this.signals.set(p.id, d); p.a += ((d ? 1 : 0) - p.a) * 0.25;
    }
    for (const b of this.buttons) this.signals.set(b.id, b.left > 0);
    for (const b of this.bridges) { const on = this.holds(b.on); if (on !== b.active) { b.active = on; ev.push({ e: on ? 'bridgeOn' : 'bridgeOff', id: b.id, p: b.p }); } b.solid.on = on; b.a += ((on ? 1 : 0) - b.a) * 0.2; }
    for (const d of this.doors) {
      let w = this.holds(d.on); if (!w && d.open > 0.05 && hit(P.solid.b, d.solid.b)) w = true;
      if (w !== d.want) { d.want = w; if (ts) ev.push({ e: w ? 'doorOpen' : 'doorClose', id: d.id, p: d.p }); }
      d.open = Math.max(0, Math.min(1, d.open + (w ? DT * 3.2 : -DT * 3.2))); const on = d.open < 0.6;
      if (on && !d.solid.on) for (const c of this.cubes) if (hit(c.solid.b, d.solid.b)) this.lose(c);
      d.solid.on = on;
    }
  }
}
