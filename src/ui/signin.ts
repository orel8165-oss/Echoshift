import { t, type Key } from './text.ts';

/** What this screen uses of the 8165 client. */
export interface Client { user: { displayName: string; username: string } | null; status: string; viewing: boolean; canConnect: boolean; connect(): void; signIn(mode: string, fields: Record<string, FormDataEntryValue>): Promise<void>; signOut(): Promise<void>; on(name: string, f: () => void): () => void }
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), LOGO = '<img src="./8165.webp" alt="8165 Connect">';
const PAIR = `<div class="pair">${LOGO}<span class="dots"><i></i><i></i><i></i></span><span class="mark" role="img" aria-label="Echoshift"><i></i><i></i></span></div>`;

/** Sign-in for a guest, account details for a signed-in player. Resolves true once signed in, false when the player goes on without. */
export function signIn(account: Client, hub: string, gate: boolean, note: string, click: () => void): Promise<boolean> {
  return new Promise((res) => {
    const root = document.createElement('div'), before = document.activeElement as HTMLElement | null; root.id = 'auth'; document.body.append(root); let stop = () => {};
    const done = (v: boolean) => { stop(); removeEventListener('keydown', esckey, true); root.remove(); before?.focus?.({ preventScroll: true }); res(v); };
    const esckey = (e: KeyboardEvent) => { if (e.code === 'Escape' && !busy) { e.preventDefault(); e.stopPropagation(); done(false); } }; addEventListener('keydown', esckey, true); let busy = false;
    const $ = <T extends HTMLElement>(q: string) => root.querySelector<T>(q), press = (q: string, f: () => void) => { const b = $(q); if (b) b.onclick = () => { click(); f(); }; };
    const draw = (title: string, text: string, body: string) => { root.innerHTML = `<div class="ac" role="dialog" aria-modal="true" aria-labelledby="acT"><div class="brand">${PAIR}<h2 id="acT">${title}</h2><p>${text}</p></div><div class="body">${body}</div></div>`; };
    root.addEventListener('pointerdown', (e) => { if (e.target === root && !gate && !busy) { e.preventDefault(); setTimeout(() => { if (root.isConnected) done(false); }, 60); } });
    const hubButton = () => (account.canConnect ? `<button class="hub" id="hub">${LOGO}<span>${t('aGo')}</span></button>` : ''), fail = (m: string) => { const e = $('.err'); if (e) e.textContent = m; };
    const go = () => press('#hub', () => { try { account.connect(); } catch (x) { fail((x as Error).message); } }), out = () => press('#no', () => done(false)), foot = `<button class="bare" id="no">${t(gate ? 'aGuest' : 'close')}</button>`;
    const start = (m: string) => {
      draw(t('aTitle'), t('aWhy'), `${hubButton()}<p class="err" role="alert">${esc(m)}</p>${account.canConnect ? `<p class="or">${t('aOr')}</p>` : ''}<div class="two"><button class="alt" id="in">${t('aLogin')}</button><button class="alt" id="up">${t('aReg')}</button></div>${foot}`);
      go(); out(); press('#in', () => form('login')); press('#up', () => form('register')); $('#hub')?.focus({ preventScroll: true });
    };
    const form = (mode: 'login' | 'register') => {
      const old = $<HTMLInputElement>('[name=username]')?.value ?? '', pw = $<HTMLInputElement>('[name=password]')?.value ?? '';
      const reg = mode === 'register', field = (name: string, label: Key, hint: Key | '', props: string) => `<label>${t(label)}<input name="${name}" dir="auto" autocapitalize="none" spellcheck="false" ${props}>${reg && hint ? `<small>${t(hint)}</small>` : ''}</label>`;
      draw(t('aTitle'), t('aWhy'), `<div class="two"><button class="alt" id="in" aria-pressed="${!reg}">${t('aLogin')}</button><button class="alt" id="up" aria-pressed="${reg}">${t('aReg')}</button></div><form class="${reg ? 'reg' : ''}">${field('username', 'aName', 'aNameH', 'required autocomplete="username"')}${field('password', 'aPass', 'aPassH', `required type="password" autocomplete="${reg ? 'new' : 'current'}-password"`)}${reg ? field('displayName', 'aShown', '', 'maxlength="30" autocomplete="nickname"').replace('<label>', '<label class="wide">') : ''}<p class="err wide" role="alert"></p><button class="hub wide" type="submit">${t(reg ? 'aReg' : 'aLogin')}</button></form><button class="bare" id="bk">${t('back')}</button>`);
      press('#in', () => form('login')); press('#up', () => form('register')); press('#bk', () => start('')); $<HTMLInputElement>('[name=username]')!.value = old; $<HTMLInputElement>('[name=password]')!.value = pw; $<HTMLInputElement>('input')!.focus({ preventScroll: true });
      $<HTMLFormElement>('form')!.onsubmit = async (e) => {
        e.preventDefault(); if (busy) return; const b = $<HTMLButtonElement>('[type=submit]')!; busy = b.disabled = true; fail('');
        try { await account.signIn(mode, Object.fromEntries(new FormData(e.target as HTMLFormElement))); busy = false; done(true); } catch (x) { busy = b.disabled = false; fail((x as Error).message); }
      };
    };
    const details = () => {
      draw(esc(account.user!.displayName), `<bdi>@${esc(account.user!.username)}</bdi>`, `<p>${t('aHi')}</p><p class="state"></p><button class="hub" id="op">${LOGO}<span>${t('aOpen')}</span></button><div class="two"><button class="alt shut" id="ou" ${account.viewing ? 'disabled' : ''}>${t('aOut')}</button><button class="alt" id="no">${t('close')}</button></div>`);
      const line = () => { const s = $('.state')!; s.textContent = t(`s_${account.status}` as Key); s.classList.toggle('wait', account.status !== 'saved'); }; line(); stop = account.on('status', line);
      press('#op', () => window.open(hub, '_blank', 'noopener')); out(); press('#ou', () => { busy = true; void account.signOut().finally(() => done(false)); });
    };
    if (account.user) details(); else start(note);
  });
}
