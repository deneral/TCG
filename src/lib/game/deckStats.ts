// Deck analysis for the deckbuilder: curve, type split, interaction and theme/synergy tags.
// Pure functions over card data (no engine dependency) so they are unit-testable.
import type { CardDef, DomainId } from './types';

export interface DeckStats {
  total: number;
  curve: number[]; // index 0..6 (6 = 6+)
  creatures: number;
  spells: number; // miracles + interventions
  permanents: number; // temples, relics, rituals
  interaction: number; // removal, counters, bounce, burn
  avgCost: number;
  tags: { tag: string; count: number }[];
  plan: string;
}

const THEME_TERMS: Record<DomainId, string[]> = {
  flame: ['damage', 'Haste', 'Trample', 'Attack', 'First Strike'],
  wilds: ['Spirit', '+1/+1', 'Beast', 'create', 'Growth', 'Health permanently'],
  umbral: ['destroyed', 'Echo', 'discard', 'sacrifice', 'Deathtouch', 'return'],
  astral: ['Miracle', 'draw', 'Counter', 'Ward', 'Echo', 'Flying'],
  radiant: ['Guard', 'Ward', 'heal', 'Knight', 'Vigilance', 'Lifelink', 'Health'],
  neutral: [],
};

const TAGS: [string, RegExp][] = [
  ['Guard', /\bGuard\b/], ['Ward', /\bWard\b/], ['Flying', /\bFlying\b/], ['Haste', /\bHaste\b/],
  ['Trample', /\bTrample\b/], ['Lifelink', /\bLifelink\b/], ['Deathtouch', /\bDeathtouch\b/],
  ['Sacrifice', /acrifice/], ['Echo engine', /gain \d? ?Echoes?|Echo\b/], ['Card draw', /\bdraw\b/i],
  ['Tokens', /create (a|two|\d)/i], ['Graveyard', /discard pile|return a creature/i], ['Burn', /Deal \d damage|deal \d damage/],
];

function isInteraction(c: CardDef): boolean {
  if (c.type !== 'miracle' && c.type !== 'intervention') return /Destroy|Counter|damage to/i.test(c.text);
  return /Destroy|Counter|Return target|damage to|-\d\/-\d|-\d Attack|Exile/i.test(c.text);
}

/** true when the card shares vocabulary with its domain's theme (used for the "on-theme" badge) */
export function onTheme(c: CardDef, domain: DomainId): boolean {
  if (c.domain !== domain) return false;
  return THEME_TERMS[domain].some((t) => c.text.includes(t));
}

export function analyzeDeck(defs: CardDef[]): DeckStats {
  const curve = [0, 0, 0, 0, 0, 0, 0];
  let creatures = 0, spells = 0, permanents = 0, interaction = 0, cost = 0;
  const tagCount = new Map<string, number>();
  for (const c of defs) {
    curve[Math.min(6, c.essence)]++;
    cost += c.essence;
    if (c.type === 'creature') creatures++;
    else if (c.type === 'miracle' || c.type === 'intervention') spells++;
    else permanents++;
    if (isInteraction(c)) interaction++;
    const text = `${c.text} ${(c.keywords ?? []).map((k) => k.id).join(' ')}`;
    for (const [tag, re] of TAGS) if (re.test(text)) tagCount.set(tag, (tagCount.get(tag) ?? 0) + 1);
  }
  const total = defs.length;
  const avgCost = total ? cost / total : 0;
  const early = curve[0] + curve[1] + curve[2];
  let plan = 'Incomplete';
  if (total >= 20) {
    if (avgCost <= 2.6 || (avgCost <= 3.1 && creatures >= total * 0.45)) plan = 'Aggressive — low curve, fast pressure';
    else if (avgCost >= 3.8 || (interaction >= total * 0.3 && avgCost >= 3.0)) plan = 'Control — high curve or heavy interaction';
    else plan = 'Midrange — balanced curve and board presence';
    if (early < total * 0.25) plan += ' (slow starts)';
  }
  const tags = [...tagCount].map(([tag, count]) => ({ tag, count })).filter((t) => t.count >= 3).sort((a, b) => b.count - a.count).slice(0, 8);
  return { total, curve, creatures, spells, permanents, interaction, avgCost, tags, plan };
}
