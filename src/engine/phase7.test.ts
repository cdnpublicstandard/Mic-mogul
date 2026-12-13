import { describe, expect, it } from 'vitest'
import { newGame, randomPlayerInput, startingCapital } from './systems/newGame'
import { applyMut } from './engine'
import { migrate } from './save'
import { Rng } from './rng'
import { STARTING_CAPITAL, PERKS } from './content/perks'
import { PROPERTIES, PROPERTY_BY_ID, LEASE_BREAK_WEEKS } from './content/property'
import { EQUIPMENT } from './content/economy'
import {
  availableCash, commitments, kindScores, leaseRent, leaveValue, moveCost, propertyCosts, reservedCash, resaleValue, studioAttributes, weeklyAssets,
} from './systems/assets'
import { bookingFactors, inviteGuest } from './systems/booking'
import { legendAccess } from './systems/endgame'
import { isProtected } from './systems/util'
import { runCareer } from './sim/bot'
import type { Difficulty, GameState } from './types'

function game(seed = 71, difficulty: Difficulty = 'normal'): GameState {
  const base = randomPlayerInput(seed)
  return newGame({ seed, difficulty, player: base.player, podcast: base.podcast })
}
const rich = (s: GameState, cash = 50_000_000) => { s.finance.cash = cash; s.audience.totalListeners = 10_000_000; return s }
const mic = (q: 'low' | 'high') => EQUIPMENT.filter((e) => e.kind === 'microphone' && e.cost > 0).sort((a, b) => (q === 'low' ? a.cost - b.cost : b.cost - a.cost))[0]

describe('2.0 Phase 7: starting capital', () => {
  it('follows the difficulty table and scales with background', () => {
    expect(STARTING_CAPITAL).toEqual({ beginner: 15_000, normal: 5_000, professional: 2_000, expert: 1_000, legendary: 500 })
    expect(startingCapital('normal', 5_000)).toBe(5_000)
    expect(startingCapital('beginner', 5_000)).toBe(15_000)
    expect(startingCapital('legendary', 5_000)).toBe(500)
    expect(startingCapital('normal', 150_000)).toBeGreaterThan(startingCapital('normal', 5_000))
    expect(startingCapital('normal', 1_500)).toBeLessThan(startingCapital('normal', 5_000))
    for (const d of ['beginner', 'normal', 'professional', 'expert', 'legendary'] as Difficulty[]) {
      const s = game(72, d)
      expect(s.finance.cash).toBeGreaterThan(0)
      expect(s.property.tenure).toBe('home')
      expect(Object.keys(s.gear).sort()).toEqual([...s.equipment].sort())
    }
  })
})

describe('2.0 Phase 7: equipment', () => {
  it('ten microphones do not stack: only the best counts, the second adds a little', () => {
    const s = rich(game())
    s.studioLevel = 7
    const before = kindScores(s).microphone
    const mics = EQUIPMENT.filter((e) => e.kind === 'microphone' && e.cost > 0)
    const best = mics.sort((a, b) => b.quality - a.quality)[0]
    applyMut(s, { type: 'buyEquipment', id: best.id })
    const one = kindScores(s).microphone
    for (const m of mics.slice(1, 10)) applyMut(s, { type: 'buyEquipment', id: m.id })
    const many = kindScores(s).microphone
    expect(one).toBeGreaterThan(before)
    expect(many).toBeLessThanOrEqual(100)
    expect(many - one).toBeLessThanOrEqual(one * 0.2 + 0.001)
    expect(studioAttributes(s).audio).toBeLessThanOrEqual(100)
  })

  it('used gear is cheaper, worn and resells for less; leases never resell', () => {
    const s = rich(game())
    s.studioLevel = 7
    const e = mic('high')
    const cash0 = s.finance.cash
    expect(applyMut(s, { type: 'buyEquipment', id: e.id, mode: 'used' }).ok).toBe(true)
    expect(cash0 - s.finance.cash).toBe(Math.round(e.cost * 0.6))
    expect(s.gear[e.id].used).toBe(true)
    expect(s.gear[e.id].condition).toBeLessThan(100)
    const usedResale = resaleValue(s, e.id)
    applyMut(s, { type: 'sellEquipment', id: e.id })
    applyMut(s, { type: 'buyEquipment', id: e.id })
    expect(resaleValue(s, e.id)).toBeGreaterThan(usedResale)
    applyMut(s, { type: 'sellEquipment', id: e.id })
    expect(applyMut(s, { type: 'buyEquipment', id: e.id, mode: 'lease' }).ok).toBe(true)
    expect(s.gear[e.id].lease).toBeGreaterThan(0)
    expect(resaleValue(s, e.id)).toBe(0)
  })

  it('gear wears every week, worn gear lowers production, servicing restores it', () => {
    const s = rich(game())
    s.studioLevel = 7
    const e = mic('high')
    applyMut(s, { type: 'buyEquipment', id: e.id })
    const fresh = s.productionQuality
    const rng = new Rng(3)
    for (let i = 0; i < 200; i++) weeklyAssets(s, rng, {}, {})
    expect(s.gear[e.id].condition).toBeLessThan(80)
    s.gear[e.id].condition = 5
    expect(kindScores(s).microphone).toBeLessThan(80)
    expect(applyMut(s, { type: 'repairGear', id: e.id }).ok).toBe(true)
    expect(s.gear[e.id].condition).toBe(100)
    expect(s.productionQuality).toBe(fresh)
  })

  it('insurance turns a failure into a $50 excess', () => {
    const s = rich(game())
    s.studioLevel = 7
    const fragile = EQUIPMENT.filter((e) => e.cost > 500).sort((a, b) => a.reliability - b.reliability)[0]
    applyMut(s, { type: 'buyEquipment', id: fragile.id })
    applyMut(s, { type: 'togglePerk', id: 'insurance' })
    const rng = new Rng(9)
    let repairs = 0, weeks = 0
    for (; weeks < 3000 && !repairs; weeks++) { const ex: Record<string, number> = {}; weeklyAssets(s, rng, {}, ex); repairs = ex.repairs ?? 0 }
    expect(repairs).toBe(50)
  })
})

describe('2.0 Phase 7: property', () => {
  it('every listing has art, sensible terms and the levels 1..7 are all covered', () => {
    const levels = new Set(PROPERTIES.map((p) => p.level))
    for (let l = 1; l <= 7; l++) expect(levels.has(l)).toBe(true)
    for (const p of PROPERTIES) {
      expect(p.art).toBeTruthy()
      if (p.price) expect(p.price).toBeGreaterThan(p.rent * 52)
    }
  })

  it('renting, leasing and buying cost what they say, and leaving gives the right money back', () => {
    const s = rich(game())
    const p = PROPERTY_BY_ID['storefront']
    const c0 = s.finance.cash
    const up = moveCost(s, p, 'rent')
    expect(applyMut(s, { type: 'moveProperty', id: p.id, tenure: 'rent' }).ok).toBe(true)
    expect(c0 - s.finance.cash).toBe(up)
    expect(s.studioLevel).toBe(p.level)
    expect(propertyCosts(s).rent).toBe(p.rent)
    expect(leaveValue(s)).toBe(s.property.deposit)
    // switch to a lease on the same place: no new fit-out; deposit comes back
    const c1 = s.finance.cash
    expect(applyMut(s, { type: 'moveProperty', id: p.id, tenure: 'lease' }).ok).toBe(true)
    expect(propertyCosts(s).rent).toBe(leaseRent(p))
    expect(c1 - s.finance.cash).toBe(leaseRent(p) * 4)
    // breaking the lease early costs weeks of rent
    expect(leaveValue(s)).toBe(s.property.deposit - leaseRent(p) * LEASE_BREAK_WEEKS)
  })

  it('buying takes a mortgage that is paid down; selling returns equity', () => {
    const s = rich(game())
    const p = PROPERTY_BY_ID['office-suite']
    expect(applyMut(s, { type: 'moveProperty', id: p.id, tenure: 'own' }).ok).toBe(true)
    const bal0 = s.property.mortgage!.balance
    expect(bal0).toBe(p.price - Math.round(p.price * 0.2))
    const rng = new Rng(5)
    for (let i = 0; i < 52; i++) weeklyAssets(s, rng, {}, {})
    expect(s.property.mortgage!.balance).toBeLessThan(bal0)
    expect(leaveValue(s)).toBeGreaterThan(0)
  })

  it('renting is not strictly worse than owning: cheaper to start and cheaper to leave', () => {
    const s = rich(game())
    for (const p of PROPERTIES.filter((x) => x.price > 0)) {
      expect(moveCost(s, p, 'rent')).toBeLessThan(moveCost(s, p, 'own'))
    }
  })

  it('needs the audience to justify it, and refuses money you do not have', () => {
    const s = game()
    expect(applyMut(s, { type: 'moveProperty', id: 'warehouse', tenure: 'rent' }).ok).toBe(false)
    s.audience.totalListeners = 10_000_000
    s.finance.cash = 100
    expect(applyMut(s, { type: 'moveProperty', id: 'warehouse', tenure: 'rent' }).ok).toBe(false)
  })

  it('subletting a leased multi-room studio brings in income', () => {
    const s = rich(game())
    applyMut(s, { type: 'moveProperty', id: 'office-suite', tenure: 'lease' })
    expect(applyMut(s, { type: 'toggleSublet' }).ok).toBe(true)
    const inc: Record<string, number> = {}
    weeklyAssets(s, new Rng(1), inc, {})
    expect(inc.sublet).toBeGreaterThan(0)
  })
})

describe('2.0 Phase 7: reserved cash and commitments', () => {
  it('a booked guest fee is held back and cannot be spent twice', () => {
    const s = game()
    s.finance.cash = 3_000
    s.bookings.push({ id: 'bx', guestId: s.guests[5].id, week: s.week + 2, feePaid: 2_500, agreedThemes: [], conditions: [], status: 'scheduled', isLegend: false })
    expect(reservedCash(s)).toBe(2_500)
    expect(availableCash(s)).toBe(500)
    const pricey = EQUIPMENT.find((e) => e.cost > 600 && e.cost < 3_000 && e.minStudio <= s.studioLevel)!
    const r = applyMut(s, { type: 'buyEquipment', id: pricey.id })
    expect(r.ok).toBe(false)
    expect(r.message).toMatch(/promised|available/i)
    const g = s.guests.find((x) => !isProtected(x) && x.id !== s.endgame.legendGuestId && x.id !== s.guests[5].id)!
    const inv = inviteGuest(s, { guestId: g.id, themes: g.interests.slice(0, 1), fee: 1_000 }, new Rng(2))
    expect(inv.outcome).toBe('declined')
    expect(inv.message).toMatch(/committed/)
    expect(commitments(s).some((c) => c.reserved && c.amount === 2_500)).toBe(true)
  })
})

describe('2.0 Phase 7: perks', () => {
  it('each perk needs its audience and four weeks of fee, and shows up in the weekly costs', () => {
    const s = game()
    expect(applyMut(s, { type: 'togglePerk', id: 'vip' }).ok).toBe(false)
    rich(s)
    for (const p of PERKS) expect(applyMut(s, { type: 'togglePerk', id: p.id }).ok).toBe(true)
    const ex: Record<string, number> = {}
    weeklyAssets(s, new Rng(1), {}, ex)
    expect(ex.services).toBeGreaterThan(0)
    expect(applyMut(s, { type: 'togglePerk', id: 'vip' }).ok).toBe(true)
    expect(s.perks.includes('vip')).toBe(false)
  })

  it('perks and a fancy studio help with famous guests, but only a little', () => {
    const s = rich(game())
    const star = s.guests.filter((g) => !isProtected(g) && !g.isLegendCircle && g.id !== s.endgame.legendGuestId).sort((a, b) => b.fame - a.fame)[0]
    const input = { guestId: star.id, themes: star.interests.slice(0, 1), fee: 0 }
    const sum = () => bookingFactors(s, star, input).reduce((t, f) => t + f.impact, 0)
    const before = sum()
    applyMut(s, { type: 'moveProperty', id: 'broadcast-campus', tenure: 'rent' })
    for (const p of PERKS) applyMut(s, { type: 'togglePerk', id: p.id })
    const after = sum()
    expect(after).toBeGreaterThan(before)
    expect(after - before).toBeLessThanOrEqual(40)
  })

  it('analytics reveals hidden booking factors', () => {
    const s = rich(game())
    const g = s.guests.find((x) => !isProtected(x) && x.dealbreakers.length > 0)!
    applyMut(s, { type: 'togglePerk', id: 'analytics' })
    expect(bookingFactors(s, g, { guestId: g.id, themes: [], fee: 0 }).every((f) => f.visible)).toBe(true)
  })

  it('money, property and perks never move the Legend', () => {
    const a = game()
    const b = rich(game())
    b.audience.totalListeners = a.audience.totalListeners
    applyMut(b, { type: 'moveProperty', id: 'media-building', tenure: 'own' })
    for (const p of PERKS) applyMut(b, { type: 'togglePerk', id: p.id })
    b.audience.totalListeners = a.audience.totalListeners
    b.studioLevel = a.studioLevel
    expect(legendAccess(b)).toEqual(legendAccess(a))
  })
})

describe('2.0 Phase 7: saves and determinism', () => {
  it('v14 saves migrate: gear metadata, a home that matches the studio level, no perks', () => {
    const s = game() as unknown as Record<string, unknown>
    const old: Record<string, unknown> = { ...s, saveVersion: 14, studioLevel: 4 }
    delete old.gear; delete old.property; delete old.perks
    const m = migrate(old)
    expect(m.property.id).toBe('office-suite')
    expect(m.property.tenure).toBe('rent')
    expect(m.perks).toEqual([])
    for (const id of m.equipment) expect(m.gear[id].condition).toBeGreaterThan(0)
  })

  it('stays deterministic', () => {
    const a = runCareer(777, 'balanced', 'normal', 160).state
    const b = runCareer(777, 'balanced', 'normal', 160).state
    expect(JSON.stringify(a.gear)).toBe(JSON.stringify(b.gear))
    expect(JSON.stringify(a.property)).toBe(JSON.stringify(b.property))
    expect(a.finance.cash).toBe(b.finance.cash)
  })
})
