import { describe, expect, it } from 'vitest'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { readEpisode, applyEpisodeToBlocs, emptyBlocs, blocBookingFactor, segmentBlocAppeal, guestBloc } from './systems/blocs'
import { BLOCS } from './content/blocs'
import { campaignTargets, canStart, startCampaign, weeklyInfluence, repetitionFactor } from './systems/influence'
import { migrate } from './save'
import { POLITICAL_AXES, type Episode, type GameState, type Guest, type PoliticalVector } from './types'

function fresh(seed = 74): GameState {
  const base = randomPlayerInput(seed)
  const s = newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
  for (const seg of s.audience.segments) { seg.listeners = seg.population * 0.01; seg.loyal = seg.listeners * 0.4 }
  s.audience.totalListeners = Math.round(s.audience.segments.reduce((a, x) => a + x.listeners, 0))
  s.influence = 60
  return s
}
const mirror = (v: PoliticalVector): PoliticalVector => Object.fromEntries(POLITICAL_AXES.map((k) => [k, -v[k]])) as PoliticalVector
const vec = (p: Partial<PoliticalVector>): PoliticalVector => ({ ...Object.fromEntries(POLITICAL_AXES.map((k) => [k, 0])), ...p }) as PoliticalVector
function ep(slant: PoliticalVector, framing: Episode['framing'] = 'neutral', ent = 50): Episode {
  return { id: 'e', number: 1, week: 0, title: 't', guestId: null, themes: [], editLevel: 'light', headlineStyle: 'descriptive', clips: 0, downloads: 0, newListeners: 0, lostListeners: 0, revenue: 0, slant, framing, isLegend: false, summary: '', metrics: { guestSatisfaction: 60, engagement: 60, credibility: 60, entertainment: ent, information: 60, viral: 30, controversy: 10, quality: 60 } }
}
const guestWith = (politics: PoliticalVector, fame = 60) => ({ politics, fame } as unknown as Guest)

describe('2.0 audience blocs', () => {
  it('partisan blocs are exact mirror pairs and the others have no direction', () => {
    for (const b of BLOCS) {
      if (b.mirror) {
        const m = BLOCS.find((x) => x.id === b.mirror)!
        for (const k of POLITICAL_AXES) expect(m.centre[k]).toBeCloseTo(-b.centre[k])
        expect(m.share).toBe(b.share)
      } else for (const k of POLITICAL_AXES) expect(b.centre[k]).toBe(0)
    }
    expect(BLOCS.reduce((s, b) => s + b.share, 0)).toBeCloseTo(1)
  })
  it('mirrored episodes and guests produce mirrored partisan reactions and identical non-partisan ones', () => {
    const left = vec({ economic: -0.5, social: -0.4 })
    for (const framing of ['neutral', 'endorse', 'challenge', 'promote', 'investigate'] as const) {
      const a = readEpisode(ep(left, framing), guestWith(vec({ economic: -0.7, social: -0.6 })))
      const b = readEpisode(ep(mirror(left), framing), guestWith(mirror(vec({ economic: -0.7, social: -0.6 }))))
      const get = (r: typeof a, id: string) => r.find((x) => x.id === id)!.delta
      expect(get(a, 'progressive')).toBeCloseTo(get(b, 'conservative'))
      expect(get(a, 'conservative')).toBeCloseTo(get(b, 'progressive'))
      expect(get(a, 'libertarian')).toBeCloseTo(get(b, 'populist'))
      for (const id of ['centrist', 'independent', 'apolitical']) expect(get(a, id)).toBeCloseTo(get(b, id))
    }
  })
  it('balance pleases centrists; championing one side angers the other', () => {
    const s = fresh()
    const right = guestWith(vec({ economic: 0.8, social: 0.7, cultural: 0.5 }))
    for (let i = 0; i < 8; i++) applyEpisodeToBlocs(s, ep(vec({ economic: 0.5, social: 0.5 }), 'promote'), right)
    expect(s.blocs.conservative).toBeGreaterThan(20)
    expect(s.blocs.progressive).toBeLessThan(-20)
    expect(s.blocs.centrist).toBeLessThan(0)
    const t = fresh()
    for (let i = 0; i < 8; i++) applyEpisodeToBlocs(t, ep(vec({}), 'neutral', 70), undefined)
    expect(t.blocs.centrist).toBeGreaterThan(10)
    expect(t.blocs.apolitical).toBeGreaterThan(10)
  })
  it('standing changes audience appeal and booking for guests on that side', () => {
    const s = fresh()
    const seg = s.audience.segments[0]
    expect(segmentBlocAppeal(s, seg)).toBe(0)
    for (const b of BLOCS) s.blocs[b.id] = 80
    expect(segmentBlocAppeal(s, seg)).toBeGreaterThan(0.02)
    const g = s.guests.find((x) => !x.isReal && x.id !== 'legend' && guestBloc(x))!
    s.blocs[guestBloc(g)!] = -80
    expect(blocBookingFactor(s, g)!.impact).toBeLessThan(0)
  })
})

describe('2.0 influence campaigns', () => {
  it('bank builds from influence and pays for campaigns; repeat campaigns get weaker', () => {
    const s = fresh()
    for (let i = 0; i < 6; i++) weeklyInfluence(s)
    expect(s.influenceBank).toBeGreaterThan(20)
    const charity = campaignTargets(s, 'charity')[0].id
    expect(startCampaign(s, 'charity', charity)).toBeNull()
    const before = s.influenceBank
    for (let i = 0; i < 4; i++) { s.week++; weeklyInfluence(s) }
    const c = s.campaigns[0]
    expect(c.status).toBe('done')
    expect(c.amount).toBeGreaterThan(0)
    expect(s.influenceBank).toBeLessThan(before + 4 * 6)
    expect(repetitionFactor(s, 'charity')).toBeLessThan(1)
  })
  it('a cause campaign raises a topic, less so when it is already popular', () => {
    const s = fresh()
    s.influenceBank = 100
    const [a, b] = Object.keys(s.themes)
    s.themes[a].popularity = 20; s.themes[b].popularity = 90
    startCampaign(s, 'cause', a); startCampaign(s, 'cause', b)
    weeklyInfluence(s)
    expect(s.themes[a].popularity - 20).toBeGreaterThan(s.themes[b].popularity - 90)
  })
  it('backing mirrored candidates moves support equally and angers mirrored blocs', () => {
    const run = (sign: 1 | -1) => {
      const s = fresh()
      s.influenceBank = 100
      const g = s.guests.find((x) => !x.isReal && x.id !== 'legend')!
      g.politics = vec({ economic: 0.8 * sign, social: 0.7 * sign, cultural: 0.5 * sign })
      s.world.election.stage = 'campaign'
      s.world.election.week = s.week + 20
      s.world.election.candidates = [{ guestId: g.id, name: g.name, support: 30, politics: { ...g.politics }, coverage: 0 }]
      expect(canStart(s, 'candidate', g.id)).toBeNull()
      startCampaign(s, 'candidate', g.id)
      for (let i = 0; i < 3; i++) weeklyInfluence(s)
      return { support: s.world.election.candidates[0].support, blocs: { ...s.blocs } }
    }
    const r = run(1), l = run(-1)
    expect(r.support).toBeCloseTo(l.support)
    expect(r.support).toBeGreaterThan(30)
    expect(r.blocs.progressive).toBeCloseTo(l.blocs.conservative)
    expect(r.blocs.centrist).toBeCloseTo(l.blocs.centrist)
  })
  it('candidate campaigns need a race, and small shows cannot campaign', () => {
    const s = fresh()
    s.influenceBank = 100
    s.world.election.stage = 'quiet'
    expect(campaignTargets(s, 'candidate')).toEqual([])
    for (const seg of s.audience.segments) seg.listeners = 0
    s.audience.totalListeners = 0
    expect(canStart(s, 'charity', campaignTargets(s, 'charity')[0].id)).toMatch(/5,000 listeners/)
  })
})

describe('2.0 phase 4 saves', () => {
  it('migrates a version 12 save', () => {
    const s = fresh()
    const old = JSON.parse(JSON.stringify(s)) as Record<string, unknown>
    old.saveVersion = 12
    delete old.blocs; delete old.influenceBank; delete old.campaigns
    const m = migrate(old) as GameState
    expect(m.blocs).toEqual(emptyBlocs())
    expect(m.influenceBank).toBe(0)
    expect(m.campaigns).toEqual([])
  })
  it('weeks stay deterministic', () => {
    const a = fresh(9), b = fresh(9)
    b.createdAt = a.createdAt; b.id = a.id
    for (let i = 0; i < 15; i++) { applyMut(a, { type: 'advanceWeek' }); applyMut(b, { type: 'advanceWeek' }) }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
})
