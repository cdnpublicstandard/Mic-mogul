import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { newGame, randomPlayerInput } from './systems/newGame'
import { generateTies, resolveSocialDecision, STANCE_ISSUES, tieBookingFactors, tieKey, viewpointDiversity } from './systems/social'
import { bookingFactors } from './systems/booking'
import { migrate } from './save'
import { guestById } from './systems/util'
import { SAVE_VERSION, type Episode, type GameState } from './types'

function fresh(seed = 11): GameState {
  const base = randomPlayerInput(seed)
  return newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
}

function fakeEpisode(state: GameState, guestId: string, sat: number, controversy = 10): Episode {
  return {
    id: `e-test-${guestId}`, number: state.episodes.length + 1, week: state.week, title: 't', guestId, themes: [],
    metrics: { quality: 60, guestSatisfaction: sat, controversy, viral: 10, credibility: 60, engagement: 50, entertainment: 50, information: 50 },
    editLevel: 'light', headlineStyle: 'descriptive', clips: 0, downloads: 0, newListeners: 0, lostListeners: 0, revenue: 0,
    slant: { ...state.publicPolitics }, isLegend: false, summary: '',
  }
}

describe('guest ties (feuds & alliances)', () => {
  it('are generated deterministically per seed, with both kinds present, never involving the Legend', () => {
    const a = fresh(11), b = fresh(11)
    expect(a.ties).toEqual(b.ties)
    expect(a.ties.some((t) => t.kind === 'feud')).toBe(true)
    expect(a.ties.some((t) => t.kind === 'alliance')).toBe(true)
    expect(a.ties.every((t) => t.a !== 'legend' && t.b !== 'legend')).toBe(true)
    expect(new Set(a.ties.map((t) => tieKey(t.a, t.b))).size).toBe(a.ties.length)
  })

  it('hosting someone’s public rival makes a debate-averse guest harder to book', () => {
    const s = fresh(11)
    const feud = s.ties.find((t) => t.kind === 'feud' && t.public && guestById(s, t.a)!.debateAppetite <= 0.7)!
    const g = guestById(s, feud.a)!
    const before = bookingFactors(s, g, { guestId: g.id, themes: [], fee: 0, weeksAhead: 2 } as never).reduce((x, f) => x + f.impact, 0)
    s.episodes.push(fakeEpisode(s, feud.b, 60))
    const tf = tieBookingFactors(s, g)
    expect(tf.some((f) => f.impact < 0)).toBe(true)
    const after = bookingFactors(s, g, { guestId: g.id, themes: [], fee: 0, weeksAhead: 2 } as never).reduce((x, f) => x + f.impact, 0)
    expect(after).toBeLessThan(before)
  })

  it('a happy ally makes a guest easier to book; an unhappy one makes it harder', () => {
    const s = fresh(11)
    const al = s.ties.find((t) => t.kind === 'alliance')!
    const g = guestById(s, al.a)!
    s.episodes.push(fakeEpisode(s, al.b, 85))
    expect(tieBookingFactors(s, g).reduce((x, f) => x + f.impact, 0)).toBeGreaterThan(0)
    s.episodes[s.episodes.length - 1].metrics.guestSatisfaction = 20
    expect(tieBookingFactors(s, g).reduce((x, f) => x + f.impact, 0)).toBeLessThan(0)
  })
})

describe('political stance moments', () => {
  it('taking either side has mirrored effects (no ideology favoured)', () => {
    for (const issue of STANCE_ISSUES) {
      const a = fresh(3), b = fresh(3)
      resolveSocialDecision(a, `social:stance:${issue.id}`, 'sideA', new Rng(1))
      resolveSocialDecision(b, `social:stance:${issue.id}`, 'sideB', new Rng(1))
      expect(a.publicPolitics[issue.axis]).toBeCloseTo(-b.publicPolitics[issue.axis], 6)
      expect(a.fame).toBeCloseTo(b.fame, 6)
      expect(a.publicPolitics.partisanship).toBeCloseTo(b.publicPolitics.partisanship, 6)
    }
  })

  it('viewpoint diversity is higher for a mixed guest list than a one-sided one', () => {
    const s = fresh(5)
    const byLean = [...s.guests].filter((g) => g.id !== 'legend').sort((x, y) => (x.politics.economic + x.politics.social) - (y.politics.economic + y.politics.social))
    const oneSided = { ...s, episodes: byLean.slice(0, 10).map((g) => fakeEpisode(s, g.id, 60)) }
    const mixed = { ...s, episodes: [...byLean.slice(0, 5), ...byLean.slice(-5)].map((g) => fakeEpisode(s, g.id, 60)) }
    expect(viewpointDiversity(mixed)).toBeGreaterThan(viewpointDiversity(oneSided))
  })
})

describe('save migration from v1', () => {
  it('adds the same ties a new game would have', () => {
    const s = fresh(21)
    const v1 = JSON.parse(JSON.stringify(s))
    delete v1.ties; delete v1.endorsements; v1.saveVersion = 1
    const m = migrate(v1)
    expect(m.ties).toEqual(generateTies(s.guests, s.seed))
    expect(m.endorsements).toEqual([])
    expect(m.saveVersion).toBe(SAVE_VERSION)
  })
})
