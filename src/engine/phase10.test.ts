import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { startInterview, takeTurn, panelBalance } from './systems/interview'
import { noTerms } from './systems/contracts'
import { isProtected } from './systems/util'
import { migrate } from './save'
import { runCareer } from './sim/bot'
import { STAGES, emptyCareer, weeklyStages } from './systems/stages'
import { canStartVenture, ventureValue, venturesLedger } from './systems/ventures'
import { VENTURE_BY_ID } from './content/ventures'
import { TAX_BRACKETS, taxOn } from './systems/finance'
import { WAITING, emptyLife, resolveLifeDecision, weeklyLife } from './systems/lifeStories'
import { coGuestCandidates, debatePair } from './systems/industryEvents'
import { mayPost } from './systems/socialMedia'
import { runDelegation } from './systems/autopilot'
import { autoPauseReason, canSkip } from './systems/timeskip'
import type { GameState, Guest } from './types'

function fresh(seed = 101, listeners = 2_000): GameState {
  const base = randomPlayerInput(seed)
  const s = newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
  s.player.energy = 100
  s.finance.cash = 500_000
  setListeners(s, listeners)
  return s
}
function setListeners(s: GameState, n: number) {
  let left = n
  for (const seg of s.audience.segments) { const take = Math.min(seg.population, left); seg.listeners = take; left -= take }
  s.audience.totalListeners = s.audience.segments.reduce((a, x) => a + x.listeners, 0)
  weeklyStages(s)
  s.career.celebrate = null
}
const ordinary = (s: GameState, skip: string[] = []) => s.guests.find((g) => !isProtected(g) && mayPost(g) && !g.isLegendCircle && g.id !== s.endgame.legendGuestId && !skip.includes(g.id))!
function book(s: GameState, g: Guest, id = 'b10', extra: Record<string, unknown> = {}) {
  s.bookings.push({ id, guestId: g.id, week: s.week, feePaid: 0, agreedThemes: g.interests.slice(0, 1), conditions: [], status: 'scheduled', isLegend: false, terms: noTerms(), ...extra })
}

describe('2.0 Phase 10: career stages', () => {
  it('rise with listeners, never fall, and ask the UI to celebrate once', () => {
    const s = fresh(101, 500)
    expect(s.career.stage).toBe(0)
    for (const seg of s.audience.segments) seg.listeners = Math.min(seg.population, 20_000)
    s.audience.totalListeners = s.audience.segments.reduce((a, x) => a + x.listeners, 0)
    weeklyStages(s)
    expect(s.career.stage).toBeGreaterThanOrEqual(2)
    expect(s.career.celebrate).toBe(s.career.stage)
    expect(s.career.reached[1]).toBe(s.week)
    applyMut(s, { type: 'ackStage' })
    expect(s.career.celebrate).toBeNull()
    const reached = s.career.stage
    for (const seg of s.audience.segments) seg.listeners = 10
    s.audience.totalListeners = 100
    weeklyStages(s)
    expect(s.career.stage).toBe(reached)
    expect(STAGES.map((x) => x.min)).toEqual([0, 1_000, 10_000, 100_000, 500_000, 2_000_000])
  })
})

describe('2.0 Phase 10: business ventures', () => {
  it('are gated by stage and cash, cost a buy-in, and show up in the ledger', () => {
    const s = fresh(102, 2_000)
    expect(canStartVenture(s, 'video')).toMatch(/Unlocks/)
    setListeners(s, 15_000)
    expect(canStartVenture(s, 'video')).toBeNull()
    const cash = s.finance.cash
    expect(applyMut(s, { type: 'startVenture', id: 'video' }).ok).toBe(true)
    expect(s.finance.cash).toBe(cash - VENTURE_BY_ID.video.buyIn)
    expect(applyMut(s, { type: 'startVenture', id: 'video' }).ok).toBe(false)
    const inc: Record<string, number> = {}
    const exp: Record<string, number> = {}
    venturesLedger(s, inc, exp)
    expect(inc.ventures).toBeGreaterThan(0)
    expect(exp.ventures).toBe(VENTURE_BY_ID.video.weeklyCost)
  })
  it('need health 50 to expand, and sell for a value based on profit, investment and health', () => {
    const s = fresh(103, 15_000)
    applyMut(s, { type: 'startVenture', id: 'research' })
    const v = s.ventures[0]
    v.health = 40
    expect(applyMut(s, { type: 'upgradeVenture', id: 'research' }).ok).toBe(false)
    v.health = 80
    expect(applyMut(s, { type: 'upgradeVenture', id: 'research' }).ok).toBe(true)
    expect(v.level).toBe(2)
    const sick = { ...v, health: 10 }
    expect(ventureValue(sick)).toBeLessThan(ventureValue({ ...v, health: 90 }))
    const before = s.finance.cash
    const worth = ventureValue(v)
    applyMut(s, { type: 'sellVenture', id: 'research' })
    expect(s.ventures).toHaveLength(0)
    expect(s.finance.cash).toBe(before + worth)
  })
})

describe('2.0 Phase 10: late-game money', () => {
  it('taxes show profit progressively and leaves small profits alone', () => {
    expect(taxOn(1_000)).toBe(0)
    expect(taxOn(TAX_BRACKETS[0].upTo)).toBe(0)
    expect(taxOn(10_000)).toBe(Math.round(8_500 * 0.2))
    expect(taxOn(20_000)).toBe(Math.round(8_500 * 0.2 + 10_000 * 0.32))
  })
  it('investors need a major show, cap at 49%, and are paid after tax', () => {
    const s = fresh(104, 50_000)
    expect(applyMut(s, { type: 'raiseInvestment', pct: 0.1 }).ok).toBe(false)
    setListeners(s, 150_000)
    expect(applyMut(s, { type: 'raiseInvestment', pct: 0.2 }).ok).toBe(true)
    expect(applyMut(s, { type: 'raiseInvestment', pct: 0.2 }).ok).toBe(true)
    expect(applyMut(s, { type: 'raiseInvestment', pct: 0.1 }).ok).toBe(false)
    expect(s.finance.investorShare).toBe(0.4)
  })
  it('refinancing is once a year and only when the rate is better', () => {
    const s = fresh(105, 5_000)
    s.finance.debt = 50_000
    s.finance.loanRate = 0.2
    expect(applyMut(s, { type: 'refinance' }).ok).toBe(true)
    expect(s.finance.loanRate).toBeLessThan(0.2)
    s.finance.loanRate = 0.2
    expect(applyMut(s, { type: 'refinance' }).ok).toBe(false)
  })
})

describe('2.0 Phase 10: life storylines', () => {
  it('remember choices, schedule follow-ups and survive a save round trip', () => {
    const s = fresh(106)
    s.player.relationshipStability = 10
    const rng = new Rng(7)
    for (let i = 0; i < 400 && !s.life.active.length; i++) weeklyLife(s, rng)
    expect(s.life.active.length).toBeGreaterThan(0)
    const arc = s.life.active[0]
    expect(arc.nextWeek).toBe(WAITING)
    const copy = JSON.parse(JSON.stringify(s)) as GameState
    expect(copy.life.active[0].nextWeek).toBe(WAITING)
    const d = s.decisions.find((x) => x.templateId.startsWith(`life:${arc.id}:`))!
    resolveLifeDecision(s, d.templateId, d.options[d.options.length - 1].id)
    const still = s.life.active.find((a) => a.id === arc.id)
    if (still) { expect(still.choices).toHaveLength(1); expect(still.nextWeek).toBeGreaterThan(s.week) }
    else expect(s.life.done.some((x) => x.id === arc.id)).toBe(true)
  })
})

describe('2.0 Phase 10: panels and debates', () => {
  it('debates only ever pair fictional, unprotected guests from opposite sides', () => {
    const s = fresh(107, 40_000)
    const rng = new Rng(3)
    for (let i = 0; i < 30; i++) {
      const pair = debatePair(s, rng)
      if (!pair) continue
      for (const g of pair) { expect(mayPost(g)).toBe(true); expect(isProtected(g)).toBe(false) }
      const lean = pair.map((g) => g.politics.economic + g.politics.social)
      expect(Math.min(...lean)).toBeLessThan(-0.5)
      expect(Math.max(...lean)).toBeGreaterThan(0.5)
    }
  })
  it('a second guest needs stage 2, a guest who knows the show, and never joins the final interview', () => {
    const s = fresh(108, 5_000)
    const a = ordinary(s)
    const b = ordinary(s, [a.id])
    book(s, a)
    s.relationships[b.id] = { ...(s.relationships[b.id] ?? { targetId: b.id, respect: 0, friendship: 0, memories: [], lastContactWeek: null, invitationsSent: 0, lastInviteWeek: null, referralsGiven: 0 }), trust: 40 }
    expect(applyMut(s, { type: 'addCoGuest', bookingId: 'b10', guestId: b.id }).ok).toBe(false)
    setListeners(s, 15_000)
    expect(coGuestCandidates(s, s.bookings.find((x) => x.id === 'b10')!).some((x) => x.id === b.id)).toBe(true)
    expect(applyMut(s, { type: 'addCoGuest', bookingId: 'b10', guestId: b.id }).ok).toBe(true)
    book(s, b, 'leg', { isLegend: true })
    expect(applyMut(s, { type: 'addCoGuest', bookingId: 'leg', guestId: a.id }).ok).toBe(false)
  })
  it('sharing the floor beats ignoring a guest; clashing without moderating raises controversy', () => {
    const run = (mode: 'fair' | 'ignore' | 'clash') => {
      const s = fresh(109, 15_000)
      const a = ordinary(s)
      const b = ordinary(s, [a.id])
      book(s, a, 'p1', { coGuestIds: [b.id] })
      const sess = startInterview(s, 'p1')
      if (typeof sess === 'string') throw new Error(sess)
      expect(sess.panel?.guestIds).toEqual([a.id, b.id])
      const rng = new Rng(11)
      let i = 0
      while (!s.activeInterview?.ended && i++ < 20) {
        const p = s.activeInterview!.panel!
        if (mode === 'fair') { const low = p.airtime.indexOf(Math.min(...p.airtime)); if (low !== p.addressing) takeTurn(s, { kind: 'address', index: low }, rng) }
        if (mode === 'clash' && i % 2 === 0) { takeTurn(s, { kind: 'clash' }, rng); continue }
        takeTurn(s, { kind: 'question', category: 'friendly', text: 'What got you started?' }, rng)
      }
      return s.activeInterview!
    }
    const fair = run('fair')
    const ignore = run('ignore')
    const clash = run('clash')
    expect(panelBalance(fair.panel!)).toBeGreaterThan(panelBalance(ignore.panel!))
    expect(fair.metrics.credibility).toBeGreaterThan(ignore.metrics.credibility)
    expect(clash.metrics.controversy).toBeGreaterThan(fair.metrics.controversy)
  })
})

describe('2.0 Phase 10: delegation and multi-week play', () => {
  it('does nothing unless delegated, records routine bookings, and never the final interview', () => {
    const s = fresh(110, 5_000)
    s.config.playStyle = 'indepth'
    const a = ordinary(s)
    book(s, a)
    expect(runDelegation(s)).toEqual([])
    s.config.delegation = { routineEpisodes: true, social: false, sponsors: false, staff: false }
    const notes = runDelegation(s)
    expect(notes.join(' ')).toMatch(/producer/)
    expect(s.episodes.some((e) => e.guestId === a.id) || (s.held ?? []).some((h) => h.bookingId === 'b10')).toBe(true)
    const t = fresh(111, 5_000)
    t.config.playStyle = 'indepth'
    t.config.delegation = { routineEpisodes: true, social: false, sponsors: false, staff: false }
    book(t, ordinary(t), 'leg', { isLegend: true })
    runDelegation(t)
    expect(t.episodes).toHaveLength(0)
    expect(t.activeInterview).toBeNull()
  })
  it('skipping is gated by stage and pauses when something needs the player', () => {
    const s = fresh(112, 500)
    expect(canSkip(s, 4)).toMatch(/1,000/)
    setListeners(s, 2_000)
    expect(canSkip(s, 4)).toBeNull()
    expect(canSkip(s, 13)).toMatch(/10,000/)
    const after = JSON.parse(JSON.stringify(s)) as GameState
    expect(autoPauseReason(s, after)).toBeNull()
    after.decisions.push({ id: 'dx', templateId: 'press:x', title: 't', body: 'b', week: s.week, expiresWeek: s.week + 2, options: [{ id: 'a', label: 'a', hint: '' }] } as never)
    expect(autoPauseReason(s, after)).toMatch(/decision/)
  })
})

describe('2.0 Phase 10: saves and determinism', () => {
  it('v17 saves migrate with a stage that matches the audience and empty empire/life/events', () => {
    const s = fresh(113, 20_000) as unknown as Record<string, unknown>
    const old: Record<string, unknown> = { ...s, saveVersion: 17 }
    delete old.career; delete old.ventures; delete old.life; delete old.events
    const m = migrate(old)
    expect(m.career.stage).toBe(2)
    expect(m.ventures).toEqual([])
    expect(m.life).toEqual(emptyLife())
    expect(m.events).toEqual([])
    expect(emptyCareer(0).stage).toBe(0)
  })
  it('stays deterministic with ventures, life, events and panels in play', () => {
    const a = runCareer(1010, 'grinder', 'normal', 260).state
    const b = runCareer(1010, 'grinder', 'normal', 260).state
    expect(JSON.stringify([a.ventures, a.life, a.events, a.career, a.finance])).toBe(JSON.stringify([b.ventures, b.life, b.events, b.career, b.finance]))
  })
})
