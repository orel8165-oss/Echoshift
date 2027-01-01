import './ui/style.css';
import { connect8165 } from './connect8165.js';
import { Sound } from './audio.ts';
import { loadModels } from './render/assets.ts';
import { View, type Quality } from './render/view.ts';
import { buildLevel, LEVEL_COUNT, LEVEL_NAMES, PART, PARTS } from './sim/levels.ts';
import { World, DT, SLOW_COOL, SLOW_TIME, type SimEvent } from './sim/world.ts';
import { signIn, type Client } from './ui/signin.ts';
import { at, width } from './ui/turn.ts';
import { board, long, type Board, type Who } from './board.ts';
import { NEW_APP, outdated } from './ui/update.ts';
import type { Gadget, Input, V3 } from './sim/types.ts';
import { lang, pick, setLang, t, type Key, type Lang } from './ui/text.ts';

// ---------- what is kept. Progress goes to the account, settings stay on the device
/** `run` is the way through all the chambers that is going on now: its clock, and the chambers it has solved. `record` is the shortest whole way, in seconds. */
interface Save { v: 2; open: number; best: Record<string, number>; done: boolean; run: { t: number; got: number[] }; record: number }
const fresh = (): Save => ({ v: 2, open: 0, best: {}, done: false, run: { t: 0, got: [] }, record: 0 });
/** The first version had 12 chambers. They kept their records and moved to new places. */
const FIRST = [0, 2, 4, 6, 8, 10, 12, 20, 30, 22, 25, 48];
const read = (d: Partial<Omit<Save, 'v'>> & { v?: number } | null): Save => { const s = { ...fresh(), ...(d ?? {}), best: { ...(d?.best ?? {}) }, v: 2 as const }; if (d && d.v !== 2) { s.best = Object.fromEntries(Object.entries(s.best).filter(([k]) => FIRST[+k] !== undefined).map(([k, v]) => [FIRST[+k], v])); s.done = false; s.open = 0; while (s.best[s.open] && s.open < LEVEL_COUNT - 1) s.open++; }
  // A save from before the clock: chambers that were solved count with the time they took. Whoever had already finished starts a new way.
  if (!d?.run) { const got = Object.keys(s.best).map(Number); s.run = got.length < LEVEL_COUNT ? { t: got.reduce((a, i) => a + s.best[i], 0), got } : { t: 0, got: [] }; } else s.run = { t: d.run.t, got: [...d.run.got] };
  return s; };
let save = fresh();
const SET = 'echoshift:settings', set = { lang: 'he' as Lang, quality: 'auto' as Quality | 'auto', sens: 1, sound: 0.8, music: 0.6, fov: 74, invert: false, cap: 0, fps: false, timer: false, size: 1, fade: 1, left: false, names: true };
try { Object.assign(set, JSON.parse(localStorage.getItem(SET) ?? '{}')); } catch { /* no storage */ }
const keep = () => { try { localStorage.setItem(SET, JSON.stringify(set)); } catch { /* no storage */ } }; setLang(set.lang);
const hub = import.meta.env.VITE_HUB as string | undefined; // a local copy of 8165 Connect, for tests
const account = connect8165<Save>({ gameId: 'echoshift', slots: 3, lang: set.lang, ...(hub ? { hub } : {}), label: (s) => (s.done ? 'כל החדרים נפתרו' : `חדר ${Math.min(s.open + 1, LEVEL_COUNT)}: ${LEVEL_NAMES[Math.min(s.open, LEVEL_COUNT - 1)].he}`), progress: (s) => Math.round((Object.keys(s.best).length / LEVEL_COUNT) * 100) });

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!, hud = $('#hud'), touch = $('#touch'), layer = $('#layer'), canvas = $<HTMLCanvasElement>('#view'), boot = $('#boot');
const el = (html: string) => { const d = document.createElement('template'); d.innerHTML = html.trim(); return d.content.firstElementChild as HTMLElement; };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const ICON: Record<string, string> = {
  jump: '<path d="M12 19V6M6 11l6-6 6 6"/>', use: '<path d="M8 12V5.5a1.5 1.5 0 013 0V11m0-1.500a1.500 1.500 0 013 0V11m0-.5a1.500 1.500 0 013 0V15a6 6 0 01-6 6h-.5a6 6 0 01-4.700-2.300L4 15.500a1.600 1.600 0 012.400-2L8 15"/>', rec: '<circle cx="12" cy="12" r="5" fill="currentColor"/><circle cx="12" cy="12" r="9"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="1.500" fill="currentColor"/>', play: '<path d="M8 5.500v13l10.500-6.500z" fill="currentColor"/>',
  freeze: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>', swap: '<path d="M4 9h15l-4-4M20 15H5l4 4"/>', slow: '<circle cx="12" cy="13" r="8"/><path d="M12 8.500V13l3 2M9.500 2.500h5"/>', track: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M3 20a5 5 0 0110 0M13.500 15.600A5 5 0 0121 20"/>', pause: '<path d="M9 6v12M15 6v12"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.9.400-1.600 1-2.100A6 6 0 0012 3z"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500a7.500 7.500 0 0115 0"/>',
  buoy: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.500"/><path d="M5.700 5.700l3.800 3.800M14.500 14.500l3.800 3.800M18.300 5.700l-3.800 3.800M9.500 14.500l-3.800 3.800"/>',
  cup: '<path d="M8 4h8v6a4 4 0 01-8 0zM8 6H4.500c0 3 1.500 4.500 3.800 4.500M16 6h3.500c0 3-1.500 4.500-3.800 4.500M12 14v4M8.500 20h7"/>', down: '<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>',
  grid: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>', disk: '<path d="M5 4h11l4 4v12H5zM8 4v5h7V4M8 20v-6h8v6"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', lock: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3"/>', check: '<path d="M5 12.500l5 5L19.500 7"/>', again: '<path d="M4.500 12a7.500 7.500 0 102.500-5.600M4.500 4v4.500H9"/>', home: '<path d="M4 11l8-7 8 7v9h-5.500v-6h-5v6H4z"/>',
};
const icon = (n: string) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

const sound = new Sound(); sound.vol = set.sound; sound.mus = set.music;
let signing: Promise<boolean> | null = null; // the game's own sign-in screen, used wherever the 8165 client would show its plain one
const auth = (gate: boolean, note = '') => (signing ??= (() => { dialog = true; keys.clear(); inp.f = inp.s = 0; if (document.pointerLockElement) document.exitPointerLock(); return signIn(account as unknown as Client, hub ?? 'https://8165-connect.pages.dev', gate, note, () => sound.ui()).finally(() => { signing = null; dialog = false; }); })());
Object.assign(account, { signInDialog: auth, openAccount: () => auth(false) });
let view: View, world: World | null = null, level = 0, mode: 'menu' | 'play' | 'over' = 'menu', paused = false, dialog = false, loading = false, prev: V3 = [0, 0, 0], acc = 0, recs = 0, calm = 0;
const isTouch = matchMedia('(hover:none) and (pointer:coarse)').matches || navigator.maxTouchPoints > 1;
let useTouch = isTouch;
const inp = { f: 0, s: 0, yaw: 0, pitch: 0 }, keys = new Set<string>(); let edge: Partial<Input> = {};
const press = (k: keyof Input) => { if (mode === 'play' && !paused && !dialog) (edge as Record<string, boolean>)[k] = true; };

// ---------- controls
const look = (dx: number, dy: number, k: number) => { if (paused || mode !== 'play' || !world) return; const u = world.player.up; inp.yaw -= dx * k * set.sens * u; inp.pitch = Math.max(-1.5, Math.min(1.5, inp.pitch - dy * k * set.sens * u * (set.invert ? -1 : 1))); };
const KEY: Record<string, keyof Input> = { Space: 'jump', KeyE: 'use', KeyR: 'rec', KeyF: 'play', KeyG: 'freeze', KeyQ: 'swap', KeyC: 'slow', KeyX: 'track' };
addEventListener('keydown', (e) => { if (dialog || (e.target as HTMLElement).closest?.('input,select')) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play') { if (paused) resume(); else pause(); } return; } keys.add(e.code); if (!e.repeat && KEY[e.code] && mode === 'play' && !paused) { press(KEY[e.code]); e.preventDefault(); } if (e.code === 'KeyH' && mode === 'play') hint(); });
addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
const lock = () => { if (!useTouch && mode === 'play' && !paused) { try { const p = canvas.requestPointerLock?.() as unknown as Promise<void> | undefined; p?.catch?.(() => {}); } catch { /* not allowed here */ } } };
canvas.addEventListener('mousedown', (e) => { if (useTouch || mode !== 'play' || paused || !e.isTrusted) return; if (document.pointerLockElement !== canvas) lock(); else if (e.button === 0) press('use'); });
addEventListener('mousemove', (e) => { if (e.isTrusted && document.pointerLockElement === canvas) look(e.movementX, e.movementY, 0.0023); });
// An admin who helps with a mouse cannot lock it on someone else's device: there a drag looks around and a click is the hand.
let drag: { x: number; y: number; far: number } | null = null; const helper = (e: PointerEvent) => !e.isTrusted && e.pointerType === 'mouse';
canvas.addEventListener('pointerdown', (e) => { if (!helper(e)) return; const [x, y] = at(e); drag = { x, y, far: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch { /* the help's own pointer */ } });
canvas.addEventListener('pointermove', (e) => { if (!drag || !helper(e)) return; const [x, y] = at(e); drag.far += Math.hypot(x - drag.x, y - drag.y); look(x - drag.x, y - drag.y, 0.0045); drag.x = x; drag.y = y; });
for (const n of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(n, (e) => { if (!drag || !helper(e)) return; if (drag.far < 6 && n === 'pointerup' && e.button === 0) press('use'); drag = null; });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'play' && !paused && !dialog && !useTouch) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play' && !paused) pause(); sound.pause(true); } else sound.pause(false); });
document.addEventListener('contextmenu', (e) => { if (e.target === canvas || touch.contains(e.target as Node)) e.preventDefault(); }); for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, (e) => e.preventDefault());
const PAD: [keyof Input, string, Key, number, number, number][] = [['jump', 'jump', 'jump', 66, 62, 38], ['use', 'use', 'use', 66, 150, 31], ['rec', 'rec', 'rec', 156, 58, 34], ['play', 'play', 'playb', 146, 140, 31], ['freeze', 'freeze', 'freeze', 234, 50, 27], ['swap', 'swap', 'swap', 222, 122, 27], ['slow', 'slow', 'slow', 66, 226, 27], ['track', 'track', 'track', 136, 214, 25]];
const RING = '<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47"/><circle cx="50" cy="50" r="47" pathLength="100"/></svg>', GAD: Record<string, [string, Key, Key, string]> = { rec: ['rec', 'rec', 'gRec', 'R'], freeze: ['freeze', 'freeze', 'gFreeze', 'G'], swap: ['swap', 'swap', 'gSwap', 'Q'], slow: ['slow', 'slow', 'gSlow', 'C'], track2: ['track', 'track', 'gTrack', 'X'] };
let padEls: Record<string, HTMLElement> = {};
const padLook = () => { touch.style.setProperty('--k', String(set.size * (width() < 560 ? 0.86 : 1))); touch.style.setProperty('--o', String(set.fade)); };
addEventListener('resize', padLook);
function buildTouch() {
  padLook(); touch.dir = set.left ? 'rtl' : 'ltr'; touch.replaceChildren(el('<div id="stick"><i></i></div>'), el(`<div class="pad ${set.names ? '' : 'bare'}"></div>`)); const pad = $('.pad'), knob = $('#stick i'), stick = $('#stick'); padEls = {};
  for (const [k, ic, label, x, y, q] of PAD) { if (k !== 'jump' && k !== 'use' && k !== 'rec' && k !== 'play' && world && !world.has(k === 'track' ? 'track2' : k)) continue; const b = el(`<button class="${k}" style="--x:${x};--y:${y};--r:${q}" aria-label="${t(label)}">${RING}${icon(ic)}<span>${t(label)}</span></button>`); pad.append(b); padEls[k] = b; }
  const who = new Map<number, { kind: 'move' | 'look'; x: number; y: number; ox: number; oy: number; b?: HTMLElement }>();
  touch.onpointerdown = (e) => {
    const [x, y] = at(e); e.preventDefault(); sound.start(); const b = (e.target as HTMLElement).closest<HTMLElement>('.pad button'); try { touch.setPointerCapture(e.pointerId); } catch { /* already gone */ }
    if (b) { const k = Object.keys(padEls).find((q) => padEls[q] === b)!; press(k as keyof Input); b.classList.add('dn'); who.set(e.pointerId, { kind: 'look', x, y, ox: 0, oy: 0, b }); return; }
    const left = (set.left ? width() - x : x) < width() * 0.45 && ![...who.values()].some((w) => w.kind === 'move'); if (left) { stick.style.insetInlineStart = 'auto'; } who.set(e.pointerId, { kind: left ? 'move' : 'look', x, y, ox: x, oy: y }); if (left) { stick.style.left = x + 'px'; stick.style.top = y + 'px'; stick.style.opacity = '1'; }
  };
  touch.onpointermove = (e) => { const w = who.get(e.pointerId), [x, y] = at(e); if (!w) return; if (w.kind === 'look') { look(x - w.x, y - w.y, 0.0052); w.x = x; w.y = y; } else { let dx = x - w.ox, dy = y - w.oy; const l = Math.hypot(dx, dy), m = 54; if (l > m) { dx *= m / l; dy *= m / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; const q = Math.min(1, l / m), d = q < 0.14 ? 0 : 1 / m; inp.s = dx * d; inp.f = -dy * d; } };
  touch.onpointerup = touch.onpointercancel = (e) => { const w = who.get(e.pointerId); if (!w) return; who.delete(e.pointerId); w.b?.classList.remove('dn'); if (w.kind === 'move') { inp.f = inp.s = 0; knob.style.transform = ''; stick.style.cssText = ''; } };
}

// ---------- heads-up display
let talkTimer = 0, H: Record<string, HTMLElement> = {}, coach = -1, coachOn = false, holdT = 0, lastTick = 0;
function buildHud() {
  hud.replaceChildren(el('<div class="cross"><i></i></div>'), el('<div class="prompt" hidden></div>'), el(`<div class="top"><button id="bp" aria-label="${t('pause')}">${icon('pause')}</button><button id="bh" aria-label="${t('hint')}">${icon('bulb')}</button><span class="side"><span class="clk n" hidden><b></b><small></small></span><span class="fps n" hidden></span></span></div>`), el('<div class="talk" aria-live="polite"></div>'), el(`<div class="low"><div class="slot"></div><div class="tape"><span class="ic"></span><div class="line"><b></b></div><span class="lbl n"></span></div></div>`), el('<div class="keys"></div>'));
  H = { cross: $('.cross'), prompt: $('.prompt'), talk: $('.talk'), tape: $('.tape'), ic: $('.tape .ic'), lbl: $('.tape .lbl'), bar: $('.tape .line b'), keys: $('.keys'), fps: $('.fps'), slot: $('.slot') }; H.fps.hidden = !set.fps; H.clk = $('.clk'); H.clkA = $('.clk b'); H.clkB = $('.clk small'); H.clk.hidden = !set.timer; $('#bp').onclick = () => pause(); $('#bh').onclick = () => hint(); coach = -1;
  if (!useTouch && world) { const L: [string, Key, string, boolean][] = [['R', 'rec', 'rec', true], ['F', 'playb', 'play', true], ['G', 'freeze', 'freeze', world.has('freeze')], ['Q', 'swap', 'swap', world.has('swap')], ['C', 'slow', 'slow', world.has('slow')], ['X', 'track', 'track', world.has('track2')], ['E', 'use', 'use', true]]; for (const [k, n, id, on] of L) if (on) { const s = el(`<span class="${id}">${icon(id)}<em style="font-style:normal">${t(n)}</em><kbd>${k}</kbd></span>`); H.keys.append(s); H['k' + id] = s; } }
  cls(hud, 'kb', !useTouch); cls(hud, 'muted', !!world?.muted); cls(touch, 'muted', !!world?.muted); touch.hidden = !useTouch; if (useTouch) buildTouch();
}
const control = (n: string) => (useTouch ? padEls[n] : H['k' + n]), pulse = (n: string | null) => { for (const e of document.querySelectorAll('.new')) e.classList.remove('new'); if (n) control(n)?.classList.add('new'); };
/** A card for a power that appears for the first time in this chamber. */
function introduce(i: number) { const had = i ? buildLevel(i - 1).def.gadgets : [], g = world!.def.gadgets.find((q: Gadget) => i > 0 && !had.includes(q)); if (!g || world!.ticks > 60) return; const [ic, name, text, key] = GAD[g], id = script; setTimeout(() => { if (mode !== 'play' || id !== script) return; H.slot.replaceChildren(el(`<div class="gad">${icon(ic)}<div><b>${t(name)}${useTouch ? '' : ` <span class="n" style="display:inline">(${key})</span>`}</b><span>${t(text)}</span></div></div>`)); pulse(ic); setTimeout(() => { if (id === script || mode === 'play') H.slot.querySelector('.gad')?.remove(); }, 9000); }, 1200); }
/** The first chamber teaches the recorder one step at a time, by what the player has done so far. */
function teach(w: World) {
  const s = w.state(), on = w.plates[0]?.down ?? false; holdT = !s.rec ? 0 : on && lastTick ? holdT + (w.ticks - lastTick) / 60 : holdT; lastTick = w.ticks; let k: number;
  if (s.playing) k = 5; else if (s.rec) k = !on && holdT < 0.1 ? 1 : holdT < 4 && on ? 2 : 3; else if (s.hasRec) k = 4; else { const p = w.plates[0]?.p; k = p && Math.hypot(w.player.x - p[0], w.player.z - p[2]) < 2.6 ? 1 : 0; if (coach >= 1) k = 1; }
  const id = k + (k === 1 && s.rec ? 0.5 : 0); if (id === coach) return; coach = id; const line: Key = id === 1.5 ? 'c2b' : k === 0 ? (useTouch ? 'c1t' : 'c1d') : (`c${k + 1}` as Key); H.slot.replaceChildren(el(`<div class="coach">${t(line)}<div class="dots">${[0, 1, 2, 3, 4, 5].map((q) => `<i class="${q <= k ? 'y' : ''}"></i>`).join('')}</div></div>`)); pulse(k === 1 && !s.rec ? 'rec' : k === 3 ? 'rec' : k === 4 ? 'play' : null);
}
function say(s: string, sec = 6, tip = false) { clearTimeout(talkTimer); H.talk?.classList.toggle('tip', tip); H.talk?.replaceChildren(el(`<p>${esc(s)}</p>`)); talkTimer = window.setTimeout(() => H.talk?.replaceChildren(), sec * 1000); }
let script = 0; function speak(lines: string[]) { const id = ++script; let d = 900; for (const l of lines) { setTimeout(() => { if (id === script && mode === 'play') say(l, 6.5); }, d); d += 7200; } }
function hint() { if (world) { script++; say(pick(world.def.hint), 11, true); } }
const cls = (e: HTMLElement | undefined, n: string, on: boolean) => e?.classList.toggle(n, on);
let last = ''; const slowMax = [SLOW_TIME, SLOW_COOL];
function drawHud(w: World) {
  const s = w.state(), tg = w.held ? null : w.target(w.player.x, w.player.y, w.player.z, w.yaw, w.pitch, w.player.up), p = w.held ? t('drop') : tg ? ('time' in tg ? t('press') : t('grab')) : '', width = s.rec ? s.n / 1200 : s.playing ? s.t : s.hasRec ? 1 : 0;
  if (coachOn) teach(w); H.bar.style.width = width * 100 + '%'; for (const [n, v] of [['rec', s.rec ? s.n / 12 : 0], ['play', s.playing ? s.t * 100 : 0], ['slow', w.slowing ? (w.slowLeft / slowMax[0]) * 100 : w.slowCool > 0 ? 100 - (w.slowCool / slowMax[1]) * 100 : 100]] as const) control(n)?.style.setProperty('--v', v.toFixed(1));
  const k = [p, s.rec, s.playing, s.frozen, s.hasRec, w.track, Math.floor(s.n / 6), w.slowing, w.slowCool > 0].join(); if (k === last) return; last = k;
  H.prompt.hidden = !p; H.prompt.textContent = p; cls(H.cross, 'hot', !!p); cls(H.tape, 'r', s.rec); cls(H.tape, 'tb', w.track === 1); H.tape.style.display = s.rec || s.hasRec ? '' : 'none'; H.ic.innerHTML = icon(s.rec ? 'rec' : s.frozen ? 'freeze' : s.playing ? 'play' : 'disk'); H.lbl.textContent = `${w.has('track2') ? (w.track ? 'B ' : 'A ') : ''}${s.rec ? (s.n / 60).toFixed(1) + ' / 20' : ((w.recs[w.track]?.n ?? 0) / 60).toFixed(1)}s`;
  const g = control; cls(g('rec'), 'on', s.rec); cls(g('play'), 'no', !s.hasRec && !s.rec); cls(g('play'), 'on', s.playing); cls(g('play'), 'tb', w.track === 1); cls(g('freeze'), 'no', !s.playing); cls(g('freeze'), 'on', s.frozen); cls(g('swap'), 'no', !s.playing); cls(g('slow'), 'on', w.slowing); cls(g('slow'), 'no', w.slowCool > 0); cls(g('use'), 'hot', !!p); cls(g('use'), 'no', !p);
  if (padEls.rec && useTouch) { padEls.rec.querySelector('.i')!.outerHTML = icon(s.rec ? 'stop' : 'rec'); padEls.rec.querySelector('span')!.textContent = t(s.rec ? 'stop' : 'rec'); if (padEls.track) padEls.track.querySelector('span')!.textContent = `${t('track')} ${w.track ? 'B' : 'A'}`; padEls.use.querySelector('span')!.textContent = p || t('use'); }
}

// ---------- screens
const show = (html: string) => { const s = el(html); layer.replaceChildren(s); return s; }, on = (s: HTMLElement, q: string, f: () => void) => { const b = s.querySelector<HTMLElement>(q); if (b) b.onclick = () => { sound.start(); sound.ui(); f(); }; };
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`, full = () => { if (useTouch && !document.fullscreenElement && !matchMedia('(display-mode:standalone)').matches && !/8165Link/.test(navigator.userAgent)) { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => {}); } };
const two = (i: number) => String(i + 1).padStart(2, '0'), count = () => Object.keys(save.best).length, nowLevel = () => { for (let i = 0; i < LEVEL_COUNT; i++) if (!save.run.got.includes(i)) return i; return 0; }, partOf = (i: number) => Math.floor(i / PART), inPart = (k: number) => LEVEL_NAMES.slice(k * PART, (k + 1) * PART).map((_n, q) => k * PART + q), partName = (k: number) => `${t('part')} <span class="n">${k + 1}</span>: ${pick(PARTS[k])}`;
const roomCard = (id: string, i: number, over: string) => `<button class="resume" id="${id}"><img src="./thumbs/${i + 1}.webp" alt=""><span class="tx"><span>${over}</span><b>${esc(pick(LEVEL_NAMES[i]))}</b></span><span class="ar"><svg class="i flip" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button>`;
const head = (s: string, extra = '') => `<div class="head"><h2>${s}</h2>${extra}<button class="x" id="x" aria-label="${t('close')}">${icon('x')}</button></div>`;
const outside = (s: HTMLElement, f: () => void) => s.addEventListener('pointerdown', (e) => { if (e.target === s) { e.preventDefault(); setTimeout(f, 60); } });
function title() {
  mode = 'menu'; paused = false; view.leave = false; script++; coachOn = false; hud.hidden = touch.hidden = true; if (document.pointerLockElement) document.exitPointerLock(); const begun = save.run.got.length > 0 || save.run.t > 5, name = account.user?.displayName, i = nowLevel();
  const s = show(`<main class="scr title"><button class="chip" id="ac"><img src="./8165.webp" alt="">${esc(name ?? t('account'))}</button><div class="in"><h1 data-t="Echoshift">Echo<em>shift</em></h1><p class="tag">${t('tag')}</p>${roomCard('go', i, `${t(begun ? 'cont' : save.record ? 'newRun' : 'play')} · ${partName(partOf(i))}`)}<div class="links"><button id="lv">${icon('grid')}${t('levels')}</button><button id="bd">${icon('cup')}${t('board')}</button><button id="sv">${icon('disk')}${t('saves')}</button><button id="st">${icon('gear')}${t('settings')}</button></div></div><button class="top5" id="b5"></button></main>`);
  const five = () => { const b = s.querySelector('#b5'); if (b) b.innerHTML = `<b>${icon('cup')}${t('boardT')}</b>${rows(5)}`; }; five(); void table().then(five); on(s, '#bd', scores); on(s, '#b5', scores);
  on(s, '#go', () => { full(); void start(i); }); on(s, '#lv', () => levels()); on(s, '#sv', () => void account.openSaves()); on(s, '#st', () => settings(title)); on(s, '#ac', () => void account.openAccount());
}
// ---------- the table of everybody's best times
let times: Board | null = null, noTimes = false;
const table = () => board(hub ?? 'https://8165-connect.pages.dev', account as unknown as Who, save.record).then((b) => { times = b; noTimes = false; }, () => { noTimes = true; });
const row = (place: number, name: string, ms: number, me: boolean) => `<li class="${me ? 'me' : ''}"><i class="n p${place}">${place}</i><span>${esc(name)}</span><b class="n">${long(ms / 1000)}</b></li>`;
function rows(n: number) {
  if (!times) return `<p>${t(noTimes ? 'noBoard' : 'getBoard')}</p>`; if (!times.top.length) return `<p>${t('noOne')}</p>`;
  const L = times.top.slice(0, n), mine = times.me && !L.some((q) => q.me) ? row(times.me.place, account.user?.displayName ?? '', times.me.ms, true) : ''; return `<ol>${L.slice(0, mine ? n - 1 : n).map((q, i) => row(i + 1, q.name, q.ms, !!q.me)).join('')}${mine}</ol>`;
}
function scores() {
  const draw = () => {
    const r = save.run, s = show(`<div class="scr sheet still" style="--w:620px"><div class="pane">${head(t('boardT'), times?.count ? `<span class="count"><span class="n">${times.count}</span> ${t('finished')}</span>` : '')}<p>${t('boardWhat')}</p>${rows(100)}<div class="mine"><div class="stats"><div><b class="n">${save.record ? long(save.record) : '–'}</b><small>${t('record')}</small></div><div><b class="n">${long(r.t)}</b><small>${t('runNow')}</small></div><div><b class="n">${r.got.length}/${LEVEL_COUNT}</b><small>${t('solved')}</small></div></div>${!account.user ? `<button class="btn go" id="in">${icon('user')}${t('boardIn')}</button>` : ''}${r.t > 5 ? `<button class="btn" id="nw">${icon('again')}${t('runNew')}</button>` : ''}</div></div></div>`);
    on(s, '#x', title); outside(s, title); on(s, '#in', () => void account.openAccount()); let sure = false; on(s, '#nw', () => { const b = s.querySelector<HTMLElement>('#nw')!; if (!sure) { sure = true; b.textContent = t('runSure'); return; } save.run = { t: 0, got: [] }; if (!account.viewing) account.save(save); draw(); });
  };
  draw(); void table().then(() => { if (layer.querySelector('.mine') && !layer.querySelector('#nw')?.textContent?.includes(t('runSure'))) { const p = layer.querySelector('.pane')!.scrollTop; draw(); layer.querySelector('.pane')!.scrollTop = p; } });
}
function levels(k = partOf(nowLevel()), still = false) {
  const open = (i: number) => i <= save.open || !!save.best[i] || !!save.best[i - 1], L = inPart(k), got = (q: number) => inPart(q).filter((i) => save.best[i]).length, shutPart = !L.some(open);
  const s = show(`<div class="scr sheet full ${still ? 'still' : ''}" style="--w:900px"><div class="pane">${head(t('levels'), `<span class="count"><span class="n">${count()}/${LEVEL_COUNT}</span> ${t('solved')}</span>`)}<div class="parts" role="tablist">${PARTS.map((_p, q) => `<button role="tab" data-k="${q}" aria-selected="${q === k}" aria-label="${t('part')} ${q + 1}"><b class="n">${q + 1}</b>${inPart(q).some(open) ? `<small class="n">${got(q)}/${PART}</small>` : icon('lock')}<i style="--v:${got(q) * (100 / PART)}"></i></button>`).join('')}</div><div class="ptitle"><b>${esc(pick(PARTS[k]))}</b><span>${t(shutPart ? 'partShut' : (`p${k + 1}` as Key))}</span></div><div class="lvs">${L.map((i) => { const shut = !open(i), best = save.best[i]; return `<button class="lv ${i === nowLevel() && !best ? 'cur' : ''}" data-i="${i}" ${shut ? 'disabled' : ''}>${shut ? icon('lock') : `<img src="./thumbs/${i + 1}.webp" alt="" loading="lazy">`}<span class="num n">${two(i)}</span>${best ? icon('check').replace('"i"', '"i ok"') : ''}<span class="tx"><span>${shut ? t('locked') : esc(pick(LEVEL_NAMES[i]))}</span>${best ? `<small class="n">${clock(best)}</small>` : ''}</span></button>`; }).join('')}</div></div></div>`);
  s.querySelectorAll<HTMLElement>('.lv').forEach((b) => (b.onclick = () => { sound.start(); sound.ui(); full(); void start(+b.dataset.i!); })); s.querySelectorAll<HTMLElement>('[data-k]').forEach((b) => (b.onclick = () => { sound.ui(); levels(+b.dataset.k!, true); })); on(s, '#x', title); outside(s, title);
}
let tab: 'g' | 'c' | 's' = 'g';
function settings(back: () => void) {
  const leave = () => { if (mode === 'play') { buildHud(); last = ''; } back(); }, again = () => { const y = layer.querySelector('.pane')?.scrollTop ?? 0; settings(back); const p = layer.querySelector<HTMLElement>('.pane')!; p.style.animation = (layer.firstElementChild as HTMLElement).style.animation = 'none'; p.scrollTop = y; };
  type Num = 'sens' | 'fov' | 'sound' | 'music' | 'size' | 'fade'; type Flag = 'invert' | 'fps' | 'timer' | 'left' | 'names'; const shown = (k: Num) => (k === 'fov' ? set.fov + '°' : Math.round(set[k] * 100) + '%');
  const slide = (k: Num, a: number, b: number) => `<div class="opt"><label class="l" for="${k}">${t(k)}<output class="n">${shown(k)}</output></label><input type="range" id="${k}" min="${a}" max="${b}" step="${k === 'fov' ? 1 : 0.05}" value="${set[k]}"></div>`, flag = (k: Flag) => `<button class="sw" role="switch" data-f="${k}" aria-checked="${set[k]}">${t(k)}<i></i></button>`, seg = (id: string, cur: string, L: [string, string][]) => `<div class="seg" data-s="${id}">${L.map(([v, n]) => `<button data-v="${v}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div>`;
  const body = tab === 'g' ? `<div class="opt"><span class="l">${t('quality')}</span>${seg('quality', set.quality, (['auto', 'low', 'medium', 'high', 'ultra'] as const).map((k) => [k, t(k)]))}<small>${t('qNote')}</small></div><div class="opt"><span class="l">${t('cap')}</span>${seg('cap', String(set.cap), [['30', '30'], ['60', '60'], ['90', '90'], ['120', '120'], ['0', t('free')]])}<small>${t('capNote')}</small></div>${flag('timer')}<div class="opt"><small>${t('timerNote')}</small></div>${flag('fps')}${slide('fov', 60, 100)}`
    : tab === 'c' ? `${slide('sens', 0.3, 2.5)}${flag('invert')}${isTouch ? slide('size', 0.75, 1.35) + slide('fade', 0.3, 1) + flag('left') + flag('names') : ''}` : `${slide('sound', 0, 1)}${slide('music', 0, 1)}<div class="opt"><span class="l">${t('lang')}</span>${seg('lang', set.lang, [['he', 'עברית'], ['en', 'English']])}</div>`;
  const s = show(`<div class="scr sheet" style="--w:470px"><div class="pane">${head(t('settings'))}<div class="tabs" role="tablist">${([['g', 'tabG'], ['c', 'tabC'], ['s', 'tabS']] as const).map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}">${t(n)}</button>`).join('')}</div>${body}${account.canHelp ? `<div class="opt helpme"><button class="item" id="help">${icon('buoy')}${t('help')}</button><small>${t('helpNote')}</small></div>` : ''}</div></div>`);
  s.querySelectorAll<HTMLElement>('[data-t]').forEach((b) => (b.onclick = () => { sound.ui(); tab = b.dataset.t as typeof tab; again(); })); s.querySelectorAll<HTMLElement>('[data-f]').forEach((b) => (b.onclick = () => { const k = b.dataset.f as Flag; set[k] = !set[k]; b.setAttribute('aria-checked', String(set[k])); sound.ui(); keep(); }));
  s.querySelectorAll<HTMLElement>('.seg button').forEach((b) => (b.onclick = () => { const k = b.parentElement!.dataset.s, v = b.dataset.v!; sound.ui(); if (k === 'quality') { set.quality = v as Quality; keep(); applyQuality(); } else if (k === 'cap') { set.cap = +v; keep(); } else { set.lang = v as Lang; setLang(set.lang); keep(); } again(); }));
  s.querySelectorAll<HTMLInputElement>('input').forEach((q) => (q.oninput = () => { const k = q.id as Num; set[k] = +q.value; q.parentElement!.querySelector('output')!.textContent = shown(k); sound.vol = set.sound; sound.mus = set.music; sound.apply(); view.fov = set.fov; keep(); })); on(s, '#x', leave); outside(s, leave);
  const help = s.querySelector<HTMLButtonElement>('#help'); if (help) help.onclick = async () => { sound.ui(); help.disabled = true; await account.requestHelp(); help.disabled = false; }; // an admin in 8165 Connect gets an alert, sees the game live and can play in it
}
function pause() {
  if (loading) return; paused = true; keys.clear(); inp.f = inp.s = 0; if (document.pointerLockElement) document.exitPointerLock(); hud.hidden = touch.hidden = true; const item = (id: string, ic: string, k: Key, go = '') => `<button class="item ${go}" id="${id}">${icon(ic)}${t(k)}</button>`;
  const s = show(`<div class="scr sheet"><div class="pane"><div class="room"><span class="num n" style="color:inherit">${two(level)}</span><div><b>${esc(pick(LEVEL_NAMES[level]))}</b><span>${save.best[level] ? `${t('best')}: <span class="n">${clock(save.best[level])}</span>` : t('pause')}</span></div></div><div class="menu cols">${item('r', 'play', 'resume', 'go')}${item('h', 'bulb', 'hint')}${item('a', 'again', 'restart')}${item('st', 'gear', 'settings')}${item('sv', 'disk', 'saves')}${item('m', 'home', 'menu')}</div></div></div>`);
  on(s, '#r', resume); on(s, '#a', () => void start(level, true)); on(s, '#h', () => { resume(); hint(); }); on(s, '#st', () => settings(pause)); on(s, '#sv', () => void account.openSaves()); on(s, '#m', title); outside(s, resume);
}
function resume() { layer.replaceChildren(); paused = false; hud.hidden = false; touch.hidden = !useTouch; last = ''; lock(); }
function win() {
  const w = world!; mode = 'over'; const was = save.best[level], better = !was || w.time < was; if (better) save.best[level] = Math.round(w.time * 10) / 10; save.open = Math.max(save.open, Math.min(level + 1, LEVEL_COUNT - 1)); const end = level === LEVEL_COUNT - 1, k = partOf(level), step = !end && level % PART === PART - 1; if (end) save.done = true;
  const run = save.run; if (!run.got.includes(level)) run.got.push(level); const whole = run.got.length === LEVEL_COUNT ? Math.round(run.t * 10) / 10 : 0, had = save.record; if (whole) { save.record = had ? Math.min(had, whole) : whole; save.run = { t: 0, got: [] }; save.done = true; } account.save(save); hud.hidden = touch.hidden = true; if (document.pointerLockElement) document.exitPointerLock();
  const s = show(`<div class="scr sheet" style="--w:430px"><div class="pane"><div class="room"><span class="num n" style="color:inherit">${two(level)}</span><div><b>${end || whole ? t('endTitle') : step ? `${t('part')} <span class="n" style="font-size:inherit;color:inherit">${k + 1}</span> ${t('partDone')}` : t('done')}</b><span>${esc(pick(LEVEL_NAMES[level]))}</span></div></div><div class="bar12">${inPart(k).map((q) => `<i class="${q === level ? 'z' : save.best[q] ? 'y' : ''}"></i>`).join('')}</div>${whole ? `<div class="whole"><small>${t(had && whole < had ? 'newBest' : 'wholeT')}</small><b class="n">${long(whole)}</b>${had ? `<span>${t('record')}: <span class="n">${long(save.record)}</span></span>` : ''}<span id="pl">${t(account.user ? 'getBoard' : 'boardIn')}</span></div>` : ''}${end ? `<p>${t('end')}</p>` : step ? `<p>${t(`p${k + 2}` as Key)}</p>` : ''}<div class="stats" ${whole ? 'hidden' : ''}><div class="${better && was ? 'nb' : ''}"><b class="n">${clock(w.time)}</b><small>${better && was ? t('newBest') : t('time')}</small></div>${was ? `<div><b class="n">${clock(Math.min(was, w.time))}</b><small>${t('best')}</small></div>` : ''}<div><b class="n">${recs}</b><small>${t('echoes')}</small></div></div>${whole ? `<button class="btn go push" id="n">${icon('cup')}${t('boardT')}</button>` : end ? `<button class="btn go push" id="n">${t('menu')}</button>` : roomCard('n', level + 1, step ? partName(k + 1) : t('next'))}<div class="two"><button class="btn" id="a">${icon('again')}${t('again')}</button>${end && !whole ? '' : `<button class="btn" id="m">${icon('home')}${t('menu')}</button>`}</div></div></div>`);
  if (whole && account.user) void table().then(() => { const p = s.querySelector('#pl'); if (p) p.innerHTML = times?.me && !noTimes ? `${t('place')} <span class="n">${times.me.place}</span> ${t('outOf')} <span class="n">${times.count}</span>` : t('later'); });
  on(s, '#n', () => (whole ? scores() : end ? title() : void start(level + 1))); on(s, '#a', () => void start(level, true)); on(s, '#m', title); s.querySelector<HTMLElement>('#n')!.focus({ preventScroll: true });
}

// ---------- running
async function enter(i: number) { const { def, grid } = buildLevel(i), w = new World(def, grid); await view.load(i, def, grid, w); world = w; level = i; prev = [w.player.x, w.player.y, w.player.z]; inp.yaw = w.yaw; inp.pitch = 0; edge = {}; acc = 0; recs = 0; w.events.length = 0; }
async function start(i: number, again = false) {
  if (loading) return; loading = true; if (!again) show(`<div class="scr wait"><div class="mark"><i></i><i></i></div><p>${t('loading')}</p></div>`);
  try { await enter(i); } catch (e) { console.error(e); loading = false; const s = show(`<div class="scr wait"><p>${t('error')}</p><button class="btn" id="r">${t('retry')}</button></div>`); on(s, '#r', () => void start(i, again)); return; }
  view.leave = false; loading = false; mode = 'play'; paused = false; calm = 0; counts = !save.run.got.includes(i); keptAt = performance.now(); layer.replaceChildren(); hud.hidden = false; buildHud(); last = ''; lock(); view.dark = 1; coachOn = i === 0; holdT = lastTick = 0; script++; if (!again) { speak(world!.def.talk.map(pick)); introduce(i); }
}
function handle(e: SimEvent, w: World) {
  view.on(e); sound.on(e, w); if (e.e === 'recStart') recs++; if (e.e === 'win') { calm = -1; setTimeout(win, w.def.merge ? 1900 : 650); if (w.def.merge) view.leave = true; } if (e.e === 'recFull') say(t('full'), 4, true); if (e.e === 'desync') say(t('lost'), 4, true); if (e.e === 'die') say(t(w.def.shadow ? 'fell2' : 'fell'), 3.500); if (e.e === 'caught') { setTimeout(() => say(t('caught'), 5), 30); } if (e.e === 'say') { script++; say(pick(e), 8); } if (e.e === 'mute') { cls(hud, 'muted', true); cls(touch, 'muted', true); } if (e.e === 'merge') { script++; setTimeout(() => say(t('merge'), 9), 900); navigator.vibrate?.([40, 60, 120]); } if (e.e === 'deny' && !w.recs[w.track] && !w.recording && w.ticks - denied > 30) denied = w.ticks; if (e.e === 'button' || e.e === 'land' || e.e === 'swap') navigator.vibrate?.(12);
}
let denied = 0, then = 0, slowFrames = 0, goodFrames = 0, autoQ: Quality = 'high', due = 0, fpsN = 0, fpsT = 0;
const applyQuality = () => { view.setQuality(set.quality === 'auto' ? autoQ : set.quality); };
/** With automatic graphics, a phone that cannot keep up gets fewer pixels, and a fast one gets more. */
function tune(ms: number) { if (set.quality !== 'auto' || mode !== 'play' || paused || document.hidden) return; const want = set.cap ? 1000 / set.cap : 0; if (ms > Math.max(25, want * 1.4)) { slowFrames++; goodFrames = 0; } else { slowFrames = Math.max(0, slowFrames - 0.5); goodFrames++; } const order: Quality[] = ['low', 'medium', 'high', 'ultra'], k = order.indexOf(autoQ); if (slowFrames > 90 && k > 0) { autoQ = order[k - 1]; slowFrames = 0; capped = true; applyQuality(); } else if (goodFrames > 900 && ms < Math.max(17.5, want * 1.1) && k >= 0 && k < 3 && !capped) { autoQ = order[k + 1]; goodFrames = 0; applyQuality(); } }
let capped = false, clkAt = 0, keptAt = 0, counts = false; // counts: this chamber is one that the way through all of them still needs
function frame(now: number) {
  requestAnimationFrame(frame);
  if (set.cap) { const step = 1000 / set.cap; if (now < due - 1.5) return; due += step; if (due < now - step || due > now + step * 2) due = now + step; } // the limit holds on average, whatever the screen's own rate is
  fpsN++; if (now - fpsT > 500) { if (set.fps && H.fps) H.fps.textContent = `${Math.round((fpsN * 1000) / (now - fpsT))} FPS`; fpsN = 0; fpsT = now; }
  const ms = Math.min(100, now - then); then = now; if (!world || loading) return; const w = world, dt = ms / 1000; tune(ms);
  if (mode === 'play' && !paused && !dialog && calm >= 0) {
    if (!useTouch) { const k = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0); inp.f = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'); inp.s = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); }
    acc += dt; let n = 0; while (acc >= DT && n++ < 6) { acc -= DT; prev = [w.player.x, w.player.y, w.player.z]; w.step({ ...inp, ...edge }); edge = {}; if (counts) save.run.t += DT; for (const e of w.events.splice(0)) handle(e, w); } if (n > 6) acc = 0; if (set.timer && now - clkAt > 90) { clkAt = now; H.clkA.textContent = long(save.run.t); H.clkB.textContent = clock(w.time); } if (now - keptAt > 30000) { keptAt = now; if (counts && !account.viewing) account.save(save); } w.yaw = inp.yaw; w.pitch = inp.pitch; drawHud(w); sound.frame(w);
  } else if (mode === 'menu') { w.yaw = inp.yaw + Math.sin(now / 9000) * 0.55; w.pitch = Math.sin(now / 13000) * 0.06; }
  view.resize(); view.menu = mode === 'menu'; view.render(w, paused ? 0 : dt, prev, Math.min(1, acc / DT));
}
async function main() {
  const bar = boot.querySelector<HTMLElement>('.bar b')!, fail = (m: string, retry = true) => { boot.replaceChildren(el(`<p style="letter-spacing:0;max-width:34ch;text-align:center">${m}</p>`)); if (retry) { const b = el(`<button class="btn go">${t('retry')}</button>`); b.onclick = () => location.reload(); boot.append(b); } };
  if (outdated()) { boot.replaceChildren(el(`<div class="old" role="alert"><div class="mark"><i></i><i></i></div><h1>${t('oldT')}</h1><p>${t('oldP')}</p><a class="btn go" href="${NEW_APP}">${icon('down')}${t('oldGo')}</a><small>${t('oldHow')}</small></div>`)); return; }
  if (!document.createElement('canvas').getContext('webgl2')) return fail(t('gpu'), false);
  account.on('load', (d) => { save = read(d); if (view && world) title(); }); account.on('flush', () => { if (save.open > 0 || save.best[0] || save.run.t > 5) account.save(save); }); account.on('account', () => { if (mode === 'menu' && view && world) title(); }); account.on('dialog', (o) => { dialog = o || !!signing; if (o) keys.clear(); });
  try { bar.style.width = '25%'; const models = await loadModels('./models.bin'); bar.style.width = '65%'; view = new View(canvas, models); view.fov = set.fov; applyQuality(); await account.ready; if (account.data) save = read(account.data); const q = new URLSearchParams(location.search).get('level'); await enter(Math.min(save.open, LEVEL_COUNT - 1)); world!.player.z -= 6.500; prev = [world!.player.x, world!.player.y, world!.player.z]; bar.style.width = '100%'; if (import.meta.env.DEV) { Object.assign(window, { G: { view, sound, get world() { return world; }, set, save: () => save, start, inp, press, account } }); if (q) { title(); requestAnimationFrame(frame); boot.remove(); await start(+q - 1); return; } } }
  catch (e) { console.error(e); return fail(t('error')); }
  requestAnimationFrame(frame); title(); boot.classList.add('off'); setTimeout(() => boot.remove(), 600); await account.gate();
}
addEventListener('pointerdown', (e) => { const now = e.pointerType !== 'mouse'; if (now !== useTouch) { useTouch = now; if (mode === 'play' && !paused) buildHud(); } }, true);
void main();
