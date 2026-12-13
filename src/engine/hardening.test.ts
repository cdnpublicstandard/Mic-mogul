// v2.3.0 hardening: findings A02–A05 of the independent v2.2.0 audit.
import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { apply, applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { deserialize, migrate, serialize, validateState } from './save'
import { cancelReason } from './systems/booking'
import { SAVE_VERSION, type GameState } from './types'

function fresh(seed = 7): GameState {
  const base = randomPlayerInput(seed)
  return newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
}

describe('engine reports what really happened (A04)', () => {
  it('advanceWeek with an unfinished recording fails and leaves the week unchanged', () => {
    const g = fresh(11)
    const x = g.guests.find((q) => q.fame < 30)!
    g.bookings.push({ id: 'bt', guestId: x.id, week: g.week, feePaid: 0, agreedThemes: x.interests.slice(0, 1), conditions: [], status: 'scheduled', isLegend: false })
    expect(applyMut(g, { type: 'startInterview', bookingId: 'bt' }).ok).toBe(true)
    const r = apply(g, { type: 'advanceWeek' })
    expect(r.ok).toBe(false)
    expect(r.message).toMatch(/Finish or end/)
    expect(r.state.week).toBe(g.week)
  })
})

describe('counter-offers are engine-owned and single use (A05)', () => {
  it('a counter can be accepted once, on the stored terms, and not replayed', () => {
    const g = fresh(12)
    const x = g.guests.find((q) => q.fame < 40 && !q.isReal && q.id !== 'legend')!
    g.pendingCounters.push({ guestId: x.id, week: g.week, fee: 0, themes: x.interests.slice(0, 2) })
    const input = { guestId: x.id, themes: [], fee: 0 }
    // the caller claims a different fee: the stored one is used
    const forged = { outcome: 'counter' as const, score: 0, factors: [], message: '', counterFee: 999_999 }
    const first = applyMut(g, { type: 'acceptCounter', input, result: forged })
    expect(first.ok, first.message ?? '').toBe(true)
    const booked = g.bookings.filter((b) => b.guestId === x.id)
    expect(booked).toHaveLength(1)
    expect(booked[0]!.feePaid).toBe(0)
    const again = applyMut(g, { type: 'acceptCounter', input, result: forged })
    expect(again.ok).toBe(false)
    expect(g.bookings.filter((b) => b.guestId === x.id)).toHaveLength(1)
  })
  it('a crafted counter with no real offer behind it is refused, and the Legend never comes through this route', () => {
    const g = fresh(13)
    const x = g.guests.find((q) => q.fame > 60 && q.id !== 'legend')!
    const res = { outcome: 'counter' as const, score: 0, factors: [], message: '' }
    expect(applyMut(g, { type: 'acceptCounter', input: { guestId: x.id, themes: [], fee: 0 }, result: res }).ok).toBe(false)
    g.pendingCounters.push({ guestId: 'legend', week: g.week, fee: 0, themes: null })
    expect(applyMut(g, { type: 'acceptCounter', input: { guestId: 'legend', themes: [], fee: 0 }, result: res }).ok).toBe(false)
    expect(g.bookings.some((b) => b.guestId === 'legend')).toBe(false)
  })
  it('an offer from last week has expired', () => {
    const g = fresh(14)
    const x = g.guests.find((q) => q.fame < 40 && q.id !== 'legend')!
    g.pendingCounters.push({ guestId: x.id, week: g.week, fee: 0, themes: null })
    applyMut(g, { type: 'advanceWeek' })
    expect(g.pendingCounters).toHaveLength(0)
    expect(applyMut(g, { type: 'acceptCounter', input: { guestId: x.id, themes: [], fee: 0 }, result: { outcome: 'counter', score: 0, factors: [], message: '' } }).ok).toBe(false)
  })
})

describe('save validation (A03)', () => {
  it('refuses a save with a deleted config or broken nested data', () => {
    const g = fresh(15)
    const good = JSON.parse(serialize(g))
    expect(validateState(good.state)).toBeNull()
    const noConfig = structuredClone(good); delete noConfig.state.config
    expect(() => deserialize(JSON.stringify(noConfig))).toThrow(/config/)
    const badAudience = structuredClone(good); badAudience.state.audience.totalListeners = 'lots'
    expect(() => deserialize(JSON.stringify(badAudience))).toThrow(/audience/)
    const dupe = structuredClone(good); dupe.state.guests.push(dupe.state.guests[0])
    expect(() => deserialize(JSON.stringify(dupe))).toThrow(/Duplicate guest/)
    const badStatus = structuredClone(good); badStatus.state.status = 'hacked'
    expect(() => deserialize(JSON.stringify(badStatus))).toThrow(/status/)
  })
  it('a version-20 save migrates and gains an empty counter list', () => {
    const g = fresh(16) as unknown as Record<string, unknown>
    const old = { ...g, saveVersion: 20 }
    delete (old as Record<string, unknown>).pendingCounters
    const m = migrate(old)
    expect(m.saveVersion).toBe(SAVE_VERSION)
    expect(m.pendingCounters).toEqual([])
  })
})

describe('real people never get personal cancellation reasons (A02)', () => {
  it('neutral reasons only, whatever the roll', () => {
    const personal = /illness|family|lie low|health|emergency/i
    for (let i = 0; i < 300; i++) {
      const rng = new Rng(i)
      expect(cancelReason({ id: `real:${i}`, isReal: true, controversy: 90 }, 10, rng)).not.toMatch(personal)
      expect(cancelReason({ id: 'legend', isReal: false, controversy: 90 }, 10, new Rng(i))).not.toMatch(personal)
      expect(cancelReason({ id: 'x', isReal: false, controversy: 10, realKey: 'someone' }, 10, new Rng(i))).not.toMatch(personal)
    }
  })
})

describe('real ultimate interviews are marked as real people (A02)', () => {
  it('the Legend slot of a real target is protected as a real person', () => {
    const base = randomPlayerInput(21)
    const g = newGame({ seed: 21, difficulty: 'beginner', player: base.player, podcast: base.podcast, careerTargetId: 'venture', realPeople: true })
    const l = g.guests.find((x) => x.id === 'legend')!
    expect(l.realKey).toBeTruthy()
    expect(l.isReal).toBe(true)
  })
})
