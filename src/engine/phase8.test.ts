import { describe, expect, it } from 'vitest'
import { newGame, randomPlayerInput } from './systems/newGame'
import { applyMut } from './engine'
import { migrate } from './save'
import { Rng } from './rng'
import { ACCEPT_SCORE, bidStanding, canContest, feeImpact, intelLevel, openBidWar, rivalFactors, weeklyBidding } from './systems/bidding'
import { BIDDING_HOOKS, expectedFee, inviteGuest } from './systems/booking'
import { availableCash, reservedCash } from './systems/assets'
import { respondToPoach, rivalIntel, weeklyPoaching } from './systems/rivalry'
import { isProtected } from './systems/util'
import { runCareer } from './sim/bot'
import type { BidOffer, Competitor, GameState, Guest } from './types'

function game(seed = 81): GameState {
  const base = randomPlayerInput(seed)
  const s = newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
  s.finance.cash = 100_000
  return s
}
const star = (s: GameState): Guest => s.guests.filter((g) => !isProtected(g) && !g.isLegendCircle && g.id !== s.endgame.legendGuestId && g.fame >= 55 && g.fame < 75)[0]
const rival = (s: GameState): Competitor => s.competitors.filter((c) => c.status === 'active' && !c.isLegendShow).sort((a, b) => b.listeners - a.listeners)[5]
const offer = (g: Guest, fee: number): BidOffer => ({ fee, themes: g.interests.slice(0, 1), weeksOut: 2, editApproval: false, travel: false, exclusive: false })
const score = (s: GameState, w: ReturnType<typeof openBidWar>, id: string) => bidStanding(s, w, BIDDING_HOOKS.factors, BIDDING_HOOKS.want).rivals.find((r) => r.rivalId === id)?.score ?? -99
const playerScore = (s: GameState, w: ReturnType<typeof openBidWar>) => bidStanding(s, w, BIDDING_HOOKS.factors, BIDDING_HOOKS.want).player ?? -99
const resolve = (s: GameState, w: ReturnType<typeof openBidWar>) => { for (let i = 0; i < 4 && w.status === 'open'; i++) { weeklyBidding(s, new Rng(7 + i), BIDDING_HOOKS); s.week++ } }

describe('2.0 Phase 8: bidding wars', () => {
  it('only well-known fictional guests are contested; never real people, the Legend or its circle', () => {
    const s = game()
    for (const g of s.guests) {
      if (isProtected(g) || g.isLegendCircle || g.id === s.endgame.legendGuestId || g.fame < 45) expect(canContest(s, g)).toBe(false)
    }
    expect(s.guests.some((g) => canContest(s, g))).toBe(true)
  })

  it('a bigger cheque helps with diminishing returns: ten times the fee adds at most 6 more', () => {
    expect(feeImpact(1000, 1000)).toBe(10)
    expect(feeImpact(1000, 10_000) - feeImpact(1000, 1000)).toBeLessThanOrEqual(6)
    expect(feeImpact(1000, 500)).toBeLessThan(0)
  })

  it('the highest financial offer does not automatically win', () => {
    const s = game()
    const g = star(s)
    const c = rival(s)
    s.audience.totalListeners = 50_000
    s.reputation.guests = 85
    s.relationships[g.id] = { trust: 40, friendship: 20, respect: 20, history: [], invitationsSent: 0, lastInviteWeek: null } as never
    const w = openBidWar(s, g, { ...offer(g, expectedFee(s, g)), editApproval: true }, c, expectedFee(s, g))
    // the rival offers a fortune but has a poor reputation and no fit
    w.rivals[0].fee = Math.max(50_000, expectedFee(s, g) * 20)
    c.quality = 30
    c.listeners = 60_000
    c.politics = { ...g.politics, economic: -g.politics.economic, social: -g.politics.social }
    expect(w.rivals[0].fee).toBeGreaterThan(w.player!.fee)
    expect(playerScore(s, w)).toBeGreaterThan(score(s, w, c.id))
  })

  it('a smaller show can beat a much larger one, and a larger one can beat you', () => {
    const s = game()
    const g = star(s)
    const c = rival(s)
    s.audience.totalListeners = 20_000
    s.reputation.guests = 90
    s.relationships[g.id] = { trust: 90, friendship: 70, respect: 50, history: [], invitationsSent: 0, lastInviteWeek: null } as never
    c.listeners = 3_000_000
    c.quality = 60
    const w = openBidWar(s, g, { ...offer(g, expectedFee(s, g)), travel: true, editApproval: true }, c, expectedFee(s, g))
    expect(c.listeners).toBeGreaterThan(s.audience.totalListeners * 10)
    expect(playerScore(s, w)).toBeGreaterThan(score(s, w, c.id))
    const s2 = game(82)
    const g2 = star(s2)
    const c2 = rival(s2)
    s2.audience.totalListeners = 2_000
    s2.reputation.guests = 20
    c2.listeners = 4_000_000
    c2.quality = 90
    const w2 = openBidWar(s2, g2, offer(g2, 0), c2, expectedFee(s2, g2))
    expect(score(s2, w2, c2.id)).toBeGreaterThan(playerScore(s2, w2))
  })

  it('rival offers are judged with the guest’s own weights and the same acceptance bar', () => {
    const s = game()
    const g = star(s)
    const c = rival(s)
    const w = openBidWar(s, g, offer(g, 0), c, expectedFee(s, g))
    const f = rivalFactors(s, g, c, w.rivals[0], expectedFee(s, g))
    expect(f.some((x) => x.group === 'reach')).toBe(true)
    expect(f.some((x) => x.group === 'money')).toBe(true)
    expect(ACCEPT_SCORE).toBe(8)
  })

  it('winning books the guest; losing gives the rival the appearance and you nothing', () => {
    const s = game()
    const g = star(s)
    const c = rival(s)
    s.audience.totalListeners = 80_000
    s.reputation.guests = 95
    c.quality = 20; c.listeners = 5_000; c.cash = 0
    const w = openBidWar(s, g, offer(g, expectedFee(s, g)), c, expectedFee(s, g))
    resolve(s, w)
    expect(w.status).toBe('won')
    expect(s.bookings.some((b) => b.guestId === g.id && b.status === 'scheduled')).toBe(true)

    const s2 = game(83)
    const g2 = star(s2)
    const c2 = rival(s2)
    s2.audience.totalListeners = 500
    s2.reputation.guests = 10
    c2.quality = 95; c2.listeners = 5_000_000; c2.cash = 10_000_000
    const w2 = openBidWar(s2, g2, offer(g2, 0), c2, expectedFee(s2, g2))
    resolve(s2, w2)
    expect(['lost', 'declined']).toContain(w2.status)
    expect(s2.bookings.some((b) => b.guestId === g2.id && b.status === 'scheduled')).toBe(false)
    if (w2.status === 'lost') expect(s2.market.appearances.some((a) => a.guestId === g2.id && a.rivalId === c2.id)).toBe(true)
  })

  it('money on the table is held back; you can raise but not lower; withdrawing frees it', () => {
    const s = game()
    const g = star(s)
    const w = openBidWar(s, g, offer(g, 2_000), rival(s), expectedFee(s, g))
    expect(reservedCash(s)).toBe(2_000)
    expect(availableCash(s)).toBe(98_000)
    expect(applyMut(s, { type: 'improveBid', bidId: w.id, fee: 1_000 }).ok).toBe(false)
    expect(applyMut(s, { type: 'improveBid', bidId: w.id, fee: 500_000 }).ok).toBe(false)
    expect(applyMut(s, { type: 'improveBid', bidId: w.id, fee: 5_000, travel: true }).ok).toBe(true)
    expect(w.player!.fee).toBe(5_000)
    expect(w.player!.travel).toBe(true)
    expect(reservedCash(s)).toBe(5_000)
    expect(applyMut(s, { type: 'withdrawBid', bidId: w.id }).ok).toBe(true)
    expect(reservedCash(s)).toBe(0)
  })

  it('what you learn depends on your contacts', () => {
    const s = game()
    s.player.skills.networking = 0; s.player.skills.negotiation = 0; s.perks = []; s.business.staff = []
    expect(intelLevel(s)).toBe(0)
    const g = star(s)
    const c = rival(s)
    const w = openBidWar(s, g, offer(g, 0), c, expectedFee(s, g))
    expect(w.log[0].text).toMatch(/^Another podcast/)
    expect(rivalIntel(s, c).cash).toBe('unknown')
    s.player.skills.networking = 80; s.player.skills.negotiation = 60; s.perks = ['agent', 'analytics']
    expect(intelLevel(s)).toBe(3)
    const g2 = s.guests.filter((x) => canContest(s, x) && x.id !== g.id)[0]
    const w2 = openBidWar(s, g2, offer(g2, 0), c, expectedFee(s, g2))
    expect(w2.log[0].text).toContain(c.name)
    expect(rivalIntel(s, c).cash).not.toBe('unknown')
  })

  it('rival politics are described by distance from the centre, never by side', () => {
    const s = game()
    const c = rival(s)
    c.politics = { ...c.politics, economic: 0.7, social: 0.6 }
    const a = rivalIntel(s, c).lean
    c.politics = { ...c.politics, economic: -0.7, social: -0.6 }
    expect(rivalIntel(s, c).lean).toBe(a)
  })

  it('an invitation to a contested guest opens a war instead of an instant answer', () => {
    let found = false
    for (let seed = 1; seed < 40 && !found; seed++) {
      const s = game(seed)
      s.audience.totalListeners = 30_000
      s.reputation.guests = 80
      for (const g of s.guests.filter((x) => canContest(s, x))) {
        const r = inviteGuest(s, { guestId: g.id, themes: g.interests.slice(0, 1), fee: expectedFee(s, g) }, new Rng(seed))
        if (r.outcome === 'contested') { found = true; expect(s.bids.some((w) => w.guestId === g.id && w.status === 'open')).toBe(true); break }
      }
    }
    expect(found).toBe(true)
  })
})

describe('2.0 Phase 8: rivals as businesses', () => {
  it('a poached employee leaves unless you match, and matching costs salary', () => {
    const s = game()
    s.business.staff = [{ id: 'e1', name: 'Pat Lee', role: 'producer', skill: 70, salary: 1_000, morale: 50, hiredWeek: 0 }]
    s.poach = { rivalId: rival(s).id, employeeId: 'e1', salary: 1_400, week: s.week }
    expect(respondToPoach(s, true)).toBeNull()
    expect(s.business.staff[0].salary).toBe(1_400)
    s.poach = { rivalId: rival(s).id, employeeId: 'e1', salary: 2_000, week: s.week - 1 }
    weeklyPoaching(s, new Rng(1))
    expect(s.business.staff.length).toBe(0)
  })

  it('rivals track revenue, costs, sponsors and studio in a career', () => {
    const { state } = runCareer(808, 'balanced', 'normal', 60)
    const c = state.competitors.find((x) => x.status === 'active' && !x.isLegendShow)!
    expect(c.revenue).toBeGreaterThanOrEqual(0)
    expect(c.costs).toBeGreaterThan(0)
    expect(c.sponsors).toBeGreaterThanOrEqual(0)
    expect(c.studioLevel).toBeGreaterThanOrEqual(1)
  })
})

describe('2.0 Phase 8: saves and determinism', () => {
  it('v15 saves migrate with no wars and nobody being poached', () => {
    const s = game() as unknown as Record<string, unknown>
    const old: Record<string, unknown> = { ...s, saveVersion: 15 }
    delete old.bids; delete old.poach
    const m = migrate(old)
    expect(m.bids).toEqual([])
    expect(m.poach).toBeNull()
  })

  it('stays deterministic', () => {
    const a = runCareer(909, 'networker', 'normal', 220).state
    const b = runCareer(909, 'networker', 'normal', 220).state
    expect(JSON.stringify(a.bids)).toBe(JSON.stringify(b.bids))
    expect(JSON.stringify(a.competitors.map((c) => [c.cash, c.status]))).toBe(JSON.stringify(b.competitors.map((c) => [c.cash, c.status])))
  })
})
