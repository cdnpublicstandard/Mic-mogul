import { describe, expect, it } from 'vitest'
import { CAREER_TARGETS, careerDisplay, targetEpisodes, validateCareerTargets, type CareerTarget } from './content/careerTargets'
import { newGame, randomPlayerInput } from './systems/newGame'
import { evaluateLegendEpisode, finalRequirements, legendAccess, requestLegendBooking } from './systems/endgame'
import { weeklyArc } from './systems/legacy'
import { isProtected, rel } from './systems/util'
import { deserialize, serialize } from './save'
import { Rng } from './rng'
import { LEGEND } from './licensing'
import { runCareer } from './sim/bot'
import type { Episode, GameState } from './types'

const fresh = (t: CareerTarget, seed = 122) => { const b = randomPlayerInput(seed); return newGame({ seed, difficulty: t.level, careerTargetId: t.id, player: b.player, podcast: b.podcast }) }
const OWNER_REFERENCES = /Cuban|Ramsay|deGrasse|Tony Hawk|Rogan|Bill Murray|Michael Jordan|Banksy|Nicholson|Bob Dylan/i

/** A show that meets every bar except what a test removes. */
function fill(s: GameState, t: CareerTarget) {
  for (const seg of s.audience.segments) seg.listeners = seg.population
  s.audience.totalListeners = s.audience.segments.reduce((a, x) => a + x.listeners, 0)
  s.fame = 100
  for (const k of Object.keys(s.reputation) as (keyof typeof s.reputation)[]) s.reputation[k] = 100
  for (const k of Object.keys(s.traits) as (keyof typeof s.traits)[]) s.traits[k] = 100
  s.player.skills[t.skill] = 100
  s.productionQuality = 90
  s.timePlan.recording = 6
  for (const c of s.guests.filter((g) => g.isLegendCircle)) { rel(s, c.id).trust = 100; s.endgame.referralsFromCircle.push(c.id) }
  rel(s, s.endgame.legendGuestId).trust = 100
  const c = s.guests.find((g) => g.isLegendCircle)!
  for (let i = 0; i < t.episodes; i++) s.episodes.push({ id: `t${i}`, week: 0, guestId: c.id, themes: [t.themes[0]], metrics: { quality: 90, guestSatisfaction: 90, controversy: 5, credibility: 90, engagement: 80, entertainment: 80, information: 80, viral: 30 } } as Episode)
}

/** Lower reputation and fame until the access score is just over the bar. */
function marginal(s: GameState) {
  for (let v = 100; v > 0; v -= 2) {
    const before = { fame: s.fame, rep: { ...s.reputation } }
    s.fame = v
    for (const k of Object.keys(s.reputation) as (keyof typeof s.reputation)[]) s.reputation[k] = v
    const acc = legendAccess(s)
    if (!acc.eligible) { s.fame = before.fame; s.reputation = before.rep; return }
  }
}

describe('v3 careers: two levels, five targets each', () => {
  it('exactly five per level with valid themes and unique ids', () => {
    expect(validateCareerTargets()).toEqual([])
    expect(new Set(CAREER_TARGETS.map((t) => t.id)).size).toBe(10)
  })
  it('refuses a target from the other level', () => {
    const b = randomPlayerInput(1)
    expect(() => newGame({ seed: 1, difficulty: 'expert', careerTargetId: 'venture', player: b.player, podcast: b.podcast })).toThrow()
  })
  it('never ships an owner reference name in game content', () => {
    expect(JSON.stringify(CAREER_TARGETS)).not.toMatch(OWNER_REFERENCES)
    for (const t of CAREER_TARGETS) {
      const s = fresh(t)
      const legend = s.guests.find((g) => g.id === s.endgame.legendGuestId)!
      expect(legend.name).not.toMatch(OWNER_REFERENCES)
      expect(legend.isReal).toBe(false)
      expect(legend.persona).toBeUndefined()
      expect(careerDisplay(s).name).toBe(t.name)
    }
  })
  it('the classic career and the broadcast career keep the existing license path', () => {
    const b = randomPlayerInput(7)
    const classic = newGame({ seed: 7, difficulty: 'normal', player: b.player, podcast: b.podcast })
    expect(classic.config.careerTargetId).toBeUndefined()
    expect(careerDisplay(classic).name).toBe(LEGEND.fictionalName)
    const back = deserialize(serialize(classic))
    expect(back.config.careerTargetId).toBeUndefined()
    expect(back.config.difficulty).toBe('normal')
    const br = fresh(CAREER_TARGETS.find((t) => t.id === 'broadcast')!)
    expect(JSON.stringify(br.guests.filter((g) => g.isLegendCircle).map((g) => g.id))).toBe(JSON.stringify(newGame({ seed: 122, difficulty: 'beginner', ...randomPlayerInput(122) }).guests.filter((g) => g.isLegendCircle).map((g) => g.id)))
  })

  for (const t of CAREER_TARGETS) {
    it(`${t.id}: identity, network, money, gates, negotiation and victory; survives save and load`, () => {
      const s = fresh(t)
      const bgScale = s.finance.cash / (t.level === 'beginner' ? 5_000 : 500)
      expect(bgScale).toBeGreaterThanOrEqual(0.4); expect(bgScale).toBeLessThanOrEqual(6)
      const circle = s.guests.filter((g) => g.isLegendCircle)
      expect(circle.length).toBeGreaterThanOrEqual(6)
      if (t.id !== 'broadcast') expect(circle.every((g) => t.circle.includes(g.category) && !isProtected(g))).toBe(true)
      expect(legendAccess(s).eligible).toBe(false)
      expect(requestLegendBooking(s, { ...t.prefers, topics: [t.themes[0]] }, new Rng(4)).ok).toBe(false)
      const back = deserialize(serialize(s))
      expect(back.config.careerTargetId).toBe(t.id)
      expect(careerDisplay(back).name).toBe(t.name)
      fill(s, t)
      expect(targetEpisodes(s, t)).toBe(t.episodes)
      const acc = legendAccess(s)
      expect(acc.eligible).toBe(true)
      expect(acc.components.reduce((a, c) => a + c.weight, 0)).toBeCloseTo(1)
      // each gate matters: one episode short, or the skill too low, and the door shuts
      const last = s.episodes.pop()!
      expect(legendAccess(s).eligible).toBe(false)
      s.episodes.push(last)
      const sk = s.player.skills[t.skill]; s.player.skills[t.skill] = t.skillMin - 1
      expect(legendAccess(s).eligible).toBe(false)
      s.player.skills[t.skill] = sk
      expect(requestLegendBooking(s, { ...t.prefers, topics: t.themes.slice(0, 3) }, new Rng(4)).ok).toBe(true)
      expect(s.bookings.at(-1)?.guestId).toBe(s.endgame.legendGuestId)
      const lead = s.bookings.at(-1)!.week - s.week
      expect(lead).toBeGreaterThanOrEqual(t.leadWeeks[0]); expect(lead).toBeLessThanOrEqual(t.leadWeeks[1])
      const req = finalRequirements(s)
      const ep = { id: 'final', guestId: s.endgame.legendGuestId, themes: [t.themes[0]], isLegend: true, metrics: { guestSatisfaction: req.satisfaction, quality: req.quality } } as Episode
      evaluateLegendEpisode(s, { ...ep, guestId: 'g0' }, 'completed'); expect(s.status).toBe('active')
      evaluateLegendEpisode(s, { ...ep, themes: ['tax-policy'] }, 'completed'); expect(s.status).toBe('active')
      s.endgame.cooldownUntil = 0
      evaluateLegendEpisode(s, { ...ep, metrics: { ...ep.metrics, quality: req.quality - 1 } }, 'completed'); expect(s.status).toBe('active')
      evaluateLegendEpisode(s, ep, 'walkout'); expect(s.status).toBe('active')
      evaluateLegendEpisode(s, ep, 'completed'); expect(s.status).toBe('won')
      expect(s.outcome).toContain(t.name)
    })
  }

  it('targets ask for different things', () => {
    const sig = (t: CareerTarget) => `${t.focus}|${t.skill}|${t.prefers.location}${t.prefers.length}${t.prefers.editorial}|${t.themes[0]}`
    expect(new Set(CAREER_TARGETS.map(sig)).size).toBe(10)
    for (const l of ['beginner', 'expert'] as const) expect(new Set(CAREER_TARGETS.filter((t) => t.level === l).map((t) => t.focus)).size).toBeGreaterThanOrEqual(3)
    const exp = CAREER_TARGETS.filter((t) => t.level === 'expert'), beg = CAREER_TARGETS.filter((t) => t.level === 'beginner')
    expect(Math.min(...exp.map((t) => t.threshold))).toBeGreaterThan(Math.max(...beg.map((t) => t.threshold)))
  })
  it('the wrong terms make a request much harder', () => {
    const t = CAREER_TARGETS.find((x) => x.id === 'improv')!
    let right = 0, wrong = 0
    for (let i = 0; i < 40; i++) {
      const a = fresh(t, 300 + i); fill(a, t); marginal(a)
      if (requestLegendBooking(a, { ...t.prefers, topics: t.themes.slice(0, 3) }, new Rng(i)).ok) right++
      const b = fresh(t, 300 + i); fill(b, t); marginal(b)
      if (requestLegendBooking(b, { location: 'theirStudio', length: 'three', editorial: 'standard', topics: ['tax-policy'] }, new Rng(i)).ok) wrong++
    }
    expect(right).toBeGreaterThan(wrong)
  })
  it('story beats arrive as you build episodes in their field', () => {
    const t = CAREER_TARGETS.find((x) => x.id === 'cosmos')!
    const s = fresh(t)
    weeklyArc(s, new Rng(1))
    expect(s.flags['story-0']).toBeUndefined()
    const c = s.guests.find((g) => g.isLegendCircle)!
    s.episodes.push({ id: 'x', week: 0, guestId: c.id, themes: [t.themes[0]], metrics: { quality: 70 } } as Episode)
    weeklyArc(s, new Rng(1))
    expect(s.flags['story-0']).toBe(s.week)
    expect(s.news.some((n) => n.headline === t.story[0])).toBe(true)
  })
  it('a bot career on a target is deterministic and keeps its target', () => {
    const a = runCareer(41, 'balanced', 'expert', 120, undefined, 'songwriter').state
    const b = runCareer(41, 'balanced', 'expert', 120, undefined, 'songwriter').state
    expect(a.config.careerTargetId).toBe('songwriter')
    expect(JSON.stringify(a.stats.at(-1))).toBe(JSON.stringify(b.stats.at(-1)))
  })
})
