import type { BlocId, PoliticalVector } from '../types'
import { zeroVec } from '../systems/util'

/**
 * Audience blocs (2.0 Phase 4). Seven broad, fictional groups of the listening public, described
 * neutrally. Each has a rough political centre on the game's axes. Blocs come in mirror pairs
 * (progressive/conservative, libertarian/populist) plus three that are not about left or right,
 * so the same behaviour from a left-leaning or right-leaning host produces mirrored results.
 * Partisan blocs are exact mirror images (every axis negated). The three non-partisan blocs have
 * no direction at all: they judge how you behave (balance, fairness, independence, how much
 * politics), never which side you are on. Shares are invented for the game, not real-world statistics.
 */

export type { BlocId }

export interface BlocDef {
  id: BlocId
  name: string
  icon: string
  /** Fictional share of the listening public (sums to 1). */
  share: number
  /** How much this group cares about politics at all (0..1). */
  political: number
  centre: PoliticalVector
  /** What this group rewards, in plain words for the UI. */
  likes: string
  mirror?: BlocId
}

const v = (p: Partial<PoliticalVector>): PoliticalVector => ({ ...zeroVec(), ...p })

export const BLOCS: BlocDef[] = [
  { id: 'progressive', name: 'Progressives', icon: '🌱', share: 0.16, political: 0.85, centre: v({ economic: -0.6, social: -0.6, cultural: -0.5, environment: 0.5 }), likes: 'guests and arguments from their side, and hosts who challenge the other side', mirror: 'conservative' },
  { id: 'conservative', name: 'Conservatives', icon: '🏛️', share: 0.16, political: 0.85, centre: v({ economic: 0.6, social: 0.6, cultural: 0.5, environment: -0.5 }), likes: 'guests and arguments from their side, and hosts who challenge the other side', mirror: 'progressive' },
  { id: 'libertarian', name: 'Libertarians', icon: '🗽', share: 0.09, political: 0.7, centre: v({ economic: 0.6, social: -0.5, civilLiberties: 0.6, populism: -0.4 }), likes: 'free-speech, liberty-minded conversations and scepticism of authority', mirror: 'populist' },
  { id: 'populist', name: 'Populists', icon: '📣', share: 0.09, political: 0.7, centre: v({ economic: -0.6, social: 0.5, civilLiberties: -0.6, populism: 0.4 }), likes: 'outsiders, plain talk and scepticism of elites', mirror: 'libertarian' },
  { id: 'centrist', name: 'Centrists', icon: '⚖️', share: 0.18, political: 0.5, centre: v({}), likes: 'balance, both sides heard, and fair questioning of everyone' },
  { id: 'independent', name: 'Independent sceptics', icon: '🧐', share: 0.12, political: 0.45, centre: v({}), likes: 'independence, tough questions for the powerful, and fact-checking' },
  { id: 'apolitical', name: 'Not into politics', icon: '🎧', share: 0.2, political: 0.1, centre: v({}), likes: 'entertainment and good stories, with politics kept to a minimum' },
]
export const BLOC_BY_ID = Object.fromEntries(BLOCS.map((b) => [b.id, b])) as Record<BlocId, BlocDef>
export const BLOC_IDS = BLOCS.map((b) => b.id)
