/** The best times of everybody who finished all the chambers, kept by 8165 Connect. */
export interface Board { count: number; top: { name: string; ms: number; me?: true }[]; me: { ms: number; place: number } | null }
export interface Who { user: { id: string } | null; token: string; viewing: boolean }
const SENT = 'echoshift:sent'; // the last time that reached the table, so that one reached without internet is sent later
let sent = ''; try { sent = localStorage.getItem(SENT) ?? ''; } catch { /* no storage */ }

/** Sends the player's record when the table does not have it yet, and answers the table as it is now. Throws without a connection. */
export async function board(hub: string, who: Who, record = 0): Promise<Board> {
  const ms = Math.round(record * 1000), id = who.user?.id, mark = `${id}:${ms}`, send = !!ms && !!id && !who.viewing && sent !== mark;
  const ask = (post: boolean) => fetch(`${hub}/api/game/scores${post ? '' : '?game=echoshift'}`, { method: post ? 'POST' : 'GET', headers: { ...(post && { 'content-type': 'application/json' }), ...(who.token && { authorization: `Bearer ${who.token}` }) }, ...(post && { body: JSON.stringify({ ms }) }) });
  let r = await ask(send); if (send && r.ok) { sent = mark; try { localStorage.setItem(SENT, mark); } catch { /* no storage */ } } else if (send) r = await ask(false);
  if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Board>;
}
/** 1:02:03.4, or 2:03.4 within the first hour. */
export const long = (s: number) => { const d = Math.floor(s * 10 + 1e-6), h = Math.floor(d / 36000), m = Math.floor(d / 600) % 60, q = `${String(Math.floor(d / 10) % 60).padStart(2, '0')}.${d % 10}`; return h ? `${h}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}`; };
