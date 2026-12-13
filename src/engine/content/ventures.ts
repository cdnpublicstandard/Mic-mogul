import type { VentureId } from '../types'

/**
 * 2.0 Phase 10: business ventures beyond the show (spec §21). All figures are gameplay values,
 * not real-world business data. Each venture has a buy-in, weekly running costs, revenue that
 * depends on your audience and how well it is run, and one effect on the rest of the game.
 */
export interface VentureDef {
  id: VentureId
  name: string
  icon: string
  description: string
  effect: string
  /** career stage needed (systems/stages.ts) */
  stage: number
  buyIn: number
  weeklyCost: number
  /** revenue per week per 1,000 listeners at health 100, level 1 */
  revPer1k: number
  /** flat revenue per week at health 100, level 1 */
  revFlat: number
  /** business hours per week it needs to stay healthy */
  hours: number
  /** chance per week of a bad stretch */
  risk: number
}

export const VENTURES: VentureDef[] = [
  { id: 'research', name: 'Research department', icon: '🔬', description: 'A small team that prepares dossiers for every guest and checks facts.', effect: 'Prep for booked guests builds faster; fact-checks cost 40% less.', stage: 2, buyIn: 15_000, weeklyCost: 1_200, revPer1k: 0, revFlat: 250, hours: 1, risk: 0.01 },
  { id: 'video', name: 'Video production company', icon: '🎬', description: 'Film every episode and sell production work to other creators.', effect: 'Clips spread further (+viral) and a little extra growth.', stage: 2, buyIn: 30_000, weeklyCost: 2_500, revPer1k: 22, revFlat: 600, hours: 2, risk: 0.03 },
  { id: 'events', name: 'Live events company', icon: '🎟️', description: 'Run live shows and meet-ups for your audience and other shows.', effect: 'Fans grow more loyal; fame rises slowly.', stage: 3, buyIn: 60_000, weeklyCost: 4_000, revPer1k: 18, revFlat: 1_500, hours: 3, risk: 0.05 },
  { id: 'publishing', name: 'Publishing imprint', icon: '📚', description: 'Books and newsletters from your show and your guests.', effect: 'Small credibility and journalist reputation boost each month.', stage: 3, buyIn: 40_000, weeklyCost: 2_000, revPer1k: 9, revFlat: 900, hours: 2, risk: 0.03 },
  { id: 'adsales', name: 'Ad sales house', icon: '💼', description: 'Sell ads for your show and a stable of smaller ones.', effect: 'Your own advertising income rises 8%.', stage: 3, buyIn: 50_000, weeklyCost: 3_500, revPer1k: 12, revFlat: 1_200, hours: 2, risk: 0.04 },
  { id: 'international', name: 'International studio', icon: '🌍', description: 'A second studio abroad: translated editions and local guests.', effect: 'New listeners arrive a little faster from abroad.', stage: 4, buyIn: 180_000, weeklyCost: 12_000, revPer1k: 20, revFlat: 2_000, hours: 4, risk: 0.05 },
  { id: 'documentary', name: 'Documentary unit', icon: '🎞️', description: 'Long-form films. Expensive, slow, and sometimes a hit.', effect: 'Every few months a film comes out: a hit brings fame and money, a flop costs.', stage: 4, buyIn: 120_000, weeklyCost: 9_000, revPer1k: 0, revFlat: 0, hours: 3, risk: 0 },
]

export const VENTURE_BY_ID: Record<string, VentureDef> = Object.fromEntries(VENTURES.map((v) => [v.id, v]))

/** Level upgrades: cost multiplier of the buy-in, and the scale they bring. */
export const VENTURE_LEVELS = [
  { level: 1, scale: 1 },
  { level: 2, scale: 1.8, upgrade: 1.2 },
  { level: 3, scale: 2.8, upgrade: 2 },
] as const
