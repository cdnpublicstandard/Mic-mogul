import { availableCash } from './assets'
import { clamp, hashSeed, Rng } from '../rng'
import type { BookingFactor, Competitor, GameState, Guest, MarketState, Pitch, PitchReason } from '../types'
import { addRep, addTrait, guestById, isProtected, log, newId, remember, themeName } from './util'
import { proposeTerms } from './contracts'
import { isAvailable } from './guestLife'
import { readTopic } from './topics'
import { weekLabel } from './booking'

/**
 * The booking market and rival shows as businesses (2.0 Phase 3). Guests weigh competing offers,
 * rivals lock guests into exclusives, guests on a promo tour get overexposed, guests and agents
 * pitch themselves to you, cancellations open last-minute slots for stand-ins, and rival shows
 * build grudges or alliances with yours and fight for attention on the same topics.
 * Everything is deterministic and fictional. See docs/COMPETITOR_AI.md and docs/GUEST_SYSTEM.md.
 */

export function emptyMarket(): MarketState {
  return { pitches: [], exclusives: [], appearances: [], drops: [], feud: null }
}
const mk = (state: GameState): MarketState => (state.market ??= emptyMarket())

export const MAX_PITCHES = 4

// ------------------------------------------------------------------ guests and rivals

export function rivalExclusive(state: GameState, guestId: string) {
  return mk(state).exclusives.find((x) => x.guestId === guestId && x.until > state.week)
}

/** Times a guest has appeared on rival shows in the last four weeks. */
export function tourCount(state: GameState, guestId: string): number {
  return mk(state).appearances.filter((a) => a.guestId === guestId && state.week - a.week <= 4).length
}

/** Called when a rival books a guest. Big-guest shows sometimes sign them exclusively. */
export function recordRivalAppearance(state: GameState, c: Competitor, g: Guest, rng: Rng): void {
  const m = mk(state)
  m.appearances.push({ guestId: g.id, rivalId: c.id, week: state.week })
  if (m.appearances.length > 120) m.appearances.splice(0, m.appearances.length - 120)
  const booked = state.bookings.some((b) => b.guestId === g.id && b.status === 'scheduled')
  if (c.strategy === 'bigGuests' && g.fame >= 55 && !booked && !g.isLegendCircle && m.exclusives.length < 6 && rng.chance(0.18)) {
    const until = state.week + rng.int(6, 12)
    m.exclusives.push({ guestId: g.id, rivalId: c.id, until })
    state.news.push({ id: newId(state, 'n'), week: state.week, headline: `${c.name} signs ${g.name} to an exclusive`, body: `${g.name} will not appear on other shows for a while.`, kind: 'competitor' })
  }
}

/** A deterministic read on whether a bigger rival is courting this guest this week. */
export function competingOffer(state: GameState, g: Guest): Competitor | null {
  if (g.fame < 40 || isProtected(g)) return null
  const L = state.audience.totalListeners
  const pool = state.competitors.filter((c) => c.status === 'active' && !c.isLegendShow && c.listeners > L && (c.strategy === 'bigGuests' || c.categoryId === state.podcast.categoryId))
  if (!pool.length) return null
  const r = new Rng(hashSeed(`offer:${state.seed}:${g.id}:${Math.floor(state.week / 2)}`))
  const chance = 0.12 + g.fame / 250 + ((g.promoUntil ?? -1) >= state.week ? 0.15 : 0)
  if (!r.chance(chance)) return null
  return pool[r.int(0, pool.length - 1)]
}

/** Booking factors from the market: rival offers, exclusives and promo tours. */
export function marketFactors(state: GameState, g: Guest): BookingFactor[] {
  const f: BookingFactor[] = []
  const c = competingOffer(state, g)
  if (c) {
    const ratio = Math.log10(Math.max(1, c.listeners) / Math.max(1_000, state.audience.totalListeners))
    f.push({ label: `Also weighing an offer from ${c.name}`, impact: -Math.round(clamp(6 + ratio * 8, 4, 18)), visible: true })
  }
  const tour = tourCount(state, g.id)
  if (tour >= 2) f.push({ label: `On a media tour (${tour} shows this month): happy to add one more`, impact: 5, visible: true })
  const riv = state.competitors.find((x) => x.hostGuestId === g.id && x.status === 'active')
  if (riv) f.push({ label: `Hosts their own show (${riv.name}) now`, impact: (riv.rivalry ?? 0) > 40 ? -12 : -4, visible: true })
  return f
}

/** Overexposure: a guest who has done the rounds this month is old news. Returns a viral multiplier. */
export function noveltyMultiplier(state: GameState, guestId: string | null): number {
  if (!guestId) return 1
  const n = tourCount(state, guestId)
  return n >= 3 ? 0.7 : n === 2 ? 0.85 : 1
}

/** Attention competition: a big rival release on the same topic this week. */
export function clashingDrop(state: GameState, themes: string[]) {
  return mk(state).drops.find((d) => d.week === state.week && themes.includes(d.themeId))
}

// ------------------------------------------------------------------ pitches

const PITCH_TEXT: Record<PitchReason, (g: Guest) => string> = {
  promo: (g) => `${g.name}'s team pitches an interview about their new project.`,
  grateful: (g) => `${g.name} reaches out: “You had me on when nobody knew me. Let’s do it again.”`,
  rising: (g) => `${g.name}'s star is rising and their agent wants them on your show.`,
  comeback: (g) => `${g.name} wants to tell their side of the story on your show.`,
  agent: (g) => `An agent pitches ${g.name}, who is keen on your topics.`,
  standIn: (g) => `${g.name} can fill the empty slot at short notice.`,
}

function pitchReason(state: GameState, g: Guest): PitchReason {
  if (state.flags[`grateful-${g.id}`]) return 'grateful'
  if ((g.promoUntil ?? -1) >= state.week) return 'promo'
  if (g.persona?.goal === 'comeback' || g.controversy > 55) return 'comeback'
  if (g.category === 'emerging' || (g.persona?.history.some((h) => h.kind === 'rise' && state.week - h.week < 12) ?? false)) return 'rising'
  return 'agent'
}

function makePitch(state: GameState, g: Guest, reason: PitchReason, recordWeek: number, expires: number): Pitch {
  const themes = g.interests.filter((t) => !g.sensitiveTopics.includes(t)).slice(0, 2)
  const fee = reason === 'promo' || reason === 'grateful' || reason === 'standIn' || reason === 'comeback' ? 0 : Math.round(g.appearanceCost * 0.6 / 50) * 50
  return { id: newId(state, 'p'), guestId: g.id, week: state.week, expires, recordWeek, reason, fee, themes, text: PITCH_TEXT[reason](g) }
}

function pitchable(state: GameState, g: Guest): boolean {
  // the Legend's circle are gatekeepers: they never come to you, you have to earn them
  if (g.id === state.endgame.legendGuestId || g.isLegendCircle || isProtected(g) || !isAvailable(state, g) || rivalExclusive(state, g.id)) return false
  if (state.bookings.some((b) => b.guestId === g.id && b.status === 'scheduled')) return false
  if (mk(state).pitches.some((p) => p.guestId === g.id)) return false
  const r = state.relationships[g.id]
  return !r || r.trust > -15
}

/** Guests and agents pitch themselves. More pitches for bigger, better-liked shows. */
function weeklyPitches(state: GameState, rng: Rng): void {
  const m = mk(state)
  m.pitches = m.pitches.filter((p) => p.expires >= state.week + 1)
  if (m.pitches.length >= MAX_PITCHES) return
  const L = state.audience.totalListeners
  // people who pitch themselves are usually a step below the names you could land by asking
  const reachFame = clamp((Math.log10(L + 10) / 6.3) * 100 - 5, 10, 90)
  const chance = clamp(0.03 + Math.log10(L + 10) * 0.02 + (state.reputation.guests - 40) / 400, 0.03, 0.22)
  if (!rng.chance(chance)) return
  const pool = state.guests.filter((g) => g.fame <= reachFame && g.fame >= Math.min(20, reachFame - 30) && pitchable(state, g))
  if (!pool.length) return
  // guests with a reason to talk are more likely to pitch
  const weighted = pool.filter((g) => (g.promoUntil ?? -1) >= state.week || state.flags[`grateful-${g.id}`] || g.persona?.goal === 'comeback' || g.persona?.goal === 'fame')
  const g = rng.pick(weighted.length && rng.chance(0.7) ? weighted : pool)
  const reason = pitchReason(state, g)
  m.pitches.push(makePitch(state, g, reason, state.week + 1 + rng.int(1, 2), state.week + 2))
}

/** After a late cancellation, offer stand-ins for the empty slot. */
export function offerStandIns(state: GameState, slotWeek: number, cancelledGuest: Guest, rng: Rng): void {
  const m = mk(state)
  const L = state.audience.totalListeners
  const reachFame = clamp((Math.log10(L + 10) / 6.3) * 100 + 5, 10, 100)
  const pool = state.guests.filter((g) => g.id !== cancelledGuest.id && g.fame <= reachFame && pitchable(state, g))
  const fits = pool.filter((g) => g.interests.some((t) => cancelledGuest.interests.includes(t)))
  const picks = rng.shuffle([...(fits.length >= 2 ? fits : pool)]).slice(0, 2)
  for (const g of picks) m.pitches.push(makePitch(state, g, 'standIn', Math.max(slotWeek, state.week + 1), Math.max(slotWeek, state.week + 1)))
  if (picks.length) log(state, 'info', `Stand-ins are available for the empty slot: ${picks.map((g) => g.name).join(' or ')}. See Guests → pitches.`)
}

export function acceptPitch(state: GameState, pitchId: string): string | null {
  const m = mk(state)
  const p = m.pitches.find((x) => x.id === pitchId)
  if (!p) return 'That pitch has expired.'
  const g = guestById(state, p.guestId)
  if (!g) return 'Guest not found.'
  if (p.fee > availableCash(state)) return state.finance.cash >= p.fee ? 'That money is already promised to other booked guests.' : 'You cannot afford their fee.'
  if (state.bookings.some((b) => b.guestId === g.id && b.status === 'scheduled')) return 'Already booked.'
  const week = Math.max(p.recordWeek, state.week)
  state.bookings.push({ id: newId(state, 'b'), guestId: g.id, week, feePaid: p.fee, agreedThemes: p.themes, conditions: p.reason === 'standIn' ? ['Last-minute stand-in'] : [], status: 'scheduled', isLegend: false, terms: proposeTerms(state, g, p.themes, week) })
  remember(state, g.id, p.reason === 'standIn' ? 'You gave them a slot at short notice.' : 'You said yes to their pitch.', 4, 1, 2)
  m.pitches = m.pitches.filter((x) => x.id !== pitchId)
  log(state, 'good', `Booked ${g.name} ${weekLabel(state, week)}.`)
  return null
}

export function declinePitch(state: GameState, pitchId: string): void {
  const m = mk(state)
  const p = m.pitches.find((x) => x.id === pitchId)
  if (!p) return
  if (p.reason === 'grateful') remember(state, p.guestId, 'You turned down their pitch.', -3)
  m.pitches = m.pitches.filter((x) => x.id !== pitchId)
}

// ------------------------------------------------------------------ rivals as businesses

/** Close rivals (similar size, same category) develop grudges; distant or helped shows become allies. */
function weeklyRivals(state: GameState, rng: Rng): void {
  const m = mk(state)
  const L = state.audience.totalListeners
  for (const c of state.competitors) {
    if (c.status !== 'active' || c.isLegendShow) continue
    const close = L > 2_000 && c.categoryId === state.podcast.categoryId && c.listeners > L * 0.4 && c.listeners < L * 2.5
    const r = c.rivalry ?? 0
    c.rivalry = clamp(r * 0.98 + (close ? c.aggression * 1.6 : 0), -100, 100)
  }
  // a feud: a bitter close rival calls you out
  if (!m.feud) {
    const bitter = state.competitors.filter((c) => c.status === 'active' && (c.rivalry ?? 0) > 45)
    if (bitter.length && rng.chance(0.05)) {
      const c = rng.pick(bitter)
      const text = rng.pick(['says your show is “all hype and no homework”', 'mocks your last episode on air', 'claims you copied their format', 'calls your interviews “softball theatre”'])
      m.feud = { rivalId: c.id, week: state.week, text: `${c.host} of ${c.name} ${text}.` }
      log(state, 'bad', `${m.feud.text} Respond on the Dashboard.`)
    }
  } else if (state.week - m.feud.week >= 2) {
    // ignored long enough: the moment passes
    addTrait(state, 'professionalism', 1)
    m.feud = null
  }
  // allies give you a shout-out now and then
  const allies = state.competitors.filter((c) => c.status === 'active' && (c.rivalry ?? 0) < -30)
  if (allies.length && rng.chance(0.06)) {
    const c = rng.pick(allies)
    const gain = Math.round(Math.min(c.listeners, 1_000_000) * 0.002)
    if (gain > 0) {
      for (const seg of state.audience.segments) seg.listeners += gain / state.audience.segments.length
      state.audience.totalListeners += gain
      log(state, 'good', `${c.name} gave your show a shout-out (+${gain.toLocaleString()} listeners).`)
    }
  }
  // attention competition: big releases planned for next week on hot topics
  m.drops = m.drops.filter((d) => d.week >= state.week + 1)
  const big = state.competitors.filter((c) => c.status === 'active' && !c.isLegendShow && c.listeners > Math.max(L, 20_000))
  if (big.length && rng.chance(0.35)) {
    const c = rng.pick(big)
    const themes = Object.keys(state.themes).filter((t) => ['breaking', 'hot'].includes(readTopic(state, t).phase))
    const themeId = themes.length ? rng.pick(themes) : rng.pick(Object.keys(state.themes))
    m.drops.push({ rivalId: c.id, themeId, week: state.week + 1 })
    state.news.push({ id: newId(state, 'n'), week: state.week, headline: `${c.name} teases a big ${themeName(themeId).toLowerCase()} episode for next week`, body: 'Releasing on the same topic that week will be harder.', kind: 'competitor' })
  }
}

export type FeudResponse = 'ignore' | 'fireBack' | 'truce'

export function respondToFeud(state: GameState, response: FeudResponse): string | null {
  const m = mk(state)
  if (!m.feud) return 'Nobody is calling you out.'
  const c = state.competitors.find((x) => x.id === m.feud!.rivalId)
  if (response === 'fireBack') {
    if (c) c.rivalry = clamp((c.rivalry ?? 0) + 20, -100, 100)
    m.feudBoostWeek = state.week
    addRep(state, 'podcastIndustry', -2)
    addTrait(state, 'professionalism', -1.5)
    log(state, 'info', `You fire back at ${c?.name ?? 'the rival'}. Listeners love a feud; the industry rolls its eyes. Your next episode this week gets extra attention.`)
  } else if (response === 'truce') {
    if (c) c.rivalry = clamp((c.rivalry ?? 0) - 55, -100, 100)
    addRep(state, 'podcastIndustry', 2)
    addTrait(state, 'professionalism', 1)
    log(state, 'good', `You invite ${c?.host ?? 'them'} to bury the hatchet. ${c?.name ?? 'They'} may become an ally.`)
  } else {
    addTrait(state, 'professionalism', 1)
    log(state, 'info', 'You let it pass without comment.')
  }
  m.feud = null
  return null
}

/** Weekly market upkeep. */
export function weeklyMarket(state: GameState, rng: Rng): void {
  const m = mk(state)
  m.exclusives = m.exclusives.filter((x) => x.until > state.week)
  m.appearances = m.appearances.filter((a) => state.week - a.week <= 8)
  weeklyPitches(state, rng)
  weeklyRivals(state, rng)
}

/** A simple rule used by Quick mode's autopilot and the test bots: take pitches that fill a gap. */
export function pitchWorthTaking(state: GameState, p: Pitch): boolean {
  const g = guestById(state, p.guestId)
  if (!g || p.fee > Math.max(0, state.finance.cash - 2_000) * 0.25) return false
  const upcoming = state.bookings.filter((b) => b.status === 'scheduled').length
  if (p.reason === 'standIn') return !state.bookings.some((b) => b.status === 'scheduled' && b.week === p.recordWeek)
  if (p.reason === 'comeback' && g.controversy > 60) return false
  return upcoming < 3
}
