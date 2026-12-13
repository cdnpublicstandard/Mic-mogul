import { legendConsequences, pitchBonus } from './legendRoad'
import { recordRematch } from './legacy'
import { careerDisplay, targetEpisodes, targetFor } from '../content/careerTargets'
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

const skillLabel = (k: string) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())

export const ACCESS_THRESHOLD = 74
export function accessThreshold(state: GameState): number {
  const t = targetFor(state)
  const missed = missedPenalty(state)
  if (t) return t.threshold + missed
  return ACCESS_THRESHOLD + DIFFICULTY[state.config.difficulty].access + missed
}

/** 2.0 Phase 13: each final interview that didn't land makes the next approach harder (4 points, up to 12). */
export const MISSED_STEP = 4
export function missedPenalty(state: GameState): number {
  return Math.min(12, (state.endgame.failedInterviews ?? 0) * MISSED_STEP)
}

export interface AccessBreakdown {
  score: number
  components: { key: string; label: string; value: number; weight: number }[]
  gates: { label: string; met: boolean }[]
  eligible: boolean
  pathsMet: string[]
}

export function legendAccess(state: GameState): AccessBreakdown {
  const target = targetFor(state)
  const who = careerDisplay(state).name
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
    { key: 'legend', label: target ? `Direct rapport with ${who}` : 'Direct rapport with the Legend', value: legendRel, weight: 0.06 },
  ]
  if (target) {
    // each career rewards a different strength: a quarter of the score comes from what this guest values most
    if (target.id !== 'broadcast') components[4].label = `Relationships with ${who}’s network`
    const focus = components.find((c) => c.key === target.focus)!
    for (const c of components) c.weight *= 0.76
    focus.weight += 0.24
  }
  const score = Math.round(components.reduce((s, c) => s + c.value * c.weight, 0))
  // Multiple viable paths: any one of these, plus the score threshold
  const paths: [string, boolean][] = [
    ['Mass reach: a top-25 show', rank <= 25],
    ['Inner circle: a referral from someone the Legend trusts', state.endgame.referralsFromCircle.length >= 1],
    ['Cultural phenomenon: fame of 75+', state.fame >= 75],
    ['Respected interviewer: credibility 80+ with 10+ strong guest episodes', cred >= 80 && state.episodes.filter((e) => e.guestId && e.metrics.quality >= 70).length >= 10],
  ]
  if (target) paths.push([`Specialist: ${target.episodes} strong episodes on their field and credibility ${target.credibility}+`, targetEpisodes(state, target) >= target.episodes && cred >= target.credibility])
  const pathsMet = paths.filter(([, m]) => m).map(([l]) => l)
  const minL = target?.listeners ?? 250_000
  const gates = [
    { label: `Access score of ${accessThreshold(state)} or more`, met: score >= accessThreshold(state) },
    { label: target ? `An audience of at least ${minL.toLocaleString('en-US')}` : 'An audience of at least 250,000 (the Legend doesn’t do tiny shows)', met: L >= minL },
    { label: 'At least one path to the Legend (see below)', met: pathsMet.length > 0 },
    { label: 'No active crisis', met: !state.crises.some((c) => c.status === 'active' || c.status === 'escalated') },
    { label: 'Not in cooldown after a previous attempt', met: state.week >= state.endgame.cooldownUntil },
    { label: 'Recording time available (≥5 hrs/week)', met: state.timePlan.recording >= 5 },
  ]
  if (target) gates.push(
    { label: `${target.episodes} strong guest episodes (quality 55+) on ${target.profession.toLowerCase()} topics (${targetEpisodes(state, target)} so far)`, met: targetEpisodes(state, target) >= target.episodes },
    { label: `Credibility ${target.credibility}+`, met: cred >= target.credibility },
    { label: `${skillLabel(target.skill)} skill ${target.skillMin}+`, met: state.player.skills[target.skill] >= target.skillMin },
  )
  if (target && target.referrals > 0) gates.push({ label: `${target.referrals} referral${target.referrals > 1 ? 's' : ''} from ${who}’s network (${state.endgame.referralsFromCircle.length} so far)`, met: state.endgame.referralsFromCircle.length >= target.referrals })
  const required = gates.length
  for (const [l, m] of paths) gates.push({ label: `Path — ${l}`, met: m })
  const eligible = gates.slice(0, required).every((g) => g.met)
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
  const t = targetFor(state)
  const prefers = t?.prefers ?? { location: 'theirStudio', length: 'three', editorial: 'noEdits' }
  if (state.endgame.completed && !state.postVictory) return { ok: false, message: 'This career is already won.' }
  if (state.endgame.bookingId && state.bookings.some((b) => b.id === state.endgame.bookingId && b.status === 'scheduled')) return { ok: false, message: 'You already have the Legend booked.' }
  if (!acc.eligible) return { ok: false, message: 'You are not yet eligible to make a serious request. Check the objective screen for what is missing.' }
  const legend = guestById(state, state.endgame.legendGuestId)!
  state.endgame.attempts++
  let score = (acc.score - accessThreshold(state)) * 2.2 + acc.pathsMet.length * 6
  const notes: string[] = []
  if (terms.location === prefers.location) { score += 8; notes.push(prefers.location === 'theirStudio' ? 'Offering to come to them was appreciated.' : 'They liked the idea of recording in your studio.') } else { score -= 6; notes.push(prefers.location === 'theirStudio' ? 'Asking them to travel was a big ask.' : 'They would rather come to you than host a crew.') }
  if (terms.length === prefers.length) { score += 6; notes.push(prefers.length === 'three' ? 'They like long-form conversations.' : 'A tight hour suits them.') } else { score -= 4; notes.push(prefers.length === 'three' ? 'One hour felt short for them.' : 'Three hours felt like too much.') }
  const liked = terms.topics.filter((t) => legend.interests.includes(t)).length
  score += liked * 4 - (terms.topics.length - liked) * 3
  notes.push(liked >= 2 ? 'The topics genuinely interested them.' : 'The topics did not grab them.')
  if (terms.editorial === 'noEdits' && prefers.editorial === 'noEdits') { score += 5; notes.push('Agreeing not to edit the conversation built trust.') }
  else if (terms.editorial === 'standard' && prefers.editorial === 'standard') { score += 3; notes.push('They were glad you would edit it properly.') }
  // their team checks your show against what they won't tolerate
  for (const d of legend.dealbreakers) {
    if (d === 'hostileHosts' && state.traits.fairness < 40) { score -= 10; notes.push('They worry you are unfair to guests.') }
    if (d === 'lowQualityAudio' && state.productionQuality < 50) { score -= 8; notes.push('Your production quality put them off.') }
    if (d === 'controversialGuests' && recentAvg(state.episodes, 8, (e) => e.metrics.controversy, 0) > 45) { score -= 8; notes.push('Your recent episodes look too controversial for them.') }
    if (d === 'partisanShows' && Math.max(...Object.values(state.publicPolitics).map(Math.abs)) > 0.5) { score -= 8; notes.push('Your show reads as too partisan for them.') }
  }
  score += pitchBonus(state)
  if (pitchBonus(state) > 0) notes.push('Winning the pitch meeting helped.')
  score += rng.normal() * 6
  if (score >= 10) {
    const week = state.week + rng.int(...(t?.leadWeeks ?? [4, 9]))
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

export const FINAL_SUCCESS = { satisfaction: 75, quality: 79 }
/** Weeks the final guest's team waits after an interview that didn't land (2.0 Phase 13: was 26). */
export const FINAL_RETRY_WAIT = 39

/** What the final interview must reach to win. */
export function finalRequirements(state: GameState): { satisfaction: number; quality: number } {
  const t = targetFor(state)
  if (t) return { satisfaction: t.satisfaction, quality: t.quality }
  const bump = Math.max(0, DIFFICULTY[state.config.difficulty].access) / 2
  return { satisfaction: FINAL_SUCCESS.satisfaction + bump, quality: FINAL_SUCCESS.quality + bump }
}

/** Called after publishing the Legend episode. Victory only on a completed, successful, published interview. */
export function evaluateLegendEpisode(state: GameState, ep: Episode, ended: 'completed' | 'walkout' | 'endedEarly' | null): void {
  if (!ep.isLegend || ep.guestId !== state.endgame.legendGuestId) return
  const t = targetFor(state)
  const req = finalRequirements(state)
  // a target career is about their field: the conversation has to touch it
  const relevant = !t || ep.themes.some((x) => t.themes.includes(x))
  const ok = ep.metrics.guestSatisfaction >= req.satisfaction && ep.metrics.quality >= req.quality && relevant
  const before = state.audience.totalListeners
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
    state.outcome = t ? `You interviewed ${careerDisplay(state).name} on your own podcast, and it was great. Career victory.` : 'You interviewed the Legend on your own podcast — and it was great. Career victory.'
    audienceShock(state, 0.25, 0)
    state.fame = clamp(state.fame + 10, 0, 100)
    log(state, 'milestone', 'VICTORY: The interview is published and the world is listening.')
    legendConsequences(state, true, before)
  } else {
    state.endgame.failedInterviews++
    state.endgame.cooldownUntil = state.week + FINAL_RETRY_WAIT
    state.endgame.bookingId = null
    rel(state, state.endgame.legendGuestId).trust -= 20
    addRep(state, 'podcastIndustry', -4)
    if (!relevant) log(state, 'bad', 'The conversation never got to their field, so it did not count.')
    legendConsequences(state, false, before)
    log(state, 'bad', `The ${t ? careerDisplay(state).name : 'Legend'} interview was published, but it didn’t land (satisfaction ${Math.round(ep.metrics.guestSatisfaction)}, quality ${Math.round(ep.metrics.quality)}). Rebuild and try again in ${FINAL_RETRY_WAIT} weeks; their team will need more convincing next time (access bar +${missedPenalty(state)}).`)
  }
}

export function legendProgressPct(state: GameState): number {
  if (state.status === 'won') return 100
  const a = legendAccess(state)
  const booked = state.bookings.some((b) => b.isLegend && b.status === 'scheduled')
  return clamp(Math.round(a.score * 0.85 + (a.eligible ? 5 : 0) + (booked ? 10 : 0)), 0, 99)
}

export { overallReputation }
