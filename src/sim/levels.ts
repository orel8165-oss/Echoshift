import { Build, registry } from './build.ts';
import './classic.ts';
import './part1.ts';
import './part2.ts';
import './part3.ts';
import './part4.ts';
import './part5.ts';
import type { Grid, LevelDef } from './types.ts';

const { metas, makers } = registry;
export const LEVEL_COUNT = metas.length, PART = 10;
export const LEVEL_NAMES = metas.map((m) => ({ he: m.he, en: m.en }));
export const PARTS = [{ he: 'היכרות', en: 'First Contact' }, { he: 'שליטה', en: 'Control' }, { he: 'זמן וכבידה', en: 'Time and Gravity' }, { he: 'צוות', en: 'Teamwork' }, { he: 'יציאה מסנכרון', en: 'Out of Sync' }];
export function buildLevel(i: number): { def: LevelDef; grid: Grid } {
  const b = new Build(); makers[i](b); const m = metas[i], tr = ([he, en]: [string, string]) => ({ he, en });
  return { grid: b.grid(), def: { id: i, he: m.he, en: m.en, start: b.start, gadgets: m.gadgets, entities: b.ents, goo: b.goos, exit: b.exitBox, shafts: b.shafts, talk: m.talk.map(tr), hint: tr(m.hint), say: b.say, checks: b.checks, shadow: b.shadow, mute: b.mute, merge: b.merge, figures: b.figures } };
}
