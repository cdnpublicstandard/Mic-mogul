import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { inviteGuest } from './systems/booking'
import { acceptPitch, clashingDrop, competingOffer, emptyMarket, marketFactors, noveltyMultiplier, offerStandIns, recordRivalAppearance, respondToFeud, rivalExclusive, weeklyMarket } from './systems/market'
import { migrate } from './save'
import type { GameState, Guest } from './types'

function fresh(seed = 63): GameState {
  const base = randomPlayerInput(seed)
  const s = newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
  for (const seg of s.audience.segments) { seg.listeners = seg.population * 0.004; seg.loyal = seg.listeners * 0.4 }
  s.audience.totalListeners = Math.round(s.audience.segments.reduce((a, x) => a + x.listeners, 0))
  return s
}
const fictional = (s: GameState, f: (g: Guest) => boolean = () => true) => s.guests.find((g) => g.id !== 'legend' && !g.isReal && !g.isLegendCircle && g.persona && f(g))!

describe('2.0 booking market', () => {
  it('rival exclusives make a guest unavailable, with the reason', () => {
    const s = fresh()
    const g = fictional(s, (x) => x.fame >= 55)
    const big = s.competitors.find((c) => c.strategy === 'bigGuests' && c.status === 'active')!
    // force the exclusive deterministically
    s.market.exclusives.push({ guestId: g.id, rivalId: big.id, until: s.week + 6 })
    expect(rivalExclusive(s, g.id)).toBeTruthy()
    const r = inviteGuest(s, { guestId: g.id, themes: g.interests.slice(0, 1), fee: 0 }, new Rng(1))
    expect(r.outcome).toBe('declined')
    expect(r.message).toContain(big.name)
    s.week += 7; weeklyMarket(s, new Rng(2))
    expect(rivalExclusive(s, g.id)).toBeUndefined()
  })
  it('competing offers show up as a visible factor for well-known guests', () => {
    const s = fresh()
    let found = 0
    for (const g of s.guests.filter((x) => x.fame >= 60 && !x.isReal && x.id !== 'legend')) {
      if (competingOffer(s, g)) { found++; expect(marketFactors(s, g).some((f) => f.label.startsWith('Also weighing an offer'))).toBe(true) }
    }
    expect(found).toBeGreaterThan(0)
  })
  it('a guest on a media tour is easier to book but less novel', () => {
    const s = fresh()
    const g = fictional(s)
    const c = s.competitors.find((x) => x.status === 'active' && x.strategy !== 'bigGuests')!
    for (let i = 0; i < 3; i++) recordRivalAppearance(s, c, g, new Rng(i))
    expect(marketFactors(s, g).some((f) => f.label.startsWith('On a media tour'))).toBe(true)
    expect(noveltyMultiplier(s, g.id)).toBeLessThan(1)
    expect(noveltyMultiplier(s, null)).toBe(1)
  })
  it('pitches arrive over time and can be accepted into a booking with terms', () => {
    const s = fresh()
    const rng = new Rng(4)
    for (let i = 0; i < 30 && s.market.pitches.length === 0; i++) { s.week++; weeklyMarket(s, rng) }
    expect(s.market.pitches.length).toBeGreaterThan(0)
    const p = s.market.pitches[0]
    s.finance.cash = 1e6
    expect(acceptPitch(s, p.id)).toBeNull()
    const b = s.bookings.find((x) => x.guestId === p.guestId)!
    expect(b.status).toBe('scheduled')
    expect(b.terms).toBeTruthy()
    expect(s.market.pitches.some((x) => x.id === p.id)).toBe(false)
  })
  it('a late cancellation offers stand-ins for the same slot', () => {
    const s = fresh()
    const g = fictional(s)
    offerStandIns(s, s.week + 1, g, new Rng(5))
    const st = s.market.pitches.filter((p) => p.reason === 'standIn')
    expect(st.length).toBeGreaterThan(0)
    expect(st.every((p) => p.recordWeek === s.week + 1 && p.fee === 0 && p.guestId !== g.id)).toBe(true)
  })
  it('protected people never pitch, tour or sign rival exclusives', () => {
    const s = fresh()
    const rng = new Rng(6)
    for (let i = 0; i < 80; i++) { s.week++; weeklyMarket(s, rng); applyMut(s, { type: 'advanceWeek' }) }
    const prot = new Set(s.guests.filter((g) => g.isReal || g.id === 'legend').map((g) => g.id))
    expect(s.market.pitches.some((p) => prot.has(p.guestId))).toBe(false)
    expect(s.market.exclusives.some((x) => prot.has(x.guestId))).toBe(false)
  })
})

describe('2.0 rivals as businesses', () => {
  it('close rivals in your category build a grudge; feuds can be answered three ways', () => {
    const s = fresh()
    const L = s.audience.totalListeners
    const c = s.competitors.find((x) => x.status === 'active' && !x.isLegendShow)!
    c.categoryId = s.podcast.categoryId; c.listeners = L; c.aggression = 0.9
    const rng = new Rng(7)
    for (let i = 0; i < 40; i++) weeklyMarket(s, rng)
    expect(c.rivalry ?? 0).toBeGreaterThan(30)
    s.market.feud = { rivalId: c.id, week: s.week, text: 'x' }
    const before = c.rivalry!
    expect(respondToFeud(s, 'truce')).toBeNull()
    expect(c.rivalry!).toBeLessThan(before - 40)
    s.market.feud = { rivalId: c.id, week: s.week, text: 'x' }
    respondToFeud(s, 'fireBack')
    expect(s.market.feudBoostWeek).toBe(s.week)
    expect(respondToFeud(s, 'ignore')).toBeTruthy() // nothing pending
  })
  it('rivals announce big releases on topics, and publishing on the same topic clashes', () => {
    const s = fresh()
    s.market.drops.push({ rivalId: s.competitors[0].id, themeId: 'x', week: s.week })
    expect(clashingDrop(s, ['x'])).toBeTruthy()
    expect(clashingDrop(s, ['y'])).toBeUndefined()
  })
})

describe('2.0 phase 3 saves', () => {
  it('migrates a version 11 save with an empty market', () => {
    const s = fresh()
    const old = JSON.parse(JSON.stringify(s)) as Record<string, unknown>
    old.saveVersion = 11
    delete old.market
    const m = migrate(old) as GameState
    expect(m.market).toEqual(emptyMarket())
  })
  it('weeks stay deterministic with the market running', () => {
    const a = fresh(9), b = fresh(9)
    b.createdAt = a.createdAt; b.id = a.id
    for (let i = 0; i < 20; i++) { applyMut(a, { type: 'advanceWeek' }); applyMut(b, { type: 'advanceWeek' }) }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
})
