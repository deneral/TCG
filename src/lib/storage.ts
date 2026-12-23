// ------------------------------------------------------------
// Local persistence: settings, custom decks, match history.
// Everything is defensive — storage may be unavailable (private
// mode, blocked), empty, corrupted or from an older version, and
// the game must still start. Data is namespaced and versioned.
//
// Core-set migration (The Five Realms):
//  - Champions are creature cards. Saved decks that still name a
//    legacy roster Sovereign ('aureth', …) are migrated to a domain
//    flagship creature and flagged `migrated: true` for review.
//  - Card ids from the previous card pool no longer resolve and are
//    dropped from saved lists (the registry no longer knows them);
//    validateDeck explains any resulting illegality.
// ------------------------------------------------------------
import { CARD_MAP, isChampionCandidate } from './game/registry';
import { CFG } from './game/constants';

const NS = 'eoe:v2:';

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
  /** a creature card id — the deck's Champion. */
  champion: string;
  /**
   * True when the deck was migrated from an older save: the stored
   * Champion was a removed roster identity and has been replaced by a
   * domain flagship creature. The card list is untouched — validateDeck
   * reports any new illegality.
   */
  migrated?: boolean;
  list: [string, number][];
  updatedAt: number;
}

/**
 * Legacy roster Sovereigns (removed by the core-set rework) → domain
 * flagship creatures used as the migration fallback.
 */
export const LEGACY_CHAMPION_FALLBACK: Record<string, string> = {
  aureth: 'EMB-C021', // Koreth, Avatar of War (Ember)
  sylvara: 'VRD-C020', // Ylva, Avatar of the Wild (Verdant)
  morvath: 'UMB-C020', // Thane of the Last Silence (Umbral)
  zephyrion: 'ARC-C020', // Echo of Eternity (Arcane)
  luminara: 'RAD-C022', // Lumen, Avatar of Dawn (Radiant)
};

/**
 * Parse + migrate saved decks. Never deletes cards:
 *  - Champion already a creature card → kept as-is;
 *  - legacy roster Sovereign → domain flagship creature + `migrated` flag;
 *  - unknown Champion → kept only when it is a valid creature id,
 *    otherwise the deck is skipped entirely (undecodable, not migrated).
 * Card lists are clamped to per-card copy limits but entries are never
 * dropped — an over-limit copy count stays visible for validateDeck.
 */
export function parseDecks(raw: unknown): CustomDeck[] {
  if (!Array.isArray(raw)) return [];
  const out: CustomDeck[] = [];
  for (const d of raw) {
    if (!d || typeof d !== 'object') continue;
    const o = d as Record<string, unknown>;
    const storedChampion = typeof o.champion === 'string' ? o.champion : typeof o.sovereign === 'string' ? o.sovereign : '';
    if (typeof o.id !== 'string' || typeof o.name !== 'string' || !storedChampion) continue;
    const list: [string, number][] = [];
    if (Array.isArray(o.list)) {
      for (const e of o.list) {
        if (!Array.isArray(e) || typeof e[0] !== 'string' || typeof e[1] !== 'number') continue;
        if (!CARD_MAP[e[0]]) continue;
        const n = Math.max(0, Math.min(CFG.maxCopiesPerCard, Math.floor(e[1])));
        if (n > 0) list.push([e[0], n]);
      }
    }
    // Champion migration
    let champion = storedChampion;
    let migrated = false;
    if (!isChampionCandidate(champion)) {
      const fallback = LEGACY_CHAMPION_FALLBACK[champion];
      if (fallback) {
        champion = fallback;
        migrated = true;
      } else {
        continue; // undecodable deck (not a creature, not legacy)
      }
    }
    out.push({
      id: o.id,
      name: o.name.slice(0, 40) || 'Untitled deck',
      champion,
      migrated: migrated || undefined,
      list,
      updatedAt: typeof o.updatedAt === 'number' ? o.updatedAt : 0,
    });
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
