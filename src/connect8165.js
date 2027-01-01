// 8165 Connect: sign-in and cloud saves for one game or app. No dependencies. Copied from the connect-8165 skill.
// Progress is written to this device first and copied to the player's account in the background, so playing never waits for the network.

const TEXT = {
  he: {
    title: 'חשבון 8165', why: 'נכנסים לחשבון, וההתקדמות נשמרת ועוברת איתכם בין מכשירים.', login: 'כניסה', register: 'חשבון חדש', name: 'שם משתמש', pass: 'סיסמה', shown: 'השם שיופיע במשחק',
    nameHint: '3 עד 20 אותיות באנגלית, ספרות או _', passHint: 'לפחות 8 תווים', guest: 'להמשיך בלי חשבון', close: 'סגירה', out: 'יציאה מהחשבון', ended: 'החיבור לחשבון הסתיים. צריך להיכנס שוב.', offlineErr: 'אין חיבור לאינטרנט. נסו שוב.',
    s_guest: 'ההתקדמות נשמרת רק במכשיר הזה', s_saved: 'הכול שמור בחשבון', s_saving: 'שומר בחשבון…', s_offline: 'אין חיבור. ההתקדמות שמורה במכשיר ותעלה לחשבון אחר כך.', s_viewing: 'צפייה בלבד. שום דבר לא נשמר.', view: 'צפייה בלבד', badView: 'הקישור לצפייה פג. פותחים שוב מלוח הניהול.',
    twoTitle: 'מאיזו שמירה להמשיך?', twoText: 'שיחקת באותה שמירה גם כאן וגם במקום אחר. השמירה השנייה תימחק.', mine: 'מהמכשיר הזה', theirs: 'מהחשבון',
    moveTitle: 'להעביר את ההתקדמות לחשבון?', moveText: 'יש במכשיר הזה התקדמות ששוחקה בלי חשבון.', yes: 'להעביר', no: 'לא עכשיו', full: 'אין מקום פנוי בחשבון, אז חלק מהשמירות נשארו במכשיר.',
    go: 'כניסה עם \u20668165 Connect\u2069', byName: 'עם שם משתמש וסיסמה', badCode: 'החיבור לא הושלם. נסו שוב.',
    saves: 'שמירות', slot: 'שמירה', empty: 'שמירה חדשה', now: 'פתוחה עכשיו', del: 'מחיקה', delTitle: 'למחוק את השמירה?', delText: 'אי אפשר להחזיר אותה.', cancel: 'ביטול',
  },
  en: {
    title: '8165 account', why: 'Sign in and your progress is saved and follows you between devices.', login: 'Sign in', register: 'New account', name: 'Username', pass: 'Password', shown: 'Name shown in the game',
    nameHint: '3 to 20 English letters, digits or _', passHint: 'At least 8 characters', guest: 'Continue without an account', close: 'Close', out: 'Sign out', ended: 'Your account was signed out. Please sign in again.', offlineErr: 'No internet connection. Please try again.',
    s_guest: 'Progress is kept on this device only', s_saved: 'Everything is saved to your account', s_saving: 'Saving to your account…', s_offline: 'No connection. Progress is kept here and will be sent later.', s_viewing: 'View only. Nothing is saved.', view: 'View only', badView: 'This viewing link expired. Open it again from the dashboard.',
    twoTitle: 'Which save do you want to continue?', twoText: 'You played the same save here and somewhere else. The other one will be deleted.', mine: 'From this device', theirs: 'From the account',
    moveTitle: 'Move your progress to the account?', moveText: 'This device has progress that was played without an account.', yes: 'Move it', no: 'Not now', full: 'The account has no free slot, so some saves stayed on this device.',
    go: 'Sign in with 8165 Connect', byName: 'Use a username and password', badCode: 'Connecting did not finish. Please try again.',
    saves: 'Saves', slot: 'Save', empty: 'New save', now: 'Open now', del: 'Delete', delTitle: 'Delete this save?', delText: 'It cannot be brought back.', cancel: 'Cancel',
    e400: 'Please check the username and password.', e401: 'Wrong username or password.', e409: 'This username is taken.', e429: 'Too many tries. Please wait and try again.',
  },
};
const CSS = `:host{all:initial}*{box-sizing:border-box}
dialog,.badge{font:400 17px/1.45 var(--c8-font,system-ui,sans-serif);color:#141d3b}
dialog{border:0;border-radius:22px;padding:24px;width:min(430px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;background:#fff;box-shadow:0 20px 60px #0007}dialog[open]{display:grid;gap:14px}dialog::backdrop{background:#0b1024b0}
h2{margin:0;font-size:23px;line-height:1.25}p{margin:0;color:#525b78}.err{color:#b3202e;font-weight:600}.err:empty{display:none}
button,input{font:inherit;color:inherit;min-height:48px;border-radius:13px}button{border:0;padding:8px 18px;font-weight:600;background:#eceff8;cursor:pointer}button:disabled{opacity:.55}button.go{background:#7a33cf;color:#fff}button.bad{background:#fde8ea;color:#a81c2a}
button:focus-visible,input:focus-visible{outline:3px solid #22c3ee;outline-offset:2px}input{width:100%;border:2px solid #d5daea;background:#fff;padding:8px 14px}label{display:grid;gap:4px;font-weight:600}label small{font-weight:400;color:#525b78}
form,.col{display:grid;gap:12px}[hidden]{display:none!important}.seg,.two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.seg [aria-pressed=true]{background:#141d3b;color:#fff}.two button{display:grid;gap:2px;align-content:center;padding:14px}.two small{font-weight:400}
.slots{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.slot{display:grid;gap:6px;align-content:start}.slot>button:first-child{min-height:92px;display:grid;gap:2px;align-content:center;text-align:start}.slot small{font-weight:400}.slot .on{box-shadow:inset 0 0 0 3px #7a33cf}.slot .bad{min-height:44px}
@media (min-width:600px){dialog:has(.slots){width:620px}.slots{grid-template-columns:repeat(3,1fr)}}
@media (max-height:500px) and (min-width:600px){dialog{width:620px;padding:16px 20px;gap:10px}h2{font-size:20px}form{grid-template-columns:1fr 1fr;align-items:start}form .go{grid-column:1/-1}button,input{min-height:44px}.slot>button:first-child{min-height:74px}}
.badge{position:fixed;z-index:2147483000;bottom:calc(10px + env(safe-area-inset-bottom));left:50%;translate:-50% 0;background:#141d3b;color:#fff;border-radius:99px;padding:6px 18px;font-weight:600;pointer-events:none}`;

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const put = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
class ApiError extends Error { constructor(status, body) { super(body.error ?? ''); this.status = status; this.body = body; } }
const blank = (owner) => ({ owner, last: 1, lastDirty: false, cells: {}, gone: [] });

class Connect {
  constructor(o) {
    this.o = { hub: 'https://8165-connect.pages.dev', slots: 1, lang: 'he', label: () => '', progress: () => 0, ...o };
    if (!this.o.gameId) throw new Error('connect8165: gameId is required');
    this.base = `8165:${this.o.gameId}`; this.fns = {}; this.q = Promise.resolve(); this.started = false; this.viewing = false; this.user = null; this.token = ''; this.status = 'guest';
    const acc = read(`${this.base}:account`); if (acc?.token) { this.token = acc.token; this.user = acc.user; this.status = 'saving'; }
    this.st = this.open(); this.ready = Promise.resolve().then(() => this.start());
  }

  // ---------------------------------------------------------------- for the game
  /** Events: load(data|null), flush(), account(user|null), status(text), dialog(isOpen). Returns a function that stops listening. */
  on(name, fn) { (this.fns[name] ??= []).push(fn); return () => { this.fns[name] = this.fns[name].filter((f) => f !== fn); }; }
  emit(name, v) { for (const f of this.fns[name] ?? []) f(v); }
  /** The open save, or null when that slot is empty. */
  get data() { const c = this.st.cells[this.st.last]; return c ? JSON.parse(c.json) : null; }
  get slot() { return this.st.last; }
  /** Who is playing. Prefix any other localStorage key of the game with it, so accounts on one device never mix. */
  get player() { return this.viewing ? 'view' : this.user?.id ?? 'guest'; }
  /** Keeps the open save. Cheap when nothing changed, so it can be called often. */
  save(data) {
    if (!data || typeof data !== 'object') throw new Error('connect8165: save() needs an object');
    const st = this.st, json = JSON.stringify(data), c = st.cells[st.last]; if (c?.json === json) return;
    st.cells[st.last] = { json, rev: c?.rev ?? 0, dirty: true, at: Date.now() }; this.keep(st); this.later(2);
  }
  /** All slots, null for an empty one. */
  list() { return Array.from({ length: this.o.slots }, (_, i) => { const c = this.st.cells[i + 1]; if (!c) return null; const data = JSON.parse(c.json); return { slot: i + 1, data, at: c.at, ...this.describe(data) }; }); }
  select(slot) { if (!(slot >= 1 && slot <= this.o.slots)) throw new Error('connect8165: no such slot'); this.emit('flush'); if (this.st.last !== slot) { this.st.last = slot; this.st.lastDirty = true; } this.keep(this.st); this.later(1); this.emit('load', this.data); }
  remove(slot) { const st = this.st, c = st.cells[slot]; if (!c) return; delete st.cells[slot]; if (!st.gone.includes(slot)) st.gone.push(slot); this.keep(st); this.later(0); if (slot === st.last) this.emit('load', null); }
  /** Asks to sign in before playing. Resolves once signed in, or when the player goes on without an account. */
  async gate() { await this.ready; if (!this.user && !this.viewing) await this.signInDialog(true); }
  /** The button "8165 account": sign-in for a guest, account details for a signed-in player. */
  async openAccount() {
    if (!this.user) return this.signInDialog(false);
    const t = this.t, line = el('p', {}, t[`s_${this.status}`]), stop = this.on('status', () => { line.textContent = t[`s_${this.status}`]; });
    const act = await this.dialog((done) => [el('h2', {}, this.user.displayName), el('p', {}, el('bdi', {}, `@${this.user.username}`)), line,
      !this.viewing && el('button', { class: 'bad', onclick: () => done('out') }, t.out), el('button', { onclick: () => done() }, t.close)]);
    stop(); if (act === 'out') await this.signOut();
  }
  /** A ready-made grid of the save slots. */
  async openSaves() {
    const t = this.t; this.emit('flush');
    for (;;) {
      const pick = await this.dialog((done) => [el('h2', {}, t.saves), el('div', { class: 'slots' }, this.list().map((s, i) => el('div', { class: 'slot' },
        el('button', { class: this.slot === i + 1 ? 'on' : '', onclick: () => done(i + 1) }, `${t.slot} ${i + 1}`, el('small', {}, s ? `${s.label ? `${s.label} · ` : ''}${s.progress}%` : t.empty), this.slot === i + 1 && el('small', {}, t.now)),
        s && el('button', { class: 'bad', onclick: () => done(-(i + 1)) }, t.del)))), el('button', { onclick: () => done() }, t.close)]);
      if (!pick) return; if (pick > 0) { this.select(pick); return; }
      if (await this.ask(t.delTitle, t.delText, t.del, t.cancel, 'bad')) this.remove(-pick);
    }
  }
  /** Can this copy leave for 8165 Connect and come back? An Android app can once links to its site open it, which its build says with `appendUserAgent: "8165Link"`. */
  get canConnect() { return window.top === window && (!window.Capacitor?.isNativePlatform?.() || !!this.o.links || /\b8165Link\b/.test(navigator.userAgent)); }
  /** "Sign in with 8165 Connect": opens its app, or its site where there is no app. After the player accepts there, the game opens again signed in. */
  connect() {
    if (!navigator.onLine) throw new Error(this.t.offlineErr);
    if (this.started) this.emit('flush'); location.href = `${this.o.hub}/connect?app=${encodeURIComponent(this.o.gameId)}`;
  }
  /** mode: login, register or code. Throws an Error with a message that can be shown to the player. */
  async signIn(mode, fields) {
    if (this.started) this.emit('flush');
    let r; try { r = await this.api('signin', 'POST', { ...fields, mode, gameId: this.o.gameId }, ''); } catch (e) { throw new Error(e instanceof ApiError ? (mode === 'code' && this.t.badCode) || (this.o.lang !== 'he' && this.t[`e${e.status}`]) || e.message : this.t.offlineErr); }
    if (this.token) void this.api('signout', 'POST', {}).catch(() => {}); // the session this one replaces
    this.token = r.token; this.user = r.user; put(`${this.base}:account`, { token: r.token, user: r.user }); this.st = this.open(); this.set('saving'); this.emit('account', this.user);
    await this.pull(true); await this.adopt();
  }
  async signOut() {
    this.emit('flush'); await this.push(); const st = this.st; if (!Object.values(st.cells).some((c) => c.dirty) && !st.gone.length) put(`${this.base}:${st.owner}`, null); // unsent progress waits here for the next sign-in
    void this.api('signout', 'POST', {}).catch(() => {}); this.forget();
  }

  // ---------------------------------------------------------------- starting
  get t() { return TEXT[this.o.lang] ?? TEXT.en; }
  async start() {
    const [, view, code] = /#8165(view)?=([\w-]+)/.exec(location.hash) ?? []; if (code) history.replaceState(null, '', location.pathname + location.search);
    if (view) await this.view(code).catch(() => { void this.tell(this.t.badView); });
    if (!this.viewing) { const job = code && !view ? this.signIn('code', { code }).catch((e) => { if (!this.user) void this.tell(e.message); return this.pull(true); }) : this.pull(true); await Promise.race([job, new Promise((r) => setTimeout(r, 2500))]); }
    this.started = true; this.emit('load', this.data);
    addEventListener('online', () => void this.pull()); addEventListener('pagehide', () => { this.emit('flush'); void this.push(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.emit('flush'); void this.push(true); } else void this.pull(); });
    addEventListener('hashchange', () => { if (/#8165(view)?=/.test(location.hash)) location.reload(); }); // the game was already open when 8165 Connect sent the player here
  }
  /** An 8165 admin looks at a player's saves. All of it stays in memory, and the server refuses writes as well. Inside 8165 Connect its own frame says who is being viewed. */
  async view(code) {
    const r = await this.api('signin', 'POST', { code, mode: 'code', gameId: this.o.gameId }, ''), s = await this.api('saves', 'GET', undefined, r.token);
    this.viewing = true; this.token = r.token; this.user = r.user; this.st = blank('view'); for (const c of s.saves) this.take(this.st, c); if (s.last) this.st.last = s.last;
    this.set('viewing'); this.emit('account', this.user); if (window.top === window) this.root.append(el('div', { class: 'badge', dir: this.dir }, `${this.t.view} · ${r.user.displayName}`));
  }

  // ---------------------------------------------------------------- storage and syncing
  open() { const owner = this.user?.id ?? 'guest'; return read(`${this.base}:${owner}`) ?? blank(owner); }
  keep(st) { if (!this.viewing) put(`${this.base}:${st.owner}`, st); }
  set(s) { if (this.status !== s) { this.status = s; this.emit('status', s); } }
  describe(data) { return { label: String(this.o.label(data) ?? '').slice(0, 60), progress: Math.max(0, Math.min(100, Math.round(+this.o.progress(data) || 0))) }; }
  take(st, s) { st.cells[s.slot] = { json: JSON.stringify(s.data), rev: s.rev, dirty: false, at: s.rev }; }
  async api(path, method, body, token = this.token, keepalive = false) {
    const text = body && JSON.stringify(body), res = await fetch(`${this.o.hub}/api/game/${path}`, { method, body: text, keepalive: keepalive && (text?.length ?? 0) < 20000, headers: { ...(text && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) } });
    const data = await res.json().catch(() => ({})); if (!res.ok) throw new ApiError(res.status, data); return data;
  }
  /** One sync at a time, so answers never cross. */
  lock(fn) { const p = this.q.then(fn); this.q = p.catch((e) => console.error('8165 Connect', e)); return p; }
  later(sec) {
    if (!this.user || this.viewing) return; const at = Date.now() + sec * 1000; if (this.due && this.due <= at) return; this.due = at; clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.due = 0; void (this.status === 'offline' ? this.pull() : this.push()); }, sec * 1000);
  }
  push(keepalive) { return this.lock(() => this.send(keepalive)); }
  pull(first = false) { return this.lock(() => this.fetch(first)); }
  failed(e, st) { if (this.st !== st) return; if (e instanceof ApiError && e.status === 401) this.lost(); else { this.set('offline'); this.later(20); } }
  async fetch(first) {
    if (!this.user || this.viewing) return; const st = this.st, early = !this.started; let r;
    try { r = await this.api('saves', 'GET'); } catch (e) { this.failed(e, st); if (first && this.started && this.st === st) this.emit('load', this.data); return; }
    if (this.st !== st) return; if (early && this.started) first = false; // the answer came late and the player is already playing
    this.user = r.user; put(`${this.base}:account`, { token: this.token, user: r.user });
    const was = this.st.cells[st.last]?.json, slot = st.last, at = new Map(r.saves.map((s) => [s.slot, s]));
    for (let n = 1; n <= this.o.slots; n++) {
      const c = st.cells[n], s = at.get(n); if (st.gone.includes(n)) continue;
      if (!s) { if (c && !c.dirty) { if (first || n !== st.last) delete st.cells[n]; else c.rev = 0; } continue; } // deleted on another device
      if (c?.rev === s.rev) continue; if (c?.dirty) { await this.settle(st, s); if (this.st !== st) return; } else this.take(st, s);
    }
    if (first && !st.lastDirty && r.last && r.last <= this.o.slots) st.last = r.last;
    this.keep(st); if (this.started && (first || slot !== st.last || st.cells[slot]?.json !== was)) this.emit('load', this.data); await this.send();
  }
  /** The same save moved on here and on another device: the player chooses. */
  async settle(st, s) {
    const c = st.cells[s.slot], mine = JSON.parse(c.json); if (JSON.stringify(s.data) === c.json) { c.rev = s.rev; c.dirty = false; this.keep(st); return; } // our own save, sent while the game was closing
    if (await this.choose(mine, c.at, s.data, s.rev)) { const now = st.cells[s.slot] ?? c; now.rev = s.rev; now.dirty = true; st.cells[s.slot] = now; } else this.take(st, s); this.keep(st);
  }
  async send(keepalive) {
    if (!this.user || this.viewing) return; const st = this.st, todo = () => Object.keys(st.cells).map(Number).filter((n) => st.cells[n].dirty && st.cells[n].bad !== st.cells[n].json);
    if (!todo().length && !st.gone.length && !st.lastDirty) { this.set('saved'); return; } this.set('saving');
    try {
      while (st.gone.length) { await this.api('saves', 'DELETE', { slot: st.gone[0] }, this.token, keepalive); st.gone.shift(); this.keep(st); if (this.st !== st) return; }
      for (const n of todo()) {
        const c = st.cells[n], json = c.json, data = JSON.parse(json);
        try {
          const r = await this.api('saves', 'PUT', { slot: n, data, base: c.rev, last: n === st.last, ...this.describe(data) }, this.token, keepalive), now = st.cells[n];
          if (now) { now.rev = r.rev; now.dirty = now.json !== json; } if (n === st.last) st.lastDirty = false;
        } catch (e) {
          if (e.status === 400) { c.bad = json; console.error('8165 Connect refused this save. It must stay under 200,000 characters of JSON.', e.message); continue; }
          if (!(e.status === 409 && e.body.save)) throw e; if (this.st !== st) return;
          await this.settle(st, e.body.save); if (this.st === st && n === st.last && st.cells[n].json !== json) this.emit('load', this.data);
        }
        this.keep(st); if (this.st !== st) return;
      }
      if (st.lastDirty) { await this.api('saves', 'PUT', { slot: st.last }, this.token, keepalive); st.lastDirty = false; this.keep(st); }
      if (this.st !== st) return; this.set('saved'); if (todo().length) this.later(2);
    } catch (e) { this.failed(e, st); }
  }
  forget() { clearTimeout(this.timer); this.due = 0; this.token = ''; this.user = null; put(`${this.base}:account`, null); this.st = this.open(); this.set('guest'); this.emit('account', null); if (this.started) this.emit('load', this.data); }
  /** The account signed this device out: password changed, or the game was detached in 8165 Connect. */
  lost() { this.forget(); void this.signInDialog(true, this.t.ended); }
  /** Progress made before signing in moves into the account, never over something that is already there without asking. */
  async adopt() {
    const g = read(`${this.base}:guest`), st = this.st, found = Object.keys(g?.cells ?? {}).map(Number); if (!found.length || this.viewing || !this.user) return;
    const free = (n) => !st.cells[n], single = this.o.slots === 1; if (!(single && !free(1)) && !(await this.ask(this.t.moveTitle, this.t.moveText, this.t.yes, this.t.no))) return;
    for (const n of found) {
      const c = g.cells[n], to = free(n) ? n : Array.from({ length: this.o.slots }, (_, i) => i + 1).find(free);
      if (to) { st.cells[to] = { ...c, rev: 0, dirty: true }; if (g.last === n) { st.last = to; st.lastDirty = true; } }
      else if (single) { const old = st.cells[1]; if (await this.choose(JSON.parse(c.json), c.at, JSON.parse(old.json), old.at)) st.cells[1] = { ...c, rev: old.rev, dirty: true }; }
      else continue; delete g.cells[n];
    }
    if (this.st !== st) return; const left = Object.keys(g.cells).length; put(`${this.base}:guest`, left ? g : null); this.keep(st); this.later(0); if (this.started) this.emit('load', this.data); if (left) await this.tell(this.t.full);
  }

  // ---------------------------------------------------------------- dialogs, kept apart from the game's own styles and keys
  get dir() { return this.o.lang === 'he' ? 'rtl' : 'ltr'; }
  get root() {
    if (!this.shadow) {
      const host = document.createElement('div'); this.shadow = host.attachShadow({ mode: 'open' }); this.shadow.append(el('style', {}, CSS)); document.body.append(host);
      for (const e of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click', 'wheel']) host.addEventListener(e, (x) => x.stopPropagation()); // typing a name must not move the hero
    } return this.shadow;
  }
  dialog(build, canClose = true) {
    return new Promise((res) => {
      let val; const d = el('dialog', { dir: this.dir }), done = (v) => { val = v; d.close(); };
      d.append(...build(done).flat().filter(Boolean)); d.addEventListener('cancel', (e) => { if (!canClose) e.preventDefault(); }); d.addEventListener('close', () => { d.remove(); this.open_--; if (!this.open_) this.emit('dialog', false); res(val); });
      this.root.append(d); this.open_ = (this.open_ ?? 0) + 1; if (this.open_ === 1) this.emit('dialog', true); d.showModal();
    });
  }
  ask(title, text, yes, no, cls = 'go') { return this.dialog((done) => [el('h2', {}, title), el('p', {}, text), el('button', { class: cls, onclick: () => done(true) }, yes), el('button', { onclick: () => done(false) }, no)]); }
  tell(text) { return this.dialog((done) => [el('p', {}, text), el('button', { onclick: () => done() }, this.t.close)]); }
  /** true keeps this device's copy */
  choose(mine, mineAt, theirs, theirsAt) {
    const t = this.t, when = (ms) => new Date(ms).toLocaleString(this.o.lang === 'he' ? 'he-IL' : 'en', { dateStyle: 'short', timeStyle: 'short' }), side = (name, d, at, done, v) => { const i = this.describe(d); return el('button', { 'data-side': v ? 'mine' : 'theirs', onclick: () => done(v) }, name, el('small', {}, `${i.label ? `${i.label} · ` : ''}${i.progress}%`), el('small', {}, when(at))); };
    return this.dialog((done) => [el('h2', {}, t.twoTitle), el('p', {}, t.twoText), el('div', { class: 'two' }, side(t.mine, mine, mineAt, done, true), side(t.theirs, theirs, theirsAt, done, false))], false);
  }
  signInDialog(gate, note = '') {
    const t = this.t, can = this.canConnect; let mode = 'login';
    return this.dialog((done) => {
      const err = el('p', { class: 'err', role: 'alert' }, note), field = (name, label, props, hint) => el('label', { 'data-f': name }, label, el('input', { name, dir: 'auto', autocapitalize: 'none', spellcheck: 'false', ...props }), hint && el('small', { hidden: true }, hint));
      const go = el('button', { class: 'go', type: 'submit' }), shown = field('displayName', t.shown, { maxlength: 30, autocomplete: 'nickname' }), pass = field('password', t.pass, { type: 'password', required: true }, t.passHint);
      const form = el('form', { onsubmit: async (e) => { e.preventDefault(); err.textContent = ''; go.disabled = true; try { const f = Object.fromEntries(new FormData(form)); await this.signIn(mode, f); done(true); } catch (x) { err.textContent = x.message; } go.disabled = false; } },
        field('username', t.name, { required: true, autocomplete: 'username' }, t.nameHint), pass, shown, go);
      const seg = ['login', 'register'].map((m) => el('button', { type: 'button', 'data-mode': m, onclick: () => set(m) }, t[m])), set = (m) => {
        mode = m; for (const b of seg) b.setAttribute('aria-pressed', String(b.dataset.mode === m)); go.textContent = t[m]; shown.hidden = m === 'login'; shown.style.display = m === 'login' ? 'none' : '';
        for (const h of form.querySelectorAll('small')) h.hidden = m === 'login'; pass.querySelector('input').autocomplete = m === 'login' ? 'current-password' : 'new-password';
      }; set('login');
      const own = el('div', { class: 'col', hidden: can }, el('div', { class: 'seg' }, seg), form), more = can && el('button', { type: 'button', 'data-byname': '', onclick: () => { own.hidden = false; more.remove(); form.querySelector('input').focus(); } }, t.byName);
      const hub = can && el('button', { type: 'button', class: 'go', 'data-connect': '', onclick: () => { try { this.connect(); } catch (x) { err.textContent = x.message; } } }, t.go);
      return [el('h2', {}, t.title), el('p', {}, t.why), hub, err, more, own, el('button', { type: 'button', 'data-guest': '', onclick: () => done(false) }, gate ? t.guest : t.close)];
    });
  }
}
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v !== undefined && v !== false && v !== null) n.setAttribute(k, v === true ? '' : v); }
  n.append(...kids.flat().filter((c) => c !== null && c !== undefined && c !== false && c !== '')); return n;
}
/** Starts right away. Register the listeners in the same turn, then await `ready`. */
export const connect8165 = (options) => new Connect(options);
