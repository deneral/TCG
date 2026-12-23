// ------------------------------------------------------------
// Local persistence: settings, custom decks, match history.
// Everything is defensive — storage may be unavailable (private
// mode, blocked), empty, corrupted or from an older version, and
// the game must still start. Data is namespaced and versioned.
// ------------------------------------------------------------
import { CARD_MAP } from './game/registry';
import { SOVEREIGN_MAP } from './game/registry';
import { CFG } from './game/constants';

const NS = 'eoe:v1:';

export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export function browserStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const probe = NS + 'probe';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null;
  }
}

function read<T>(st: StorageLike | null, key: string, parse: (raw: unknown) => T, fallback: T): T {
  if (!st) return fallback;
  try {
    const raw = st.getItem(NS + key);
    if (raw == null) return fallback;
    return parse(JSON.parse(raw));
  } catch {
    return fallback; // corrupted JSON or validator threw
  }
}

function write(st: StorageLike | null, key: string, value: unknown): boolean {
  if (!st) return false;
  try {
    st.setItem(NS + key, JSON.stringify(value));
    return true;
  } catch {
    return false; // quota or blocked
  }
}

// ---------------- settings ----------------

export interface Settings {
  masterVolume: number; // 0..1
  musicVolume: number;
  sfxVolume: number;
  uiVolume: number;
  muted: boolean;
  /** 'system' follows prefers-reduced-motion */
  motion: 'system' | 'reduced' | 'full';
  effects: 'high' | 'medium' | 'low';
  textScale: 1 | 1.15 | 1.3;
  aiLevel: 1 | 2 | 3 | 4 | 5;
  autoPass: boolean;
  aiPace: 'fast' | 'normal' | 'slow';
  haptics: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  masterVolume: 0.8, musicVolume: 0.5, sfxVolume: 0.8, uiVolume: 0.6, muted: false,
  motion: 'system', effects: 'high', textScale: 1, aiLevel: 3, autoPass: true, aiPace: 'normal', haptics: true,
};

const clamp01 = (v: unknown, d: number) => (typeof v === 'number' && isFinite(v) ? Math.min(1, Math.max(0, v)) : d);
const pick = <T extends string | number>(v: unknown, options: readonly T[], d: T): T => (options.includes(v as T) ? (v as T) : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

/** merge unknown stored data onto defaults; any invalid field falls back individually */
export function parseSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_SETTINGS;
  return {
    masterVolume: clamp01(r.masterVolume, d.masterVolume),
    musicVolume: clamp01(r.musicVolume, d.musicVolume),
    sfxVolume: clamp01(r.sfxVolume, d.sfxVolume),
    uiVolume: clamp01(r.uiVolume, d.uiVolume),
    muted: bool(r.muted, d.muted),
    motion: pick(r.motion, ['system', 'reduced', 'full'] as const, d.motion),
    effects: pick(r.effects, ['high', 'medium', 'low'] as const, d.effects),
    textScale: pick(r.textScale, [1, 1.15, 1.3] as const, d.textScale),
    aiLevel: pick(r.aiLevel, [1, 2, 3, 4, 5] as const, d.aiLevel),
    autoPass: bool(r.autoPass, d.autoPass),
    aiPace: pick(r.aiPace, ['fast', 'normal', 'slow'] as const, d.aiPace),
    haptics: bool(r.haptics, d.haptics),
  };
}

// ---------------- custom decks ----------------

export interface CustomDeck {
  id: string;
  name: string;
  sovereign: string;
  list: [string, number][];
  updatedAt: number;
}

/** keep only decks whose Sovereign exists; drop unknown cards and impossible counts */
export function parseDecks(raw: unknown): CustomDeck[] {
  if (!Array.isArray(raw)) return [];
  const out: CustomDeck[] = [];
  for (const d of raw) {
    if (!d || typeof d !== 'object') continue;
    const o = d as Record<string, unknown>;
    if (typeof o.id !== 'string' || typeof o.name !== 'string' || typeof o.sovereign !== 'string') continue;
    if (!SOVEREIGN_MAP[o.sovereign]) continue;
    const list: [string, number][] = [];
    if (Array.isArray(o.list)) {
      for (const e of o.list) {
        if (!Array.isArray(e) || typeof e[0] !== 'string' || typeof e[1] !== 'number') continue;
        if (!CARD_MAP[e[0]]) continue;
        const n = Math.max(0, Math.min(CFG.maxCopiesPerCard, Math.floor(e[1])));
        if (n > 0) list.push([e[0], n]);
      }
    }
    out.push({ id: o.id, name: o.name.slice(0, 40) || 'Untitled deck', sovereign: o.sovereign, list, updatedAt: typeof o.updatedAt === 'number' ? o.updatedAt : 0 });
  }
  return out.slice(0, 30);
}

// ---------------- match history ----------------

export interface MatchRecord {
  ts: number;
  myDeck: string;
  oppDeck: string;
  aiLevel: number;
  result: 'win' | 'loss' | 'draw';
  turns: number;
}

export function parseHistory(raw: unknown): MatchRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: MatchRecord[] = [];
  for (const m of raw) {
    if (!m || typeof m !== 'object') continue;
    const o = m as Record<string, unknown>;
    if (!['win', 'loss', 'draw'].includes(o.result as string)) continue;
    if (typeof o.ts !== 'number' || typeof o.myDeck !== 'string' || typeof o.oppDeck !== 'string') continue;
    out.push({ ts: o.ts, myDeck: o.myDeck, oppDeck: o.oppDeck, aiLevel: typeof o.aiLevel === 'number' ? o.aiLevel : 3, result: o.result as MatchRecord['result'], turns: typeof o.turns === 'number' ? o.turns : 0 });
  }
  return out.slice(0, 50);
}

// ---------------- store ----------------

export function createStore(st: StorageLike | null) {
  return {
    available: st !== null,
    loadSettings: () => read(st, 'settings', parseSettings, { ...DEFAULT_SETTINGS }),
    saveSettings: (s: Settings) => write(st, 'settings', s),
    loadDecks: () => read(st, 'decks', parseDecks, [] as CustomDeck[]),
    saveDecks: (d: CustomDeck[]) => write(st, 'decks', d),
    loadHistory: () => read(st, 'history', parseHistory, [] as MatchRecord[]),
    addMatch: (m: MatchRecord) => write(st, 'history', [m, ...read(st, 'history', parseHistory, [] as MatchRecord[])].slice(0, 50)),
    clearHistory: () => write(st, 'history', []),
  };
}

export type Store = ReturnType<typeof createStore>;
