// 8165 Connect: sign-in and cloud saves for one game or app. No dependencies. Copied from the connect-8165 skill.
// Progress is written to this device first and copied to the player's account in the background, so playing never waits for the network.

const TEXT = {
  he: {
    title: 'משחקים עם חשבון 8165', why: 'חשבון אחד לכל המשחקים. ההתקדמות נשמרת ועוברת איתך בין הטלפון למחשב.', login: 'התחברות', register: 'הרשמה', name: 'שם משתמש', pass: 'סיסמה', shown: 'השם שיופיע במשחק',
    nameHint: '3 עד 20 אותיות באנגלית, ספרות או _', passHint: 'לפחות 8 תווים', guest: 'לשחק בלי חשבון', close: 'סגירה', back: 'חזרה', hi: 'מחובר לחשבון 8165', open: 'פתיחת \u20668165 Connect\u2069', out: 'יציאה מהחשבון', ended: 'החיבור לחשבון הסתיים. צריך להיכנס שוב.', offlineErr: 'אין חיבור לאינטרנט. נסו שוב.',
    s_guest: 'ההתקדמות נשמרת רק במכשיר הזה', s_saved: 'הכול שמור בחשבון', s_saving: 'שומר בחשבון…', s_offline: 'אין חיבור. ההתקדמות שמורה במכשיר ותעלה לחשבון אחר כך.', s_viewing: 'צפייה בלבד. שום דבר לא נשמר.', view: 'צפייה בלבד', badView: 'הקישור לצפייה פג. פותחים שוב מלוח הניהול.',
    twoTitle: 'מאיזו שמירה להמשיך?', twoText: 'שיחקת באותה שמירה גם כאן וגם במקום אחר. השמירה השנייה תימחק.', mine: 'מהמכשיר הזה', theirs: 'מהחשבון',
    moveTitle: 'להעביר את ההתקדמות לחשבון?', moveText: 'יש במכשיר הזה התקדמות ששוחקה בלי חשבון.', yes: 'להעביר', no: 'לא עכשיו', full: 'אין מקום פנוי בחשבון, אז חלק מהשמירות נשארו במכשיר.',
    go: 'כניסה עם \u20668165 Connect\u2069', byName: 'או עם שם משתמש וסיסמה', badCode: 'החיבור לא הושלם. נסו שוב.',
    saves: 'שמירות', slot: 'שמירה', empty: 'שמירה חדשה', now: 'פתוחה עכשיו', del: 'מחיקה', delTitle: 'למחוק את השמירה?', delText: 'אי אפשר להחזיר אותה.', cancel: 'ביטול',
    app: { title: 'נכנסים עם חשבון 8165', why: 'חשבון אחד לכל האפליקציות. הכול נשמר ועובר איתך בין הטלפון למחשב.', guest: 'להמשיך בלי חשבון', shown: 'השם שיופיע באפליקציה' },
  },
  en: {
    title: 'Play with your 8165 account', why: 'One account for all the games. Your progress is saved and follows you between phone and computer.', login: 'Sign in', register: 'Register', name: 'Username', pass: 'Password', shown: 'Name shown in the game',
    nameHint: '3 to 20 English letters, digits or _', passHint: 'At least 8 characters', guest: 'Play without an account', close: 'Close', back: 'Back', hi: 'Signed in with 8165', open: 'Open 8165 Connect', out: 'Sign out', ended: 'Your account was signed out. Please sign in again.', offlineErr: 'No internet connection. Please try again.',
    s_guest: 'Progress is kept on this device only', s_saved: 'Everything is saved to your account', s_saving: 'Saving to your account…', s_offline: 'No connection. Progress is kept here and will be sent later.', s_viewing: 'View only. Nothing is saved.', view: 'View only', badView: 'This viewing link expired. Open it again from the dashboard.',
    twoTitle: 'Which save do you want to continue?', twoText: 'You played the same save here and somewhere else. The other one will be deleted.', mine: 'From this device', theirs: 'From the account',
    moveTitle: 'Move your progress to the account?', moveText: 'This device has progress that was played without an account.', yes: 'Move it', no: 'Not now', full: 'The account has no free slot, so some saves stayed on this device.',
    go: 'Sign in with 8165 Connect', byName: 'or with a username and password', badCode: 'Connecting did not finish. Please try again.',
    saves: 'Saves', slot: 'Save', empty: 'New save', now: 'Open now', del: 'Delete', delTitle: 'Delete this save?', delText: 'It cannot be brought back.', cancel: 'Cancel',
    app: { title: 'Sign in with your 8165 account', why: 'One account for all the apps. Everything is saved and follows you between phone and computer.', guest: 'Continue without an account', shown: 'Name shown in the app' },
    e400: 'Please check the username and password.', e401: 'Wrong username or password.', e409: 'This username is taken.', e429: 'Too many tries. Please wait and try again.',
  },
};
const CSS = `:host{all:initial}*{box-sizing:border-box}
dialog,.badge{font:400 17px/1.45 var(--c8-font,system-ui,sans-serif);color:#141d3b}
dialog{inset:50% auto auto 50%;translate:-50% -50%;rotate:var(--c8-turn,0deg);margin:0;border:0;border-radius:22px;padding:24px;width:min(430px,calc(var(--c8-w,100vw) - 24px));max-width:none;max-height:calc(var(--c8-h,100dvh) - 24px);overflow:auto;background:#fff;box-shadow:0 20px 60px #0007}dialog[open]{display:grid;gap:14px}dialog::backdrop{background:#0b1024b0}
h2{margin:0;font-size:23px;line-height:1.25}p{margin:0;color:#525b78}.err{color:#b3202e;font-weight:600}.err:empty{display:none}
button,input{font:inherit;color:inherit;min-height:48px;border-radius:13px}button{border:0;padding:8px 18px;font-weight:600;background:#eceff8;cursor:pointer}button:disabled{opacity:.55}button.go{background:#7a33cf;color:#fff}button.bad{background:#fde8ea;color:#a81c2a}
button:focus-visible,input:focus-visible{outline:3px solid #22c3ee;outline-offset:2px}input{width:100%;border:2px solid #d5daea;background:#fff;padding:8px 14px}label{display:grid;gap:4px;font-weight:600}label small{font-weight:400;color:#525b78}
form,.col{display:grid;gap:12px}[hidden]{display:none!important}.seg,.two{display:grid;grid-template-columns:1fr 1fr;gap:8px}.seg [aria-pressed=true]{background:#141d3b;color:#fff}.two button{display:grid;gap:2px;align-content:center;padding:14px}.two small{font-weight:400}
.slots{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}.slot{display:grid;gap:6px;align-content:start}.slot>button:first-child{min-height:92px;display:grid;gap:2px;align-content:center;text-align:start}.slot small{font-weight:400}.slot .on{box-shadow:inset 0 0 0 3px #7a33cf}.slot .bad{min-height:44px}
@media (min-width:600px){dialog:has(.slots){width:620px}.slots{grid-template-columns:repeat(3,1fr)}}
@media (max-height:500px) and (min-width:600px){dialog{width:620px;padding:16px 20px;gap:10px}h2{font-size:20px}form{grid-template-columns:1fr 1fr;align-items:start}form .go{grid-column:1/-1}button,input{min-height:44px}.slot>button:first-child{min-height:74px}}
.badge{position:fixed;z-index:2147483000;bottom:calc(10px + env(safe-area-inset-bottom));left:50%;translate:-50% 0;background:#141d3b;color:#fff;border-radius:99px;padding:6px 18px;font-weight:600;pointer-events:none}
dialog.acc{width:min(420px,calc(var(--c8-w,100vw) - 24px));padding:0;gap:0;border-radius:22px;background:#f1f4f3;color:#0a0d10;box-shadow:0 24px 70px #0009;font-family:'Rubik 8165','Rubik Variable',Rubik,var(--c8-font,system-ui),sans-serif;-webkit-tap-highlight-color:transparent}dialog.acc::backdrop{background:#04080cbf}.acc[open]{animation:acc .3s cubic-bezier(.2,.8,.2,1)}@keyframes acc{from{opacity:0;transform:translateY(30px)}}
.acc .brand{background:#141d3b;color:#fff;padding:24px 26px 22px;display:grid;gap:8px;justify-items:center;align-content:center;text-align:center}.pair{display:flex;align-items:center;gap:16px;direction:ltr}.pair img{width:84px;height:84px;object-fit:contain}.pair .icon{border-radius:20px}.dots{display:flex;gap:7px}.dots i{width:7px;height:7px;border-radius:50%;background:#8b9bd6;animation:dot 1.5s infinite}.dots i:nth-child(2){animation-delay:.2s}.dots i:nth-child(3){animation-delay:.4s}@keyframes dot{0%,60%,100%{opacity:.35}30%{opacity:1}}
.acc h2{font-size:24px;line-height:1.2;font-weight:800;text-wrap:balance;outline:0;overflow-wrap:anywhere}.acc p{font-size:16px;line-height:1.4;color:inherit;text-wrap:balance}.acc .brand p{color:#cdd6f3}.acc .body{padding:22px 26px;display:grid;gap:12px;align-content:center}
.acc button{border-radius:10px;background:#e3e8e8;padding:8px 12px;touch-action:manipulation}.acc button:active{scale:.98}.acc button.hub{min-height:58px;border-radius:12px;background:#7a33cf;color:#fff;font-size:clamp(15px,4.3vw,18px);display:flex;align-items:center;justify-content:center;gap:12px}.hub img{width:36px;height:36px;padding:3px;border-radius:9px;background:#fff}.acc [aria-pressed=true]{background:#0a0d10;color:#f1f4f3}.acc .shut{color:#a81c2a}
.acc .bare{min-height:44px;justify-self:center;background:none;color:#55616a;font-weight:500;text-decoration:underline;text-underline-offset:4px}.acc .or{text-align:center;color:#55616a;font-size:15px}.acc .err{color:#b3202e;text-align:center}.pick{display:grid;grid-template-columns:1fr 1fr;gap:10px}.state{display:flex;align-items:center;gap:10px;font-weight:500}.state::before{content:'';width:10px;height:10px;border-radius:50%;background:#1e9e5a;flex:none}.state.wait::before{background:#ff8a2b}
.acc form{gap:11px}.acc label{font-size:16px}.acc label small{font-size:14px;color:#55616a}.acc input{border-radius:10px;border-color:#c3ccd0;color:#0a0d10}.acc input:focus{outline:0;border-color:#7a33cf}
@media (max-height:520px) and (min-width:600px){dialog.acc{width:min(740px,calc(100vw - 24px));padding:0;gap:0;grid-template-columns:1fr 1.15fr}.pair img{width:72px;height:72px}.acc .brand{padding:18px 22px}.acc h2{font-size:22px}.acc .body{padding:16px 22px;gap:9px}.acc form{grid-template-columns:1fr}.acc form.reg{grid-template-columns:1fr 1fr}.acc form .wide{grid-column:1/-1}.acc label{font-size:15px}.acc label small{font-size:13px;line-height:1.25}.acc button.hub{min-height:50px}}
@media (prefers-reduced-motion:reduce){.acc[open],.dots i{animation:none}}`;
const HUB = 'https://8165-connect.pages.dev';
/** The 8165 mark, kept here so that the window is whole without internet too. */
const LOGO = 'data:image/webp;base64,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';

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const put = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
class ApiError extends Error { constructor(status, body) { super(body.error ?? ''); this.status = status; this.body = body; } }
const blank = (owner) => ({ owner, last: 1, lastDirty: false, cells: {}, gone: [] });

class Connect {
  constructor(o) {
    this.o = { hub: HUB, slots: 1, lang: 'he', label: () => '', progress: () => 0, ...o };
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
  async openAccount() { await this.signInDialog(false); }
  /** Whether to show "Help from an admin" in the settings. Not while an admin looks at this account from 8165 Connect. */
  get canHelp() { return !this.viewing && window.top === window; }
  /** "Help from an admin": says that it was asked, and alerts the admins in 8165 Connect. One who comes sees this page live and can act in it, until either side ends it. */
  async requestHelp() {
    if (!this.canHelp) return; if (!this.user) await this.signInDialog(false); if (!this.user) return;
    try { await (await this.helper()).open(); } catch (e) { await this.tell((this.o.lang === 'he' && e instanceof Error && e.status && e.message) || this.t.offlineErr); }
  }
  /** The help itself lives on 8165 Connect and loads only when asked for, so that it stays the same in every game. */
  helper() {
    return (this.help ??= import(/* webpackIgnore: true */ /* @vite-ignore */ `${this.o.hub}/help/client.js${this.missed ? `?${this.missed}` : ''}`).then((m) => m.adminHelp({ hub: this.o.hub, gameId: this.o.gameId, lang: () => this.o.lang, token: () => (this.viewing ? '' : this.token), onDialog: (open) => this.emit('dialog', open) })).catch((e) => { this.help = null; this.missed = Date.now(); throw e; }));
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
    await Promise.resolve(this.help).then((h) => h?.end()).catch(() => {}); this.emit('flush'); await this.push(); const st = this.st; if (!Object.values(st.cells).some((c) => c.dirty) && !st.gone.length) put(`${this.base}:${st.owner}`, null); // unsent progress waits here for the next sign-in
    void this.api('signout', 'POST', {}).catch(() => {}); this.forget();
  }

  // ---------------------------------------------------------------- starting
  get t() { return TEXT[this.o.lang] ?? TEXT.en; }
  async start() {
    const [, view, code] = /#8165(view)?=([\w-]+)/.exec(location.hash) ?? []; if (code) history.replaceState(null, '', location.pathname + location.search);
    if (view) await this.view(code).catch(() => { void this.tell(this.t.badView); });
    if (!this.viewing) { const job = code && !view ? this.signIn('code', { code }).catch((e) => { if (!this.user) void this.tell(e.message); return this.pull(true); }) : this.pull(true); await Promise.race([job, new Promise((r) => setTimeout(r, 2500))]); }
    this.started = true; this.emit('load', this.data);
    try { if (this.user && this.canHelp && localStorage.getItem(`${this.base}:help`)) void this.helper().then((h) => h.resume(), () => {}); } catch { /* storage unavailable */ } // help was asked before the page was loaded again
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
  get root() { return layer(); }
  opened() { this.open_ = (this.open_ ?? 0) + 1; if (this.open_ === 1) this.emit('dialog', true); }
  closed() { this.open_--; if (!this.open_) this.emit('dialog', false); }
  dialog(build, canClose = true) {
    return new Promise((res) => {
      let val; const d = el('dialog', { dir: this.dir }), done = (v) => { val = v; d.close(); };
      d.append(...build(done).flat().filter(Boolean)); d.addEventListener('cancel', (e) => { if (!canClose) e.preventDefault(); }); d.addEventListener('close', () => { d.remove(); this.closed(); res(val); });
      this.root.append(d); this.opened(); d.showModal();
    });
  }
  ask(title, text, yes, no, cls = 'go') { return this.dialog((done) => [el('h2', {}, title), el('p', {}, text), el('button', { class: cls, onclick: () => done(true) }, yes), el('button', { onclick: () => done(false) }, no)]); }
  tell(text) { return this.dialog((done) => [el('p', {}, text), el('button', { onclick: () => done() }, this.t.close)]); }
  /** true keeps this device's copy */
  choose(mine, mineAt, theirs, theirsAt) {
    const t = this.t, when = (ms) => new Date(ms).toLocaleString(this.o.lang === 'he' ? 'he-IL' : 'en', { dateStyle: 'short', timeStyle: 'short' }), side = (name, d, at, done, v) => { const i = this.describe(d); return el('button', { 'data-side': v ? 'mine' : 'theirs', onclick: () => done(v) }, name, el('small', {}, `${i.label ? `${i.label} · ` : ''}${i.progress}%`), el('small', {}, when(at))); };
    return this.dialog((done) => [el('h2', {}, t.twoTitle), el('p', {}, t.twoText), el('div', { class: 'two' }, side(t.mine, mine, mineAt, done, true), side(t.theirs, theirs, theirsAt, done, false))], false);
  }
  /** The account window. One at a time: asking again while it is open answers with the one on screen. */
  signInDialog(gate, note = '') {
    if (this.signing) return this.signing; this.opened(); let over = false;
    const p = accountWindow(this, { ...this.o, gate, note, onClose: () => { over = true; this.signing = null; this.closed(); } }); if (!over) this.signing = p; return p;
  }
}

/** Where every dialog lives: a shadow root, apart from the game's own styles and keys. */
let shadow = null;
function layer() {
  if (!shadow) {
    const host = document.createElement('div'); shadow = host.attachShadow({ mode: 'open' }); shadow.append(el('style', {}, CSS)); document.body.append(host);
    for (const e of ['keydown', 'keyup', 'keypress', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click', 'wheel']) host.addEventListener(e, (x) => x.stopPropagation()); // typing a name must not move the hero
  } return shadow;
}
/** The window's own font, from 8165 Connect, so that it looks the same whatever font the game uses. Without internet the game's font stands in. */
let fonts = false;
function loadFont(hub) {
  if (fonts || !window.FontFace) return; fonts = true;
  for (const [file, unicodeRange] of [['latin', 'U+0-2AF,U+2000-206F,U+20AC,U+2122'], ['hebrew', 'U+307-308,U+590-5FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F']]) { const f = new FontFace('Rubik 8165', `url(${hub}/fonts/rubik-${file}-wght-normal.woff2)`, { weight: '300 900', display: 'swap', unicodeRange }); f.loaded.catch(() => { fonts = false; }); document.fonts.add(f); }
}

/**
 * The account window, the same in every game and app of 8165: sign-in for a guest, account details for a signed-in player.
 * `connect8165()` opens it by itself. A game with its own account code passes an object with user, status, viewing, canConnect, connect(), signIn(mode, fields), signOut() and on(name, fn).
 * Resolves true once signed in, false when the player closed it, went on without an account or signed out. `onClose` is called at the moment the window is done.
 */
export function accountWindow(a, { hub = HUB, gameId, lang = 'he', icon, app = false, gate = false, must = false, note = '', text = {}, click = () => {}, onClose = () => {} }) {
  const base = TEXT[lang] ?? TEXT.en, t = { ...base, ...(app && base.app), ...text }; loadFont(hub);
  return new Promise((res) => {
    let busy = false, over = false, hidden = false; const stops = [], remote = `${hub}/games/${gameId}-icon.png`;
    const logo = () => el('img', { src: LOGO, alt: '' }), mine = el('img', { class: 'icon', src: icon ?? remote, alt: '' }); mine.addEventListener('error', () => { if (mine.src !== remote) mine.src = remote; else mine.style.visibility = 'hidden'; });
    const title = el('h2', { id: 'acc-h', tabindex: '-1', autofocus: true }), sub = el('p'), body = el('div', { class: 'body' }), err = el('p', { class: 'err wide', role: 'alert' });
    const d = el('dialog', { class: 'acc', dir: lang === 'he' ? 'rtl' : 'ltr', 'aria-labelledby': 'acc-h' }, el('div', { class: 'brand' }, el('div', { class: 'pair' }, logo(), el('span', { class: 'dots' }, el('i'), el('i'), el('i')), mine), title, sub), body);
    const shut = () => { if (over) return; over = true; for (const f of stops) f(); d.close(); d.remove(); onClose(); }, end = (v) => { shut(); res(v); };
    const button = (cls, label, f, props = {}) => el('button', { type: 'button', class: cls, ...props, onclick: () => { if (busy) return; click(); f(); } }, label), hubButton = (label, f, props) => button('hub', [logo(), el('span', {}, label)], f, props);
    const pick = (mode) => el('div', { class: 'pick' }, ['login', 'register'].map((m) => button('', t[m], () => form(m), { 'data-mode': m, 'aria-pressed': mode && String(mode === m) }))), leave = () => !must && button('bare', gate ? t.guest : t.close, () => end(false), { 'data-guest': '' });
    const start = (say) => {
      title.textContent = t.title; sub.textContent = t.why; err.textContent = say;
      body.replaceChildren(...[a.canConnect && hubButton(t.go, () => { try { a.connect(); } catch (x) { err.textContent = x.message; } }, { 'data-connect': '' }), err, a.canConnect && el('p', { class: 'or' }, t.byName), pick(), leave()].filter(Boolean));
    };
    const form = (mode) => {
      const reg = mode === 'register', old = (n) => body.querySelector(`[name=${n}]`)?.value ?? '', was = { username: old('username'), password: old('password') }; err.textContent = '';
      const field = (name, label, props, hint, cls = '') => { const i = el('input', { name, dir: 'auto', autocapitalize: 'none', spellcheck: 'false', ...props }); i.value = was[name] ?? ''; return el('label', { class: cls, 'data-f': name }, label, i, reg && hint && el('small', {}, hint)); }, ok = el('button', { class: 'hub wide', type: 'submit' }, t[mode]);
      const f = el('form', { class: reg ? 'reg' : '', onsubmit: async (e) => {
        e.preventDefault(); if (busy) return; click(); busy = ok.disabled = true; err.textContent = '';
        try { await a.signIn(mode, Object.fromEntries(new FormData(f))); end(true); } catch (x) { if (hidden) end(!!a.user); else { busy = ok.disabled = false; err.textContent = x.message; } }
      } }, field('username', t.name, { required: true, autocomplete: 'username' }, t.nameHint), field('password', t.pass, { type: 'password', required: true, autocomplete: reg ? 'new-password' : 'current-password' }, t.passHint), reg && field('displayName', t.shown, { maxlength: 30, autocomplete: 'nickname' }, '', 'wide'), err, ok);
      body.replaceChildren(pick(mode), f, button('bare', t.back, () => { start(''); title.focus(); })); f.querySelector('input').focus({ preventScroll: true });
    };
    const details = () => {
      const line = el('p', { class: 'state' }), show = () => { line.textContent = t[`s_${a.status}`]; line.classList.toggle('wait', a.status !== 'saved'); }; show(); stops.push(a.on('status', show));
      title.textContent = a.user.displayName; sub.append(el('bdi', {}, `@${a.user.username}`));
      body.append(el('p', {}, t.hi), line, hubButton(t.open, () => window.open(hub, '_blank', 'noopener'), { 'data-open': '' }), el('div', { class: 'pick' }, button('shut', t.out, async () => { shut(); try { await a.signOut(); } finally { res(false); } }, { 'data-out': '', disabled: a.viewing }), button('', t.close, () => end(false), { 'data-close': '' })));
    };
    const guest = !a.user, fixed = guest && must; let down = null; if (guest) start(note); else details();
    // The account's own questions, such as which save to keep, come on a clean screen once signed in.
    stops.push(a.on('account', () => { if (over || guest !== !!a.user) return; if (!busy) end(guest); else { hidden = true; d.close(); } }));
    d.addEventListener('cancel', (e) => { if (busy || fixed) e.preventDefault(); }); d.addEventListener('close', () => { if (over || hidden) return; if (busy || fixed) d.showModal(); else end(false); }); // a phone's back button closes even a window that may not be closed
    d.addEventListener('pointerdown', (e) => { down = e.target; }); d.addEventListener('click', (e) => { if (e.target === d && down === d && !gate && !busy && !fixed) end(false); });
    layer().append(d); d.showModal();
  });
}
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v !== undefined && v !== false && v !== null) n.setAttribute(k, v === true ? '' : v); }
  n.append(...kids.flat().filter((c) => c !== null && c !== undefined && c !== false && c !== '')); return n;
}
/** Starts right away. Register the listeners in the same turn, then await `ready`. */
export const connect8165 = (options) => new Connect(options);
