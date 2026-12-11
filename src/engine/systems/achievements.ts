import type { GameState } from '../types'
import { lastLedgerTotals } from './finance'
import { credibility, log, playerRank } from './util'

export interface Achievement {
  id: string
  name: string
  description: string
  check: (s: GameState) => boolean
}

const L = (s: GameState) => s.audience.totalListeners
const guestEps = (s: GameState) => s.episodes.filter((e) => e.guestId)

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-episode', name: 'On Air', description: 'Publish your first episode.', check: (s) => s.episodes.length >= 1 },
  { id: 'first-listener', name: 'First Listener', description: 'Someone out there is listening.', check: (s) => L(s) >= 1 },
  { id: 'listeners-100', name: 'A Hundred Ears', description: 'Reach 100 listeners.', check: (s) => L(s) >= 100 },
  { id: 'listeners-1k', name: 'Four Digits', description: 'Reach 1,000 listeners.', check: (s) => L(s) >= 1_000 },
  { id: 'listeners-10k', name: 'Real Show', description: 'Reach 10,000 listeners.', check: (s) => L(s) >= 10_000 },
  { id: 'listeners-100k', name: 'Six Figures', description: 'Reach 100,000 listeners.', check: (s) => L(s) >= 100_000 },
  { id: 'listeners-1m', name: 'Millionaire Mic', description: 'Reach 1,000,000 listeners.', check: (s) => L(s) >= 1_000_000 },
  { id: 'first-guest', name: 'First Guest', description: 'Publish an interview with a guest.', check: (s) => guestEps(s).length >= 1 },
  { id: 'ten-guests', name: 'Rolodex', description: 'Publish 10 guest interviews.', check: (s) => guestEps(s).length >= 10 },
  { id: 'fifty-episodes', name: 'Consistency', description: 'Publish 50 episodes.', check: (s) => s.episodes.length >= 50 },
  { id: 'celebrity', name: 'Star Power', description: 'Interview a guest with fame 70+.', check: (s) => guestEps(s).some((e) => (s.guests.find((g) => g.id === e.guestId)?.fame ?? 0) >= 70) },
  { id: 'great-interview', name: 'Masterclass', description: 'Publish an episode with quality 80+.', check: (s) => s.episodes.some((e) => e.metrics.quality >= 80) },
  { id: 'first-sponsor', name: 'Brought to You By', description: 'Sign your first sponsor.', check: (s) => s.sponsors.length > 0 || s.finance.weeklyLedger.some((r) => (r.income.sponsorships ?? 0) > 0) },
  { id: 'profitable-month', name: 'In the Black', description: 'Four weeks of podcast profit (excluding day job).', check: (s) => s.week >= 4 && lastLedgerTotals(s, 4).profit > 0 },
  { id: 'quit-day-job', name: 'Full-Time Podcaster', description: 'Quit your day job.', check: (s) => !s.player.hasDayJob && s.week > 0 && s.flags.hadDayJob === true },
  { id: 'viral', name: 'Gone Viral', description: 'Have an episode go viral.', check: (s) => ((s.flags.viralEpisodes as number) ?? 0) >= 1 },
  { id: 'studio-2', name: 'Home Studio', description: 'Upgrade from the bedroom.', check: (s) => s.studioLevel >= 2 },
  { id: 'studio-4', name: 'Pro Studio', description: 'Move into a professional podcast studio.', check: (s) => s.studioLevel >= 4 },
  { id: 'exclusive', name: 'Scoop', description: 'Publish a verified exclusive.', check: (s) => ((s.flags.exclusives as number) ?? 0) >= 1 },
  { id: 'comeback', name: 'Comeback', description: 'Resolve a crisis.', check: (s) => ((s.flags.comebacks as number) ?? 0) >= 1 },
  { id: 'top-100', name: 'Top 100', description: 'Reach the simulated top 100.', check: (s) => s.week > 0 && playerRank(s) <= 100 },
  { id: 'top-10', name: 'Top 10', description: 'Reach the simulated top 10.', check: (s) => s.week > 0 && playerRank(s) <= 10 },
  { id: 'number-one', name: 'Number One', description: 'Become the #1 simulated podcast. (Not victory!)', check: (s) => s.week > 0 && playerRank(s) === 1 },
  { id: 'million-dollars', name: 'Seven Figures', description: 'Hold $1,000,000 in cash.', check: (s) => s.finance.cash >= 1_000_000 },
  { id: 'debt-free', name: 'Debt Free', description: 'Pay off a loan completely.', check: (s) => s.finance.debt === 0 && s.flags.hadDebt === true },
  { id: 'credible', name: 'Trusted Voice', description: 'Reach credibility 80.', check: (s) => credibility(s) >= 80 },
  { id: 'circle-referral', name: 'Inner Circle', description: 'Earn a referral from the Legend’s inner circle.', check: (s) => s.endgame.referralsFromCircle.length >= 1 },
  { id: 'legend-booked', name: 'The Call', description: 'Book the Legend.', check: (s) => s.bookings.some((b) => b.isLegend) },
  { id: 'year-one', name: 'Survived Year One', description: 'Complete your first year.', check: (s) => s.week >= 52 },
  { id: 'balanced-diet', name: 'Big Tent', description: 'Interview guests from across the political spectrum (both halves of the economic axis, 3+ each).', check: (s) => {
    const gs = guestEps(s).map((e) => s.guests.find((g) => g.id === e.guestId)).filter(Boolean)
    return gs.filter((g) => g!.politics.economic < -0.2).length >= 3 && gs.filter((g) => g!.politics.economic > 0.2).length >= 3
  } },
  { id: 'victory', name: 'The Interview', description: 'Complete and publish the Legend interview.', check: (s) => s.status === 'won' },
]

export function checkAchievements(state: GameState): string[] {
  const have = new Set(state.achievements.map((a) => a.id))
  const unlocked: string[] = []
  for (const a of ACHIEVEMENTS) {
    if (have.has(a.id)) continue
    if (a.check(state)) {
      state.achievements.push({ id: a.id, week: state.week })
      unlocked.push(a.id)
      log(state, 'milestone', `Achievement unlocked: ${a.name}`)
    }
  }
  return unlocked
}
