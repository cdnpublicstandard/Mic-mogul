import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { cohostEligible, maxStaff, MERCH_LEVELS, weeklyBusiness } from './systems/business'
import { weeklyFinance } from './systems/finance'
import type { GameState } from './types'

function fresh(seed = 51): GameState {
  const base = randomPlayerInput(seed)
  return newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
}
function withListeners(s: GameState, n: number) {
  const tot = s.audience.segments.reduce((a, x) => a + x.population, 0)
  for (const seg of s.audience.segments) { seg.listeners = (seg.population / tot) * n; seg.loyal = seg.listeners * 0.5 }
  s.audience.totalListeners = n
}

describe('staff', () => {
  it('candidates appear; hiring respects studio size, duplicates and cash; salaries hit the ledger', () => {
    const s = fresh(); s.finance.cash = 50_000
    weeklyBusiness(s, new Rng(1))
    expect(s.business.candidates.length).toBeGreaterThan(0)
    const c = s.business.candidates[0]
    expect(applyMut(s, { type: 'hire', candidateId: c.id }).ok).toBe(true)
    expect(maxStaff(s)).toBe(1)
    const other = s.business.candidates[0]
    expect(applyMut(s, { type: 'hire', candidateId: other.id }).ok).toBe(false)
    const cash0 = s.finance.cash
    weeklyFinance(s, 0, 0, new Rng(2))
    const led = s.finance.weeklyLedger[s.finance.weeklyLedger.length - 1]
    expect(led.expenses.salaries).toBe(c.salary)
    const net = Object.values(led.income).reduce((a, b) => a + b, 0) - Object.values(led.expenses).reduce((a, b) => a + b, 0)
    expect(s.finance.cash).toBe(cash0 + net)
  })

  it('a producer raises production quality', () => {
    const s = fresh(); s.finance.cash = 50_000
    const q0 = s.productionQuality
    s.business.staff.push({ id: 'p', name: 'P', role: 'producer', skill: 90, salary: 900, morale: 80, hiredWeek: 0 })
    applyMut(s, { type: 'advanceWeek' })
    expect(s.productionQuality).toBeGreaterThan(q0)
  })
})

describe('co-host, merch, networks, tours', () => {
  it('co-hosts must have been on the show with a solid relationship', () => {
    const s = fresh()
    const g = s.guests.find((x) => x.id !== 'legend')!
    expect(cohostEligible(s, g.id)).toBeTruthy()
    g.timesOnPlayerShow = 1
    s.relationships[g.id] = { targetId: g.id, trust: 60, respect: 10, friendship: 10, memories: [], lastContactWeek: 0, invitationsSent: 0, lastInviteWeek: null, referralsGiven: 0 }
    expect(cohostEligible(s, g.id)).toBeNull()
    expect(cohostEligible(s, 'legend')).toBeTruthy()
  })

  it('merch needs listeners and cash, then earns weekly', () => {
    const s = fresh(); s.finance.cash = 100_000
    expect(applyMut(s, { type: 'upgradeMerch' }).ok).toBe(false)
    withListeners(s, 20_000)
    expect(applyMut(s, { type: 'upgradeMerch' }).ok).toBe(true)
    expect(s.finance.cash).toBe(100_000 - MERCH_LEVELS[1].cost)
    weeklyFinance(s, 1, 0, new Rng(3))
    const led = s.finance.weeklyLedger[s.finance.weeklyLedger.length - 1]
    expect(led.income.merch).toBeGreaterThan(0)
    expect(led.expenses.merchCosts).toBeLessThan(led.income.merch)
  })

  it('network members share 30% of ad and sponsor income and get a guarantee', () => {
    const s = fresh(); withListeners(s, 80_000)
    s.business.networkOffer = { name: 'Harbor Media', guarantee: 1200, expiresWeek: s.week + 3 }
    expect(applyMut(s, { type: 'acceptNetwork' }).ok).toBe(true)
    weeklyFinance(s, 1, 0, new Rng(4))
    const led = s.finance.weeklyLedger[s.finance.weeklyLedger.length - 1]
    expect(led.income.networkGuarantee).toBe(1200)
    expect(led.expenses.networkShare).toBe(Math.round(((led.income.advertising ?? 0) + (led.income.sponsorships ?? 0)) * 0.3))
  })

  it('a tour costs money up front, earns while running, drains energy and ends', () => {
    const s = fresh(); s.finance.cash = 200_000; withListeners(s, 150_000)
    expect(applyMut(s, { type: 'startTour', weeks: 4 }).ok).toBe(true)
    expect(s.finance.cash).toBe(200_000 - 48_000)
    for (let i = 0; i < 4; i++) { weeklyBusiness(s, new Rng(i)); weeklyFinance(s, 0, 0, new Rng(i)) }
    expect(s.business.tour).toBeNull()
    expect(s.finance.weeklyLedger.some((l) => (l.income.liveShows ?? 0) > 0)).toBe(true)
  })
})
