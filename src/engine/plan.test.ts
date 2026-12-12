import { describe, expect, it } from 'vitest'
import { defaultTimePlan, newGame, randomPlayerInput } from './systems/newGame'
import { plannedHours, validatePlan, weeklyEnergyChange } from './systems/personal'
import { BACKGROUNDS } from './content/backgrounds'
import { DIFFICULTY } from './config'
import type { Difficulty } from './types'

describe('starting weekly plan', () => {
  it('fits the hour budget and keeps energy up after one episode, for every background and difficulty', () => {
    for (const d of Object.keys(DIFFICULTY) as Difficulty[]) for (const bg of BACKGROUNDS) {
      const b = randomPlayerInput(3)
      const g = newGame({ seed: 3, difficulty: d, player: { ...b.player, backgroundId: bg.id }, podcast: b.podcast })
      expect(validatePlan(g, g.timePlan), `${d}/${bg.id}`).toBeNull()
      expect(plannedHours(g.timePlan)).toBeLessThanOrEqual(g.config.weeklyHours)
      expect(weeklyEnergyChange(g.timePlan) - 8, `${d}/${bg.id}`).toBeGreaterThan(0)
      expect(g.timePlan.recording).toBeGreaterThanOrEqual(5)
    }
  })
  it('never cuts the day job below 10 hours', () => {
    expect(defaultTimePlan(48, 40).dayJob).toBeGreaterThanOrEqual(10)
  })
})
