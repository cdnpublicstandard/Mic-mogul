import { describe, expect, it } from 'vitest'
import { applyMut } from './engine'
import { newGame, randomPlayerInput } from './systems/newGame'
import { BUCKET_INFO, classifyStory, coverageValue, emptyNewsroom, finishCoverage, importStories, issueCorrection, loadSnapshot, makeSimulatedStory, storyGuests, validateImport, weeklyNewsroom, worldDateOf } from './systems/newsroom'
import { STORY_TEMPLATES } from './content/newsgen'
import { THEME_BY_ID } from './content/themes'
import { PLACE_REGIONS, regionOfCountry } from './content/regions'
import { classifyHeadline } from './content/newsKeywords'
import { isProtected } from './systems/util'
import { Rng } from './rng'
import { migrate } from './save'
import { runCareer } from './sim/bot'
import type { GameState, Story, TrendBucket } from './types'
import { cluster } from '../news/pipeline'
import { gdeltDate, gdeltUrl, parseGdelt } from '../news/gdelt'
import { fetchableSources } from '../news/registry'
import { DATA_SOURCE_RECORDS, dataSourceApproved } from './licensing'

function fresh(seed = 91): GameState {
  const base = randomPlayerInput(seed)
  return newGame({ seed, difficulty: 'normal', player: base.player, podcast: base.podcast })
}
const imp = (title: string, extra: Record<string, unknown> = {}) => ({ title, url: `https://news.example.org/${encodeURIComponent(title)}`, outlet: 'example.org', ...extra })

describe('2.0 Phase 5: simulated news', () => {
  it('spreads simulated stories evenly across every world region (no location bias)', () => {
    const s = fresh()
    s.newsroom = emptyNewsroom()
    const rng = new Rng(5)
    const counts: Record<string, number> = {}
    for (let i = 0; i < PLACE_REGIONS.length * 100; i++) { const st = makeSimulatedStory(s, rng); counts[st.region] = (counts[st.region] ?? 0) + 1 }
    for (const r of PLACE_REGIONS) expect(counts[r]).toBe(100)
  })
  it('templates use real game topics, mix serious and light stories, and leave no placeholders', () => {
    for (const t of STORY_TEMPLATES) expect(THEME_BY_ID[t.themeId], t.themeId).toBeTruthy()
    const light = STORY_TEMPLATES.filter((t) => t.light).length
    expect(light).toBeGreaterThan(10)
    expect(STORY_TEMPLATES.length - light).toBeGreaterThan(25)
    const s = fresh()
    const rng = new Rng(9)
    for (let i = 0; i < 300; i++) { const st = makeSimulatedStory(s, rng); expect(st.title + st.summary).not.toMatch(/[{}]/); expect(st.provenance).toBe('simulated') }
  })
  it('a new career starts with stories and the world fills itself offline', () => {
    const s = fresh()
    expect(s.newsroom.stories.length).toBeGreaterThan(0)
    for (let w = 0; w < 10; w++) applyMut(s, { type: 'advanceWeek' })
    expect(s.newsroom.stories.filter((x) => x.week >= 5).length).toBeGreaterThan(5)
  })
  it('every trend bucket is reachable and explained', () => {
    const s = fresh()
    const base = s.newsroom.stories[0]
    const mk = (p: Partial<Story>): Story => ({ ...base, rivals: [], momentum: 0, upcomingWeek: undefined, week: s.week - 2, indicators: { articles: 5, outlets: 4, regions: 1, languages: 1 }, heat: 50, ...p })
    const cases: [TrendBucket, Partial<Story>][] = [
      ['upcoming', { upcomingWeek: s.week + 3 }], ['oversaturated', { rivals: ['a', 'b', 'c', 'd', 'e'] }], ['breaking', { week: s.week, heat: 70 }],
      ['rising', { momentum: 10 }], ['declining', { momentum: -10 }], ['worldwide', { indicators: { articles: 50, outlets: 20, regions: 5, languages: 6 } }],
      ['underreported', { heat: 60, indicators: { articles: 2, outlets: 1, regions: 1, languages: 1 } }], ['emerging', { heat: 30, momentum: 2 }], ['established', { heat: 50 }],
    ]
    for (const [want, p] of cases) {
      const r = classifyStory(s, mk(p))
      expect(r.bucket, want).toBe(want)
      expect(r.reasons.length).toBeGreaterThan(0)
      expect(BUCKET_INFO[r.bucket].label).toBeTruthy()
    }
  })
})

describe('2.0 Phase 5: real stories are untrusted data', () => {
  it('rejects unsafe links, strips markup and control characters, and drops short junk', () => {
    expect(validateImport(imp('A perfectly ordinary headline', { url: 'javascript:alert(1)' }))).toBeNull()
    expect(validateImport(imp('A perfectly ordinary headline', { url: 'https://user:pw@example.org/x' }))).toBeNull()
    expect(validateImport(imp('short'))).toBeNull()
    const v = validateImport(imp('<b>Bold</b> claim <script>alert(1)</script> about\u0000 rain'))!
    expect(v.title).toBe('Bold claim alert(1) about rain')
    expect(validateImport({ title: 42, url: 'https://x.org', outlet: 'x' })).toBeNull()
  })
  it('imports without inventing facts: no summary, measured counts kept, confirmation from two outlets', () => {
    const s = fresh()
    const r = importStories(s, [imp('Heavy floods hit the river valley', { outlets: 3, articles: 12, countries: ['Kenya', 'India', 'Brazil'] }), imp('One outlet reports a new mayor', { outlets: 1 }), imp('Heavy floods hit the river valley')], 'gdelt', '2026-12-12T10:00:00Z')
    expect(r).toEqual({ added: 2, skipped: 1 })
    const [a, b] = s.newsroom.stories.filter((x) => x.provenance === 'live')
    expect(a.summary).toBe('')
    expect(a.indicators).toEqual({ articles: 12, outlets: 3, regions: 3, languages: 1 })
    expect(a.confirmed).toBe(true)
    expect(a.region).toBe('global')
    expect(a.themeId).toBe('climate-science')
    expect(b.confirmed).toBe(false)
    expect(a.truth).toBeUndefined()
    expect(a.sources[0]).toMatchObject({ id: 'gdelt', url: expect.stringMatching(/^https:/), retrievedAt: '2026-12-12T10:00:00.000Z' })
  })
  it('stops making simulated stories while real ones arrive, and falls back when they stop', () => {
    const s = fresh()
    s.config.worldMode = 'live'
    s.newsroom = emptyNewsroom()
    importStories(s, [imp('Parliament passes a new budget law')], 'gdelt', '2026-12-12T10:00:00Z')
    weeklyNewsroom(s, new Rng(1))
    expect(s.newsroom.stories.filter((x) => x.provenance === 'simulated').length).toBe(0)
    s.week += 3
    weeklyNewsroom(s, new Rng(1))
    expect(s.newsroom.stories.filter((x) => x.provenance === 'simulated').length).toBeGreaterThan(0)
  })
  it('historical mode never releases a story before its date', () => {
    const s = fresh()
    const stories = Array.from({ length: 40 }, (_, i) => ({ ...imp(`Dated story number ${i} about the harvest`), publishedAt: new Date(Date.UTC(2020, 0, 1 + i * 3)).toISOString() }))
    expect(loadSnapshot(s, { format: 'mic-mogul-news-snapshot', version: 1, name: 'Test', sourceId: 'test', licence: 'test', stories })).toBeNull()
    expect(s.config.worldMode).toBe('historical')
    for (let w = 0; w < 20; w++) {
      applyMut(s, { type: 'advanceWeek' })
      const end = worldDateOf(s, s.week)!.getTime()
      for (const st of s.newsroom.stories.filter((x) => x.provenance === 'historical')) expect(Date.parse(st.sources[0].publishedAt!)).toBeLessThan(end)
    }
    expect(s.newsroom.stories.filter((x) => x.provenance === 'historical').length).toBeGreaterThan(10)
    expect(loadSnapshot(s, { format: 'other' })).toMatch(/not/)
  })
  it('files headlines under topics and maps countries to regions', () => {
    expect(classifyHeadline('Central bank raises interest rates as inflation bites')).toBe('inflation')
    expect(classifyHeadline('Astronaut crew lands safely after rocket launch')).toBe('space')
    expect(classifyHeadline('Something unclassifiable happened')).toBe('breaking-news')
    expect(regionOfCountry('Nigeria')).toBe('africa')
    expect(regionOfCountry('Atlantis')).toBe('global')
  })
})

describe('2.0 Phase 5: covering stories', () => {
  it('speed pays: a fresh story with no rivals is a scoop, a stale crowded one is late', () => {
    const s = fresh()
    const st = s.newsroom.stories[0]
    Object.assign(st, { week: s.week, heat: 70, rivals: [], upcomingWeek: undefined, deadline: s.week + 3 })
    const fresh1 = coverageValue(s, st)
    expect(fresh1.outcome).toBe('scoop')
    Object.assign(st, { week: s.week - 5, rivals: ['a', 'b', 'c', 'd', 'e', 'f'], deadline: s.week - 1 })
    const stale = coverageValue(s, st)
    expect(stale.outcome).toBe('late')
    expect(fresh1.viral).toBeGreaterThan(stale.viral)
  })
  it('accuracy matters more: research removes the correction risk; false unverified stories usually need one', () => {
    const s = fresh()
    const st = s.newsroom.stories[0]
    Object.assign(st, { truth: 'false', research: 0, week: s.week, heat: 70 })
    expect(coverageValue(s, st).risk).toBeGreaterThan(0.5)
    let corrections = 0
    for (let i = 0; i < 200; i++) {
      const c = coverageValue(s, { ...st })
      const copy = structuredClone(s)
      const sc = copy.newsroom.stories[0]
      if (finishCoverage(copy, 'e1', { ...c, story: sc }, new Rng(i)) === 'correction') corrections++
    }
    expect(corrections).toBeGreaterThan(120)
    st.research = 70
    expect(coverageValue(s, st).risk).toBe(0)
  })
  it('a correction can only follow coverage that needed one, and it earns back some trust', () => {
    const s = fresh()
    const st = s.newsroom.stories[0]
    expect(issueCorrection(s, st.id)).toMatch(/Nothing/)
    st.covered = { week: s.week, episodeId: 'e', outcome: 'correction' }
    const acc = s.traits.accuracy
    expect(issueCorrection(s, st.id)).toBeNull()
    expect(s.traits.accuracy).toBeGreaterThan(acc)
    expect(issueCorrection(s, st.id)).toMatch(/already/)
  })
  it('publishing on a followed story records the coverage on the episode', () => {
    const s = fresh()
    const st = s.newsroom.stories.find((x) => x.upcomingWeek === undefined) ?? s.newsroom.stories[0]
    st.upcomingWeek = undefined
    applyMut(s, { type: 'focusStory', storyId: st.id })
    expect(applyMut(s, { type: 'startSolo', themes: [st.themeId] }).ok).toBe(true)
    s.activeInterview!.ended = 'completed'
    const r = applyMut(s, { type: 'publish', options: { title: '', editLevel: 'light', headlineStyle: 'descriptive', clips: 0, cutControversy: false } })
    expect(r.ok).toBe(true)
    const ep = s.episodes[s.episodes.length - 1]
    expect(ep.storyId).toBe(st.id)
    expect(ep.storyOutcome).toBeTruthy()
    expect(st.covered?.episodeId).toBe(ep.id)
  })
  it('an emergency episode records past the weekly limit, once, at a cost', () => {
    const s = fresh()
    s.finance.cash = 5_000
    s.player.energy = 90
    s.timePlan.recording = 0
    const st = s.newsroom.stories.find((x) => x.upcomingWeek === undefined)!
    expect(applyMut(s, { type: 'startSolo', themes: [st.themeId] }).ok).toBe(false)
    const cash = s.finance.cash
    expect(applyMut(s, { type: 'emergencyEpisode', storyId: st.id }).ok).toBe(true)
    expect(s.activeInterview).toBeTruthy()
    expect(s.finance.cash).toBeLessThan(cash)
    s.activeInterview = null
    expect(applyMut(s, { type: 'emergencyEpisode', storyId: st.id }).message).toMatch(/One emergency/)
  })
  it('suggests only fictional guests, never real people or the Legend', () => {
    const s = fresh()
    for (const st of s.newsroom.stories) for (const g of storyGuests(s, st, 10)) { expect(isProtected(g)).toBe(false); expect(g.id).not.toBe(s.endgame.legendGuestId) }
  })
})

describe('2.0 Phase 5: live source adapter (offline fixtures)', () => {
  it('only free, permitted sources with an owner-approved record can be fetched', () => {
    expect(fetchableSources().map((x) => x.id)).toEqual(['gdelt'])
    const rec = DATA_SOURCE_RECORDS.find((r) => r.id === 'gdelt')!
    expect(rec.status).toBe('approved')
    expect(dataSourceApproved('gdelt')).toBe(true)
    expect(dataSourceApproved('gdelt', [{ ...rec, status: 'proposed' }])).toBe(false)
    expect(dataSourceApproved('gdelt', [{ ...rec, approvedBy: '' }])).toBe(false)
    expect(dataSourceApproved('reuters')).toBe(false)
  })
  it('parses a GDELT artlist, drops bad items and clusters the same story', () => {
    const fixture = { articles: [
      { url: 'https://a.example/1', title: 'Storm batters coastal towns overnight', seendate: '20261212T080000Z', domain: 'a.example', language: 'English', sourcecountry: 'Philippines' },
      { url: 'https://b.example/2', title: 'Coastal towns battered by overnight storm', seendate: '20261212T090000Z', domain: 'b.example', language: 'Spanish', sourcecountry: 'Mexico' },
      { url: 'https://c.example/3', title: 'Storm batters coastal towns overnight', seendate: '20261212T091000Z', domain: 'c.example', language: 'English', sourcecountry: 'Japan' },
      { url: 'javascript:void(0)', title: 'Bad link should be dropped entirely', domain: 'x' },
      { url: 'https://d.example/4', title: 'Film festival opens with a surprise premiere', seendate: 'garbage', domain: 'd.example', language: 'French', sourcecountry: 'France' },
    ] }
    const raw = parseGdelt(fixture)
    expect(raw.length).toBe(4)
    expect(raw[0].publishedAt).toBe('2026-12-12T08:00:00.000Z')
    expect(raw[3].publishedAt).toBeUndefined()
    const c = cluster(raw)
    expect(c.length).toBe(2)
    expect(c[0]).toMatchObject({ articles: 3, outlets: 3 })
    expect(c[0].countries?.sort()).toEqual(['Japan', 'Mexico', 'Philippines'])
    expect(parseGdelt('<html>')).toEqual([])
    expect(gdeltDate('2026')).toBeUndefined()
    expect(gdeltUrl('(a OR b)')).toMatch(/^https:\/\/api\.gdeltproject\.org\/api\/v2\/doc\/doc\?query=/)
    expect(gdeltUrl('x')).not.toMatch(/sourcecountry/)
  })
})

describe('2.0 Phase 5: saves and determinism', () => {
  it('migrates a version 13 save', () => {
    const s = fresh()
    const old = JSON.parse(JSON.stringify(s)) as Record<string, unknown>
    old.saveVersion = 13
    delete old.newsroom
    const m = migrate(old) as GameState
    expect(m.newsroom).toEqual(emptyNewsroom())
    expect(m.config.worldMode).toBe('simulated')
  })
  it('same seed and same actions, including imported headlines, give the same game', () => {
    const run = () => {
      const s = fresh(33)
      s.createdAt = 'x'; s.id = 'x'
      applyMut(s, { type: 'importStories', sourceId: 'gdelt', at: '2026-12-12T10:00:00Z', items: [imp('Parliament passes a new budget law')] })
      for (let w = 0; w < 12; w++) applyMut(s, { type: 'advanceWeek' })
      return s
    }
    expect(JSON.stringify(run())).toBe(JSON.stringify(run()))
  })
  it('bots use the newsroom in a career', () => {
    const { state } = runCareer(1234, 'credible', 'normal', 120)
    expect(state.episodes.some((e) => e.storyId)).toBe(true)
  })
})
