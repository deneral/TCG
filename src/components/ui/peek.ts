'use client';

import { createContext, useContext } from 'react';
import type { CardDef, Perm } from '@/lib/game/types';

// ============================================================
// Card magnification ("peek") — hold a card briefly and a large,
// readable copy floats above the battlefield. Built for the
// iPhone-landscape layout where every card is small.
//
// The context is provided by the match (GameTable); any card
// surface inside it (hand, battlefield, temples/rites wafers,
// stack spells, the Champion plaque) can declare itself peekable
// by passing a `peek` provider to useCardInteraction. Outside a
// provider (catalog, deckbuilder, lab) the calls are no-ops, so
// default peek wiring is safe everywhere.
// ============================================================

export interface PeekPayload {
  /** the card definition shown magnified */
  def: CardDef;
  /** live battlefield permanent — effective stats and state badges */
  perm?: Perm;
  /** set when the card is a player's Champion in the command zone */
  championOf?: 0 | 1;
  /** screen rectangle of the pressed card — anchors the overlay */
  anchor: DOMRect;
}

/** Payload without the anchor — the interaction hook fills it in. */
export type PeekSource = () => Omit<PeekPayload, 'anchor'> | null;

export interface PeekApi {
  /** magnification is only armed on compact (phone-landscape) layouts */
  enabled: boolean;
  open: (payload: PeekPayload) => void;
  close: () => void;
}

export const PeekContext = createContext<PeekApi | null>(null);

export function usePeekApi(): PeekApi | null {
  return useContext(PeekContext);
}
