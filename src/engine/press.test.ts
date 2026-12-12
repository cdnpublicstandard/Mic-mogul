import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { openCrisis, respondToCrisis } from './systems/crisis'
import { crisisPhase, fileLawsuit, OUTLETS, settlementCost, timingMultiplier, weeklyPress } from './systems/press'
import { politicalDistance } from './systems/util'
import { POLITICAL_AXES, type GameState } from './types'

function fresh(seed = 41): GameState {
  const base = randomPlayerInput(seed)
  return newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
}

describe('press cycle', () => {
  it('crises move from breaking to peak to fading, and early responses count more', () => {
    const s = fresh()
    const c = openCrisis(s, 't', 'd', 60, 'verified', null)
    expect(crisisPhase(c)).toBe('breaking')
    c.weeksActive = 3
    expect(crisisPhase(c)).toBe('peak')
    c.weeksActive = 6
    expect(crisisPhase(c)).toBe('fading')
    expect(timingMultiplier({ ...c, weeksActive: 0 })).toBeGreaterThan(timingMultiplier({ ...c, weeksActive: 8 }))
  })

  it('an early apology for a true story restores more reputation than a late one', () => {
    const a = fresh(), b = fresh()
    const ca = openCrisis(a, 't', 'd', 50, 'verified', null)
    const cb = openCrisis(b, 't', 'd', 50, 'verified', null)
    cb.weeksActive = 8
    const r0a = a.reputation.generalPublic, r0b = b.reputation.generalPublic
    respondToCrisis(a, ca.id, 'apologize', new Rng(1))
    respondToCrisis(b, cb.id, 'apologize', new Rng(1))
    expect(a.reputation.generalPublic - r0a).toBeGreaterThan(b.reputation.generalPublic - r0b)
  })

  it('outlets come in mirrored political pairs', () => {
    const mirror = (v: Record<string, number>) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, -x]))
    for (const o of OUTLETS) {
      const m = mirror(o.lean)
      const twin = OUTLETS.find((x) => POLITICAL_AXES.every((k) => Math.abs((x.lean[k] ?? 0) - (m[k] ?? 0)) < 1e-9) && x.reach === o.reach && x.tabloid === o.tabloid)
      expect(twin, o.name).toBeTruthy()
    }
  })

  it('hostile coverage is symmetric: mirrored public identities get the same total severity', () => {
    const a = fresh(), b = fresh()
    for (const k of POLITICAL_AXES) { a.publicPolitics[k] = 0; b.publicPolitics[k] = 0 }
    a.publicPolitics.economic = 0.6; a.publicPolitics.social = 0.6; a.publicPolitics.cultural = 0.48
    b.publicPolitics.economic = -0.6; b.publicPolitics.social = -0.6; b.publicPolitics.cultural = -0.48
    a.politicsSamples = b.politicsSamples = 10
    expect(politicalDistance(a.publicPolitics, OUTLETS[1].lean)).toBeCloseTo(politicalDistance(b.publicPolitics, OUTLETS[2].lean))
    let totA = 0, totB = 0
    for (let seed = 1; seed <= 40; seed++) {
      const ca = openCrisis(a, 't', 'd', 50, 'disputed', null)
      const cb = openCrisis(b, 't', 'd', 50, 'disputed', null)
      weeklyPress(a, new Rng(seed)); weeklyPress(b, new Rng(seed))
      totA += ca.severity; totB += cb.severity
      ca.status = 'resolved'; cb.status = 'resolved'
    }
    expect(Math.abs(totA - totB) / totA).toBeLessThan(0.08)
  })
})

describe('corrections and lawsuits', () => {
  it('a correction resolves an honest episode mistake but not a story about your past', () => {
    const s = fresh()
    const ep = openCrisis(s, 'err', 'd', 25, 'verified', null); ep.kind = 'episode'
    respondToCrisis(s, ep.id, 'correction', new Rng(1))
    expect(ep.status).toBe('resolved')
    const hist = openCrisis(s, 'past', 'd', 25, 'verified', 'h1')
    respondToCrisis(s, hist.id, 'correction', new Rng(1))
    expect(hist.status).toBe('active')
  })

  it('suing over a fabricated story resolves it; suing over a true one makes it worse', () => {
    const s = fresh(); s.finance.cash = 50_000
    const fab = openCrisis(s, 'fake', 'd', 40, 'fabricated', null)
    respondToCrisis(s, fab.id, 'sue', new Rng(1))
    expect(fab.status).toBe('resolved')
    const tru = openCrisis(s, 'real', 'd', 40, 'verified', null)
    respondToCrisis(s, tru.id, 'sue', new Rng(1))
    expect(tru.severity).toBeGreaterThan(40)
    expect(s.lawsuits.filter((l) => !l.againstPlayer)).toHaveLength(2)
  })

  it('lawsuits charge weekly fees, can be settled, and resolve with a verdict', () => {
    const s = fresh(); s.finance.cash = 100_000
    const l = fileLawsuit(s, { title: 'x', againstPlayer: true, claim: 20_000, merit: 0.5, weeks: 3 })
    const cost = settlementCost(l)
    expect(cost).toBeGreaterThan(0)
    expect(cost).toBeLessThan(l.claim)
    const c0 = s.finance.cash
    expect(applyMut(s, { type: 'settleLawsuit', id: l.id }).ok).toBe(true)
    expect(s.finance.cash).toBe(c0 - cost)
    const l2 = fileLawsuit(s, { title: 'y', againstPlayer: true, claim: 10_000, merit: 0.5, weeks: 2 })
    weeklyPress(s, new Rng(5)); weeklyPress(s, new Rng(6))
    expect(['won', 'lost']).toContain(l2.status)
    expect(l2.feesPaid).toBe(1200)
  })
})
