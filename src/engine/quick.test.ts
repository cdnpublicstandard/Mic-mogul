import { describe, expect, it } from 'vitest'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { QUICK_PUBLISH, inviteOdds, quickPlan } from './systems/autopilot'
import { suggestedGuests, upcomingBookings } from './systems/booking'
import { canRecord } from './systems/episodes'
import { validatePlan } from './systems/personal'
import { migrate } from './save'
import { BACKGROUNDS } from './content/backgrounds'
import type { GameState } from './types'

function quickGame(seed: number, backgroundId?: string): GameState {
  const b = randomPlayerInput(seed)
  if (backgroundId) b.player.backgroundId = backgroundId
  return newGame({ seed, difficulty: 'normal', playStyle: 'quick', player: b.player, podcast: b.podcast })
}

/** Plays like a Quick-mode player: one-tap invites, record, auto-host, one-tap publish, next week. */
function playWeek(g: GameState): void {
  applyMut(g, { type: 'autopilot' })
  if (upcomingBookings(g).length < 2) {
    const guest = suggestedGuests(g, 6).find((x) => (g.relationships[x.id]?.lastInviteWeek ?? -99) < g.week - 8)
    if (guest) applyMut(g, { type: 'quickInvite', guestId: guest.id })
  }
  let guard = 0
  while (!canRecord(g) && guard++ < 3) {
    const due = upcomingBookings(g).find((b) => b.week <= g.week && !b.isLegend)
    const r = due ? applyMut(g, { type: 'startInterview', bookingId: due.id }) : applyMut(g, { type: 'startSolo', themes: g.player.interests.slice(0, 2) })
    if (!r.ok) break
    expect(applyMut(g, { type: 'autoHost' }).ok).toBe(true)
    expect(g.activeInterview?.ended).toBeTruthy()
    expect(applyMut(g, { type: 'publish', options: QUICK_PUBLISH }).ok).toBe(true)
  }
  applyMut(g, { type: 'advanceWeek' })
  applyMut(g, { type: 'autopilot' })
}

describe('Quick mode', () => {
  it('new careers record the chosen play style; old saves migrate to In-depth', () => {
    expect(quickGame(1).config.playStyle).toBe('quick')
    const b = randomPlayerInput(2)
    const g = newGame({ seed: 2, difficulty: 'normal', player: b.player, podcast: b.podcast })
    expect(g.config.playStyle).toBe('indepth')
    const old = JSON.parse(JSON.stringify(g)) as Record<string, unknown>
    old.saveVersion = 8
    delete (old.config as Record<string, unknown>).playStyle
    expect(migrate(old).config.playStyle).toBe('indepth')
  })

  it('the autopilot plan is always valid, for every background, with or without a day job', () => {
    for (const bg of BACKGROUNDS) {
      const g = quickGame(5, bg.id)
      expect(validatePlan(g, quickPlan(g)), bg.id).toBeNull()
      g.player.hasDayJob = false
      expect(validatePlan(g, quickPlan(g)), bg.id).toBeNull()
      g.player.energy = 20
      expect(validatePlan(g, quickPlan(g)), bg.id).toBeNull()
    }
  })

  it('a one-tap career runs 3 years without exhaustion, open recordings or engine errors', () => {
    for (const seed of [11, 12, 13]) {
      const g = quickGame(seed)
      let lowEnergyWeeks = 0
      for (let w = 0; w < 156 && g.status === 'active'; w++) {
        playWeek(g)
        if (g.player.energy < 15) lowEnergyWeeks++
      }
      expect(g.episodes.length, `seed ${seed}`).toBeGreaterThan(100)
      expect(g.episodes.some((e) => e.guestId)).toBe(true)
      expect(lowEnergyWeeks, `seed ${seed}`).toBeLessThan(15)
      expect(g.activeInterview).toBeNull()
      expect(g.decisions.length).toBeLessThan(10)
    }
  })

  it('is deterministic', () => {
    const a = quickGame(21), b = quickGame(21)
    b.id = a.id; b.createdAt = a.createdAt
    for (let w = 0; w < 40; w++) { playWeek(a); playWeek(b) }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })

  it('switching style mid-career only changes the flag; invite odds are readable', () => {
    const g = quickGame(7)
    applyMut(g, { type: 'setPlayStyle', playStyle: 'indepth' })
    expect(g.config.playStyle).toBe('indepth')
    const guest = suggestedGuests(g, 1)[0]
    expect(['likely', 'maybe', 'longShot']).toContain(inviteOdds(g, guest))
  })
})
