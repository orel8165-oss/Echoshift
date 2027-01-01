import './ui/style.css';
import { connect8165 } from './connect8165.js';
import { Sound } from './audio.ts';
import { loadModels } from './render/assets.ts';
import { View, type Quality } from './render/view.ts';
import { buildLevel, LEVEL_COUNT, LEVEL_NAMES } from './sim/levels.ts';
import { World, DT, type SimEvent } from './sim/world.ts';
import type { Input, V3 } from './sim/types.ts';
import { lang, pick, setLang, t, type Key, type Lang } from './ui/text.ts';

// ---------- what is kept. Progress goes to the account, settings stay on the device
interface Save { v: 1; open: number; best: Record<string, number>; done: boolean }
const fresh = (): Save => ({ v: 1, open: 0, best: {}, done: false });
let save = fresh();
const SET = 'echoshift:settings', set = { lang: 'he' as Lang, quality: 'auto' as Quality | 'auto', sens: 1, sound: 0.8, music: 0.6, fov: 74, invert: false };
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
};
const icon = (n: string) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

const sound = new Sound(); sound.vol = set.sound; sound.mus = set.music;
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
canvas.addEventListener('mousedown', (e) => { if (useTouch || mode !== 'play' || paused) return; if (document.pointerLockElement !== canvas) lock(); else if (e.button === 0) press('use'); });
addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) look(e.movementX, e.movementY, 0.0023); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'play' && !paused && !dialog && !useTouch) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play' && !paused) pause(); sound.pause(true); } else sound.pause(false); });
document.addEventListener('contextmenu', (e) => { if (e.target === canvas || touch.contains(e.target as Node)) e.preventDefault(); }); for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, (e) => e.preventDefault());
const PAD: [keyof Input, string, Key, string][] = [['slow', 'slow', 'slow', '3/1'], ['track', 'track', 'track', '4/1'], ['freeze', 'freeze', 'freeze', '2/2'], ['swap', 'swap', 'swap', '3/2'], ['use', 'use', 'use', '4/2'], ['play', 'play', 'playb', '2/3'], ['rec', 'rec', 'rec', '3/3'], ['jump', 'jump', 'jump', '4/3']];
let padEls: Record<string, HTMLElement> = {};
function buildTouch() {
  touch.replaceChildren(el('<div id="stick"><i></i></div>'), el('<div class="pad"></div>')); const pad = $('.pad'), knob = $('#stick i'), stick = $('#stick'); padEls = {};
  for (const [k, ic, label, pos] of PAD) { if (k !== 'jump' && k !== 'use' && k !== 'rec' && k !== 'play' && world && !world.has(k === 'track' ? 'track2' : k)) continue; const [c, r] = pos.split('/'), b = el(`<button class="${k}" style="grid-column:${c};grid-row:${r}" aria-label="${t(label)}">${icon(ic)}<span>${t(label)}</span></button>`); pad.append(b); padEls[k] = b; }
  const who = new Map<number, { kind: 'move' | 'look'; x: number; y: number; ox: number; oy: number; b?: HTMLElement }>();
  touch.onpointerdown = (e) => {
    e.preventDefault(); sound.start(); const b = (e.target as HTMLElement).closest<HTMLElement>('.pad button'); try { touch.setPointerCapture(e.pointerId); } catch { /* already gone */ }
    if (b) { const k = Object.keys(padEls).find((q) => padEls[q] === b)!; press(k as keyof Input); b.classList.add('dn'); who.set(e.pointerId, { kind: 'look', x: e.clientX, y: e.clientY, ox: 0, oy: 0, b }); return; }
    const left = e.clientX < innerWidth * 0.45 && ![...who.values()].some((w) => w.kind === 'move'); who.set(e.pointerId, { kind: left ? 'move' : 'look', x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY }); if (left) { stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.style.opacity = '1'; }
  };
  touch.onpointermove = (e) => { const w = who.get(e.pointerId); if (!w) return; if (w.kind === 'look') { look(e.clientX - w.x, e.clientY - w.y, 0.0052); w.x = e.clientX; w.y = e.clientY; } else { let dx = e.clientX - w.ox, dy = e.clientY - w.oy; const l = Math.hypot(dx, dy), m = 54; if (l > m) { dx *= m / l; dy *= m / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; const q = Math.min(1, l / m), d = q < 0.14 ? 0 : 1 / m; inp.s = dx * d; inp.f = -dy * d; } };
  touch.onpointerup = touch.onpointercancel = (e) => { const w = who.get(e.pointerId); if (!w) return; who.delete(e.pointerId); w.b?.classList.remove('dn'); if (w.kind === 'move') { inp.f = inp.s = 0; knob.style.transform = ''; stick.style.cssText = ''; } };
}

// ---------- heads-up display
let talkTimer = 0, H: Record<string, HTMLElement> = {};
function buildHud() {
  hud.replaceChildren(el('<div class="cross"><i></i></div>'), el('<div class="prompt" hidden></div>'), el(`<div class="top"><button id="bp" aria-label="${t('pause')}">${icon('pause')}</button><button id="bh" aria-label="${t('hint')}">${icon('bulb')}</button><span class="num">${String(level + 1).padStart(2, '0')}</span></div>`), el('<div class="talk" aria-live="polite"></div>'), el('<div class="tape"><div class="lbl"></div><div class="line"><b></b></div></div>'), el('<div class="keys"></div>'));
  H = { cross: $('.cross'), prompt: $('.prompt'), talk: $('.talk'), tape: $('.tape'), lbl: $('.tape .lbl'), bar: $('.tape .line b'), keys: $('.keys') }; $('#bp').onclick = () => pause(); $('#bh').onclick = () => hint();
  if (!useTouch && world) { const L: [string, Key, string, boolean][] = [['R', 'rec', 'rec', true], ['F', 'playb', 'play', true], ['G', 'freeze', 'freeze', world.has('freeze')], ['Q', 'swap', 'swap', world.has('swap')], ['C', 'slow', 'slow', world.has('slow')], ['X', 'track', 'track', world.has('track2')], ['E', 'use', 'use', true]]; for (const [k, n, id, on] of L) if (on) { const s = el(`<span><kbd>${k}</kbd><i style="font-style:normal">${t(n)}</i></span>`); H.keys.append(s); H['k' + id] = s; } }
  touch.hidden = !useTouch; if (useTouch) buildTouch();
}
function say(s: string, sec = 6, tip = false) { clearTimeout(talkTimer); H.talk?.classList.toggle('tip', tip); H.talk?.replaceChildren(el(`<p>${esc(s)}</p>`)); talkTimer = window.setTimeout(() => H.talk?.replaceChildren(), sec * 1000); }
let script = 0; function speak(lines: string[]) { const id = ++script; let d = 900; for (const l of lines) { setTimeout(() => { if (id === script && mode === 'play') say(l, 6.5); }, d); d += 7200; } }
function hint() { if (world) { script++; say(pick(world.def.hint), 11, true); } }
const cls = (e: HTMLElement | undefined, n: string, on: boolean) => e?.classList.toggle(n, on);
let last = '';
function drawHud(w: World) {
  const s = w.state(), tg = w.held ? null : w.target(w.player.x, w.player.y, w.player.z, w.yaw, w.pitch, w.player.up), p = w.held ? t('drop') : tg ? ('time' in tg ? t('press') : t('grab')) : '', width = s.rec ? s.n / 1200 : s.playing ? s.t : s.hasRec ? 1 : 0;
  H.bar.style.width = width * 100 + '%'; const k = [p, s.rec, s.playing, s.frozen, s.hasRec, w.track, Math.floor(s.n / 6), w.slowing, Math.ceil(w.slowCool)].join(); if (k === last) return; last = k;
  H.prompt.hidden = !p; H.prompt.textContent = p; cls(H.cross, 'hot', !!p); cls(H.tape, 'r', s.rec); cls(H.tape, 'tb', w.track === 1); H.tape.style.visibility = s.rec || s.hasRec ? 'visible' : 'hidden'; H.lbl.textContent = s.rec ? `${(s.n / 60).toFixed(1)} / 20` : `${w.has('track2') ? (w.track ? 'B · ' : 'A · ') : ''}${s.frozen ? '❄' : s.playing ? '▶' : '●'} ${((w.recs[w.track]?.n ?? 0) / 60).toFixed(1)}s`;
  for (const q of ['p', 'k'] as const) { const g = (n: string) => (q === 'p' ? padEls[n] : H['k' + n]); cls(g('rec'), 'on', s.rec); cls(g('play'), 'no', !s.hasRec && !s.rec); cls(g('play'), 'on', s.playing); cls(g('freeze'), 'no', !s.playing); cls(g('freeze'), 'on', s.frozen); cls(g('swap'), 'no', !s.playing); cls(g('slow'), 'on', w.slowing); cls(g('slow'), 'no', w.slowCool > 0); cls(g('use'), 'hot', !!p); cls(g('use'), 'no', !p); }
  if (padEls.rec) { padEls.rec.innerHTML = `${icon(s.rec ? 'stop' : 'rec')}<span>${t(s.rec ? 'stop' : 'rec')}</span>`; if (padEls.track) padEls.track.querySelector('span')!.textContent = `${t('track')} ${w.track ? 'B' : 'A'}`; padEls.use.querySelector('span')!.textContent = p || t('use'); }
}

// ---------- screens
const show = (html: string) => { const s = el(html); layer.replaceChildren(s); return s; }, on = (s: HTMLElement, q: string, f: () => void) => { const b = s.querySelector<HTMLElement>(q); if (b) b.onclick = () => { sound.start(); sound.ui(); f(); }; };
const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`, full = () => { if (useTouch && !document.fullscreenElement && !matchMedia('(display-mode:standalone)').matches && !/8165Link/.test(navigator.userAgent)) { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => {}); } };
function title() {
  mode = 'menu'; paused = false; script++; hud.hidden = touch.hidden = true; if (document.pointerLockElement) document.exitPointerLock(); const begun = save.open > 0 || !!save.best[0], name = account.user?.displayName;
  const s = show(`<main class="scr title"><div class="in"><h1 data-t="Echoshift">Echo<em>shift</em></h1><p>${t('tag')}</p><div class="row"><button class="btn go" id="go">${t(begun ? 'cont' : 'play')}</button><button class="btn" id="lv">${t('levels')}</button><button class="btn" id="sv">${t('saves')}</button><button class="btn" id="st">${t('settings')}</button></div><div class="row"><button class="btn" id="ac">${icon('user')}${esc(name ?? t('account'))}</button></div></div></main>`);
  on(s, '#go', () => { full(); void start(Math.min(save.open, LEVEL_COUNT - 1)); }); on(s, '#lv', levels); on(s, '#sv', () => void account.openSaves()); on(s, '#st', () => settings(title)); on(s, '#ac', () => void account.openAccount());
}
function levels() {
  const s = show(`<div class="scr dim"><div class="card wide"><h2>${t('levels')}</h2><div class="grid">${LEVEL_NAMES.map((n, i) => `<button class="lv ${i === Math.min(save.open, LEVEL_COUNT - 1) ? 'cur' : ''}" data-i="${i}" ${i > save.open ? 'disabled' : ''}><b>${i + 1}</b><span>${i > save.open ? t('locked') : esc(pick(n))}</span><small>${save.best[i] ? clock(save.best[i]) : ''}</small></button>`).join('')}</div><button class="btn" id="x">${t('back')}</button></div></div>`);
  s.querySelectorAll<HTMLElement>('.lv').forEach((b) => (b.onclick = () => { sound.start(); sound.ui(); full(); void start(+b.dataset.i!); })); on(s, '#x', title);
}
function settings(back: () => void) {
  const q = ['auto', 'low', 'medium', 'high', 'ultra'] as const, s = show(`<div class="scr dim"><div class="card"><h2>${t('settings')}</h2><div class="set"><label for="q">${t('quality')}</label><select id="q">${q.map((k) => `<option value="${k}" ${k === set.quality ? 'selected' : ''}>${t(k)}</option>`).join('')}</select>${([['sens', 0.3, 2.5], ['fov', 60, 100], ['sound', 0, 1], ['music', 0, 1]] as const).map(([k, a, b]) => `<label for="${k}">${t(k)}</label><input type="range" id="${k}" min="${a}" max="${b}" step="${k === 'fov' ? 1 : 0.05}" value="${set[k]}">`).join('')}<span>${t('invert')}</span><button id="iv" aria-pressed="${set.invert}">${t(set.invert ? 'on' : 'off')}</button><span>${t('lang')}</span><button id="la">${set.lang === 'he' ? 'English' : 'עברית'}</button></div><button class="btn go" id="x">${t('back')}</button></div></div>`);
  s.querySelector<HTMLSelectElement>('#q')!.onchange = (e) => { set.quality = (e.target as HTMLSelectElement).value as Quality; keep(); applyQuality(); }; for (const k of ['sens', 'fov', 'sound', 'music'] as const) s.querySelector<HTMLInputElement>('#' + k)!.oninput = (e) => { set[k] = +(e.target as HTMLInputElement).value; sound.vol = set.sound; sound.mus = set.music; sound.apply(); view.fov = set.fov; keep(); };
  on(s, '#iv', () => { set.invert = !set.invert; keep(); settings(back); }); on(s, '#la', () => { set.lang = set.lang === 'he' ? 'en' : 'he'; keep(); setLang(set.lang); settings(back); }); on(s, '#x', () => { if (mode === 'play') buildHud(); back(); });
}
function pause() {
  if (loading) return; paused = true; keys.clear(); inp.f = inp.s = 0; if (document.pointerLockElement) document.exitPointerLock(); hud.hidden = touch.hidden = true;
  const s = show(`<div class="scr dim"><div class="card"><h2>${t('room')} ${level + 1}: ${esc(pick(LEVEL_NAMES[level]))}</h2><p>${t(useTouch ? 'tMove' : 'dMove')}</p><div class="col two"><button class="btn go" id="r">${t('resume')}</button><button class="btn" id="a">${t('restart')}</button><button class="btn" id="h">${t('hint')}</button><button class="btn" id="st">${t('settings')}</button><button class="btn" id="sv">${t('saves')}</button><button class="btn" id="m">${t('menu')}</button></div></div></div>`);
  on(s, '#r', resume); on(s, '#a', () => void start(level, true)); on(s, '#h', () => { resume(); hint(); }); on(s, '#st', () => settings(pause)); on(s, '#sv', () => void account.openSaves()); on(s, '#m', title);
}
function resume() { layer.replaceChildren(); paused = false; hud.hidden = false; touch.hidden = !useTouch; last = ''; lock(); }
function win() {
  const w = world!; mode = 'over'; const was = save.best[level], better = !was || w.time < was; if (better) save.best[level] = Math.round(w.time * 10) / 10; save.open = Math.max(save.open, Math.min(level + 1, LEVEL_COUNT - 1)); const end = level === LEVEL_COUNT - 1; if (end) save.done = true; account.save(save); hud.hidden = touch.hidden = true; if (document.pointerLockElement) document.exitPointerLock();
  const s = show(`<div class="scr dim"><div class="card"><h2>${end ? t('endTitle') : t('done')}</h2>${end ? `<p>${t('end')}</p>` : ''}<div class="stats"><div class="${better && was ? 'nb' : ''}"><b>${clock(w.time)}</b><small>${better && was ? t('newBest') : t('time')}</small></div>${was ? `<div><b>${clock(Math.min(was, w.time))}</b><small>${t('best')}</small></div>` : ''}<div><b>${recs}</b><small>${t('echoes')}</small></div></div><div class="row"><button class="btn go" id="n">${end ? t('menu') : t('next')}</button><button class="btn" id="a">${t('again')}</button>${end ? '' : `<button class="btn" id="m">${t('menu')}</button>`}</div></div></div>`);
  on(s, '#n', () => (end ? title() : void start(level + 1))); on(s, '#a', () => void start(level, true)); on(s, '#m', title); s.querySelector<HTMLElement>('#n')!.focus({ preventScroll: true });
}

// ---------- running
async function enter(i: number) { const { def, grid } = buildLevel(i), w = new World(def, grid); await view.load(i, def, grid, w); world = w; level = i; prev = [w.player.x, w.player.y, w.player.z]; inp.yaw = w.yaw; inp.pitch = 0; edge = {}; acc = 0; recs = 0; w.events.length = 0; }
async function start(i: number, again = false) {
  if (loading) return; loading = true; if (!again) show(`<div class="scr dim"><p>${t('loading')}</p></div>`);
  try { await enter(i); } catch (e) { console.error(e); loading = false; const s = show(`<div class="scr dim"><div class="card"><p>${t('error')}</p><button class="btn go" id="r">${t('retry')}</button></div></div>`); on(s, '#r', () => void start(i, again)); return; }
  loading = false; mode = 'play'; paused = false; calm = 0; layer.replaceChildren(); hud.hidden = false; buildHud(); last = ''; lock(); view.dark = 1; if (!again) speak([...(i === 0 ? [t(useTouch ? 'tMove' : 'dMove')] : []), ...world!.def.talk.map(pick)]);
}
function handle(e: SimEvent, w: World) {
  view.on(e); sound.on(e, w); if (e.e === 'recStart') recs++; if (e.e === 'win') { calm = -1; setTimeout(win, 650); } if (e.e === 'recFull') say(t('full'), 4, true); if (e.e === 'desync') say(t('lost'), 4, true); if (e.e === 'die') say(t('fell'), 3.500); if (e.e === 'deny' && !w.recs[w.track] && !w.recording && w.ticks - denied > 30) denied = w.ticks; if (e.e === 'button' || e.e === 'land' || e.e === 'swap') navigator.vibrate?.(12);
}
let denied = 0, then = 0, slowFrames = 0, goodFrames = 0, autoQ: Quality = isTouch ? 'medium' : 'high';
const applyQuality = () => { view.setQuality(set.quality === 'auto' ? autoQ : set.quality); };
/** With automatic graphics, a phone that cannot keep up gets fewer pixels, and a fast one gets more. */
function tune(ms: number) { if (set.quality !== 'auto' || mode !== 'play' || paused || document.hidden) return; if (ms > 25) { slowFrames++; goodFrames = 0; } else { slowFrames = Math.max(0, slowFrames - 0.5); goodFrames++; } const order: Quality[] = ['low', 'medium', 'high'], k = order.indexOf(autoQ); if (slowFrames > 90 && k > 0) { autoQ = order[k - 1]; slowFrames = 0; capped = true; applyQuality(); } else if (goodFrames > 900 && ms < 17.500 && k >= 0 && k < 2 && !capped) { autoQ = order[k + 1]; goodFrames = 0; applyQuality(); } }
let capped = false;
function frame(now: number) {
  requestAnimationFrame(frame); const ms = Math.min(100, now - then); then = now; if (!world || loading) return; const w = world, dt = ms / 1000; tune(ms);
  if (mode === 'play' && !paused && !dialog && calm >= 0) {
    if (!useTouch) { const k = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0); inp.f = k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown'); inp.s = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'); }
    acc += dt; let n = 0; while (acc >= DT && n++ < 6) { acc -= DT; prev = [w.player.x, w.player.y, w.player.z]; w.step({ ...inp, ...edge }); edge = {}; for (const e of w.events.splice(0)) handle(e, w); } if (n > 6) acc = 0; drawHud(w); sound.frame(w);
  } else if (mode === 'menu') { w.yaw = inp.yaw + Math.sin(now / 9000) * 0.55; w.pitch = Math.sin(now / 13000) * 0.06; }
  view.resize(); view.menu = mode === 'menu'; view.render(w, paused ? 0 : dt, prev, Math.min(1, acc / DT));
}
async function main() {
  const bar = boot.querySelector<HTMLElement>('.bar b')!, fail = (m: string, retry = true) => { boot.replaceChildren(el(`<p style="letter-spacing:0;max-width:34ch;text-align:center">${m}</p>`)); if (retry) { const b = el(`<button class="btn go">${t('retry')}</button>`); b.onclick = () => location.reload(); boot.append(b); } };
  if (!document.createElement('canvas').getContext('webgl2')) return fail(t('gpu'), false);
  account.on('load', (d) => { save = { ...fresh(), ...(d ?? {}), best: { ...(d?.best ?? {}) } }; if (view && world) title(); }); account.on('flush', () => { if (save.open > 0 || save.best[0]) account.save(save); }); account.on('account', () => { if (mode === 'menu' && view && world) title(); }); account.on('dialog', (o) => { dialog = o; if (o) keys.clear(); });
  try { bar.style.width = '25%'; const models = await loadModels('./models.bin'); bar.style.width = '65%'; view = new View(canvas, models); view.fov = set.fov; applyQuality(); await account.ready; if (account.data) save = { ...fresh(), ...account.data }; const q = new URLSearchParams(location.search).get('level'); await enter(Math.min(save.open, LEVEL_COUNT - 1)); world!.player.z -= 6.500; prev = [world!.player.x, world!.player.y, world!.player.z]; bar.style.width = '100%'; if (import.meta.env.DEV) { Object.assign(window, { G: { view, sound, get world() { return world; }, set, save: () => save, start, inp, press, account } }); if (q) { title(); requestAnimationFrame(frame); boot.remove(); await start(+q - 1); return; } } }
  catch (e) { console.error(e); return fail(t('error')); }
  requestAnimationFrame(frame); title(); boot.classList.add('off'); setTimeout(() => boot.remove(), 600); await account.gate();
}
addEventListener('pointerdown', (e) => { const now = e.pointerType !== 'mouse'; if (now !== useTouch) { useTouch = now; if (mode === 'play' && !paused) buildHud(); } }, true);
void main();
