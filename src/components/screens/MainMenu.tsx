'use client';

import Link from 'next/link';
import { useApp } from '@/components/app/AppProvider';
import { DomainArt } from '@/components/ui/CardArtwork';
import { ALL_CARDS } from '@/lib/game/registry';

export type Route = { name: 'menu' } | { name: 'play' } | { name: 'decks' } | { name: 'builder'; id: string } | { name: 'settings' } | { name: 'match' };

export function MainMenu({ go }: { go: (r: Route) => void }) {
  const { history, customDecks } = useApp();
  const wins = history.filter((m) => m.result === 'win').length;
  const entries: { key: string; label: string; sub: string; onClick?: () => void; href?: string; primary?: boolean }[] = [
    { key: 'play', label: 'Play', sub: 'Duel the AI', onClick: () => go({ name: 'play' }), primary: true },
    { key: 'decks', label: 'Decks', sub: customDecks.length ? `${customDecks.length} saved · build or edit` : 'Build your own', onClick: () => go({ name: 'decks' }) },
    { key: 'collection', label: 'Collection', sub: `${ALL_CARDS.length} cards`, href: '/catalog' },
    { key: 'settings', label: 'Settings', sub: 'Sound · motion · display', onClick: () => go({ name: 'settings' }) },
  ];
  return (
    <div className="menu">
      <div className="menu-art" aria-hidden="true">
        <DomainArt domain="arcane" seedKey="menu-arcane" className="w-full h-full" />
        <div className="menu-art-fade" />
      </div>
      <div className="menu-title">
        <div className="menu-kicker">The Five Realms</div>
        <h1 className="display menu-logo">Echoes of Eternity</h1>
        <div className="glow-line" style={{ width: 240, margin: '14px 0' }} />
        <p className="menu-tag">Five realms — ember, wild, dusk-bound, star-taught and dawn-lit — contend for Elarion. <span className="gold">One resource — Essence. One commander — your Champion.</span></p>
        {history.length ? (
          <div className="menu-stat" aria-label="Your record">
            Record <b>{wins}</b>–<b>{history.length - wins}</b> in your last {history.length} duel{history.length === 1 ? '' : 's'}
          </div>
        ) : null}
      </div>
      <nav className="menu-list" aria-label="Main menu">
        {entries.map((e) =>
          e.href ? (
            <Link key={e.key} href={e.href} className="menu-btn">
              <span className="menu-btn-label display">{e.label}</span>
              <span className="menu-btn-sub">{e.sub}</span>
            </Link>
          ) : (
            <button key={e.key} className={['menu-btn', e.primary ? 'menu-btn-primary' : ''].join(' ')} onClick={e.onClick}>
              <span className="menu-btn-label display">{e.label}</span>
              <span className="menu-btn-sub">{e.sub}</span>
            </button>
          ),
        )}
        <Link href="/lab" className="menu-lab">Balance lab</Link>
      </nav>
    </div>
  );
}
