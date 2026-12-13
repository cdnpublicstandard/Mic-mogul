import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { newGame, randomPlayerInput } from './systems/newGame'
import { LEGEND_PRESSURE, startInterview, takeTurn } from './systems/interview'
import { accessThreshold, FINAL_SUCCESS, finalRequirements, missedPenalty } from './systems/endgame'
import { CASH_UPKEEP_FROM, cashUpkeep, taxOn } from './systems/finance'
import { VENTURE_FULL_REACH, venturesLedger } from './systems/ventures'
import { migrate, validateState } from './save'
import { SAVE_VERSION, type GameState, type InterviewSession } from './types'

function fresh(seed = 1301): GameState {
  const b = randomPlayerInput(seed)
  const s = newGame({ seed, difficulty: 'normal', player: b.player, podcast: b.podcast })
  s.player.energy = 100
  return s
}

describe('2.0 Phase 13: balance and save checks', () => {
  it('profits above $100k a week are taxed at the top rate', () => {
    expect(taxOn(200_000)).toBe(Math.round(8_500 * 0.2 + 90_000 * 0.32 + 100_000 * 0.42))
  })
  it('holding more than $1M of cash costs about 6% a year on the excess', () => {
    expect(cashUpkeep(CASH_UPKEEP_FROM)).toBe(0)
    expect(cashUpkeep(500_000)).toBe(0)
    expect(cashUpkeep(CASH_UPKEEP_FROM + 1_000_000)).toBe(1_200)
  })
  it('side businesses earn less from each listener past half a million', () => {
    const revAt = (listeners: number) => {
      const s = fresh()
      s.ventures = [{ id: 'adsales', level: 1, health: 100, since: 0, totalProfit: 0, lastProfit: 0 } as never]
      s.audience.totalListeners = listeners
      const income: Record<string, number> = {}
      venturesLedger(s, income, {})
      return income.ventures ?? 0
    }
    const base = revAt(VENTURE_FULL_REACH)
    expect(revAt(VENTURE_FULL_REACH / 2)).toBeGreaterThan(base * 0.4)
    const ten = revAt(VENTURE_FULL_REACH * 10)
    expect(ten).toBeGreaterThan(base)
    expect(ten).toBeLessThan(base * 5)
  })
  it('the final interview is harder: a higher bar, and the same move earns less than in an ordinary interview', () => {
    const s = fresh()
    expect(finalRequirements(s).satisfaction).toBeGreaterThanOrEqual(FINAL_SUCCESS.satisfaction)
    expect(FINAL_SUCCESS.quality).toBeGreaterThanOrEqual(76)
    expect(LEGEND_PRESSURE).toBeLessThan(1)
    const g = s.guests.find((x) => !x.isLegendCircle && x.id !== s.endgame.legendGuestId)!
    const gains: number[] = []
    for (const legend of [false, true]) {
      const c = structuredClone(s)
      c.bookings.push({ id: 'b', guestId: g.id, week: c.week, feePaid: 0, agreedThemes: g.interests.slice(0, 1), conditions: [], status: 'scheduled', isLegend: false })
      const sess = startInterview(c, 'b') as InterviewSession
      sess.isLegend = legend
      sess.moment = undefined
      const before = sess.metrics.engagement + sess.metrics.information
      takeTurn(c, { kind: 'question', category: 'friendly', text: 'What got you started?' }, new Rng(7))
      gains.push(sess.metrics.engagement + sess.metrics.information - before)
    }
    expect(gains[1]).toBeLessThan(gains[0])
  })
  it('each final interview that did not land raises the access bar, up to 12 points', () => {
    const s = fresh()
    const base = accessThreshold(s)
    s.endgame.failedInterviews = 1
    expect(accessThreshold(s)).toBe(base + 4)
    s.endgame.failedInterviews = 9
    expect(missedPenalty(s)).toBe(12)
    expect(accessThreshold(s)).toBe(base + 12)
  })
  it('a save from every older version migrates to the current one and validates', () => {
    const cur = fresh(1302) as unknown as Record<string, unknown>
    for (let v = 1; v < SAVE_VERSION; v++) {
      const old = structuredClone(cur)
      old.saveVersion = v
      const m = migrate(old)
      expect(m.saveVersion).toBe(SAVE_VERSION)
      expect(validateState(m)).toBeNull()
    }
  })
})
