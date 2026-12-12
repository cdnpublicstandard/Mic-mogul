import { Rng, clamp, hashSeed } from '../rng'
import type { BidOffer, BidWar, BookingFactor, Competitor, GameState, Guest, RivalBid } from '../types'
import { addRep, guestById, isProtected, log, newId, politicalDistance, remember } from './util'
import { decisionWeights, weighFactors } from './guestDecision'
import { proposeTerms, sweetenerFactors } from './contracts'
import { recordRivalAppearance } from './market'
import { staffSkill } from './business'
import { readTopic } from './topics'

/**
 * 2.0 Phase 8: bidding wars. When a rival show is courting the same guest, the guest's team
 * weighs both offers against what *they* care about (see guestDecision.ts). Money helps with
 * sharply diminishing returns, so a smaller show with a better fit can win. Everything here is
 * simulated; real/licensed people and the Legend never enter a bidding war.
 * See docs/GUEST_SYSTEM.md ("Bidding wars").
 */

export const BID_MIN_FAME = 45
/** A guest needs at least this score to say yes to anyone (same bar as an ordinary invitation). */
export const ACCEPT_SCORE = 8

/** How much you can learn about a negotiation: 0 (only that a rival exists) .. 3 (their rough terms). */
export function intelLevel(state: GameState): 0 | 1 | 2 | 3 {
  const booker = staffSkill(state, 'booker')
  const pts = state.player.skills.networking / 25 + state.player.skills.negotiation / 40 + booker / 30 + (state.perks?.includes('agent') ? 1 : 0) + (state.perks?.includes('analytics') ? 0.5 : 0)
  return clamp(Math.floor(pts), 0, 3) as 0 | 1 | 2 | 3
}

/** Fee impact shared by every offer: below the ask hurts a lot, above it helps a little. */
export function feeImpact(want: number, fee: number): number {
  if (want <= 0) return fee > 0 ? Math.min(8, Math.sqrt(fee) / 4) : 0
  return fee >= want ? 10 + Math.min(6, Math.log2(fee / want) * 4) : -(1 - fee / want) * 35
}

const rivalById = (state: GameState, id: string) => state.competitors.find((c) => c.id === id)

/** How a guest scores a rival show's offer. Same shape and weights as your own invitation. */
export function rivalFactors(state: GameState, g: Guest, c: Competitor, b: RivalBid, want: number): BookingFactor[] {
  const f: BookingFactor[] = []
  f.push({ label: 'Baseline willingness', impact: Math.round(22 - g.fame * 0.3), visible: true })
  const reach = clamp((Math.log10(c.listeners + 10) - (g.fame / 100) * 6.3) * 11, -45, 22)
  f.push({ label: `${c.name}'s audience`, impact: Math.round(reach), visible: true, group: 'reach' })
  f.push({ label: `${c.name}'s standing with guests`, impact: Math.round((c.quality - 40) * 0.5), visible: true, group: 'prestige' })
  // rival hosts have their own contacts: a fixed, hidden closeness between this host and this guest
  const ties = Math.round(new Rng(hashSeed(`ties:${state.seed}:${c.id}:${g.id}`)).range(0, 1) ** 1.5 * 22)
  if (ties >= 3) f.push({ label: `${c.host} knows them`, impact: ties, visible: false, group: 'relationship' })
  // rivals pitch the guest's own subject, and ride the news like you do
  const fav = g.interests[0]
  if (fav) {
    const ph = readTopic(state, fav).phase
    f.push({ label: 'Wants to discuss their work', impact: 11 + (ph === 'breaking' || ph === 'hot' ? 6 : 0), visible: true, group: 'topic' })
  }
  if ((c.studioLevel ?? 1) >= 3) f.push({ label: `${c.name}'s studio`, impact: Math.min(8, ((c.studioLevel ?? 1) - 2) * 2), visible: true, group: 'prestige' })
  const dist = politicalDistance(g.politics, c.politics)
  const openness = (g.politics.openness + 1) / 2
  const pol = dist > 0.5 ? (g.debateAppetite > 0.65 ? dist * 10 : -dist * 30 * (1 - openness)) : (0.5 - dist) * 10
  f.push({ label: 'Fit with their show', impact: Math.round(pol), visible: true, group: 'values' })
  if (c.recentGuests.includes(g.id)) f.push({ label: 'Has been on their show before', impact: 4, visible: true, group: 'relationship' })
  f.push({ label: 'Their fee', impact: Math.round(feeImpact(want, b.fee)), visible: true, group: 'money' })
  for (const sw of sweetenerFactors(state, g, { travel: b.travel, exclusive: b.exclusive })) f.push({ ...sw, visible: true, group: /exclusive/i.test(sw.label) ? 'money' : 'safety' })
  if (b.promo) f.push({ label: 'Promotion across their network', impact: 5, visible: true, group: 'reach' })
  return weighFactors(f, decisionWeights(g))
}

const noise = (state: GameState, war: BidWar, who: string) => new Rng(hashSeed(`bid:${state.seed}:${war.id}:${who}`)).normal() * 4

/** Your current score with the guest (the rival-offer penalty is replaced by the real contest). */
export function playerBidScore(state: GameState, war: BidWar, factorsFn: (s: GameState, g: Guest, o: BidOffer) => BookingFactor[]): number | null {
  const g = guestById(state, war.guestId)
  if (!g || !war.player) return null
  return factorsFn(state, g, war.player).filter((f) => !/^Also weighing an offer/.test(f.label)).reduce((s, f) => s + f.impact, 0) + noise(state, war, 'player')
}

export interface Standing { player: number | null; rivals: { rivalId: string; score: number }[]; leader: string | null }

/** Everyone's score now; `leader` is 'player', a rival id, or null if nobody clears the bar. */
export function bidStanding(state: GameState, war: BidWar, factorsFn: (s: GameState, g: Guest, o: BidOffer) => BookingFactor[], wantFn: (s: GameState, g: Guest) => number): Standing {
  const g = guestById(state, war.guestId)
  const player = playerBidScore(state, war, factorsFn)
  const rivals: Standing['rivals'] = []
  if (g) for (const b of war.rivals) {
    const c = rivalById(state, b.rivalId)
    if (!c || b.withdrawn || c.status !== 'active') continue
    rivals.push({ rivalId: b.rivalId, score: rivalFactors(state, g, c, b, wantFn(state, g)).reduce((s, f) => s + f.impact, 0) + noise(state, war, b.rivalId) })
  }
  let leader: string | null = null
  let best = ACCEPT_SCORE - 0.001
  if (player !== null && player > best) { leader = 'player'; best = player }
  for (const r of rivals) if (r.score > best) { leader = r.rivalId; best = r.score }
  return { player, rivals, leader }
}

function note(state: GameState, war: BidWar, text: string, tone: 'info' | 'good' | 'bad' = 'info'): void {
  war.log.push({ week: state.week, text, tone })
  if (war.log.length > 20) war.log.shift()
  const g = guestById(state, war.guestId)
  log(state, tone === 'good' ? 'good' : tone === 'bad' ? 'bad' : 'info', `${g?.name ?? 'Guest'}: ${text}`)
}

/** A rival show's name if you are well-connected enough to know it. */
function who(state: GameState, rivalId: string): string {
  return intelLevel(state) >= 1 ? rivalById(state, rivalId)?.name ?? 'Another podcast' : 'Another podcast'
}

/** Whether a rival is in a position to contest this guest (deterministic for the week). */
export function canContest(state: GameState, g: Guest): boolean {
  return g.fame >= BID_MIN_FAME && !isProtected(g) && !g.isLegendCircle && g.id !== state.endgame.legendGuestId && !state.bids.some((w) => w.guestId === g.id && w.status === 'open')
}

/** Open a bidding war: your offer against a rival's. */
export function openBidWar(state: GameState, g: Guest, offer: BidOffer, rival: Competitor, want: number): BidWar {
  const r = new Rng(hashSeed(`bidopen:${state.seed}:${g.id}:${state.week}`))
  const keen = rival.strategy === 'bigGuests' ? 1.35 : rival.strategy === 'controversy' ? 1.2 : 1.05
  const fee = Math.round(Math.max(0, want) * keen * r.range(0.85, 1.15))
  const bid: RivalBid = { rivalId: rival.id, fee, exclusive: rival.strategy === 'bigGuests' && r.chance(0.5), travel: r.chance(0.35), promo: rival.strategy === 'network' || rival.staff >= 4, withdrawn: false, raises: 0 }
  const war: BidWar = { id: newId(state, 'bw'), guestId: g.id, opened: state.week, deadline: state.week + 1 + (r.chance(0.5) ? 1 : 0), player: offer, rivals: [bid], status: 'open', request: null, log: [] }
  state.bids.push(war)
  note(state, war, `${who(state, rival.id)} has entered negotiations.`, 'bad')
  if (bid.exclusive && intelLevel(state) >= 1) note(state, war, 'The guest is considering an exclusive agreement.')
  if (intelLevel(state) >= 3) note(state, war, `${rival.name} is offering about $${Math.round(bid.fee / 100) * 100}.`)
  return war
}

/** Money you have promised in open negotiations (held back like booked fees). */
export function bidReserved(state: GameState): number {
  return (state.bids ?? []).filter((w) => w.status === 'open' && w.player).reduce((s, w) => s + w.player!.fee, 0)
}

export function improveBid(state: GameState, id: string, patch: Partial<Pick<BidOffer, 'fee' | 'travel' | 'editApproval' | 'exclusive'>>, available: number): string | null {
  const war = state.bids.find((w) => w.id === id)
  if (!war || war.status !== 'open' || !war.player) return 'That negotiation is over.'
  const fee = Math.max(0, Math.round(patch.fee ?? war.player.fee))
  if (fee - war.player.fee > available) return 'Not enough uncommitted cash for that fee.'
  if (fee < war.player.fee) return 'You can’t lower an offer mid-negotiation; withdraw instead.'
  const before = war.player
  war.player = { ...war.player, fee, travel: patch.travel ?? war.player.travel, editApproval: patch.editApproval ?? war.player.editApproval, exclusive: patch.exclusive ?? war.player.exclusive }
  const what = [
    fee > before.fee && `raised your fee to $${fee.toLocaleString()}`,
    war.player.travel && !before.travel && 'offered to travel to them',
    war.player.editApproval && !before.editApproval && 'offered edit approval',
    war.player.exclusive !== before.exclusive && (war.player.exclusive ? 'asked for an exclusive' : 'dropped the exclusive'),
  ].filter(Boolean)
  if (!what.length) return 'That is the offer already on the table.'
  war.request = null
  note(state, war, `You ${what.join(' and ')}.`)
  return null
}

export function withdrawBid(state: GameState, id: string): string | null {
  const war = state.bids.find((w) => w.id === id)
  if (!war || war.status !== 'open') return 'That negotiation is over.'
  war.status = 'withdrawn'
  war.player = null
  note(state, war, 'You withdrew your offer.')
  return null
}

export interface BiddingHooks {
  factors: (s: GameState, g: Guest, o: BidOffer) => BookingFactor[]
  want: (s: GameState, g: Guest) => number
  /** Books the guest for you (booking.ts owns bookings). */
  book: (s: GameState, g: Guest, o: BidOffer) => void
}

/** Weekly: rivals respond, guests ask for more, and decisions are made at the deadline. */
export function weeklyBidding(state: GameState, rng: Rng, hooks: BiddingHooks): void {
  const intel = intelLevel(state)
  for (const war of state.bids) {
    if (war.status !== 'open') continue
    const g = guestById(state, war.guestId)
    if (!g) { war.status = 'declined'; continue }
    const want = hooks.want(state, g)
    let st = bidStanding(state, war, hooks.factors, hooks.want)
    // rivals react
    for (const b of war.rivals) {
      if (b.withdrawn) continue
      const c = rivalById(state, b.rivalId)
      if (!c || c.status !== 'active') { b.withdrawn = true; continue }
      const mine = st.rivals.find((r) => r.rivalId === b.rivalId)?.score ?? -99
      const top = Math.max(st.player ?? -99, ...st.rivals.filter((r) => r.rivalId !== b.rivalId).map((r) => r.score))
      if (mine >= top) continue
      const budget = c.cash > b.fee * 6 + 10_000
      if (b.raises < 2 && budget && top - mine < 18) {
        b.raises++
        b.fee = Math.round(Math.max(b.fee, want, 300 + g.fame * 15) * rng.range(1.2, 1.45))
        if (c.strategy === 'bigGuests' && !b.exclusive) b.exclusive = rng.chance(0.4)
        if (!b.travel) b.travel = rng.chance(0.5)
        if (!b.promo && c.staff >= 3) b.promo = rng.chance(0.5)
        c.cash -= 500 // agent and legal time
        note(state, war, `${who(state, b.rivalId)} improved its offer${intel >= 3 ? ` (about $${Math.round(b.fee / 100) * 100})` : ''}.`, 'bad')
      } else if (!budget || top - mine >= 18) {
        b.withdrawn = true
        note(state, war, `${who(state, b.rivalId)} has withdrawn and is pursuing other guests.`, 'good')
      }
    }
    st = bidStanding(state, war, hooks.factors, hooks.want)
    // what you can read about your position
    if (war.player && state.week + 1 < war.deadline) {
      if (st.leader !== 'player' && !war.request) {
        war.request = decisionWeights(g).money >= 1.1 ? 'fee' : 'terms'
        note(state, war, war.request === 'fee' ? 'The guest has requested a better fee.' : 'The guest has requested improved terms (travel, edit approval, or the topics they want).')
      } else if (intel >= 2) {
        if (st.leader === 'player') note(state, war, 'Your offer is currently competitive.', 'good')
        else if (st.leader) note(state, war, 'The guest prefers another show’s audience.', 'bad')
      }
    }
    if (state.week + 1 < war.deadline) continue
    // decision
    if (st.leader === 'player' && war.player) {
      war.status = 'won'
      war.winnerId = 'player'
      hooks.book(state, g, war.player)
      remember(state, g.id, 'Chose your show over a rival’s offer.', 3)
      addRep(state, 'guests', 0.5)
      note(state, war, 'The guest has chosen your show!', 'good')
    } else if (st.leader && st.leader !== 'player') {
      const c = rivalById(state, st.leader)!
      const b = war.rivals.find((x) => x.rivalId === st.leader)!
      war.status = 'lost'
      war.winnerId = c.id
      c.cash -= b.fee
      g.lastAppearanceWeek = state.week
      recordRivalAppearance(state, c, g, rng)
      c.recentGuests.unshift(g.id)
      if (c.recentGuests.length > 6) c.recentGuests.pop()
      if (b.exclusive) state.market.exclusives.push({ guestId: g.id, rivalId: c.id, until: state.week + 8 })
      c.rivalry = clamp((c.rivalry ?? 0) + 4, -100, 100)
      note(state, war, `The guest has selected ${c.name}.`, 'bad')
    } else {
      war.status = 'declined'
      note(state, war, 'The guest decided not to do either show for now.')
    }
  }
  // keep a short history
  const done = state.bids.filter((w) => w.status !== 'open')
  if (done.length > 12) state.bids = state.bids.filter((w) => w.status === 'open' || done.slice(-12).includes(w))
}

/** Terms used when you win: the guest's usual terms plus your concessions. */
export function termsForOffer(state: GameState, g: Guest, o: BidOffer, week: number) {
  return proposeTerms(state, g, o.themes, week, { travel: o.travel, editApproval: o.editApproval, exclusive: o.exclusive })
}
