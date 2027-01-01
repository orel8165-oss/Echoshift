export type Connect8165Status = 'guest' | 'saving' | 'saved' | 'offline' | 'viewing';
export interface Connect8165User { id: string; username: string; displayName: string }
export interface Connect8165Slot<T> { slot: number; data: T; at: number; label: string; progress: number }
export interface Connect8165Options<T> {
  /** The id in the 8165 Connect catalogue. Never changes. */
  gameId: string;
  /** Save slots, the same number as in the catalogue. Default 1. */
  slots?: number;
  lang?: 'he' | 'en';
  /** A few words about a save, shown in 8165 Connect. */
  label?: (data: T) => string;
  /** 0 to 100, shown in 8165 Connect. */
  progress?: (data: T) => number;
  hub?: string;
  /** The game's own square icon, for the account window. Default: the one in the 8165 Connect catalogue, which needs internet. */
  icon?: string;
  /** Something that is not a game: the account window then does not speak of playing. */
  app?: boolean;
  /** There is no going on without an account: the sign-in window closes only after signing in. */
  must?: boolean;
  /** Other words for the sign-in window, such as `why`. */
  text?: { title?: string; why?: string; guest?: string; shown?: string };
  /** The Android app already opens links to the game's site, though its user agent does not say `8165Link`. */
  links?: boolean;
}
export interface Connect8165<T> {
  readonly ready: Promise<void>;
  readonly data: T | null;
  readonly slot: number;
  readonly user: Connect8165User | null;
  readonly status: Connect8165Status;
  readonly viewing: boolean;
  readonly player: string;
  on(name: 'load', fn: (data: T | null) => void): () => void;
  on(name: 'flush', fn: () => void): () => void;
  on(name: 'account', fn: (user: Connect8165User | null) => void): () => void;
  on(name: 'status', fn: (status: Connect8165Status) => void): () => void;
  on(name: 'dialog', fn: (open: boolean) => void): () => void;
  save(data: T): void;
  list(): (Connect8165Slot<T> | null)[];
  select(slot: number): void;
  remove(slot: number): void;
  gate(): Promise<void>;
  /** Whether this copy can sign in through 8165 Connect. False in an Android app that does not open links to its own site. */
  readonly canConnect: boolean;
  /** Leaves for 8165 Connect, which asks the player and opens the game again signed in. Throws when there is no connection. */
  connect(): void;
  /** Whether to show "Help from an admin" in the settings. */
  readonly canHelp: boolean;
  /** Says that help was requested and alerts the admins in 8165 Connect. One who comes sees this page live and can act in it. */
  requestHelp(): Promise<void>;
  /** The account window: sign-in for a guest, account details for a signed-in player. */
  openAccount(): Promise<void>;
  openSaves(): Promise<void>;
  signIn(mode: 'login' | 'register' | 'code', fields: { username?: string; password?: string; displayName?: string; code?: string }): Promise<void>;
  signOut(): Promise<void>;
}
export function connect8165<T extends object = Record<string, unknown>>(options: Connect8165Options<T>): Connect8165<T>;

/** What the account window needs from a game that has its own account code. */
export interface AccountSource {
  readonly user: { username: string; displayName: string } | null;
  readonly status: Connect8165Status;
  readonly viewing: boolean;
  readonly canConnect: boolean;
  connect(): void;
  /** Throws an Error with a message for the player. */
  signIn(mode: 'login' | 'register', fields: { username?: string; password?: string; displayName?: string }): Promise<void>;
  signOut(): Promise<void>;
  on(name: 'account' | 'status', fn: () => void): () => void;
}
export interface AccountWindowOptions extends Pick<Connect8165Options<object>, 'gameId' | 'hub' | 'lang' | 'icon' | 'app' | 'must' | 'text'> {
  /** Shown before playing: the way out says "play without an account". */
  gate?: boolean;
  /** An error to show at once. */
  note?: string;
  /** Called on every press, for a sound. */
  click?: () => void;
  onClose?: () => void;
}
/** The account window by itself. Resolves true once signed in. */
export function accountWindow(account: AccountSource, options: AccountWindowOptions): Promise<boolean>;
