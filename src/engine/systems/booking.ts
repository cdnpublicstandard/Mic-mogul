import { targetFor } from '../content/careerTargets'
import { socialBookingFactor } from './socialMedia'
import { staffSkill } from './business'
import { tieBookingFactors } from './social'
import { clamp, type Rng } from '../rng'
import type { Booking, BookingFactor, BookingResult, GameState, Guest } from '../types'
import { DIFFICULTY } from '../config'
import { addRep, cancellationRisk, isProtected, credibility, guestById, log, newId, politicalDistance, recentAvg, rel, remember, themeName } from './util'
import { proposeTerms, sweetenerFactors, type InviteSweeteners } from './contracts'
import { guestHeat, readTopic } from './topics'
import { earlySupport, isAvailable, unavailableReason } from './guestLife'
import { marketFactors, offerStandIns } from './market'
import { blocBookingFactor } from './blocs'
import { decisionWeights, weighFactors } from './guestDecision'
import { availableCash, listing, studioAttributes } from './assets'
import { canContest, openBidWar, weeklyBidding, termsForOffer, type BiddingHooks } from './bidding'
import { competingOffer } from './market'
import type { BidOffer } from '../types'

/**
 * Guest booking engine. See docs/GUEST_SYSTEM.md.
 * evaluateInvitation is pure with respect to state except for RNG noise; it returns
 * a transparent factor breakdown. Hidden preferences are reported vaguely.
 */

export interface InvitationInput {
  guestId: string
  themes: string[]
  fee: number
  weeksOut?: number
  /** 2.0: concessions offered to the guest. */
  sweeteners?: InviteSweeteners
}

/** What a guest expects to be paid right now: more when their field is in the news. */
export function expectedFee(state: GameState, g: Guest): number {
  if (!g.appearanceCost) return 0
  return Math.round(g.appearanceCost * (1 + Math.max(0, guestHeat(state, g.interests)) * 0.4) / 50) * 50
}

export function mutualConnections(state: GameState, g: Guest): Guest[] {
  return g.connections
    .map((id) => guestById(state, id))
    .filter((x): x is Guest => !!x && x.timesOnPlayerShow > 0 && (state.relationships[x.id]?.trust ?? 0) > 15)
}

export function bookingFactors(state: GameState, g: Guest, input: InvitationInput): BookingFactor[] {
  const f: BookingFactor[] = []
  const L = state.audience.totalListeners
  const r = state.relationships[g.id]
  const diff = DIFFICULTY[state.config.difficulty]

  f.push({ label: 'Baseline willingness', impact: Math.round(22 - g.fame * 0.3 + diff.booking), visible: true })
  const required = (g.fame / 100) * 6.3
  const reach = clamp((Math.log10(L + 10) - required) * 11, -45, 22)
  f.push({ label: reach >= 0 ? 'Your audience is big enough for them' : 'Your audience is small for a guest of their stature', impact: Math.round(reach), visible: true, group: 'reach' })
  const guestRep = (state.reputation.guests - 40) * 0.35
  f.push({ label: 'Your reputation among guests', impact: Math.round(guestRep), visible: true, group: 'prestige' })
  const cred = (credibility(state) - 50) * (g.expertise > 65 ? 0.32 : 0.18)
  f.push({ label: 'Your credibility', impact: Math.round(cred), visible: true, group: 'prestige' })
  if (r) {
    const relv = r.trust * 0.25 + r.friendship * 0.12 + r.respect * 0.08
    if (Math.abs(relv) >= 1) f.push({ label: relv >= 0 ? 'Your existing relationship' : 'Bad blood from past interactions', impact: Math.round(relv), visible: true, group: 'relationship' })
  }
  const mutual = mutualConnections(state, g)
  if (mutual.length) f.push({ label: `Mutual connections (${mutual.slice(0, 2).map((m) => m.name).join(', ')}${mutual.length > 2 ? '…' : ''})`, impact: Math.min(24, mutual.length * 7), visible: true, group: 'relationship' })
  // past interview quality
  if (state.episodes.length > 0) {
    const q = recentAvg(state.episodes, 6, (e) => e.metrics.quality, 50)
    f.push({ label: 'Reputation of your recent interviews', impact: Math.round((q - 55) * 0.3), visible: true, group: 'prestige' })
  }
  // politics: compatibility vs appetite for debate (symmetric: no ideology is favoured)
  const dist = politicalDistance(g.politics, state.publicPolitics)
  if (state.politicsSamples >= 3) {
    const openness = (g.politics.openness + 1) / 2
    const pol = dist > 0.5 ? (g.debateAppetite > 0.65 ? dist * 10 : -dist * 30 * (1 - openness)) : (0.5 - dist) * 10
    f.push({ label: pol >= 0 ? (dist > 0.5 ? 'They relish a challenging conversation' : 'Comfortable with the tone of your show') : 'Concerns about ideological fit with your show', impact: Math.round(pol), visible: Math.abs(pol) < 8, group: 'values' })
  }
  // topical relevance
  const liked = input.themes.filter((t) => g.interests.includes(t))
  if (liked.length) f.push({ label: `Interested in ${liked.map(themeName).join(', ')}`, impact: 8 + liked.length * 3, visible: true, group: 'topic' })
  else if (input.themes.length) f.push({ label: 'Proposed topics aren’t their focus', impact: -6, visible: true, group: 'topic' })
  const sensitive = input.themes.filter((t) => g.sensitiveTopics.includes(t))
  if (sensitive.length) f.push({ label: `Wary of discussing ${sensitive.map(themeName).join(', ')}`, impact: -22, visible: true, group: 'safety' })
  // 2.0: topic heat. Guests in a hot field are busier; a timely topic they care about pulls them in.
  const heat = guestHeat(state, g.interests)
  if (heat > 0.2) f.push({ label: 'In demand: their field is in the news', impact: -Math.round(heat * 10), visible: true, group: 'timing' })
  else if (heat < -0.25) f.push({ label: 'Their field is quiet; they welcome the exposure', impact: Math.round(-heat * 6), visible: true, group: 'reach' })
  const timely = input.themes.filter((t) => g.interests.includes(t) && ['breaking', 'hot'].includes(readTopic(state, t).phase))
  if (timely.length) f.push({ label: `Wants to talk about ${themeName(timely[0])} while it is in the news`, impact: 6 + Math.round(Math.max(0, heat) * 8), visible: true, group: 'topic' })
  // 2.0: guests remember who believed in them early
  const rise = earlySupport(g)
  if (rise >= 15) f.push({ label: 'You had them on before they were famous', impact: Math.round(Math.min(22, rise * 0.5) * (0.6 + (g.persona?.emotionalIntelligence ?? 0.5) * 0.6)), visible: true, group: 'relationship' })
  if (g.persona?.status === 'politics') f.push({ label: 'Now in politics: careful about every appearance', impact: -8, visible: true, group: 'safety' })
  if ((g.promoUntil ?? -1) >= state.week) f.push({ label: 'They have something to promote', impact: 9, visible: true, group: 'reach' })
  for (const sw of sweetenerFactors(state, g, input.sweeteners ?? {})) f.push({ ...sw, visible: true, group: /exclusive/i.test(sw.label) ? 'money' : 'safety' })
  f.push(...marketFactors(state, g).map((x) => ({ ...x, group: 'reach' as const })))
  const bf = blocBookingFactor(state, g)
  if (bf) f.push({ ...bf, group: 'values' })
  // fee
  const want = expectedFee(state, g)
  if (want > 0) {
    // Paying above the ask helps a little, with sharply diminishing returns: money alone never wins a booking.
    const fee = input.fee >= want ? 10 + Math.min(6, Math.log2(input.fee / want) * 4) : -(1 - input.fee / want) * 35
    f.push({ label: input.fee > want * 1.2 ? 'Appearance fee above their expectations' : input.fee >= want ? 'Appearance fee meets expectations' : 'Appearance fee below their expectations', impact: Math.round(fee), visible: true, group: 'money' })
  } else if (input.fee > 0) {
    f.push({ label: 'Offered an honorarium', impact: Math.round(Math.min(8, Math.sqrt(input.fee) / 4)), visible: true, group: 'money' })
  }
  // reputational risk
  const risk = cancellationRisk(state)
  const riskImpact = -Math.max(0, risk - 25) * (1 - g.riskTolerance) * 0.6
  if (riskImpact < -1) f.push({ label: 'Worried about being associated with your controversies', impact: Math.round(riskImpact), visible: true, group: 'safety' })
  // dealbreakers (hidden preferences)
  for (const d of g.dealbreakers) {
    let hit = 0
    if (d === 'smallShows' && L < 10_000) hit = -18
    if (d === 'lowQualityAudio' && state.productionQuality < 40) hit = -15
    if (d === 'controversialGuests' && recentAvg(state.episodes, 6, (e) => (e.guestId ? guestById(state, e.guestId)?.controversy ?? 0 : 0)) > 50) hit = -20
    if (d === 'hostileHosts' && (state.traits.fairness < 40 || state.podcast.interviewStyle === 'hard-hitting')) hit = -15
    if (d === 'partisanShows' && Math.abs(state.publicPolitics.partisanship) > 0.35) hit = -20
    if (hit) f.push({ label: 'Their team had reservations about your show', impact: hit, visible: false, group: 'safety' })
  }
  // publicist/agent gatekeeping
  if (g.agentId) {
    const agentRel = state.relationships[g.agentId]?.trust ?? 0
    f.push({ label: agentRel > 10 ? 'Their agent knows you' : 'Their agent screens requests', impact: Math.round(-8 + agentRel * 0.3 + state.player.skills.networking * 0.08), visible: true, group: 'relationship' })
  }
  // invitation spam
  const recentInvites = r && r.lastInviteWeek !== null && state.week - r.lastInviteWeek < 8 ? r.invitationsSent : 0
  if (recentInvites > 0) f.push({ label: 'You already asked recently', impact: -18 * recentInvites, visible: true, group: 'relationship' })
  const weekInvites = (state.flags[`invites-${state.week}`] as number) ?? 0
  if (weekInvites > 4) f.push({ label: 'Word is you’re cold-emailing everyone this week', impact: -(weekInvites - 4) * 4, visible: true })
  const booker = staffSkill(state, 'booker')
  if (booker) f.push({ label: 'Your booker’s pitch', impact: Math.round(booker / 14), visible: true })
  // negotiation skill
  f.push({ label: 'Your pitch (negotiation & networking)', impact: Math.round((state.player.skills.negotiation + state.player.skills.networking - 40) * 0.08), visible: true })
  // who you've hosted lately (feuds, alliances, right of reply)
  f.push(...tieBookingFactors(state, g).map((x) => ({ ...x, group: 'relationship' as const })))
  // busy promotional schedule
  if (g.lastAppearanceWeek !== null && state.week - g.lastAppearanceWeek < 3) f.push({ label: 'Just did another show; busy schedule', impact: -6, visible: true, group: 'timing' })
  f.push(...studioFactors(state, g))
  const weighed = weighFactors(f, decisionWeights(g))
  // analytics service: your data team spots what their team won't say
  return state.perks?.includes('analytics') ? weighed.map((x) => ({ ...x, visible: true })) : weighed
}

/** 2.0 Phase 7: where you record and the services you pay for. Small, capped effects: money never books a guest on its own. */
export function studioFactors(state: GameState, g: Guest): BookingFactor[] {
  const out: BookingFactor[] = []
  if (g.id === 'legend' || g.isLegendCircle) return out
  const perks = state.perks ?? []
  if (g.fame >= 40) {
    const a = studioAttributes(state)
    const v = clamp((a.comfort - 30) * 0.12 + (listing(state).appeal - 40) * 0.06, -4, 8)
    if (Math.abs(v) >= 1) out.push({ label: v > 0 ? 'Impressed by your studio' : 'Your studio feels cramped for a guest like them', impact: Math.round(v), visible: true, group: 'prestige' })
  }
  const buzz = socialBookingFactor(state, g)
  if (buzz) out.push(buzz)
  if (perks.includes('agent')) out.push({ label: 'Your booking agency’s contacts', impact: 5, visible: true, group: 'relationship' })
  if (perks.includes('transport') && g.fame >= 60) out.push({ label: 'Car and travel arranged for them', impact: 4, visible: true, group: 'timing' })
  if (perks.includes('security') && g.fame >= 75) out.push({ label: 'Professional security on site', impact: 6, visible: true, group: 'safety' })
  if (perks.includes('vip') && g.fame >= 60) out.push({ label: 'A proper green room and hospitality', impact: 5, visible: true, group: 'prestige' })
  return out
}

export function inviteGuest(state: GameState, input: InvitationInput, rng: Rng): BookingResult {
  const g = guestById(state, input.guestId)
  if (!g) return { outcome: 'declined', score: -100, factors: [], message: 'Unknown guest.' }
  if (g.id === state.endgame.legendGuestId) return { outcome: 'declined', score: -100, factors: [], message: 'This guest can only be approached through the endgame objective.' }
  if (state.bookings.some((b) => b.guestId === g.id && b.status === 'scheduled')) return { outcome: 'declined', score: 0, factors: [], message: 'Already booked.' }
  const away = unavailableReason(state, g)
  if (away) return { outcome: 'declined', score: -100, factors: [], message: away }
  if (input.fee > 0 && availableCash(state) < input.fee) return { outcome: 'declined', score: 0, factors: [], message: `You can’t promise a $${input.fee.toLocaleString()} fee: only $${Math.max(0, availableCash(state)).toLocaleString()} is not already committed.` }
  const factors = bookingFactors(state, g, input)
  const noise = rng.normal() * 7 + (g.availability - 0.5) * 16
  factors.push({ label: 'Their schedule and mood this week', impact: Math.round(noise), visible: false })
  const score = factors.reduce((s, x) => s + x.impact, 0)
  // record invitation (anti-spam memory)
  const r = rel(state, g.id)
  if (r.lastInviteWeek !== null && state.week - r.lastInviteWeek >= 8) r.invitationsSent = 0
  r.invitationsSent++
  r.lastInviteWeek = state.week
  state.flags[`invites-${state.week}`] = ((state.flags[`invites-${state.week}`] as number) ?? 0) + 1

  let result: BookingResult
  // 2.0 Phase 8: a rival is courting them too, and they are interested: a bidding war
  const rival = score >= 0 && canContest(state, g) ? competingOffer(state, g) : null
  if (rival && rival.cash > 0) {
    const s = input.sweeteners ?? {}
    const offer: BidOffer = { fee: input.fee, themes: input.themes, weeksOut: clamp(input.weeksOut ?? 2, 1, 8), editApproval: !!s.editApproval, travel: !!s.travel, exclusive: !!s.exclusive }
    const war = openBidWar(state, g, offer, rival, expectedFee(state, g))
    const n = war.deadline - state.week
    return { outcome: 'contested', score, factors, message: `Another podcast is also negotiating with ${g.name}. Their team will decide ${n <= 1 ? 'at the end of this week' : `in ${n} weeks`}. You can improve your offer on the Guests screen.` }
  }
  if (score >= 8) {
    const week = state.week + clamp(input.weeksOut ?? rng.int(1, 3), 1, 8)
    const b: Booking = { id: newId(state, 'b'), guestId: g.id, week, feePaid: input.fee, agreedThemes: input.themes, conditions: [], status: 'scheduled', isLegend: false, terms: proposeTerms(state, g, input.themes, week, input.sweeteners) }
    state.bookings.push(b)
    remember(state, g.id, 'Agreed to come on the show.', 3)
    log(state, 'good', `${g.name} accepted your invitation (${weekLabel(state, week)}).`)
    result = { outcome: 'accepted', score, factors, message: `${g.name} is in! Recording scheduled for ${weekLabel(state, week)}.` }
  } else if (score >= 0) {
    const want = expectedFee(state, g)
    if (want > input.fee) {
      result = { outcome: 'counter', score, factors, counterFee: want, message: `${g.name}’s team would do it for $${want.toLocaleString()}.` }
    } else {
      const counterThemes = g.interests.slice(0, 2)
      result = { outcome: 'counter', score, factors, counterThemes, message: `${g.name} would rather talk about ${counterThemes.map(themeName).join(' and ')}.` }
    }
    state.pendingCounters = (state.pendingCounters ?? []).filter((c) => c.guestId !== g.id)
    state.pendingCounters.push({ guestId: g.id, week: state.week, fee: result.counterFee ?? input.fee, themes: result.counterThemes ? [...result.counterThemes] : null, weeksOut: input.weeksOut })
  } else if (score >= -10) {
    result = { outcome: 'needsInfo', score, factors, message: `${g.name}’s team asked for more information about your audience. Try again in a few weeks with more listeners or a warmer introduction.` }
  } else {
    result = { outcome: 'declined', score, factors, message: `${g.name} politely declined.` }
    // referral to someone more reachable
    const reachable = g.connections.map((id) => guestById(state, id)).filter((x): x is Guest => !!x && x.fame < g.fame && x.id !== 'legend' && !x.isLegendCircle)
    if (reachable.length && rng.chance(0.35 + (r.trust > 0 ? 0.2 : 0))) {
      const ref = rng.pick(reachable)
      result.referralGuestId = ref.id
      result.message += ` They suggested you reach out to ${ref.name} instead.`
      remember(state, ref.id, `Referred by ${g.name}.`, 8)
    }
  }
  return result
}

export function acceptCounter(state: GameState, input: InvitationInput, _result?: BookingResult): string | null {
  const g = guestById(state, input.guestId)
  // the terms come from the engine's own record of the offer, never from the caller, and each offer works once
  const pending = (state.pendingCounters ?? []).find((c) => c.guestId === input.guestId && c.week === state.week)
  if (!g || !pending) return 'That offer is no longer on the table. Invite them again.'
  if (g.id === 'legend') return 'The Legend is only booked through the road to the Legend.'
  if (state.bookings.some((b) => b.guestId === g.id && b.status === 'scheduled')) return `${g.name} is already booked.`
  const fee = pending.fee
  if (fee > 0 && availableCash(state) < fee) return 'Not enough uncommitted cash to promise that fee.'
  const themes = pending.themes ?? input.themes
  const week = state.week + 2
  state.pendingCounters = state.pendingCounters.filter((c) => c !== pending)
  state.bookings.push({ id: newId(state, 'b'), guestId: g.id, week, feePaid: fee, agreedThemes: themes, conditions: pending.themes ? ['Guest chose topics'] : [], status: 'scheduled', isLegend: false, terms: proposeTerms(state, g, themes, week, input.sweeteners) })
  remember(state, g.id, 'Reached terms after negotiation.', 2)
  log(state, 'good', `Deal reached: ${g.name} will record ${weekLabel(state, week)}.`)
  return null
}

export function weekLabel(state: GameState, week: number): string {
  const d = week - state.week
  return d <= 0 ? 'this week' : d === 1 ? 'next week' : `in ${d} weeks`
}

/** Weekly booking upkeep: cancellations, reschedules, no-shows. */
export function weeklyBookings(state: GameState, rng: Rng): void {
  const risk = cancellationRisk(state)
  for (const b of state.bookings) {
    if (b.status !== 'scheduled' || b.isLegend) continue
    const g = guestById(state, b.guestId)
    if (!g) continue
    if (b.week < state.week) {
      // missed recording window
      b.status = 'cancelled'
      remember(state, g.id, 'You never recorded the booked interview.', -15, -10)
      addRep(state, 'guests', -2)
      log(state, 'bad', `You missed your recording with ${g.name}. They are not impressed.`)
      continue
    }
    const p = 0.015 + (g.fame / 100) * 0.03 + Math.max(0, risk - 30) * (1 - g.riskTolerance) * 0.003
    if (rng.chance(p)) {
      if (rng.chance(0.55)) {
        b.week += rng.int(1, 3)
        b.status = 'scheduled'
        log(state, 'info', `${g.name} rescheduled to ${weekLabel(state, b.week)}.`)
      } else {
        b.status = 'cancelled'
        const why = cancelReason(g, risk, rng)
        log(state, 'bad', `${g.name} cancelled their appearance, ${why}.`)
        if (b.week <= state.week + 2) offerStandIns(state, b.week, g, rng)
      }
    }
  }
}

/** Fictional guests can cancel for personal reasons; real people only ever get neutral, non-personal ones. */
const FICTIONAL_REASONS = ['citing a scheduling clash', 'because of illness', 'after a family emergency', 'after their agent double-booked them']
const NEUTRAL_REASONS = ['citing a scheduling clash', 'citing a change in their schedule', 'after their team double-booked them', 'citing other commitments']
export function cancelReason(g: Pick<Guest, 'id' | 'isReal' | 'controversy'> & { realKey?: string }, risk: number, rng: Rng): string {
  const protectedGuest = isProtected(g) || !!g.realKey
  if (risk > 40) return 'citing the controversy around your show'
  if (!protectedGuest && g.controversy > 55) return 'saying their team wants them to lie low'
  return rng.pick(protectedGuest ? NEUTRAL_REASONS : FICTIONAL_REASONS)
}

export function upcomingBookings(state: GameState): Booking[] {
  return state.bookings.filter((b) => b.status === 'scheduled').sort((a, b) => a.week - b.week)
}

/** Guests the player can plausibly discover this week (anti-overload: directory shows all, but this powers suggestions). */
export function suggestedGuests(state: GameState, n = 8): Guest[] {
  const L = state.audience.totalListeners
  const reachFame = clamp((Math.log10(L + 10) / 6.3) * 100 + 12, 10, 100)
  const busy = new Set<string>()
  for (const b of state.bookings) if (b.status === 'scheduled') busy.add(b.guestId)
  const field = targetFor(state)?.themes ?? []
  return state.guests
    .filter((g) => g.id !== 'legend' && g.fame <= reachFame && !busy.has(g.id) && isAvailable(state, g))
    .map((g) => ({ g, s: (g.interests.some((t) => state.player.interests.includes(t)) ? 20 : 0) + (field.length && g.interests.some((t) => field.includes(t)) ? 18 : 0) + (state.relationships[g.id]?.trust ?? 0) + g.fame * 0.5 }))
    .sort((a, b) => b.s - a.s)
    .slice(0, n)
    .map((x) => x.g)
}

/** 2.0 Phase 8: how bidding wars score your offer and book a win. */
export const BIDDING_HOOKS: BiddingHooks = {
  factors: (s, g, o) => bookingFactors(s, g, { guestId: g.id, themes: o.themes, fee: o.fee, weeksOut: o.weeksOut, sweeteners: { travel: o.travel, editApproval: o.editApproval, exclusive: o.exclusive } }),
  want: (s, g) => expectedFee(s, g),
  book: (s, g, o) => {
    const week = s.week + clamp(o.weeksOut, 1, 8)
    s.bookings.push({ id: newId(s, 'b'), guestId: g.id, week, feePaid: o.fee, agreedThemes: o.themes, conditions: ['Won a bidding war'], status: 'scheduled', isLegend: false, terms: termsForOffer(s, g, o, week) })
    log(s, 'good', `${g.name} will record ${weekLabel(s, week)}.`)
  },
}

export function weeklyBids(state: GameState, rng: Rng): void {
  weeklyBidding(state, rng, BIDDING_HOOKS)
}
