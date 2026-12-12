import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { applyMut, checkFailure } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { evaluateLegendEpisode } from './systems/endgame'
import { LEGACY_GOALS, legacyScore, resolveArcDecision, weeklyArc, weeklyLegacy } from './systems/legacy'
import { migrate } from './save'
import type { Episode, GameState } from './types'

function fresh(seed = 81): GameState {
  const base = randomPlayerInput(seed)
  return newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
}
function withListeners(s: GameState, n: number) {
  const tot = s.audience.segments.reduce((a, x) => a + x.population, 0)
  for (const seg of s.audience.segments) { seg.listeners = (seg.population / tot) * n; seg.loyal = seg.listeners * 0.5 }
  s.audience.totalListeners = n
}
function legendEp(s: GameState, sat: number, q: number): Episode {
  return { id: 'e-test', week: s.week, title: 'The Legend', guestId: s.endgame.legendGuestId, themes: [], isLegend: true, metrics: { guestSatisfaction: sat, quality: q } } as unknown as Episode
}
function win(s: GameState) {
  evaluateLegendEpisode(s, legendEp(s, 95, 95), 'completed')
  expect(s.status).toBe('won')
}

describe('Legend arc', () => {
  it('the Legend notices a big enough show once, then may invite you on as a guest', () => {
    const s = fresh()
    weeklyArc(s, new Rng(1))
    expect(s.endgame.arc.noticedWeek).toBeNull()
    withListeners(s, 150_000)
    s.fame = 60
    for (const k of Object.keys(s.reputation) as (keyof typeof s.reputation)[]) s.reputation[k] = 90
    for (const k of Object.keys(s.traits) as (keyof typeof s.traits)[]) s.traits[k] = 90
    for (let i = 0; i < 8; i++) s.episodes.push({ ...legendEp(s, 90, 90), id: `e${i}`, isLegend: false, guestId: s.guests[i].id } as Episode)
    weeklyArc(s, new Rng(1))
    expect(s.endgame.arc.noticedWeek).toBe(s.week)
    const rng = new Rng(2)
    s.week += 8
    for (let i = 0; i < 200 && !s.decisions.some((d) => d.templateId === 'endgame:guestspot'); i++) weeklyArc(s, rng)
    const d = s.decisions.find((x) => x.templateId === 'endgame:guestspot')
    expect(d).toBeDefined()
    const trust0 = s.relationships[s.endgame.legendGuestId]?.trust ?? 0
    s.player.skills.charisma = s.player.skills.humour = s.player.skills.storytelling = 95
    s.player.energy = 100
    applyMut(s, { type: 'resolveDecision', decisionId: d!.id, optionId: 'accept' })
    expect(s.endgame.arc.guestSpotResult).toBe('great')
    expect(s.relationships[s.endgame.legendGuestId].trust).toBeGreaterThan(trust0)
    expect(s.status).toBe('active') // a guest spot never wins
  })

  it('declining is harmless and final', () => {
    const s = fresh()
    const t0 = s.relationships[s.endgame.legendGuestId]?.trust ?? 0
    resolveArcDecision(s, 'decline', new Rng(1))
    expect(s.endgame.arc.guestSpotResult).toBe('declined')
    expect(s.relationships[s.endgame.legendGuestId]?.trust ?? 0).toBe(t0)
  })
})

describe('post-victory sandbox', () => {
  it('continue is only available after a win; the deadline no longer applies; setbacks retire you as a winner', () => {
    const s = fresh()
    expect(applyMut(s, { type: 'continueAfterVictory' }).ok).toBe(false)
    win(s)
    expect(applyMut(s, { type: 'continueAfterVictory' }).ok).toBe(true)
    expect(s.status).toBe('active')
    expect(s.config.careerLimitYears).toBeNull()
    expect(applyMut(s, { type: 'continueAfterVictory' }).ok).toBe(false)
    s.finance.weeksInsolvent = 999
    checkFailure(s)
    expect(s.status).toBe('won')
    expect(s.outcome).toMatch(/After your victory/)
    expect(s.postVictory!.retiredWeek).toBe(s.week)
  })

  it('legacy goals are recorded once; a second great Legend interview is a return visit, not a new victory', () => {
    const s = fresh()
    win(s)
    applyMut(s, { type: 'continueAfterVictory' })
    withListeners(s, 2_100_000)
    weeklyLegacy(s)
    expect(s.postVictory!.legacy['two-million']).toBe(s.week)
    const wk = s.week
    s.week += 3
    weeklyLegacy(s)
    expect(s.postVictory!.legacy['two-million']).toBe(wk)
    evaluateLegendEpisode(s, legendEp(s, 95, 95), 'completed')
    expect(s.status).toBe('active')
    expect(s.postVictory!.legacy['return-visit']).toBe(s.week)
    expect(applyMut(s, { type: 'retire' }).ok).toBe(true)
    expect(s.status).toBe('won')
    const L = legacyScore(s)
    expect(L.total).toBeGreaterThan(0)
    expect(L.total).toBeLessThanOrEqual(1000)
    expect(LEGACY_GOALS.length).toBeGreaterThanOrEqual(8)
  })

  it('retire is refused before victory, and version-6 saves migrate', () => {
    const s = fresh()
    expect(applyMut(s, { type: 'retire' }).ok).toBe(false)
    const old = JSON.parse(JSON.stringify(s)) as Record<string, unknown>
    old.saveVersion = 6
    delete old.postVictory
    delete (old.endgame as Record<string, unknown>).arc
    const m = migrate(old)
    expect(m.postVictory).toBeNull()
    expect(m.endgame.arc.noticedWeek).toBeNull()
  })
})
