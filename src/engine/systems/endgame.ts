import { recordRematch } from './legacy'
import { clamp, type Rng } from '../rng'
import type { Episode, GameState } from '../types'
import { audienceShock } from './audience'
import { DIFFICULTY } from '../config'
import { addRep, cancellationRisk, credibility, guestById, log, newId, overallReputation, playerRank, recentAvg, rel, remember } from './util'

/**
 * Endgame: the sole career victory is a *completed and published* interview with the Legend
 * (design target: Joe Rogan; fictional stand-in by default — see licensing.ts).
 * See docs/ENDGAME.md.
 */

export const ACCESS_THRESHOLD = 74
export function accessThreshold(state: GameState): number {
  return ACCESS_THRESHOLD + DIFFICULTY[state.config.difficulty].access
}

export interface AccessBreakdown {
  score: number
  components: { key: string; label: string; value: number; weight: number }[]
  gates: { label: string; met: boolean }[]
  eligible: boolean
  pathsMet: string[]
}

export function legendAccess(state: GameState): AccessBreakdown {
  const rank = playerRank(state)
  const L = state.audience.totalListeners
  const reach = clamp(Math.log10(L + 1) * 16 - 16, 0, 100) // 1M → ~80, 10M → ~96
  const interviewing = recentAvg(state.episodes.filter((e) => e.guestId), 8, (e) => e.metrics.quality, 0)
  const rep = (state.reputation.guests + state.reputation.podcastIndustry + state.reputation.generalPublic) / 3
  const cred = credibility(state)
  const circle = state.guests.filter((g) => g.isLegendCircle && (state.relationships[g.id]?.trust ?? 0) > 35).length
  const circleScore = clamp(circle * 22 + state.endgame.referralsFromCircle.length * 15, 0, 100)
  const relevance = state.fame
  const satisfaction = recentAvg(state.episodes.filter((e) => e.guestId), 8, (e) => e.metrics.guestSatisfaction, 0)
  const conduct = clamp(100 - cancellationRisk(state) - (state.traits.professionalism < 40 ? 20 : 0), 0, 100)
  const legendRel = clamp(50 + (state.relationships[state.endgame.legendGuestId]?.trust ?? 0) / 2, 0, 100)
  const components = [
    { key: 'reach', label: 'Audience reach', value: reach, weight: 0.17 },
    { key: 'interviewing', label: 'Interview quality (recent)', value: interviewing, weight: 0.15 },
    { key: 'reputation', label: 'Reputation (guests, industry, public)', value: rep, weight: 0.1 },
    { key: 'credibility', label: 'Credibility', value: cred, weight: 0.1 },
    { key: 'circle', label: 'Relationships with the Legend’s circle', value: circleScore, weight: 0.15 },
    { key: 'relevance', label: 'Cultural relevance (fame)', value: relevance, weight: 0.13 },
    { key: 'satisfaction', label: 'Guest satisfaction (recent)', value: satisfaction, weight: 0.08 },
    { key: 'conduct', label: 'Professional conduct', value: conduct, weight: 0.06 },
    { key: 'legend', label: 'Direct rapport with the Legend', value: legendRel, weight: 0.06 },
  ]
  const score = Math.round(components.reduce((s, c) => s + c.value * c.weight, 0))
  // Multiple viable paths: any one of these, plus the score threshold
  const paths: [string, boolean][] = [
    ['Mass reach: a top-25 show', rank <= 25],
    ['Inner circle: a referral from someone the Legend trusts', state.endgame.referralsFromCircle.length >= 1],
    ['Cultural phenomenon: fame of 75+', state.fame >= 75],
    ['Respected interviewer: credibility 80+ with 10+ strong guest episodes', cred >= 80 && state.episodes.filter((e) => e.guestId && e.metrics.quality >= 70).length >= 10],
  ]
  const pathsMet = paths.filter(([, m]) => m).map(([l]) => l)
  const gates = [
    { label: `Access score of ${accessThreshold(state)} or more`, met: score >= accessThreshold(state) },
    { label: 'An audience of at least 250,000 (the Legend doesn’t do tiny shows)', met: L >= 250_000 },
    { label: 'At least one path to the Legend (see below)', met: pathsMet.length > 0 },
    { label: 'No active crisis', met: !state.crises.some((c) => c.status === 'active' || c.status === 'escalated') },
    { label: 'Not in cooldown after a previous attempt', met: state.week >= state.endgame.cooldownUntil },
    { label: 'Recording time available (≥5 hrs/week)', met: state.timePlan.recording >= 5 },
  ]
  for (const [l, m] of paths) gates.push({ label: `Path — ${l}`, met: m })
  const eligible = gates.slice(0, 6).every((g) => g.met)
  return { score, components, gates, eligible, pathsMet }
}

export interface LegendTerms {
  location: 'theirStudio' | 'yourStudio'
  length: 'one' | 'three'
  topics: string[]
  editorial: 'noEdits' | 'standard'
}

export function requestLegendBooking(state: GameState, terms: LegendTerms, rng: Rng): { ok: boolean; message: string } {
  const acc = legendAccess(state)
  if (state.endgame.bookingId && state.bookings.some((b) => b.id === state.endgame.bookingId && b.status === 'scheduled')) return { ok: false, message: 'You already have the Legend booked.' }
  if (!acc.eligible) return { ok: false, message: 'You are not yet eligible to make a serious request. Check the objective screen for what is missing.' }
  const legend = guestById(state, state.endgame.legendGuestId)!
  state.endgame.attempts++
  let score = (acc.score - accessThreshold(state)) * 2.2 + acc.pathsMet.length * 6
  const notes: string[] = []
  if (terms.location === 'theirStudio') { score += 8; notes.push('Offering to come to them was appreciated.') } else { score -= 6; notes.push('Asking them to travel was a big ask.') }
  if (terms.length === 'three') { score += 6; notes.push('They like long-form conversations.') } else { score -= 4; notes.push('One hour felt short for them.') }
  const liked = terms.topics.filter((t) => legend.interests.includes(t)).length
  score += liked * 4 - (terms.topics.length - liked) * 3
  notes.push(liked >= 2 ? 'The topics genuinely interested them.' : 'The topics did not grab them.')
  if (terms.editorial === 'noEdits') { score += 5; notes.push('Agreeing not to edit the conversation built trust.') }
  score += rng.normal() * 6
  if (score >= 10) {
    const week = state.week + rng.int(4, 9)
    const id = newId(state, 'b')
    state.bookings.push({ id, guestId: legend.id, week, feePaid: 0, agreedThemes: terms.topics, conditions: [terms.location, terms.length, terms.editorial], status: 'scheduled', isLegend: true })
    state.endgame.bookingId = id
    state.endgame.lastResponse = `Yes. ${notes.join(' ')}`
    remember(state, legend.id, 'Agreed to an interview.', 10)
    log(state, 'milestone', `THE LEGEND SAID YES. Recording in ${week - state.week} weeks. Don’t blow it.`)
    return { ok: true, message: `Booked for ${week - state.week} weeks from now. ${notes.join(' ')}` }
  }
  state.endgame.cooldownUntil = state.week + (score > -10 ? 8 : 16)
  state.endgame.lastResponse = `Not yet. ${notes.join(' ')}`
  remember(state, legend.id, 'Turned down your request.', -2)
  log(state, 'bad', `The Legend’s team passed for now. You can try again in ${state.endgame.cooldownUntil - state.week} weeks.`)
  return { ok: false, message: `Declined for now. ${notes.join(' ')}` }
}

/** Weekly: the booking can be cancelled or rescheduled if your situation deteriorates. */
export function weeklyEndgame(state: GameState, rng: Rng): void {
  const b = state.bookings.find((x) => x.id === state.endgame.bookingId && x.status === 'scheduled')
  if (!b) return
  if (b.week < state.week) {
    b.status = 'cancelled'
    state.endgame.cooldownUntil = state.week + 26
    remember(state, state.endgame.legendGuestId, 'You missed the scheduled recording.', -30, -20)
    log(state, 'bad', 'You missed your recording with the Legend. That bridge is badly burned.')
    return
  }
  const risk = cancellationRisk(state)
  const crisis = state.crises.some((c) => c.status === 'active')
  const p = 0.02 + (crisis ? 0.15 : 0) + Math.max(0, risk - 40) / 400
  if (rng.chance(p)) {
    if (!crisis && rng.chance(0.7)) {
      b.week += rng.int(2, 6)
      log(state, 'bad', `The Legend’s schedule changed. Rescheduled to ${b.week - state.week} weeks from now.`)
    } else {
      b.status = 'cancelled'
      state.endgame.cooldownUntil = state.week + 12
      log(state, 'bad', crisis ? 'The Legend’s team cancelled, citing the controversy around your show. You can try again later.' : 'The Legend cancelled. It happens. You can try again later.')
    }
  }
}

export const FINAL_SUCCESS = { satisfaction: 65, quality: 66 }

/** Called after publishing the Legend episode. Victory only on a completed, successful, published interview. */
export function evaluateLegendEpisode(state: GameState, ep: Episode, ended: 'completed' | 'walkout' | 'endedEarly' | null): void {
  if (!ep.isLegend) return
  const bump = Math.max(0, DIFFICULTY[state.config.difficulty].access) / 2
  const ok = ep.metrics.guestSatisfaction >= FINAL_SUCCESS.satisfaction + bump && ep.metrics.quality >= FINAL_SUCCESS.quality + bump
  if (ok && ended === 'completed' && state.postVictory) {
    state.endgame.bookingId = null
    state.endgame.cooldownUntil = state.week + 52
    audienceShock(state, 0.1, 0)
    recordRematch(state)
    return
  }
  if (ok && ended === 'completed') {
    state.endgame.completed = true
    state.status = 'won'
    state.outcome = 'You interviewed the Legend on your own podcast — and it was great. Career victory.'
    audienceShock(state, 0.25, 0)
    state.fame = clamp(state.fame + 10, 0, 100)
    log(state, 'milestone', 'VICTORY: The interview is published and the world is listening.')
  } else {
    state.endgame.failedInterviews++
    state.endgame.cooldownUntil = state.week + 26
    state.endgame.bookingId = null
    rel(state, state.endgame.legendGuestId).trust -= 15
    addRep(state, 'podcastIndustry', -4)
    log(state, 'bad', `The Legend interview was published, but it didn’t land (satisfaction ${Math.round(ep.metrics.guestSatisfaction)}, quality ${Math.round(ep.metrics.quality)}). Rebuild and try again in 26 weeks.`)
  }
}

export function legendProgressPct(state: GameState): number {
  if (state.status === 'won') return 100
  const a = legendAccess(state)
  const booked = state.bookings.some((b) => b.isLegend && b.status === 'scheduled')
  return clamp(Math.round(a.score * 0.85 + (a.eligible ? 5 : 0) + (booked ? 10 : 0)), 0, 99)
}

export { overallReputation }
