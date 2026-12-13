import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { startInterview } from './systems/interview'
import { evaluateLegendEpisode, legendAccess } from './systems/endgame'
import { prepareBooking } from './systems/prep'
import { rel } from './systems/util'
import { migrate } from './save'
import { runCareer } from './sim/bot'
import { emptyRoad, legendMomentFor, legendRoad, momentPending, pitchBonus, resolvePitch, weeklyRoad } from './systems/legendRoad'
import type { Episode, GameState } from './types'

function fresh(seed = 211): GameState {
  const b = randomPlayerInput(seed)
  const s = newGame({ seed, difficulty: 'normal', player: b.player, podcast: b.podcast })
  s.player.energy = 100
  return s
}
/** A show that clears every access gate. */
function strong(s: GameState) {
  for (const seg of s.audience.segments) seg.listeners = seg.population
  s.audience.totalListeners = s.audience.segments.reduce((a, x) => a + x.listeners, 0)
  s.fame = 100
  for (const k of Object.keys(s.reputation) as (keyof typeof s.reputation)[]) s.reputation[k] = 100
  for (const k of Object.keys(s.traits) as (keyof typeof s.traits)[]) s.traits[k] = 100
  s.productionQuality = 90
  s.timePlan.recording = 6
  for (const c of s.guests.filter((g) => g.isLegendCircle)) { rel(s, c.id).trust = 100; s.endgame.referralsFromCircle.push(c.id) }
  const c = s.guests.find((g) => g.isLegendCircle)!
  for (let i = 0; i < 12; i++) s.episodes.push({ id: `t${i}`, number: i + 1, week: 0, title: `Strong episode ${i}`, guestId: c.id, themes: c.interests.slice(0, 1), isLegend: false, metrics: { quality: 90, guestSatisfaction: 90, controversy: 5, credibility: 90, engagement: 80, entertainment: 80, information: 80, viral: 30 } } as Episode)
}
function bookLegend(s: GameState) {
  const legend = s.guests.find((g) => g.id === s.endgame.legendGuestId)!
  s.bookings.push({ id: 'L1', guestId: legend.id, week: s.week, feePaid: 0, agreedThemes: legend.interests.slice(0, 2), conditions: [], status: 'scheduled', isLegend: true })
  s.endgame.bookingId = 'L1'
}

describe('2.0 Phase 11: the road to the final interview', () => {
  it('has twelve steps that follow the career', () => {
    const s = fresh()
    const steps = legendRoad(s)
    expect(steps.map((x) => x.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(steps.filter((x) => x.done)).toHaveLength(0)
    strong(s)
    s.endgame.arc.noticedWeek = 0
    const after = legendRoad(s)
    for (const n of [1, 2, 3, 4, 5, 6]) expect(after[n - 1].done).toBe(true)
    expect(after[6].done).toBe(false)
  })
  it('a pitch meeting arrives only when eligible; leading with a real strength can beat a rival', () => {
    const s = fresh(212)
    for (let i = 0; i < 40; i++) weeklyRoad(s, new Rng(i))
    expect(s.decisions.some((d) => d.templateId === 'endgame:pitch')).toBe(false)
    strong(s)
    expect(legendAccess(s).eligible).toBe(true)
    for (let i = 0; i < 40 && !s.decisions.some((d) => d.templateId === 'endgame:pitch'); i++) weeklyRoad(s, new Rng(i))
    expect(s.decisions.some((d) => d.templateId === 'endgame:pitch')).toBe(true)
    resolvePitch(s, 'reach', new Rng(1))
    expect(s.endgame.road!.pitch).toBe('won')
    expect(pitchBonus(s)).toBeGreaterThan(0)
    const t = fresh(213)
    t.endgame.road = { ...emptyRoad(), rivalId: t.competitors[0].id }
    resolvePitch(t, 'pass', new Rng(1))
    expect(t.endgame.road.pitch).toBe('lost')
    expect(pitchBonus(t)).toBeLessThan(0)
  })
  it('the final interview starts from your history and pauses for one question about you', () => {
    const s = fresh(214)
    strong(s)
    s.endgame.arc.guestSpotResult = 'great'
    bookLegend(s)
    const sess = startInterview(s, 'L1')
    if (typeof sess === 'string') throw new Error(sess)
    expect(sess.opener).toContain(s.podcast.name)
    expect(sess.opener).not.toMatch(/[“"][^”"]*[”"] says/)
    expect(sess.startNotes!.join(' ')).toMatch(/vouched|guest appearance/)
    expect(sess.moment).toBeDefined()
    expect(sess.maxRounds).toBe(10)
    const rng = new Rng(5)
    let guard = 0
    while (!momentPending(sess) && guard++ < 20) applyMut(s, { type: 'turn', action: { kind: 'question', category: 'friendly', text: 'Tell me about it.' } })
    expect(momentPending(s.activeInterview!)).toBe(true)
    const rounds = s.activeInterview!.round
    applyMut(s, { type: 'turn', action: { kind: 'question', category: 'personal', text: 'And then?' } })
    expect(s.activeInterview!.round).toBe(rounds)
    void rng
  })
  it('answering honestly beats deflecting', () => {
    const sat = (answer: 'honest' | 'deflect') => {
      const s = fresh(215)
      strong(s)
      bookLegend(s)
      startInterview(s, 'L1')
      s.activeInterview!.round = s.activeInterview!.moment!.round
      const before = s.activeInterview!.metrics.guestSatisfaction
      applyMut(s, { type: 'turn', action: { kind: 'legendAnswer', answer } })
      expect(momentPending(s.activeInterview!)).toBe(false)
      return s.activeInterview!.metrics.guestSatisfaction - before
    }
    expect(sat('honest')).toBeGreaterThan(0)
    expect(sat('deflect')).toBeLessThan(0)
  })
  it('the question comes from your record, and political lean is treated the same on both sides', () => {
    const s = fresh(216)
    s.crises.push({ id: 'c1', title: 'A wrong claim about a bakery', truth: 'verified', status: 'resolved', responses: ['apologize'] } as never)
    expect(legendMomentFor(s).kind).toBe('mistake')
    const a = fresh(217)
    const b = fresh(217)
    const axes = Object.keys(a.publicPolitics) as (keyof typeof a.publicPolitics)[]
    for (const k of axes) { a.publicPolitics[k] = 0.6; b.publicPolitics[k] = -0.6 }
    expect(legendMomentFor(a)).toEqual(legendMomentFor(b))
    expect(legendMomentFor(a).kind).toBe('lean')
  })
  it('allows four preparation sessions for the final interview and two for others', () => {
    const s = fresh(218)
    bookLegend(s)
    for (const f of ['background', 'opposition', 'facts', 'rapport'] as const) { s.player.energy = 100; expect(prepareBooking(s, 'L1', f)).toBeNull() }
    const g = s.guests.find((x) => !x.isLegendCircle && x.id !== s.endgame.legendGuestId)!
    s.bookings.push({ id: 'b2', guestId: g.id, week: s.week, feePaid: 0, agreedThemes: [], conditions: [], status: 'scheduled', isLegend: false })
    expect(prepareBooking(s, 'b2', 'background')).toBeNull()
    expect(prepareBooking(s, 'b2', 'facts')).toBeNull()
    expect(prepareBooking(s, 'b2', 'rapport')).toMatch(/At most 2/)
  })
  it('publishing records and applies the consequences, for a win and for a miss', () => {
    const win = fresh(219)
    strong(win)
    const rep = win.reputation.podcastIndustry = 50
    evaluateLegendEpisode(win, { id: 'e', week: 0, title: 'x', guestId: win.endgame.legendGuestId, isLegend: true, themes: [], metrics: { guestSatisfaction: 99, quality: 99 } } as never, 'completed')
    expect(win.status).toBe('won')
    expect(win.endgame.road!.epilogue.length).toBeGreaterThan(2)
    expect(win.reputation.podcastIndustry).toBeGreaterThan(rep)
    expect(legendRoad(win)[11].done).toBe(true)
    const miss = fresh(220)
    evaluateLegendEpisode(miss, { id: 'e', week: 0, title: 'x', guestId: miss.endgame.legendGuestId, isLegend: true, themes: [], metrics: { guestSatisfaction: 20, quality: 20 } } as never, 'completed')
    expect(miss.status).toBe('active')
    expect(miss.endgame.road!.epilogue[0]).toMatch(/didn’t land/)
  })
  it('v18 saves gain an empty road; careers stay deterministic', () => {
    const s = fresh(221) as unknown as { endgame: Record<string, unknown> } & Record<string, unknown>
    const old = { ...s, saveVersion: 18, endgame: { ...s.endgame } }
    delete old.endgame.road
    expect(migrate(old).endgame.road).toEqual(emptyRoad())
    const a = runCareer(2121, 'networker', 'beginner', 400).state
    const b = runCareer(2121, 'networker', 'beginner', 400).state
    expect(JSON.stringify([a.endgame, a.status, a.week])).toBe(JSON.stringify([b.endgame, b.status, b.week]))
  })
})
