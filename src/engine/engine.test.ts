import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { apply, applyMut, checkFailure } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { deserialize, serialize, validateState } from './save'
import { bookingFactors, inviteGuest } from './systems/booking'
import { classifyQuestion, startInterview, takeTurn, finalizeMetrics } from './systems/interview'
import { evaluateLegendEpisode, legendAccess } from './systems/endgame'
import { openCrisis, respondToCrisis } from './systems/crisis'
import { applyEpisode } from './systems/audience'
import { runCareer } from './sim/bot'
import { THEMES } from './content/themes'
import { CATEGORIES } from './content/categories'
import { BACKGROUNDS } from './content/backgrounds'
import { SEGMENT_TEMPLATES } from './content/segments'
import { SPONSORS, EQUIPMENT } from './content/economy'
import { ACHIEVEMENTS } from './systems/achievements'
import { HISTORY_TEMPLATES, WORLD_EVENTS, DECISIONS } from './content/events'
import { COMPETITOR_CAP } from './systems/competitors'
import { politicalDistance, guestById, playerRank } from './systems/util'
import { episodeSlant } from './systems/episodes'
import { POLITICAL_AXES, type Episode, type GameState } from './types'

function fresh(seed = 7, difficulty: GameState['config']['difficulty'] = 'normal'): GameState {
  const base = randomPlayerInput(seed)
  return newGame({ seed, difficulty, player: base.player, podcast: base.podcast })
}

describe('content targets (first substantial release)', () => {
  const g = fresh()
  it('has at least 500 fictional guests, none real', () => {
    expect(g.guests.length).toBeGreaterThanOrEqual(500)
    expect(g.guests.every((x) => x.isReal === false)).toBe(true)
    expect(new Set(g.guests.map((x) => x.name)).size).toBe(g.guests.length)
  })
  it('has 100 simulated competitors labelled as simulated', () => {
    expect(g.competitors.length).toBeGreaterThanOrEqual(100)
    expect(g.competitors.every((c) => c.dataKind === 'simulated')).toBe(true)
  })
  it('meets category, theme, background, segment, sponsor, equipment and achievement minimums', () => {
    expect(CATEGORIES.length).toBeGreaterThanOrEqual(20)
    expect(THEMES.length).toBeGreaterThanOrEqual(100)
    expect(BACKGROUNDS.length).toBeGreaterThanOrEqual(20)
    expect(SEGMENT_TEMPLATES.length).toBeGreaterThanOrEqual(20)
    expect(SPONSORS.length).toBeGreaterThanOrEqual(50)
    expect(EQUIPMENT.length).toBeGreaterThanOrEqual(50)
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(30)
  })
  it('reports the career-event count honestly', () => {
    const n = HISTORY_TEMPLATES.length + WORLD_EVENTS.length + DECISIONS.length
    expect(n).toBeGreaterThanOrEqual(200)
    expect(new Set([...HISTORY_TEMPLATES, ...WORLD_EVENTS, ...DECISIONS].map((e) => e.id)).size).toBe(n)
  })
  it('theme ids referenced by events and guests exist', () => {
    const ids = new Set(THEMES.map((t) => t.id))
    for (const e of WORLD_EVENTS) for (const t of e.boostThemes) expect(ids.has(t), `${e.id}:${t}`).toBe(true)
    for (const x of g.guests) for (const t of x.interests) expect(ids.has(t)).toBe(true)
  })
})

describe('determinism & reproducibility', () => {
  it('Rng is reproducible from its seed and state', () => {
    const a = new Rng(123)
    const b = new Rng(123)
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next())
  })
  it('new games with the same seed generate the same world', () => {
    const a = fresh(99)
    const b = fresh(99)
    expect(a.guests.map((g) => g.name)).toEqual(b.guests.map((g) => g.name))
    expect(a.competitors.map((c) => c.listeners)).toEqual(b.competitors.map((c) => c.listeners))
    expect(a.history).toEqual(b.history)
  })
  it('identical seeds and decisions reproduce an identical multi-year career', () => {
    const a = runCareer(321, 'balanced', 'normal', 156).result
    const b = runCareer(321, 'balanced', 'normal', 156).result
    expect(a).toEqual(b)
  })
  it('different seeds produce different careers', () => {
    const a = runCareer(1, 'balanced', 'normal', 104).result
    const b = runCareer(2, 'balanced', 'normal', 104).result
    expect(a.finalListeners === b.finalListeners && a.finalCash === b.finalCash).toBe(false)
  })
})

describe('saves', () => {
  it('round-trips through serialize/deserialize and continues identically', () => {
    const g = fresh(5)
    for (let i = 0; i < 6; i++) applyMut(g, { type: 'advanceWeek' })
    const copy = deserialize(serialize(g))
    expect(copy).toEqual(g)
    applyMut(g, { type: 'advanceWeek' })
    applyMut(copy, { type: 'advanceWeek' })
    expect(copy).toEqual(g)
  })
  it('rejects malformed or foreign files', () => {
    expect(() => deserialize('not json')).toThrow()
    expect(() => deserialize('{"format":"other"}')).toThrow()
    expect(validateState({})).not.toBeNull()
    const g = fresh()
    const bad = JSON.parse(serialize(g))
    bad.state.finance.cash = 'lots'
    expect(() => deserialize(JSON.stringify(bad))).toThrow()
    const future = JSON.parse(serialize(g))
    future.state.saveVersion = 999
    expect(() => deserialize(JSON.stringify(future))).toThrow(/newer/)
  })
  it('apply() never mutates the previous state', () => {
    const g = fresh()
    const snap = JSON.stringify(g)
    apply(g, { type: 'advanceWeek' })
    expect(JSON.stringify(g)).toBe(snap)
  })
})

describe('finances', () => {
  it('ledger totals account exactly for the weekly change in cash (before auto-borrowing)', () => {
    const g = fresh(11)
    g.finance.cash = 50_000
    for (let i = 0; i < 10; i++) {
      const before = g.finance.cash
      applyMut(g, { type: 'advanceWeek' })
      const row = g.finance.weeklyLedger[g.finance.weeklyLedger.length - 1]
      const net = Object.values(row.income).reduce((s, v) => s + v, 0) - Object.values(row.expenses).reduce((s, v) => s + v, 0)
      expect(Math.round(g.finance.cash - before)).toBe(Math.round(net))
    }
  })
  it('borrowing is capped by the credit limit (no infinite money)', () => {
    const g = fresh()
    const r = applyMut(g, { type: 'borrow', amount: 10_000_000 })
    expect(r.ok).toBe(false)
    expect(g.finance.debt).toBe(0)
  })
  it('sustained insolvency ends the career in bankruptcy', () => {
    const g = fresh()
    g.finance.cash = -1_000_000
    g.finance.creditLimit = 0
    for (let i = 0; i < 12 && g.status === 'active'; i++) applyMut(g, { type: 'advanceWeek' })
    expect(g.status).toBe('lost')
    expect(g.outcome).toMatch(/Bankruptcy/)
  })
})

describe('guest booking', () => {
  it('very famous guests decline a brand-new show, with explanations', () => {
    const g = fresh()
    const star = g.guests.filter((x) => x.id !== 'legend').sort((a, b) => b.fame - a.fame)[0]
    const res = inviteGuest(g, { guestId: star.id, themes: star.interests.slice(0, 1), fee: Math.min(star.appearanceCost, g.finance.cash) }, new Rng(1))
    expect(res.outcome === 'declined' || res.outcome === 'needsInfo').toBe(true)
    expect(res.factors.some((f) => f.label.includes('audience'))).toBe(true)
  })
  it('repeated invitations are penalised (anti-spam)', () => {
    const g = fresh()
    const x = g.guests.find((q) => q.fame > 30 && q.fame < 50)!
    const input = { guestId: x.id, themes: x.interests.slice(0, 1), fee: 0 }
    const first = bookingFactors(g, x, input).reduce((s, f) => s + f.impact, 0)
    inviteGuest(g, input, new Rng(2))
    g.bookings = []
    const second = bookingFactors(g, x, input).reduce((s, f) => s + f.impact, 0)
    expect(second).toBeLessThan(first - 10)
  })
  it('the Legend cannot be booked through the normal directory', () => {
    const g = fresh()
    const res = inviteGuest(g, { guestId: 'legend', themes: [], fee: 0 }, new Rng(3))
    expect(res.outcome).toBe('declined')
  })
})

describe('relationships & interviews', () => {
  function bookAndRecord(g: GameState, guestId: string) {
    g.bookings.push({ id: 'bt', guestId, week: g.week, feePaid: 0, agreedThemes: guestById(g, guestId)!.interests.slice(0, 1), conditions: [], status: 'scheduled', isLegend: false })
    const r = applyMut(g, { type: 'startInterview', bookingId: 'bt' })
    expect(r.ok, r.message ?? '').toBe(true)
  }
  it('an interview changes the guest relationship and is remembered', () => {
    const g = fresh(21)
    const x = g.guests.find((q) => q.fame < 30)!
    bookAndRecord(g, x.id)
    for (let i = 0; i < 7; i++) applyMut(g, { type: 'turn', action: { kind: 'question', category: 'friendly', text: 'hi' } })
    applyMut(g, { type: 'publish', options: { title: 't', editLevel: 'light', headlineStyle: 'descriptive', clips: 0, cutControversy: false } })
    expect(g.relationships[x.id].memories.length).toBeGreaterThan(0)
    expect(guestById(g, x.id)!.timesOnPlayerShow).toBe(1)
    expect(g.episodes).toHaveLength(1)
  })
  it('hostile questioning of a debate-averse guest can cause a walkout', () => {
    const g = fresh(22)
    const x = g.guests.find((q) => q.debateAppetite < 0.2 && q.riskTolerance < 0.4)!
    g.bookings.push({ id: 'bw', guestId: x.id, week: 0, feePaid: 0, agreedThemes: [], conditions: [], status: 'scheduled', isLegend: false })
    startInterview(g, 'bw')
    const rng = new Rng(4)
    for (let i = 0; i < 7 && !g.activeInterview!.ended; i++) takeTurn(g, { kind: 'question', category: 'adversarial', text: 'liar' }, rng)
    expect(g.activeInterview!.ended).toBe('walkout')
    expect(g.activeInterview!.metrics.guestSatisfaction).toBeLessThan(40)
  })
  it('custom questions are classified deterministically and bounded', () => {
    expect(classifyQuestion('What does the evidence say about this study?').category).toBe('evidence')
    expect(classifyQuestion('Why should anyone believe a liar like you?').category).toBe('adversarial')
    const long = classifyQuestion('what '.repeat(500))
    expect(long.quality).toBeLessThanOrEqual(80)
  })
})

describe('audience simulation bounds', () => {
  it('listeners never go negative or exceed segment populations, even after extreme episodes', () => {
    const g = fresh(31)
    const rng = new Rng(5)
    const ep = (q: number, contro: number): Episode => ({ id: 'x', number: 1, week: 0, title: 'x', guestId: null, themes: ['ai'], metrics: { guestSatisfaction: 0, engagement: q, credibility: q, entertainment: q, information: q, viral: 100, controversy: contro, quality: q }, editLevel: 'tight', headlineStyle: 'sensational', clips: 6, downloads: 0, newListeners: 0, lostListeners: 0, revenue: 0, slant: episodeSlant(g, null, ['ai']), isLegend: false, summary: '' })
    for (let i = 0; i < 300; i++) applyEpisode(g, ep(i % 2 ? 100 : 0, i % 3 ? 100 : 0), rng)
    for (const s of g.audience.segments) {
      expect(s.listeners).toBeGreaterThanOrEqual(0)
      expect(s.listeners).toBeLessThanOrEqual(s.population)
      expect(s.loyal).toBeLessThanOrEqual(s.listeners + 1e-6)
    }
  })
  it('the same episode is received differently by different segments', () => {
    const g = fresh(32)
    g.audience.segments.forEach((s) => (s.listeners = 1000))
    const before = g.audience.segments.map((s) => s.listeners)
    const ep: Episode = { id: 'y', number: 1, week: 0, title: 'y', guestId: null, themes: ['immigration'], metrics: { guestSatisfaction: 0, engagement: 50, credibility: 40, entertainment: 50, information: 40, viral: 30, controversy: 90, quality: 50 }, editLevel: 'light', headlineStyle: 'sensational', clips: 0, downloads: 0, newListeners: 0, lostListeners: 0, revenue: 0, slant: episodeSlant(g, null, ['immigration']), isLegend: false, summary: '' }
    applyEpisode(g, ep, new Rng(6))
    const deltas = g.audience.segments.map((s, i) => s.listeners - before[i])
    expect(Math.max(...deltas) - Math.min(...deltas)).toBeGreaterThan(5)
  })
})

describe('competitors', () => {
  it('evolve independently each week and stay bounded', () => {
    const g = fresh(41)
    const start = g.competitors.map((c) => c.listeners)
    for (let i = 0; i < 260; i++) applyMut(g, { type: 'advanceWeek' })
    expect(g.competitors.map((c) => c.listeners)).not.toEqual(start)
    for (const c of g.competitors) {
      expect(c.listeners).toBeGreaterThanOrEqual(0)
      if (!c.isLegendShow) expect(c.listeners).toBeLessThanOrEqual(COMPETITOR_CAP)
    }
  })
})

describe('political neutrality', () => {
  it('booking politics term is symmetric: mirroring both host and guest politics gives the same score', () => {
    const g = fresh(51)
    g.politicsSamples = 10
    const x = g.guests[42]
    const base = bookingFactors(g, x, { guestId: x.id, themes: [], fee: 0 })
    const m = structuredClone(g)
    for (const a of POLITICAL_AXES) { m.publicPolitics[a] = -m.publicPolitics[a]; for (const q of m.guests) q.politics[a] = -q.politics[a] }
    const xm = m.guests[42]
    const mirrored = bookingFactors(m, xm, { guestId: xm.id, themes: [], fee: 0 })
    const pol = (fs: typeof base) => fs.filter((f) => /ideolog|tone|challenging/i.test(f.label)).reduce((s, f) => s + f.impact, 0)
    expect(pol(mirrored)).toBe(pol(base))
    expect(politicalDistance(g.publicPolitics, x.politics)).toBeCloseTo(politicalDistance(m.publicPolitics, xm.politics))
  })
  it('audience segment pool is ideologically balanced (no built-in advantage)', () => {
    let econ = 0
    let social = 0
    let total = 0
    for (const s of SEGMENT_TEMPLATES) { econ += (s.politics.economic ?? 0) * s.population; social += (s.politics.social ?? 0) * s.population; total += s.population }
    expect(Math.abs(econ / total)).toBeLessThan(0.08)
    expect(Math.abs(social / total)).toBeLessThan(0.08)
  })
})

describe('crises', () => {
  it('apologizing for a verified story resolves it; disputing it makes it worse', () => {
    const a = fresh(61)
    const c1 = openCrisis(a, 'Test', 'desc', 50, 'verified', null)
    respondToCrisis(a, c1.id, 'apologize', new Rng(1))
    expect(a.crises[0].status).toBe('resolved')
    const b = fresh(61)
    const c2 = openCrisis(b, 'Test', 'desc', 50, 'verified', null)
    respondToCrisis(b, c2.id, 'dispute', new Rng(1))
    expect(b.crises[0].severity).toBeGreaterThan(50)
  })
  it('investigating then publishing evidence defeats a fabricated story', () => {
    const g = fresh(62)
    g.finance.cash = 10_000
    const c = openCrisis(g, 'Fake', 'desc', 60, 'fabricated', null)
    respondToCrisis(g, c.id, 'investigate', new Rng(1))
    expect(g.crises[0].truthKnown).toBe(true)
    respondToCrisis(g, c.id, 'evidence', new Rng(1))
    expect(g.crises[0].status).toBe('resolved')
  })
})

describe('victory & failure conditions', () => {
  it('a new career is not eligible for the Legend', () => {
    expect(legendAccess(fresh()).eligible).toBe(false)
  })
  it('being #1 or rich is not victory', () => {
    const g = fresh(71)
    g.audience.segments.forEach((s) => (s.listeners = s.population * 0.6))
    g.audience.totalListeners = g.audience.segments.reduce((s, x) => s + x.listeners, 0)
    g.finance.cash = 1e9
    applyMut(g, { type: 'advanceWeek' })
    expect(playerRank(g)).toBe(1)
    expect(g.status).toBe('active')
  })
  function legendEp(g: GameState, sat: number, q: number): Episode {
    return { id: 'L', number: 1, week: g.week, title: 'L', guestId: 'legend', themes: [], metrics: { guestSatisfaction: sat, engagement: 80, credibility: 80, entertainment: 80, information: 80, viral: 50, controversy: 10, quality: q }, editLevel: 'light', headlineStyle: 'descriptive', clips: 0, downloads: 0, newListeners: 0, lostListeners: 0, revenue: 0, slant: g.publicPolitics, isLegend: true, summary: '' }
  }
  it('a completed, successful, published Legend interview wins', () => {
    const g = fresh(72)
    evaluateLegendEpisode(g, legendEp(g, 85, 85), 'completed')
    expect(g.status).toBe('won')
  })
  it('a poor or walked-out Legend interview does not win, but allows recovery later', () => {
    const g = fresh(73)
    evaluateLegendEpisode(g, legendEp(g, 30, 40), 'completed')
    expect(g.status).toBe('active')
    expect(g.endgame.cooldownUntil).toBeGreaterThan(g.week)
    const h = fresh(74)
    evaluateLegendEpisode(h, legendEp(h, 90, 90), 'walkout')
    expect(h.status).toBe('active')
  })
  it('the career deadline ends a career', () => {
    const g = fresh(75)
    g.config.careerLimitYears = 1
    g.week = 52
    checkFailure(g)
    expect(g.status).toBe('lost')
  })
  it('interview metrics finalize within bounds', () => {
    const g = fresh(76)
    g.bookings.push({ id: 'bb', guestId: g.guests[3].id, week: 0, feePaid: 0, agreedThemes: [], conditions: [], status: 'scheduled', isLegend: false })
    const s = startInterview(g, 'bb')
    if (typeof s === 'string') throw new Error(s)
    s.metrics.engagement = 500
    finalizeMetrics(g, s)
    expect(s.metrics.quality).toBeLessThanOrEqual(100)
  })
})
