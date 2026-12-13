import type { GameState } from '../types'
import { upcomingBookings } from './booking'
import { careerStage } from './stages'

/**
 * 2.0 Phase 10 (spec §25): simulate several weeks at once. The UI advances week by week and stops
 * as soon as something needs the player. Pure: compares the state before and after one week.
 */
export const SKIP_CHOICES = [
  { weeks: 4, label: 'a month', stage: 1 },
  { weeks: 13, label: 'a quarter', stage: 2 },
] as const

export function canSkip(state: GameState, weeks: number): string | null {
  const c = SKIP_CHOICES.find((x) => x.weeks === weeks)
  if (!c) return 'Pick a month or a quarter.'
  if (careerStage(state) < c.stage) return c.stage === 1 ? 'Reach 1,000 listeners to simulate a month at a time.' : 'Reach 10,000 listeners to simulate a quarter at a time.'
  if (state.activeInterview) return 'Finish the open recording first.'
  return null
}

/** Why the multi-week run must stop after this week, or null to keep going. */
export function autoPauseReason(before: GameState, after: GameState): string | null {
  if (after.status !== 'active') return 'The career has ended.'
  if (after.activeInterview) return 'A recording is open.'
  if (after.career.stage > before.career.stage) return 'You reached a new career stage.'
  if (after.decisions.length > before.decisions.length) return 'A decision needs you.'
  if (after.crises.filter((c) => c.status === 'active').length > before.crises.filter((c) => c.status === 'active').length) return 'A crisis broke out.'
  if (after.lawsuits.filter((l) => l.status === 'active').length > before.lawsuits.filter((l) => l.status === 'active').length) return 'Someone is suing you.'
  if (after.bids.filter((b) => b.status === 'open').length > before.bids.filter((b) => b.status === 'open').length) return 'A bidding war started.'
  if (after.events.filter((e) => e.stage === 'offered').length > before.events.filter((e) => e.stage === 'offered').length) return 'An industry event invited you.'
  if (upcomingBookings(after).some((b) => b.week <= after.week && (b.isLegend || b.coGuestIds?.length))) return 'A big recording is due this week.'
  if (upcomingBookings(after).some((b) => b.week <= after.week) && !after.config.delegation?.routineEpisodes && after.config.playStyle !== 'quick') return 'A guest is booked for this week.'
  if (after.finance.cash < 1_000 && after.finance.cash < before.finance.cash) return 'Cash is running low.'
  if (after.player.energy < 20) return 'You are close to burning out.'
  if (after.sponsorOffers.length > before.sponsorOffers.length && after.config.playStyle !== 'quick' && !after.config.delegation?.sponsors) return 'A sponsor made an offer.'
  return null
}
