import type { GameState } from '../engine/types'
import { playerRank } from '../engine/systems/util'

/**
 * Career moments that happened this week, found by comparing the game state before and after
 * the week. Each maps to a career-event illustration. Only real state changes count; artwork is
 * never used to invent an event, stat or headline.
 */
export interface CareerMoment { art: string; label: string }

export function careerMoments(before: GameState, after: GameState): CareerMoment[] {
  const out: CareerMoment[] = []
  const add = (art: string, label: string) => { if (!out.some((m) => m.art === art)) out.push({ art, label }) }
  const wk = before.week
  const eps = after.episodes.filter((e) => e.week === wk)
  const L0 = before.stats[before.stats.length - 1]?.listeners ?? before.audience.totalListeners
  const L1 = after.audience.totalListeners
  if (after.status === 'won' && before.status !== 'won') add('victory', 'You landed the interview of a lifetime')
  if (after.status === 'lost' && before.status !== 'lost') add(/bankrupt/i.test(after.outcome ?? '') ? 'bankruptcy' : 'career-retired', 'Your career has ended')
  if (before.episodes.length === 0 && after.episodes.length > 0) add('first-episode', 'Your first episode is out')
  if (L0 < 1_000 && L1 >= 1_000) add('listeners-1k', '1,000 listeners')
  if (L0 < 1_000_000 && L1 >= 1_000_000) add('listeners-1m', 'A million listeners')
  if (playerRank(after) === 1 && playerRank(before) !== 1) add('number-one', 'Number one in the rankings')
  if (((after.flags.viralEpisodes as number) ?? 0) > ((before.flags.viralEpisodes as number) ?? 0)) add('viral-clip', 'An episode went viral')
  if (eps.some((e) => e.storyOutcome === 'scoop')) add('news-race', 'You were first to a story')
  if (eps.some((e) => e.guestId && after.relationships[e.guestId]?.memories?.some((m) => m.week === wk && /walked out/i.test(m.text)))) add('guest-walkout', 'A guest walked out')
  const hadSponsor = new Set(before.sponsors.map((s) => s.sponsorId))
  if (before.sponsors.length === 0 && after.sponsors.length > 0 && !after.achievements.some((a) => a.id === 'first-sponsor' && a.week < wk)) add('first-sponsor', 'Your first sponsor')
  else if (after.sponsors.some((s) => !hadSponsor.has(s.sponsorId))) add('sponsor-line', 'A new sponsor signed')
  if (before.sponsors.some((s) => s.endWeek > wk + 1 && !after.sponsors.some((x) => x.sponsorId === s.sponsorId))) add('sponsor-loss', 'A sponsor left early')
  if (after.business.staff.length > before.business.staff.length) add('staff-hired', 'New hire on the team')
  if (!before.business.cohost && after.business.cohost) add('cohost-partnership', 'You have a co-host')
  if (before.business.network.kind === 'none' && after.business.network.kind !== 'none') add('network-launch', after.business.network.kind === 'owner' ? 'You launched a network' : 'You joined a network')
  if (!before.business.tour && after.business.tour) add('live-show', 'You are on tour')
  if (after.crises.some((c) => c.week === wk && !before.crises.some((x) => x.id === c.id))) add('public-backlash', 'A crisis broke')
  if (!before.endgame.bookingId && after.endgame.bookingId) add('legend-invite', 'The Legend said yes')
  return out.slice(0, 4)
}
