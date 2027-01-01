// Plays every chamber with a scripted player, using only the controls a person has. Fails if a chamber cannot be finished.
import { buildLevel, LEVEL_COUNT } from '../src/sim/levels.ts';
import { World } from '../src/sim/world.ts';
import type { Input } from '../src/sim/types.ts';
export class Bot {
  w: World; yaw = 0; pitch = 0; log: Input[] = []; i: number;
  constructor(i: number) { this.i = i; const { def, grid } = buildLevel(i); this.w = new World(def, grid); this.yaw = def.start.yaw; }
  tick(o: Partial<Input> = {}) { const inp: Input = { f: 0, s: 0, yaw: this.yaw, pitch: this.pitch, ...o }; this.log.push(inp); this.w.step(inp); }
  wait(s: number) { for (let n = 0; n < s * 60; n++) this.tick(); return this; }
  press(k: keyof Input) { this.tick({ [k]: true }); return this; }
  until(f: () => boolean, what: string, max = 20) { let n = 0; while (!f()) { this.tick(); if (++n > max * 60) throw Error(`waited too long for ${what}`); } return this; }
  face(x: number, y: number, z: number) { const p = this.w.player, dx = x - p.x, dz = z - p.z; this.yaw = Math.atan2(-dx, -dz); this.pitch = Math.atan2(y - (p.y + 0.72 * p.up), Math.hypot(dx, dz)); return this; }
  go(x: number, z: number, o: { r?: number; jumpAt?: () => boolean; max?: number; stop?: () => boolean } = {}) {
    const p = this.w.player; let n = 0;
    while (Math.hypot(x - p.x, z - p.z) > (o.r ?? 0.15)) {
      if (this.w.won || o.stop?.()) return this; this.face(x, p.y + 0.72 * p.up, z); const d = Math.hypot(x - p.x, z - p.z);
      this.tick({ f: Math.min(1, d * 1.5 + 0.1), jump: o.jumpAt?.() }); if (++n > (o.max ?? 12) * 60) throw Error(`could not walk to ${x},${z}; at ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`);
    }
    return this;
  }
}
const S: ((b: Bot) => void)[] = [
  (b) => b.go(6, 11).press('rec').go(2.5, 11).wait(5).press('rec').press('play').go(6, 1.2).until(() => b.w.doors[0].open > 0.7, 'door').go(6, -4),
  (b) => { b.press('rec').go(7, 13).go(3, 11.5).wait(10).press('rec').press('play').go(7, 13).go(12.5, 7).until(() => b.w.doors[1].open > 0.7, 'side').go(17, 7).face(18.5, 0.4, 7).press('use').go(13, 7).go(4.6, 3).face(3, 0.3, 3).wait(0.5).press('use').wait(0.5);
    if (!b.w.plates[1].down) throw Error('cube is not on the plate'); b.press('play').go(7, 1.2).until(() => b.w.doors[0].open > 0.7, 'exit').go(7, -4); },
  (b) => { const p = b.w.player; b.go(6, 8).press('rec').go(6, 5.3).wait(9).press('rec').go(9, 9).press('play').go(9, 7.2, { jumpAt: () => p.z < 8.6 }).until(() => p.grounded, 'step').go(6, 5.35, { jumpAt: () => p.grounded && p.x < 7.95, r: 0.25 }).until(() => p.grounded, 'head'); if (p.y < 2.5) throw Error('not on the head ' + p.y); b.wait(0.2).go(6, 3.5, { jumpAt: () => p.grounded && p.y < 3 }).go(6, 1).until(() => b.w.doors[0].open > 0.7, 'exit').go(6, -4); },
  (b) => { b.go(8, 11).press('rec').go(4, 9.5).wait(12).press('rec').press('play').go(3, 11.5).go(1.5, 11).go(1.5, 5, {}).until(() => b.w.doors[1].open > 0.7, 'side').go(-3.6, 5).face(-5, 0.4, 5).press('use').go(1.5, 5).go(12.5, 7, {}).go(12.5, 11); b.face(12.5, 0.6, 0); b.pitch = -0.7; b.wait(0.6).press('use').wait(0.4).go(14, 7).until(() => b.w.receivers[1].lit, 'receiver').go(7, 1.2).go(7, -4); },
  (b) => { const p = b.w.player; b.go(5, 32).press('rec').go(2.8, 31.5).face(1.5, 1.1, 31.5).wait(5).press('use').wait(0.3).press('rec').until(() => !b.w.bridges[0].active, 'bridge off').press('play').go(5, 20.6).until(() => b.w.bridges[0].active, 'bridge').go(5, 9).press('rec').go(8, 8).wait(8).press('rec').go(8, 6).until(() => b.w.lifts[0].t === 0, 'lift down').press('play').go(5, 3).until(() => p.y > 4.85, 'lift').go(5, -4).go(5, -9); },
  (b) => { const p = b.w.player; b.go(6, 20).press('rec').go(6, 11, { jumpAt: () => p.grounded && p.z < 14.1, stop: () => b.w.deaths > 0 }); b.go(6, 16).press('play'); const e = () => b.w.echoes[0]!; b.until(() => !!e() && e().z < 12 && e().y < -0.75, 'fall').press('freeze'); const hz = e().z; b.go(6, hz, { jumpAt: () => p.grounded && p.z < 14.1 && p.z > 13, r: 0.25 }); if (p.y < 0.5) throw Error('fell ' + p.y); b.go(6, 5, { jumpAt: () => p.grounded && p.z > 9 }).go(6, 1).go(6, -4); },
  (b) => { const p = b.w.player; b.go(8, 27).press('rec').go(8, 24, { stop: () => p.flying }).until(() => p.grounded, 'landing').press('rec').go(2, 4, { stop: () => p.flying }).until(() => p.grounded, 'return').press('play').until(() => b.w.echoes[0]!.z < 12.5, 'arc').press('freeze').press('swap').until(() => p.grounded, 'ledge'); if (p.y < 5) throw Error('missed the ledge'); b.go(10.5, 12).go(16, 12); },
  (b) => { const B = b.w.buttons; b.go(10, 9).press('rec').go(2.6, 5).face(1.5, 1.1, 5).wait(5).press('use').wait(0.3).press('rec').press('play').go(17.4, 5).face(18.5, 1.1, 5).until(() => B[0].left > 0, 'first button').press('use').press('slow').go(10, 1).go(10, -4); },
  (b) => { b.go(3, 13).press('rec').go(1.8, 11.5).wait(0.5).press('rec').go(3.5, 11).press('play').until(() => b.w.plates[0].down, 'plate').press('freeze').go(4, 7).press('track').press('rec').go(16, 7).wait(0.5).press('rec').go(6, 7).press('play').until(() => b.w.plates[1].down, 'second plate').press('freeze').go(3, 1.2).go(3, -4); },
  (b) => { const p = b.w.player; b.go(6, 20).go(4, 19).press('rec').go(6, 18, { stop: () => p.up < 0 }).until(() => p.grounded, 'ceiling').go(3, 9).wait(0.5).press('rec').go(4.5, 7).press('play').until(() => b.w.plates[0].down, 'echo').press('freeze').go(6, 2.5, { stop: () => p.up > 0 }).until(() => p.grounded, 'floor').go(6, -4); },
  (b) => { b.go(6, 12.8).go(5, 12.5).face(3, 0.4, 12.5).press('use').go(13.5, 12).go(13.5, 10.9); b.face(13.5, 0.6, 0); b.pitch = -0.7; b.wait(0.6).press('use').wait(0.5).until(() => b.w.receivers[0].lit, 'receiver').go(14.9, 11).press('rec').go(15, 4).go(24.2, 4).face(25.5, 1.1, 4).wait(3).press('use').wait(0.2).press('rec').go(15, 4).go(15, 6).go(15, 11.3).go(13.5, 11.3).press('play').go(8, 11).go(3, 5).go(3, 1).until(() => b.w.doors[0].open > 0.7, 'exit').go(3, -4); },
  (b) => { const p = b.w.player; b.go(8, 42).go(6, 42).press('rec').go(2.5, 41).wait(0.4).press('rec').go(4.5, 40).press('play').until(() => b.w.plates[0].down, 'plate').press('freeze').press('track').go(8, 36).go(8, 25).press('rec').go(9, 23.8, { stop: () => p.flying }).until(() => p.grounded, 'landing').press('rec').go(3, 4, { stop: () => p.flying }).until(() => p.grounded, 'return').press('play').until(() => b.w.echoes[1]!.z < 12.5 && b.w.echoes[1]!.y > 5, 'arc').press('freeze').press('swap').until(() => p.grounded, 'ledge'); if (p.y < 5) throw Error('missed'); b.go(10, 12).press('rec').go(13, 12.8).wait(0.5).press('rec').go(11, 12).press('play').until(() => b.w.plates[1].down, 'echo').press('freeze').go(14.9, 11.5).go(20, 12); },
];
export function solve(i: number) { const b = new Bot(i); S[i](b); return b; }
if (process.argv[1]?.endsWith('solve.ts')) {
  let bad = 0;
  for (let i = 0; i < LEVEL_COUNT; i++) { const b = new Bot(i); let err = ''; try { S[i](b); if (!b.w.won) err = 'did not reach the exit'; } catch (e) { err = (e as Error).message; } if (err) bad++; const p = b.w.player; console.log(`${err ? 'FAIL' : 'ok  '} ${i + 1} ${b.w.time.toFixed(1)}s ${err ? err + ` at ${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}` : ''}`); }
  process.exit(bad ? 1 : 0);
}
